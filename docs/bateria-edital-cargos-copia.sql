-- Bateria manual da CÓPIA DO CARGO NO EDITAL
-- Migration 20261218101146 (2026-12-18).
-- Rodar contra o banco LOCAL (tudo em transação, termina em ROLLBACK):
--   sg docker -c 'docker exec -i supabase_db_dqslqfzqukcahogkieet psql -U postgres -d postgres' < docs/bateria-edital-cargos-copia.sql
--
-- A regra: o edital guarda nome, escolaridade e conselho do cargo copiados na INCLUSÃO;
-- mexer no cadastro de cargos NÃO muda o edital; a cópia não se edita (EC001); só a RPC
-- `puxar_cargo_do_cadastro` a atualiza. Cada recusa afirma QUEM barrou; cada regra tem
-- CONTROLE POSITIVO. Fixtures com prefixo 'BATERIA '.

BEGIN;

DO $$
DECLARE
  v_admin uuid; v_comum uuid; v_super uuid;
  v_edital uuid; v_cargo uuid; v_cargo2 uuid; v_ec uuid; v_ec2 uuid;
  v_con text; v_estado text; v_msg text; v_n int;
  ec record;
  jwt_admin text; jwt_comum text; jwt_super text;
BEGIN
  SELECT r.user_id INTO v_admin FROM public.user_roles r WHERE r.role = 'admin'::app_role LIMIT 1;
  SELECT u.id INTO v_comum FROM auth.users u
   WHERE NOT EXISTS (SELECT 1 FROM public.user_roles r
                      WHERE r.user_id = u.id AND r.role IN ('admin'::app_role, 'superadmin'::app_role))
   LIMIT 1;
  SELECT u.id INTO v_super FROM auth.users u WHERE u.id <> v_comum
     AND NOT EXISTS (SELECT 1 FROM public.user_roles r
                      WHERE r.user_id = u.id AND r.role IN ('admin'::app_role, 'superadmin'::app_role))
   LIMIT 1;
  INSERT INTO public.user_roles (user_id, role) VALUES (v_super, 'superadmin');
  jwt_admin := json_build_object('sub', v_admin, 'role', 'authenticated')::text;
  jwt_comum := json_build_object('sub', v_comum, 'role', 'authenticated')::text;
  jwt_super := json_build_object('sub', v_super, 'role', 'authenticated')::text;
  RAISE NOTICE 'usuários: admin % · comum % · superadmin puro %', v_admin IS NOT NULL, v_comum IS NOT NULL, v_super IS NOT NULL;

  SELECT id INTO v_edital FROM public.editais WHERE eh_modelo IS NOT TRUE LIMIT 1;
  INSERT INTO public.conselhos_classe (sigla, nome) VALUES ('BATZ', 'Conselho da Bateria');
  INSERT INTO public.cargos (nome, escolaridade_minima, conselho_classe_obrigatorio)
    VALUES ('BATERIA COPIA', 'MEDIO', 'BATZ') RETURNING id INTO v_cargo;
  INSERT INTO public.cargos (nome) VALUES ('BATERIA COPIA 2') RETURNING id INTO v_cargo2;

  -- CASO 1 — ⭐ CONTROLE POSITIVO: incluir copia do catálogo, e IGNORA o que o cliente forja.
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  INSERT INTO public.edital_cargos (edital_id, cargo_id, vagas_total, vagas_ampla_concorrencia, taxa_inscricao,
                                    cargo_nome, cargo_escolaridade_minima, cargo_conselho_classe_obrigatorio)
    VALUES (v_edital, v_cargo, 10, 10, 80, 'FORJADO', 'SUPERIOR', 'NENHUM') RETURNING id INTO v_ec;
  RESET ROLE;
  SELECT * INTO ec FROM public.edital_cargos WHERE id = v_ec;
  RAISE NOTICE 'CASO 1 (inclusão copia; valor forjado pelo cliente é ignorado) % · % · %  %',
    ec.cargo_nome, ec.cargo_escolaridade_minima, ec.cargo_conselho_classe_obrigatorio,
    CASE WHEN (ec.cargo_nome, ec.cargo_escolaridade_minima, ec.cargo_conselho_classe_obrigatorio)
              = ('BATERIA COPIA', 'MEDIO', 'BATZ') THEN 'OK' ELSE '🔴' END;

  -- CASO 2 — ⭐ O ACHADO: mudar o cargo no cadastro NÃO muda o edital.
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  UPDATE public.cargos SET nome = 'BATERIA COPIA RENOMEADO', escolaridade_minima = 'SUPERIOR',
                           conselho_classe_obrigatorio = 'NENHUM' WHERE id = v_cargo;
  RESET ROLE;
  SELECT * INTO ec FROM public.edital_cargos WHERE id = v_ec;
  RAISE NOTICE 'CASO 2 (catálogo mudou; o edital fica como estava) % · % · %  %',
    ec.cargo_nome, ec.cargo_escolaridade_minima, ec.cargo_conselho_classe_obrigatorio,
    CASE WHEN (ec.cargo_nome, ec.cargo_escolaridade_minima, ec.cargo_conselho_classe_obrigatorio)
              = ('BATERIA COPIA', 'MEDIO', 'BATZ') THEN 'OK' ELSE '🔴' END;

  -- CASO 3 — editar a cópia direto.
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    UPDATE public.edital_cargos SET cargo_nome = 'EDITADO' WHERE id = v_ec;
    RAISE NOTICE 'CASO 3 🔴 FALHOU — a cópia foi editada';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE;
    RAISE NOTICE 'CASO 3 (editar a cópia) RECUSADO por %  %', v_estado, CASE WHEN v_estado = 'EC001' THEN 'OK' ELSE '🔴 outra regra' END;
  END;
  -- CASO 3b — a escolaridade sozinha também.
  BEGIN
    UPDATE public.edital_cargos SET cargo_escolaridade_minima = 'SUPERIOR' WHERE id = v_ec;
    RAISE NOTICE 'CASO 3b 🔴 FALHOU — a escolaridade da cópia foi editada';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE;
    RAISE NOTICE 'CASO 3b (editar só a escolaridade) RECUSADO por %  %', v_estado, CASE WHEN v_estado = 'EC001' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 4 — 🔴 o "puxar calado": upsert que inclui a cópia no SET. O EXCLUDED já vem do
  -- catálogo (o BEFORE INSERT roda antes do conflito), então sem o trigger de UPDATE isto
  -- atualizaria o edital a partir do cadastro sem ninguém pedir.
  BEGIN
    INSERT INTO public.edital_cargos (edital_id, cargo_id, cargo_nome)
      VALUES (v_edital, v_cargo, 'X')
      ON CONFLICT (edital_id, cargo_id) DO UPDATE SET cargo_nome = EXCLUDED.cargo_nome;
    RAISE NOTICE 'CASO 4 🔴 FALHOU — o upsert puxou do cadastro calado';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE;
    RAISE NOTICE 'CASO 4 (upsert com a cópia no SET) RECUSADO por %  %', v_estado, CASE WHEN v_estado = 'EC001' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 5 — ⭐ CONTROLE POSITIVO: o upsert do app (só colunas do formulário) segue passando,
  -- e a cópia fica intacta.
  INSERT INTO public.edital_cargos (edital_id, cargo_id, habilitacao)
    VALUES (v_edital, v_cargo, 'Ensino Médio completo')
    ON CONFLICT (edital_id, cargo_id) DO UPDATE SET habilitacao = EXCLUDED.habilitacao;
  RESET ROLE;
  SELECT * INTO ec FROM public.edital_cargos WHERE id = v_ec;
  RAISE NOTICE 'CASO 5 (upsert do formulário passa; cópia intacta) % · %  %', ec.habilitacao, ec.cargo_nome,
    CASE WHEN ec.habilitacao = 'Ensino Médio completo' AND ec.cargo_nome = 'BATERIA COPIA' THEN 'OK' ELSE '🔴' END;

  -- CASO 6 — trocar o cargo da linha.
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    UPDATE public.edital_cargos SET cargo_id = v_cargo2 WHERE id = v_ec;
    RAISE NOTICE 'CASO 6 🔴 FALHOU — o cargo da linha foi trocado';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE;
    RAISE NOTICE 'CASO 6 (trocar o cargo da linha) RECUSADO por %  %', v_estado, CASE WHEN v_estado = 'EC002' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 7 — usuário sem admin não puxa.
  PERFORM set_config('request.jwt.claims', jwt_comum, true);
  BEGIN
    PERFORM public.puxar_cargo_do_cadastro(v_ec);
    RAISE NOTICE 'CASO 7 🔴 FALHOU — usuário comum puxou';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE;
    RAISE NOTICE 'CASO 7 (comum puxa) RECUSADO por %  %', v_estado, CASE WHEN v_estado = '42501' THEN 'OK' ELSE '🔴 outra regra' END;
  END;
  RESET ROLE;
  SELECT cargo_nome INTO v_msg FROM public.edital_cargos WHERE id = v_ec;
  RAISE NOTICE 'CASO 7b (a recusa não mexeu na cópia) %  %', v_msg, CASE WHEN v_msg = 'BATERIA COPIA' THEN 'OK' ELSE '🔴' END;

  -- CASO 8 — ⭐ CONTROLE POSITIVO: admin puxa; os três campos vêm; vagas, taxa e
  -- habilitação ficam.
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  PERFORM public.puxar_cargo_do_cadastro(v_ec);
  RESET ROLE;
  SELECT * INTO ec FROM public.edital_cargos WHERE id = v_ec;
  RAISE NOTICE 'CASO 8 (admin puxa do cadastro) % · % · % | vagas % taxa % hab %  %',
    ec.cargo_nome, ec.cargo_escolaridade_minima, ec.cargo_conselho_classe_obrigatorio,
    ec.vagas_total, ec.taxa_inscricao, ec.habilitacao,
    CASE WHEN (ec.cargo_nome, ec.cargo_escolaridade_minima, ec.cargo_conselho_classe_obrigatorio)
              = ('BATERIA COPIA RENOMEADO', 'SUPERIOR', 'NENHUM')
          AND ec.vagas_total = 10 AND ec.taxa_inscricao = 80 AND ec.habilitacao = 'Ensino Médio completo'
         THEN 'OK' ELSE '🔴' END;

  -- CASO 9 — depois da RPC, a exceção NÃO fica ligada no resto da transação.
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    UPDATE public.edital_cargos SET cargo_nome = 'DEPOIS DA RPC' WHERE id = v_ec;
    RAISE NOTICE 'CASO 9 🔴 FALHOU — a exceção da RPC vazou para a transação';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE;
    RAISE NOTICE 'CASO 9 (editar logo depois de puxar) RECUSADO por %  %', v_estado, CASE WHEN v_estado = 'EC001' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 10 — puxar linha que não existe (ou que a RLS esconde) não termina "com sucesso".
  BEGIN
    PERFORM public.puxar_cargo_do_cadastro(gen_random_uuid());
    RAISE NOTICE 'CASO 10 🔴 FALHOU — puxar linha inexistente passou calado';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE;
    RAISE NOTICE 'CASO 10 (linha inexistente) RECUSADO por %  %', v_estado, CASE WHEN v_estado = 'P0002' THEN 'OK' ELSE '🔴 outra regra' END;
  END;
  RESET ROLE;

  -- CASO 11 — ⭐ superadmin PURO puxa (a hierarquia mora no has_role).
  PERFORM set_config('request.jwt.claims', jwt_super, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.puxar_cargo_do_cadastro(v_ec);
    RAISE NOTICE 'CASO 11 (superadmin puro puxa) OK';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_msg = MESSAGE_TEXT;
    RAISE NOTICE 'CASO 11 🔴 FALHOU — superadmin recusado: %', v_msg;
  END;
  RESET ROLE;

  -- CASO 12 — o conselho que SÓ a cópia do edital cita não se exclui do cadastro.
  -- Monta: cargo 2 exige BATZ, entra no edital; depois o cargo 2 deixa de exigir. Agora só o
  -- edital cita BATZ.
  UPDATE public.cargos SET conselho_classe_obrigatorio = 'BATZ' WHERE id = v_cargo2;
  INSERT INTO public.edital_cargos (edital_id, cargo_id) VALUES (v_edital, v_cargo2) RETURNING id INTO v_ec2;
  UPDATE public.cargos SET conselho_classe_obrigatorio = NULL WHERE id = v_cargo2;
  SELECT count(*) INTO v_n FROM public.cargos WHERE conselho_classe_obrigatorio = 'BATZ';
  BEGIN
    DELETE FROM public.conselhos_classe WHERE sigla = 'BATZ';
    RAISE NOTICE 'CASO 12 🔴 FALHOU — conselho citado pelo edital foi excluído (cargos que citam: %)', v_n;
  EXCEPTION WHEN foreign_key_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 12 (conselho só citado pela cópia do edital; cargos que citam: %) RECUSADO por %  %', v_n, v_con,
      CASE WHEN v_con = 'edital_cargos_cargo_conselho_classe_sigla_fkey' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 12b — ⭐ CONTROLE POSITIVO: conselho que ninguém cita se exclui.
  INSERT INTO public.conselhos_classe (sigla, nome) VALUES ('BATY', 'Outro da Bateria');
  DELETE FROM public.conselhos_classe WHERE sigla = 'BATY';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RAISE NOTICE 'CASO 12b (conselho sem citação se exclui) %', CASE WHEN v_n = 1 THEN 'OK' ELSE '🔴' END;

  -- CASO 13 — cargo inexistente: o trigger não mascara a FK.
  BEGIN
    INSERT INTO public.edital_cargos (edital_id, cargo_id) VALUES (v_edital, gen_random_uuid());
    RAISE NOTICE 'CASO 13 🔴 FALHOU — cargo inexistente entrou';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE, v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 13 (cargo inexistente) RECUSADO por % %  %', v_estado, v_con,
      CASE WHEN v_estado = '23503' AND v_con = 'edital_cargos_cargo_id_fkey' THEN 'OK' ELSE '🔴 outra regra' END;
  END;
END $$;

-- CASO 14 — anon não alcança a RPC.
SET LOCAL ROLE anon;
\echo 'CASO 14 (anon chama puxar_cargo_do_cadastro) — esperado: permission denied'
SELECT public.puxar_cargo_do_cadastro(gen_random_uuid());
RESET ROLE;

ROLLBACK;
