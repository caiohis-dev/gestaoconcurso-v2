-- Bateria manual das ATRIBUIÇÕES DO CARGO, da EXCLUSÃO DE CARGO COM SENHA e da DESCRIÇÃO SUMÁRIA
-- Migrations 20261218012129 (2026-12-17) e 20261218154653 (descrição, 2026-12-18 — parte 3).
-- Rodar contra o banco LOCAL (tudo em transação, termina em ROLLBACK):
--   sg docker -c 'docker exec -i supabase_db_dqslqfzqukcahogkieet psql -U postgres -d postgres' < docs/bateria-cargo-atribuicoes.sql
--
-- A suíte do Vitest mocka o Supabase: CHECK, UNIQUE, trigger, RLS, GRANT, RPC e o `amr` do
-- JWT só se verificam aqui. Cada recusa afirma QUEM barrou (constraint ou SQLSTATE), não só
-- que houve recusa; cada regra tem CONTROLE POSITIVO.
--
-- Fixtures com prefixo 'BATERIA ', que nenhuma origem produz: roda em qualquer estado.
-- O JWT é forjado com set_config('request.jwt.claims'); `amr` com timestamp de agora simula
-- "acabou de digitar a senha", e sem `amr` simula sessão sem senha recente.

BEGIN;

DO $$
DECLARE
  v_admin uuid; v_comum uuid; v_super uuid;
  v_c1 uuid; v_c2 uuid; v_livre uuid; v_ed uuid; v_edital uuid; v_insc uuid;
  a0 uuid; a1 uuid; a2 uuid; v_outra uuid;
  v_con text; v_estado text; v_msg text; v_n int; v_ordens text;
  agora bigint := extract(epoch FROM now())::bigint;
  -- claims de um usuário, com ou sem senha recente
  jwt_admin_senha text; jwt_admin_sem text; jwt_admin_velha text; jwt_comum text; jwt_super text;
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

  jwt_admin_senha := json_build_object('sub', v_admin, 'role', 'authenticated',
                       'amr', json_build_array(json_build_object('method', 'password', 'timestamp', agora)))::text;
  jwt_admin_velha := json_build_object('sub', v_admin, 'role', 'authenticated',
                       'amr', json_build_array(json_build_object('method', 'password', 'timestamp', agora - 600)))::text;
  jwt_admin_sem   := json_build_object('sub', v_admin, 'role', 'authenticated',
                       'amr', json_build_array(json_build_object('method', 'otp', 'timestamp', agora)))::text;
  jwt_comum       := json_build_object('sub', v_comum, 'role', 'authenticated',
                       'amr', json_build_array(json_build_object('method', 'password', 'timestamp', agora)))::text;
  jwt_super       := json_build_object('sub', v_super, 'role', 'authenticated',
                       'amr', json_build_array(json_build_object('method', 'password', 'timestamp', agora)))::text;

  RAISE NOTICE 'usuários: admin % · comum % · superadmin puro %', v_admin IS NOT NULL, v_comum IS NOT NULL, v_super IS NOT NULL;

  INSERT INTO public.cargos (nome) VALUES ('BATERIA ATRIB 1') RETURNING id INTO v_c1;
  INSERT INTO public.cargos (nome) VALUES ('BATERIA ATRIB 2') RETURNING id INTO v_c2;

  -- ══ PARTE 1 — atribuições ════════════════════════════════════════════════════════

  -- CASO 1 — ⭐ CONTROLE POSITIVO: admin acrescenta 3 sem `ordem`; vão para o fim, 0·1·2.
  PERFORM set_config('request.jwt.claims', jwt_admin_senha, true);
  SET LOCAL ROLE authenticated;
  -- as duas primeiras pelo caminho do app (RPC), a terceira por INSERT direto sem `ordem`
  -- (o caminho de script): os dois têm de ir para o fim.
  a0 := public.acrescentar_atribuicao(v_c1, '  Primeira  ');
  a1 := public.acrescentar_atribuicao(v_c1, 'Segunda');
  INSERT INTO public.cargo_atribuicoes (cargo_id, texto) VALUES (v_c1, 'Terceira') RETURNING id INTO a2;
  RESET ROLE;
  SELECT string_agg(texto || '=' || ordem, ' ' ORDER BY ordem) INTO v_ordens FROM public.cargo_atribuicoes WHERE cargo_id = v_c1;
  RAISE NOTICE 'CASO 1 (admin acrescenta por RPC e por INSERT; vai para o fim; texto aparado) %  %', v_ordens,
    CASE WHEN v_ordens = 'Primeira=0 Segunda=1 Terceira=2' THEN 'OK' ELSE '🔴' END;
  SELECT count(*) INTO v_n FROM public.cargo_atribuicoes WHERE cargo_id = v_c1 AND created_by = v_admin;
  RAISE NOTICE 'CASO 1b (created_by = quem criou, pelo DEFAULT auth.uid()) %', CASE WHEN v_n = 3 THEN 'OK' ELSE '🔴 ' || v_n END;

  -- CASO 2 — texto em branco.
  BEGIN
    INSERT INTO public.cargo_atribuicoes (cargo_id, texto) VALUES (v_c1, '   ');
    RAISE NOTICE 'CASO 2 🔴 FALHOU — texto em branco entrou';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 2 (texto em branco) RECUSADO por %  %', v_con, CASE WHEN v_con = 'chk_cargo_atribuicao_texto' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 3 — ordem negativa.
  BEGIN
    INSERT INTO public.cargo_atribuicoes (cargo_id, texto, ordem) VALUES (v_c1, 'x', -1);
    RAISE NOTICE 'CASO 3 🔴 FALHOU — ordem negativa entrou';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 3 (ordem negativa) RECUSADO por %  %', v_con, CASE WHEN v_con = 'chk_cargo_atribuicao_ordem' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 4 — duas na mesma posição do mesmo cargo.
  BEGIN
    INSERT INTO public.cargo_atribuicoes (cargo_id, texto, ordem) VALUES (v_c1, 'x', 1);
    RAISE NOTICE 'CASO 4 🔴 FALHOU — ordem repetida entrou';
  EXCEPTION WHEN unique_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 4 (ordem repetida no cargo) RECUSADO por %  %', v_con, CASE WHEN v_con = 'cargo_atribuicoes_cargo_ordem_key' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 5 — ⭐ CONTROLE POSITIVO: a mesma posição em OUTRO cargo é livre.
  INSERT INTO public.cargo_atribuicoes (cargo_id, texto, ordem) VALUES (v_c2, 'Do outro cargo', 1) RETURNING id INTO v_outra;
  RAISE NOTICE 'CASO 5 (mesma ordem em outro cargo entra) OK';

  -- CASO 6 — ⭐ CONTROLE POSITIVO: admin inverte a ordem pela RPC.
  PERFORM set_config('request.jwt.claims', jwt_admin_senha, true);
  SET LOCAL ROLE authenticated;
  PERFORM public.reordenar_atribuicoes(v_c1, ARRAY[a2, a1, a0]);
  RESET ROLE;
  SELECT string_agg(texto || '=' || ordem, ' ' ORDER BY ordem) INTO v_ordens FROM public.cargo_atribuicoes WHERE cargo_id = v_c1;
  RAISE NOTICE 'CASO 6 (reordenar invertendo) %  %', v_ordens,
    CASE WHEN v_ordens = 'Terceira=0 Segunda=1 Primeira=2' THEN 'OK' ELSE '🔴' END;

  -- CASO 7 — intruso: atribuição de outro cargo na lista.
  BEGIN
    PERFORM public.reordenar_atribuicoes(v_c1, ARRAY[a0, a1, a2, v_outra]);
    RAISE NOTICE 'CASO 7 🔴 FALHOU — aceitou atribuição de outro cargo';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_msg = MESSAGE_TEXT;
    RAISE NOTICE 'CASO 7 (intruso) RECUSADO  %', CASE WHEN v_msg LIKE 'CA001:%' THEN 'OK' ELSE '🔴 ' || v_msg END;
  END;

  -- CASO 8 — id repetido na lista.
  BEGIN
    PERFORM public.reordenar_atribuicoes(v_c1, ARRAY[a0, a0, a1, a2]);
    RAISE NOTICE 'CASO 8 🔴 FALHOU — aceitou id repetido';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_msg = MESSAGE_TEXT;
    RAISE NOTICE 'CASO 8 (repetido) RECUSADO  %', CASE WHEN v_msg LIKE 'CA001:%' THEN 'OK' ELSE '🔴 ' || v_msg END;
  END;

  -- CASO 9 — lista incompleta (alguém acrescentou enquanto o outro ordenava).
  BEGIN
    PERFORM public.reordenar_atribuicoes(v_c1, ARRAY[a0, a1]);
    RAISE NOTICE 'CASO 9 🔴 FALHOU — aceitou lista incompleta';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_msg = MESSAGE_TEXT;
    RAISE NOTICE 'CASO 9 (incompleta) RECUSADO  %', CASE WHEN v_msg LIKE 'CA002:%' THEN 'OK' ELSE '🔴 ' || v_msg END;
  END;
  SELECT string_agg(texto || '=' || ordem, ' ' ORDER BY ordem) INTO v_ordens FROM public.cargo_atribuicoes WHERE cargo_id = v_c1;
  RAISE NOTICE 'CASO 9b (recusas não mexeram na ordem) %', CASE WHEN v_ordens = 'Terceira=0 Segunda=1 Primeira=2' THEN 'OK' ELSE '🔴 ' || v_ordens END;

  -- CASO 10 — sem gestão: não lê, não escreve nem reordena. Desde 2027-01-01 (20270101132229) ler exige gestão: 0 linhas.
  IF v_comum IS NULL THEN
    RAISE NOTICE 'CASO 10 PULADO — sem usuário comum no banco local';
  ELSE
    PERFORM set_config('request.jwt.claims', jwt_comum, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO v_n FROM public.cargo_atribuicoes WHERE cargo_id = v_c1;
    RAISE NOTICE 'CASO 10a (sem gestão NÃO lê) % linhas  %', v_n, CASE WHEN v_n = 0 THEN 'OK' ELSE '🔴' END;
    BEGIN
      PERFORM public.acrescentar_atribuicao(v_c1, 'invasor');
      RESET ROLE;
      RAISE NOTICE 'CASO 10b (não-admin acrescenta pela RPC) 🔴 FALHOU';
    EXCEPTION WHEN insufficient_privilege THEN
      RESET ROLE;
      RAISE NOTICE 'CASO 10b (não-admin acrescenta pela RPC) RECUSADO por % OK', SQLSTATE;
    END;
    SET LOCAL ROLE authenticated;
    UPDATE public.cargo_atribuicoes SET texto = 'invasor' WHERE cargo_id = v_c1;
    DELETE FROM public.cargo_atribuicoes WHERE cargo_id = v_c1;
    RESET ROLE;
    SELECT count(*) INTO v_n FROM public.cargo_atribuicoes WHERE cargo_id = v_c1 AND texto <> 'invasor';
    RAISE NOTICE 'CASO 10c (não-admin altera e apaga) %', CASE WHEN v_n = 3 THEN 'SEM EFEITO  OK' ELSE '🔴 FALHOU' END;
    SET LOCAL ROLE authenticated;
    BEGIN
      PERFORM public.reordenar_atribuicoes(v_c1, ARRAY[a0, a1, a2]);
      RESET ROLE;
      RAISE NOTICE 'CASO 10d (não-admin reordena) 🔴 FALHOU — passou calado';
    EXCEPTION WHEN insufficient_privilege THEN
      RESET ROLE;
      RAISE NOTICE 'CASO 10d (não-admin reordena) RECUSADO por % OK', SQLSTATE;
    END;
  END IF;

  -- CASO 11 — ⭐ superadmin PURO escreve (a hierarquia mora dentro de has_role).
  PERFORM set_config('request.jwt.claims', jwt_super, true);
  SET LOCAL ROLE authenticated;
  UPDATE public.cargo_atribuicoes SET texto = 'Editada pelo superadmin' WHERE id = a1;
  RESET ROLE;
  SELECT count(*) INTO v_n FROM public.cargo_atribuicoes WHERE id = a1 AND texto = 'Editada pelo superadmin';
  RAISE NOTICE 'CASO 11 (superadmin puro edita) %', CASE WHEN v_n = 1 THEN 'OK' ELSE '🔴 FALHOU' END;

  -- ══ PARTE 2 — excluir cargo ══════════════════════════════════════════════════════
  INSERT INTO public.cargos (nome) VALUES ('BATERIA LIVRE') RETURNING id INTO v_livre;
  INSERT INTO public.cargo_apelidos (texto_origem, cargo_id) VALUES ('BATERIA TEXTO SUJO', v_livre);
  INSERT INTO public.cargo_atribuicoes (cargo_id, texto) VALUES (v_livre, 'vai junto'), (v_livre, 'vai junto também');

  -- CASO 12 — sem sessão.
  PERFORM set_config('request.jwt.claims', '{}', true);
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.excluir_cargo(v_livre);
    RESET ROLE; RAISE NOTICE 'CASO 12 🔴 FALHOU — excluiu sem sessão';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE; RESET ROLE;
    RAISE NOTICE 'CASO 12 (sem sessão) RECUSADO por %  %', v_estado, CASE WHEN v_estado = 'CA010' THEN 'OK' ELSE '🔴' END;
  END;

  -- CASO 13 — não-admin, mesmo com senha recente.
  IF v_comum IS NOT NULL THEN
    PERFORM set_config('request.jwt.claims', jwt_comum, true);
    SET LOCAL ROLE authenticated;
    BEGIN
      PERFORM public.excluir_cargo(v_livre);
      RESET ROLE; RAISE NOTICE 'CASO 13 🔴 FALHOU — não-admin excluiu';
    EXCEPTION WHEN OTHERS THEN
      GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE; RESET ROLE;
      RAISE NOTICE 'CASO 13 (não-admin) RECUSADO por %  %', v_estado, CASE WHEN v_estado = 'CA011' THEN 'OK' ELSE '🔴' END;
    END;
  END IF;

  -- CASO 14 — admin SEM senha recente (sessão aberta por link: método otp).
  PERFORM set_config('request.jwt.claims', jwt_admin_sem, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.excluir_cargo(v_livre);
    RESET ROLE; RAISE NOTICE 'CASO 14 🔴 FALHOU — excluiu sem senha';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE; RESET ROLE;
    RAISE NOTICE 'CASO 14 (sem senha) RECUSADO por %  %', v_estado, CASE WHEN v_estado = 'CA012' THEN 'OK' ELSE '🔴' END;
  END;

  -- CASO 15 — admin com senha de 10 minutos atrás.
  PERFORM set_config('request.jwt.claims', jwt_admin_velha, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.excluir_cargo(v_livre);
    RESET ROLE; RAISE NOTICE 'CASO 15 🔴 FALHOU — senha velha serviu';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE; RESET ROLE;
    RAISE NOTICE 'CASO 15 (senha de 10 min) RECUSADO por %  %', v_estado, CASE WHEN v_estado = 'CA012' THEN 'OK' ELSE '🔴' END;
  END;

  -- CASO 16 — 🔴 DELETE direto por PostgREST, mesmo de admin com senha: o caminho fechado.
  PERFORM set_config('request.jwt.claims', jwt_admin_senha, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    DELETE FROM public.cargos WHERE id = v_livre;
    RESET ROLE; RAISE NOTICE 'CASO 16 🔴 FALHOU — DELETE direto passou (a senha seria contornável)';
  EXCEPTION WHEN insufficient_privilege THEN
    RESET ROLE;
    RAISE NOTICE 'CASO 16 (DELETE direto em cargos) RECUSADO por % OK', SQLSTATE;
  END;

  -- CASO 17 — cargo associado a edital (edital_cargos), com senha: CA013, nomeando o edital.
  SELECT id INTO v_edital FROM public.editais WHERE eh_modelo IS NOT TRUE LIMIT 1;
  INSERT INTO public.cargos (nome) VALUES ('BATERIA EM EDITAL') RETURNING id INTO v_ed;
  INSERT INTO public.edital_cargos (edital_id, cargo_id) VALUES (v_edital, v_ed);
  PERFORM set_config('request.jwt.claims', jwt_admin_senha, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.excluir_cargo(v_ed);
    RESET ROLE; RAISE NOTICE 'CASO 17 🔴 FALHOU — excluiu cargo em edital';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE, v_msg = MESSAGE_TEXT; RESET ROLE;
    RAISE NOTICE 'CASO 17 (em edital) RECUSADO por %  %  — "%"', v_estado,
      CASE WHEN v_estado = 'CA013' AND v_msg LIKE '%' || (SELECT nome FROM public.editais WHERE id = v_edital) || '%' THEN 'OK' ELSE '🔴' END, v_msg;
  END;

  -- CASO 18 — cargo com inscrito (e em nenhum edital), com senha: CA014, com a contagem.
  INSERT INTO public.cargos (nome) VALUES ('BATERIA COM INSCRITO') RETURNING id INTO v_insc;
  INSERT INTO public.candidatos (edital_id, n_inscricao, nome, cargo_id) VALUES (v_edital, 'BATERIA-1', 'BATERIA PESSOA', v_insc);
  PERFORM set_config('request.jwt.claims', jwt_admin_senha, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.excluir_cargo(v_insc);
    RESET ROLE; RAISE NOTICE 'CASO 18 🔴 FALHOU — excluiu cargo com inscrito';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE, v_msg = MESSAGE_TEXT; RESET ROLE;
    RAISE NOTICE 'CASO 18 (com inscrito) RECUSADO por %  %  — "%"', v_estado,
      CASE WHEN v_estado = 'CA014' AND v_msg LIKE '%1 inscrito%' THEN 'OK' ELSE '🔴' END, v_msg;
  END;

  -- CASO 19 — ⭐ CONTROLE POSITIVO: admin com senha recente exclui o cargo livre, e apelido e
  -- atribuições vão junto (CASCADE).
  PERFORM set_config('request.jwt.claims', jwt_admin_senha, true);
  SET LOCAL ROLE authenticated;
  PERFORM public.excluir_cargo(v_livre);
  RESET ROLE;
  SELECT (SELECT count(*) FROM public.cargos WHERE id = v_livre)
       + (SELECT count(*) FROM public.cargo_apelidos WHERE cargo_id = v_livre)
       + (SELECT count(*) FROM public.cargo_atribuicoes WHERE cargo_id = v_livre) INTO v_n;
  RAISE NOTICE 'CASO 19 (exclui; apelido e atribuições juntos) %', CASE WHEN v_n = 0 THEN 'OK' ELSE '🔴 sobraram ' || v_n END;

  -- CASO 20 — ⭐ superadmin PURO com senha também exclui.
  PERFORM set_config('request.jwt.claims', jwt_super, true);
  SET LOCAL ROLE authenticated;
  PERFORM public.excluir_cargo(v_c2);
  RESET ROLE;
  SELECT count(*) INTO v_n FROM public.cargos WHERE id = v_c2;
  RAISE NOTICE 'CASO 20 (superadmin puro exclui) %', CASE WHEN v_n = 0 THEN 'OK' ELSE '🔴 FALHOU' END;

  -- CASO 21 — cargo inexistente.
  PERFORM set_config('request.jwt.claims', jwt_admin_senha, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.excluir_cargo(gen_random_uuid());
    RESET ROLE; RAISE NOTICE 'CASO 21 🔴 FALHOU — não reclamou de cargo inexistente';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE; RESET ROLE;
    RAISE NOTICE 'CASO 21 (inexistente) RECUSADO por %  %', v_estado, CASE WHEN v_estado = 'P0002' THEN 'OK' ELSE '🔴' END;
  END;

  -- ══ PARTE 3 — descrição sumária do cargo (migration 20261218154653, 2026-12-18) ══════
  -- O edital vai copiar a descrição na inclusão do cargo (etapa 3). Aqui só o cadastro.

  -- CASO 23 — ⭐ CONTROLE POSITIVO: admin grava a descrição.
  PERFORM set_config('request.jwt.claims', jwt_admin_senha, true);
  SET LOCAL ROLE authenticated;
  UPDATE public.cargos SET descricao_sumaria = 'Executa serviços de bateria.' WHERE id = v_c1;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RESET ROLE;
  RAISE NOTICE 'CASO 23 (admin grava a descrição) %', CASE WHEN v_n = 1 THEN 'OK' ELSE '🔴 linhas: ' || v_n END;

  -- CASO 24 — descrição só de espaços: recusada pela CHECK dela (e não por outra regra).
  BEGIN
    UPDATE public.cargos SET descricao_sumaria = '   ' WHERE id = v_c1;
    RAISE NOTICE 'CASO 24 🔴 FALHOU — descrição só de espaços entrou';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 24 (só espaços) RECUSADO por %  %', v_con,
      CASE WHEN v_con = 'chk_cargo_descricao_sumaria' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 25 — ⭐ CONTROLE POSITIVO: NULL é aceito ("apagar a descrição" é esvaziar o campo).
  PERFORM set_config('request.jwt.claims', jwt_admin_senha, true);
  SET LOCAL ROLE authenticated;
  UPDATE public.cargos SET descricao_sumaria = NULL WHERE id = v_c1;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RESET ROLE;
  RAISE NOTICE 'CASO 25 (NULL aceito) %', CASE WHEN v_n = 1 AND (SELECT descricao_sumaria FROM public.cargos WHERE id = v_c1) IS NULL THEN 'OK' ELSE '🔴' END;

  -- CASO 26 — ⭐ cargo COM INSCRITO aceita descrição: a CG001 só tranca o nome.
  PERFORM set_config('request.jwt.claims', jwt_admin_senha, true);
  SET LOCAL ROLE authenticated;
  UPDATE public.cargos SET descricao_sumaria = 'Descrição de cargo com inscrito.' WHERE id = v_insc;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RESET ROLE;
  RAISE NOTICE 'CASO 26 (cargo com inscrito aceita descrição) %', CASE WHEN v_n = 1 THEN 'OK' ELSE '🔴 linhas: ' || v_n END;

  -- CASO 26b — e o mesmo cargo continua recusando RENOMEAR (CG001): o caso 26 não afrouxou nada.
  BEGIN
    UPDATE public.cargos SET nome = 'BATERIA RENOMEADO' WHERE id = v_insc;
    RAISE NOTICE 'CASO 26b 🔴 FALHOU — renomeou cargo com inscrito';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE;
    RAISE NOTICE 'CASO 26b (renomear com inscrito) RECUSADO por %  %', v_estado, CASE WHEN v_estado = 'CG001' THEN 'OK' ELSE '🔴' END;
  END;

  -- CASO 27 — não-admin: o UPDATE não alcança a linha (RLS) e a descrição fica como estava.
  PERFORM set_config('request.jwt.claims', jwt_comum, true);
  SET LOCAL ROLE authenticated;
  UPDATE public.cargos SET descricao_sumaria = 'Intrusa.' WHERE id = v_insc;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RESET ROLE;
  RAISE NOTICE 'CASO 27 (não-admin não grava) %',
    CASE WHEN v_n = 0 AND (SELECT descricao_sumaria FROM public.cargos WHERE id = v_insc) = 'Descrição de cargo com inscrito.'
         THEN 'OK' ELSE '🔴 linhas: ' || v_n END;
END $$;

\echo '-- CASO 22 — anon: nem lê atribuições, nem executa as RPCs (esperado: 4 × permission denied)'
SAVEPOINT s;
SET LOCAL ROLE anon;
SELECT count(*) FROM public.cargo_atribuicoes;
ROLLBACK TO SAVEPOINT s;
SET LOCAL ROLE anon;
SELECT public.excluir_cargo(gen_random_uuid());
ROLLBACK TO SAVEPOINT s;
SET LOCAL ROLE anon;
SELECT public.reordenar_atribuicoes(gen_random_uuid(), ARRAY[]::uuid[]);
ROLLBACK TO SAVEPOINT s;
SET LOCAL ROLE anon;
SELECT public.acrescentar_atribuicao(gen_random_uuid(), 'x');
ROLLBACK TO SAVEPOINT s;

ROLLBACK;
