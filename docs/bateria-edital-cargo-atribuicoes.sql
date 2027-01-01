-- Bateria manual da CÓPIA DA DESCRIÇÃO E DAS ATRIBUIÇÕES DO CARGO NO EDITAL
-- Migration 20261218155620 (2026-12-18) — etapa 3 de "o edital importa as atribuições".
-- Rodar contra o banco LOCAL (tudo em transação, termina em ROLLBACK):
--   sg docker -c 'docker exec -i supabase_db_dqslqfzqukcahogkieet psql -U postgres -d postgres' < docs/bateria-edital-cargo-atribuicoes.sql
--
-- A regra (decisões do usuário, ver editais/00-modulo.md "As atribuições do cargo entram no
-- edital"): na INCLUSÃO do cargo no edital, descrição e atribuições são copiadas; depois disso
-- não há ligação nenhuma com o cadastro; a cópia é EDITÁVEL no edital; "Puxar do cadastro" não
-- a toca; remover o cargo do edital a leva junto. Cada recusa afirma QUEM barrou; cada regra
-- tem CONTROLE POSITIVO. Fixtures com prefixo 'BATERIA '.

BEGIN;

DO $$
DECLARE
  v_admin uuid; v_comum uuid; v_super uuid;
  v_edital uuid; v_cargo uuid; v_vazio uuid; v_ec uuid; v_ec_vazio uuid;
  a0 uuid; a1 uuid; a2 uuid; e0 uuid; e1 uuid; e2 uuid; e3 uuid;
  v_con text; v_estado text; v_n int; v_lista text; v_desc text;
  jwt_admin text; jwt_comum text; jwt_super text;
BEGIN
  SELECT r.user_id INTO v_admin FROM public.user_roles r WHERE r.role = 'admin'::app_role LIMIT 1;
  SELECT u.id INTO v_comum FROM auth.users u
   WHERE NOT EXISTS (SELECT 1 FROM public.user_roles r
                      WHERE r.user_id = u.id AND r.role IN ('admin'::app_role, 'superadmin'::app_role, 'coordenador'::app_role))
   LIMIT 1;
  -- superadmin PURO, fabricado aqui: o caso que já falhou 3 vezes neste repo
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

  -- Cargo com descrição e 3 atribuições, com um BURACO na ordem (0, 2, 3): a cópia renumera.
  INSERT INTO public.cargos (nome, descricao_sumaria) VALUES ('BATERIA ATRIB EDITAL', 'Descrição do cadastro.')
    RETURNING id INTO v_cargo;
  INSERT INTO public.cargo_atribuicoes (cargo_id, texto, ordem) VALUES (v_cargo, 'Primeira', 0) RETURNING id INTO a0;
  INSERT INTO public.cargo_atribuicoes (cargo_id, texto, ordem) VALUES (v_cargo, 'Apagada', 1);
  INSERT INTO public.cargo_atribuicoes (cargo_id, texto, ordem) VALUES (v_cargo, 'Segunda', 2) RETURNING id INTO a1;
  INSERT INTO public.cargo_atribuicoes (cargo_id, texto, ordem) VALUES (v_cargo, 'Terceira', 3) RETURNING id INTO a2;
  DELETE FROM public.cargo_atribuicoes WHERE cargo_id = v_cargo AND texto = 'Apagada';
  -- Cargo sem descrição e sem atribuição.
  INSERT INTO public.cargos (nome) VALUES ('BATERIA ATRIB VAZIO') RETURNING id INTO v_vazio;

  -- ══ PARTE 1 — a importação ═══════════════════════════════════════════════════════

  -- CASO 1 — ⭐ CONTROLE POSITIVO: incluir copia a descrição (ignorando a forjada) e as
  -- atribuições, na ordem do cadastro, renumeradas 0·1·2.
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  INSERT INTO public.edital_cargos (edital_id, cargo_id, vagas_total, vagas_ampla_concorrencia, descricao_sumaria)
    VALUES (v_edital, v_cargo, 5, 5, 'FORJADA') RETURNING id INTO v_ec;
  RESET ROLE;
  SELECT descricao_sumaria INTO v_desc FROM public.edital_cargos WHERE id = v_ec;
  SELECT string_agg(texto || '=' || ordem, ' ' ORDER BY ordem) INTO v_lista
    FROM public.edital_cargo_atribuicoes WHERE edital_cargo_id = v_ec;
  RAISE NOTICE 'CASO 1 (inclusão copia descrição e atribuições; forjada ignorada) "%" · %  %', v_desc, v_lista,
    CASE WHEN v_desc = 'Descrição do cadastro.' AND v_lista = 'Primeira=0 Segunda=1 Terceira=2' THEN 'OK' ELSE '🔴' END;
  SELECT count(*) INTO v_n FROM public.edital_cargo_atribuicoes WHERE edital_cargo_id = v_ec AND created_by = v_admin;
  RAISE NOTICE 'CASO 1b (created_by da cópia = quem incluiu o cargo) %', CASE WHEN v_n = 3 THEN 'OK' ELSE '🔴 ' || v_n END;

  -- CASO 2 — ⭐ CONTROLE POSITIVO: cargo sem descrição nem atribuição entra, sem recusa.
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  INSERT INTO public.edital_cargos (edital_id, cargo_id) VALUES (v_edital, v_vazio) RETURNING id INTO v_ec_vazio;
  RESET ROLE;
  SELECT count(*) INTO v_n FROM public.edital_cargo_atribuicoes WHERE edital_cargo_id = v_ec_vazio;
  RAISE NOTICE 'CASO 2 (cargo vazio entra com descrição NULL e lista vazia) %',
    CASE WHEN v_n = 0 AND (SELECT descricao_sumaria FROM public.edital_cargos WHERE id = v_ec_vazio) IS NULL
         THEN 'OK' ELSE '🔴' END;

  -- CASO 3 — ⭐ SEM LIGAÇÃO: mudar o cadastro (descrição, texto, nova atribuição, exclusão)
  -- não muda o edital.
  UPDATE public.cargos SET descricao_sumaria = 'Descrição NOVA do cadastro.' WHERE id = v_cargo;
  UPDATE public.cargo_atribuicoes SET texto = 'Primeira MUDADA no cadastro' WHERE id = a0;
  INSERT INTO public.cargo_atribuicoes (cargo_id, texto) VALUES (v_cargo, 'Quarta, só no cadastro');
  DELETE FROM public.cargo_atribuicoes WHERE id = a2;
  SELECT descricao_sumaria INTO v_desc FROM public.edital_cargos WHERE id = v_ec;
  SELECT string_agg(texto || '=' || ordem, ' ' ORDER BY ordem) INTO v_lista
    FROM public.edital_cargo_atribuicoes WHERE edital_cargo_id = v_ec;
  RAISE NOTICE 'CASO 3 (cadastro mudou; o edital fica como estava) %',
    CASE WHEN v_desc = 'Descrição do cadastro.' AND v_lista = 'Primeira=0 Segunda=1 Terceira=2' THEN 'OK' ELSE '🔴 ' || v_lista END;

  -- ══ PARTE 2 — a cópia se edita no edital ═════════════════════════════════════════

  -- CASO 4 — ⭐ admin edita a descrição no edital: a EC001 não morde, e o cadastro não muda.
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  UPDATE public.edital_cargos SET descricao_sumaria = 'Descrição EDITADA no edital.' WHERE id = v_ec;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RESET ROLE;
  RAISE NOTICE 'CASO 4 (descrição editável no edital; cadastro intacto) %',
    CASE WHEN v_n = 1 AND (SELECT descricao_sumaria FROM public.cargos WHERE id = v_cargo) = 'Descrição NOVA do cadastro.'
         THEN 'OK' ELSE '🔴' END;

  -- CASO 5 — ⭐ admin edita, acrescenta (vai para o fim), exclui e reordena atribuições no edital.
  SELECT id INTO e0 FROM public.edital_cargo_atribuicoes WHERE edital_cargo_id = v_ec AND ordem = 0;
  SELECT id INTO e1 FROM public.edital_cargo_atribuicoes WHERE edital_cargo_id = v_ec AND ordem = 1;
  SELECT id INTO e2 FROM public.edital_cargo_atribuicoes WHERE edital_cargo_id = v_ec AND ordem = 2;
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  UPDATE public.edital_cargo_atribuicoes SET texto = 'Primeira EDITADA' WHERE id = e0;
  e3 := public.acrescentar_atribuicao_do_edital(v_ec, '  Quarta, só no edital  ');
  DELETE FROM public.edital_cargo_atribuicoes WHERE id = e2;
  PERFORM public.reordenar_atribuicoes_do_edital(v_ec, ARRAY[e3, e0, e1]);
  RESET ROLE;
  SELECT string_agg(texto || '=' || ordem, ' ' ORDER BY ordem) INTO v_lista
    FROM public.edital_cargo_atribuicoes WHERE edital_cargo_id = v_ec;
  RAISE NOTICE 'CASO 5 (edita, acrescenta no fim aparado, exclui, reordena) %  %', v_lista,
    CASE WHEN v_lista = 'Quarta, só no edital=0 Primeira EDITADA=1 Segunda=2' THEN 'OK' ELSE '🔴' END;
  SELECT count(*) INTO v_n FROM public.cargo_atribuicoes WHERE cargo_id = v_cargo AND texto LIKE '%EDITADA%';
  RAISE NOTICE 'CASO 5b (o cadastro não recebeu a edição do edital) %', CASE WHEN v_n = 0 THEN 'OK' ELSE '🔴' END;

  -- CASO 6 — ⭐ superadmin PURO também edita (a hierarquia mora no has_role).
  PERFORM set_config('request.jwt.claims', jwt_super, true);
  SET LOCAL ROLE authenticated;
  UPDATE public.edital_cargo_atribuicoes SET texto = 'Segunda pelo superadmin' WHERE id = e1;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RESET ROLE;
  RAISE NOTICE 'CASO 6 (superadmin puro edita) %', CASE WHEN v_n = 1 THEN 'OK' ELSE '🔴' END;

  -- ══ PARTE 3 — o que NÃO pode reescrever a cópia editada ══════════════════════════

  -- CASO 7 — 🔴 o upsert do Quadro I com CONFLITO (salvar a vaga de um cargo já incluído), como
  -- o app o manda: sem a cópia no payload. Não recopia as atribuições nem toca a descrição —
  -- o AFTER INSERT não dispara quando a linha já existia.
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  INSERT INTO public.edital_cargos (edital_id, cargo_id, vagas_total, vagas_ampla_concorrencia)
    VALUES (v_edital, v_cargo, 8, 8)
    ON CONFLICT (edital_id, cargo_id) DO UPDATE
      SET vagas_total = EXCLUDED.vagas_total, vagas_ampla_concorrencia = EXCLUDED.vagas_ampla_concorrencia;
  RESET ROLE;
  SELECT string_agg(texto || '=' || ordem, ' ' ORDER BY ordem) INTO v_lista
    FROM public.edital_cargo_atribuicoes WHERE edital_cargo_id = v_ec;
  SELECT descricao_sumaria INTO v_desc FROM public.edital_cargos WHERE id = v_ec;
  RAISE NOTICE 'CASO 7 (upsert com conflito não recopia nada) vagas=% · "%" · %  %',
    (SELECT vagas_total FROM public.edital_cargos WHERE id = v_ec), v_desc, v_lista,
    CASE WHEN v_lista = 'Quarta, só no edital=0 Primeira EDITADA=1 Segunda pelo superadmin=2'
          AND v_desc = 'Descrição EDITADA no edital.'
          AND (SELECT vagas_total FROM public.edital_cargos WHERE id = v_ec) = 8 THEN 'OK' ELSE '🔴' END;

  -- CASO 7b — ⚠️ O PERIGO que `useEditalCargos.salvar` evita: se o payload do upsert levasse
  -- `descricao_sumaria`, o EXCLUDED dela viria do CADASTRO (o BEFORE INSERT roda antes do
  -- conflito) e apagaria a descrição editada, calado. Este caso CONFIRMA o perigo (esperado:
  -- sobrescrita), e por isso o hook tira a coluna do payload — teste em useEditalCargos.test.tsx.
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  INSERT INTO public.edital_cargos (edital_id, cargo_id, descricao_sumaria)
    VALUES (v_edital, v_cargo, 'Descrição EDITADA no edital.')
    ON CONFLICT (edital_id, cargo_id) DO UPDATE SET descricao_sumaria = EXCLUDED.descricao_sumaria;
  RESET ROLE;
  SELECT descricao_sumaria INTO v_desc FROM public.edital_cargos WHERE id = v_ec;
  RAISE NOTICE 'CASO 7b (perigo confirmado: payload com a descrição a troca pela do cadastro) "%"  %', v_desc,
    CASE WHEN v_desc = 'Descrição NOVA do cadastro.' THEN 'OK — é por isso que o hook a tira' ELSE '🔴 o perigo mudou; revisar o hook e a doc' END;
  UPDATE public.edital_cargos SET descricao_sumaria = 'Descrição EDITADA no edital.' WHERE id = v_ec;

  -- CASO 8 — 🔴 "Puxar do cadastro" atualiza o NOME, e não toca descrição nem atribuições.
  UPDATE public.cargos SET nome = 'BATERIA ATRIB EDITAL RENOMEADO' WHERE id = v_cargo;
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  PERFORM public.puxar_cargo_do_cadastro(v_ec);
  RESET ROLE;
  SELECT string_agg(texto || '=' || ordem, ' ' ORDER BY ordem) INTO v_lista
    FROM public.edital_cargo_atribuicoes WHERE edital_cargo_id = v_ec;
  SELECT descricao_sumaria INTO v_desc FROM public.edital_cargos WHERE id = v_ec;
  RAISE NOTICE 'CASO 8 (puxar traz o nome e não toca descrição nem atribuições) %',
    CASE WHEN (SELECT cargo_nome FROM public.edital_cargos WHERE id = v_ec) = 'BATERIA ATRIB EDITAL RENOMEADO'
          AND v_desc = 'Descrição EDITADA no edital.'
          AND v_lista = 'Quarta, só no edital=0 Primeira EDITADA=1 Segunda pelo superadmin=2' THEN 'OK' ELSE '🔴' END;

  -- ══ PARTE 4 — formato ════════════════════════════════════════════════════════════

  -- CASO 9 — atribuição em branco.
  BEGIN
    INSERT INTO public.edital_cargo_atribuicoes (edital_cargo_id, texto) VALUES (v_ec, '   ');
    RAISE NOTICE 'CASO 9 🔴 FALHOU — atribuição em branco entrou';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 9 (atribuição em branco) RECUSADO por %  %', v_con,
      CASE WHEN v_con = 'chk_edital_cargo_atribuicao_texto' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 10 — descrição só de espaços.
  BEGIN
    UPDATE public.edital_cargos SET descricao_sumaria = '  ' WHERE id = v_ec;
    RAISE NOTICE 'CASO 10 🔴 FALHOU — descrição só de espaços entrou';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 10 (descrição só espaços) RECUSADO por %  %', v_con,
      CASE WHEN v_con = 'chk_edital_cargo_descricao_sumaria' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 10b — ⭐ CONTROLE POSITIVO: descrição NULL é aceita (apagar).
  UPDATE public.edital_cargos SET descricao_sumaria = NULL WHERE id = v_ec_vazio;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RAISE NOTICE 'CASO 10b (descrição NULL aceita) %', CASE WHEN v_n = 1 THEN 'OK' ELSE '🔴' END;

  -- CASO 11 — ordem repetida na mesma linha; ordem negativa.
  BEGIN
    INSERT INTO public.edital_cargo_atribuicoes (edital_cargo_id, texto, ordem) VALUES (v_ec, 'Repetida', 0);
    RAISE NOTICE 'CASO 11 🔴 FALHOU — ordem repetida entrou';
  EXCEPTION WHEN unique_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 11 (ordem repetida) RECUSADO por %  %', v_con,
      CASE WHEN v_con = 'edital_cargo_atribuicoes_linha_ordem_key' THEN 'OK' ELSE '🔴 outra regra' END;
  END;
  BEGIN
    INSERT INTO public.edital_cargo_atribuicoes (edital_cargo_id, texto, ordem) VALUES (v_ec, 'Negativa', -1);
    RAISE NOTICE 'CASO 11b 🔴 FALHOU — ordem negativa entrou';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 11b (ordem negativa) RECUSADO por %  %', v_con,
      CASE WHEN v_con = 'chk_edital_cargo_atribuicao_ordem' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- ══ PARTE 5 — reordenar e permissões ═════════════════════════════════════════════

  -- CASO 12 — reordenar com atribuição de OUTRA linha (CA001) e com lista incompleta (CA002).
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.reordenar_atribuicoes_do_edital(v_ec, ARRAY[e3, e0, e1, a0]);
    RESET ROLE; RAISE NOTICE 'CASO 12 🔴 FALHOU — aceitou intruso';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_estado = MESSAGE_TEXT; RESET ROLE;
    RAISE NOTICE 'CASO 12 (intruso) RECUSADO  %', CASE WHEN v_estado LIKE 'CA001:%' THEN 'OK' ELSE '🔴 ' || v_estado END;
  END;
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.reordenar_atribuicoes_do_edital(v_ec, ARRAY[e3, e0]);
    RESET ROLE; RAISE NOTICE 'CASO 12b 🔴 FALHOU — aceitou lista incompleta';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_estado = MESSAGE_TEXT; RESET ROLE;
    RAISE NOTICE 'CASO 12b (incompleta) RECUSADO  %', CASE WHEN v_estado LIKE 'CA002:%' THEN 'OK' ELSE '🔴 ' || v_estado END;
  END;

  -- CASO 13 — sem gestão: não lê (desde 2027-01-01, 20270101132229), não altera, não acrescenta, não reordena.
  PERFORM set_config('request.jwt.claims', jwt_comum, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO v_n FROM public.edital_cargo_atribuicoes WHERE edital_cargo_id = v_ec;
  RAISE NOTICE 'CASO 13a (sem gestão NÃO lê) % linhas  %', v_n, CASE WHEN v_n = 0 THEN 'OK' ELSE '🔴' END;
  UPDATE public.edital_cargo_atribuicoes SET texto = 'Intrusa' WHERE id = e0;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  UPDATE public.edital_cargos SET descricao_sumaria = 'Intrusa' WHERE id = v_ec;
  GET DIAGNOSTICS v_con = ROW_COUNT;
  RESET ROLE;
  RAISE NOTICE 'CASO 13b (não-admin altera atribuição e descrição) SEM EFEITO  %',
    CASE WHEN v_n = 0 AND v_con = '0' THEN 'OK' ELSE '🔴' END;
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.acrescentar_atribuicao_do_edital(v_ec, 'Intrusa');
    RESET ROLE; RAISE NOTICE 'CASO 13c 🔴 FALHOU — não-admin acrescentou';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE; RESET ROLE;
    RAISE NOTICE 'CASO 13c (não-admin acrescenta) RECUSADO por % %', v_estado, CASE WHEN v_estado = '42501' THEN 'OK' ELSE '🔴' END;
  END;
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.reordenar_atribuicoes_do_edital(v_ec, ARRAY[e0, e1, e3]);
    RESET ROLE; RAISE NOTICE 'CASO 13d 🔴 FALHOU — não-admin reordenou';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE; RESET ROLE;
    RAISE NOTICE 'CASO 13d (não-admin reordena) RECUSADO por % %', v_estado, CASE WHEN v_estado = '42501' THEN 'OK' ELSE '🔴' END;
  END;

  -- ══ PARTE 6 — remover o cargo do edital (decisão F) ══════════════════════════════

  -- CASO 14 — ⭐ remover a linha do edital leva a cópia junto (CASCADE), e o cadastro fica.
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  DELETE FROM public.edital_cargos WHERE id = v_ec;
  RESET ROLE;
  SELECT count(*) INTO v_n FROM public.edital_cargo_atribuicoes WHERE edital_cargo_id = v_ec;
  RAISE NOTICE 'CASO 14 (remover leva a cópia; cadastro intacto) %',
    CASE WHEN v_n = 0 AND (SELECT count(*) FROM public.cargo_atribuicoes WHERE cargo_id = v_cargo) = 3
         THEN 'OK' ELSE '🔴' END;

  -- CASO 15 — ⭐ incluir de novo importa o cadastro ATUAL (sem ligação com a cópia apagada).
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  INSERT INTO public.edital_cargos (edital_id, cargo_id) VALUES (v_edital, v_cargo) RETURNING id INTO v_ec;
  RESET ROLE;
  SELECT string_agg(texto || '=' || ordem, ' ' ORDER BY ordem) INTO v_lista
    FROM public.edital_cargo_atribuicoes WHERE edital_cargo_id = v_ec;
  SELECT descricao_sumaria INTO v_desc FROM public.edital_cargos WHERE id = v_ec;
  RAISE NOTICE 'CASO 15 (reincluir importa o cadastro atual) "%" · %  %', v_desc, v_lista,
    CASE WHEN v_desc = 'Descrição NOVA do cadastro.'
          AND v_lista = 'Primeira MUDADA no cadastro=0 Segunda=1 Quarta, só no cadastro=2' THEN 'OK' ELSE '🔴' END;
END $$;

\echo '-- CASO 16 — anon: nem lê a cópia, nem executa as RPCs (esperado: 3 × permission denied)'
SAVEPOINT s;
SET LOCAL ROLE anon;
SELECT count(*) FROM public.edital_cargo_atribuicoes;
ROLLBACK TO SAVEPOINT s;
SET LOCAL ROLE anon;
SELECT public.acrescentar_atribuicao_do_edital(gen_random_uuid(), 'x');
ROLLBACK TO SAVEPOINT s;
SET LOCAL ROLE anon;
SELECT public.reordenar_atribuicoes_do_edital(gen_random_uuid(), ARRAY[]::uuid[]);
ROLLBACK TO SAVEPOINT s;

ROLLBACK;
