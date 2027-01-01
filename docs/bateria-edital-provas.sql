-- Bateria manual da PROVA OBJETIVA NOVA: áreas do edital, provas, cargos e áreas na prova,
-- e a regra geral do concurso.
-- Migration 20261218215319 (2026-12-18) — etapa 2 de 7 de "A Prova Objetiva nova".
-- Rodar contra o banco LOCAL (tudo em transação, termina em ROLLBACK):
--   sg docker -c 'docker exec -i supabase_db_dqslqfzqukcahogkieet psql -U postgres -d postgres' < docs/bateria-edital-provas.sql
--
-- As regras (decisões do usuário, ver editais/00-modulo.md "A Prova Objetiva nova"): um cargo
-- em UMA prova (A); cargo e área do MESMO edital da prova (FK composta); excluir a prova leva
-- só o que é dela (I); remover o cargo do Quadro I o tira da prova (H); área em uso não se
-- exclui, e a recusa nomeia as provas (J); a regra geral é uma por edital (B).
-- Cada recusa afirma QUEM barrou (constraint ou código); cada regra tem CONTROLE POSITIVO.
-- As restrições são exercitadas como `postgres` (a RLS não interfere em constraint nem
-- trigger); a permissão, na PARTE 7, com o papel `authenticated`. Fixtures 'BATERIA '.

BEGIN;

DO $$
DECLARE
  v_admin uuid; v_comum uuid; v_super uuid;
  v_edital uuid; v_outro uuid;
  c1 uuid; c2 uuid; c3 uuid; ec1 uuid; ec2 uuid; ec3 uuid;
  ar1 uuid; ar2 uuid; ar3 uuid; arx uuid;
  p1 uuid; p2 uuid; p3 uuid; px uuid;
  v_con text; v_estado text; v_msg text; v_n int; v_lista text;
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

  -- Dois editais novos (nenhum é o modelo), dois cargos no primeiro, um no segundo.
  INSERT INTO public.editais (nome) VALUES ('BATERIA provas A') RETURNING id INTO v_edital;
  INSERT INTO public.editais (nome) VALUES ('BATERIA provas B') RETURNING id INTO v_outro;
  INSERT INTO public.cargos (nome) VALUES ('BATERIA PROVA C1') RETURNING id INTO c1;
  INSERT INTO public.cargos (nome) VALUES ('BATERIA PROVA C2') RETURNING id INTO c2;
  INSERT INTO public.cargos (nome) VALUES ('BATERIA PROVA C3') RETURNING id INTO c3;
  INSERT INTO public.edital_cargos (edital_id, cargo_id) VALUES (v_edital, c1) RETURNING id INTO ec1;
  INSERT INTO public.edital_cargos (edital_id, cargo_id) VALUES (v_edital, c2) RETURNING id INTO ec2;
  INSERT INTO public.edital_cargos (edital_id, cargo_id) VALUES (v_outro, c3) RETURNING id INTO ec3;
  -- As RPCs de reordenar conferem admin por auth.uid(), que lê as claims.
  PERFORM set_config('request.jwt.claims', jwt_admin, true);

  -- ══ PARTE 1 — as áreas do edital ═══════════════════════════════════════════════

  -- CASO 1 — ⭐ acrescentar vai para o FIM, com o nome aparado.
  ar1 := public.acrescentar_area_prova_do_edital(v_edital, '  Língua Portuguesa ');
  ar2 := public.acrescentar_area_prova_do_edital(v_edital, 'Matemática');
  SELECT string_agg(nome || '=' || ordem, ' · ' ORDER BY ordem) INTO v_lista FROM public.edital_areas_prova WHERE edital_id = v_edital;
  RAISE NOTICE 'CASO 1 (áreas no fim, aparadas) %  %', v_lista,
    CASE WHEN v_lista = 'Língua Portuguesa=0 · Matemática=1' THEN 'OK' ELSE '🔴' END;

  -- CASO 1b — o mesmo nome com outra caixa e espaços: recusado pelo índice de nome.
  BEGIN
    PERFORM public.acrescentar_area_prova_do_edital(v_edital, 'língua portuguesa');
    RAISE NOTICE 'CASO 1b 🔴 FALHOU — nome repetido entrou';
  EXCEPTION WHEN unique_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 1b (nome repetido) RECUSADO por %  %', v_con, CASE WHEN v_con = 'edital_areas_prova_nome_key' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 1c — ⭐ CONTROLE: o mesmo nome em OUTRO edital entra (as áreas são por edital, E).
  arx := public.acrescentar_area_prova_do_edital(v_outro, 'Língua Portuguesa');
  RAISE NOTICE 'CASO 1c (mesmo nome em outro edital) ACEITO %', CASE WHEN arx IS NOT NULL THEN 'OK' ELSE '🔴' END;

  -- CASO 1d — nome em branco.
  BEGIN
    PERFORM public.acrescentar_area_prova_do_edital(v_edital, '   ');
    RAISE NOTICE 'CASO 1d 🔴 FALHOU — nome em branco entrou';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 1d (nome em branco) RECUSADO por %  %', v_con, CASE WHEN v_con = 'chk_edital_area_prova_nome' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- ══ PARTE 2 — as provas e o cargo na prova ═════════════════════════════════════

  -- CASO 2 — ⭐ acrescentar prova vai para o fim.
  p1 := public.acrescentar_prova_do_edital(v_edital);
  p2 := public.acrescentar_prova_do_edital(v_edital);
  p3 := public.acrescentar_prova_do_edital(v_edital);
  px := public.acrescentar_prova_do_edital(v_outro);
  SELECT string_agg(ordem::text, ',' ORDER BY ordem) INTO v_lista FROM public.edital_provas WHERE edital_id = v_edital;
  RAISE NOTICE 'CASO 2 (provas no fim) %  %', v_lista, CASE WHEN v_lista = '0,1,2' THEN 'OK' ELSE '🔴' END;

  -- CASO 3 — ⭐ CONTROLE de A: DOIS cargos na mesma prova entram.
  INSERT INTO public.edital_prova_cargos (edital_id, prova_id, edital_cargo_id) VALUES (v_edital, p1, ec1);
  INSERT INTO public.edital_prova_cargos (edital_id, prova_id, edital_cargo_id) VALUES (v_edital, p1, ec2);
  SELECT count(*) INTO v_n FROM public.edital_prova_cargos WHERE prova_id = p1;
  RAISE NOTICE 'CASO 3 (dois cargos na mesma prova) %  %', v_n, CASE WHEN v_n = 2 THEN 'OK' ELSE '🔴' END;

  -- CASO 3b — A: o mesmo cargo em OUTRA prova.
  BEGIN
    INSERT INTO public.edital_prova_cargos (edital_id, prova_id, edital_cargo_id) VALUES (v_edital, p2, ec1);
    RAISE NOTICE 'CASO 3b 🔴 FALHOU — cargo entrou em duas provas';
  EXCEPTION WHEN unique_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 3b (cargo em duas provas) RECUSADO por %  %', v_con, CASE WHEN v_con = 'edital_prova_cargos_cargo_key' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 4 — cargo de OUTRO edital na prova (declarando o edital da prova).
  BEGIN
    INSERT INTO public.edital_prova_cargos (edital_id, prova_id, edital_cargo_id) VALUES (v_edital, p2, ec3);
    RAISE NOTICE 'CASO 4 🔴 FALHOU — cargo de outro edital entrou';
  EXCEPTION WHEN foreign_key_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 4 (cargo de outro edital) RECUSADO por %  %', v_con, CASE WHEN v_con = 'edital_prova_cargos_cargo_fkey' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 4b — o mesmo, declarando o edital do CARGO: aí é a prova que não bate.
  BEGIN
    INSERT INTO public.edital_prova_cargos (edital_id, prova_id, edital_cargo_id) VALUES (v_outro, p2, ec3);
    RAISE NOTICE 'CASO 4b 🔴 FALHOU — prova de outro edital aceitou o cargo';
  EXCEPTION WHEN foreign_key_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 4b (prova de outro edital) RECUSADO por %  %', v_con, CASE WHEN v_con = 'edital_prova_cargos_prova_fkey' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 4c — ⭐ CONTROLE: o cargo do outro edital entra na prova DO SEU edital.
  INSERT INTO public.edital_prova_cargos (edital_id, prova_id, edital_cargo_id) VALUES (v_outro, px, ec3);
  RAISE NOTICE 'CASO 4c (cargo na prova do próprio edital) ACEITO OK';

  -- ══ PARTE 3 — a área na prova ═══════════════════════════════════════════════════

  -- CASO 5 — ⭐ CONTROLE: a mesma área em DUAS provas, e área sem número ainda (NULL).
  INSERT INTO public.edital_prova_areas (edital_id, prova_id, area_id, quantidade_questoes) VALUES (v_edital, p1, ar1, 10);
  INSERT INTO public.edital_prova_areas (edital_id, prova_id, area_id, quantidade_questoes) VALUES (v_edital, p3, ar1, 15);
  INSERT INTO public.edital_prova_areas (edital_id, prova_id, area_id) VALUES (v_edital, p1, ar2);
  SELECT count(*) INTO v_n FROM public.edital_prova_areas WHERE edital_id = v_edital;
  RAISE NOTICE 'CASO 5 (mesma área em 2 provas; questões a definir) %  %', v_n, CASE WHEN v_n = 3 THEN 'OK' ELSE '🔴' END;

  -- CASO 5b — zero questões.
  BEGIN
    UPDATE public.edital_prova_areas SET quantidade_questoes = 0 WHERE prova_id = p1 AND area_id = ar2;
    RAISE NOTICE 'CASO 5b 🔴 FALHOU — zero questões entrou';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 5b (zero questões) RECUSADO por %  %', v_con, CASE WHEN v_con = 'chk_edital_prova_area_questoes' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 5c — a mesma área duas vezes na mesma prova.
  BEGIN
    INSERT INTO public.edital_prova_areas (edital_id, prova_id, area_id, quantidade_questoes) VALUES (v_edital, p1, ar1, 5);
    RAISE NOTICE 'CASO 5c 🔴 FALHOU — área repetida na prova';
  EXCEPTION WHEN unique_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 5c (área repetida na prova) RECUSADO por %  %', v_con, CASE WHEN v_con = 'edital_prova_areas_prova_area_key' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 5d — área de OUTRO edital na prova.
  BEGIN
    INSERT INTO public.edital_prova_areas (edital_id, prova_id, area_id, quantidade_questoes) VALUES (v_edital, p2, arx, 5);
    RAISE NOTICE 'CASO 5d 🔴 FALHOU — área de outro edital entrou';
  EXCEPTION WHEN foreign_key_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 5d (área de outro edital) RECUSADO por %  %', v_con, CASE WHEN v_con = 'edital_prova_areas_area_fkey' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 6 — J: excluir área em uso é recusado, NOMEANDO as provas pela posição.
  BEGIN
    DELETE FROM public.edital_areas_prova WHERE id = ar1;
    RAISE NOTICE 'CASO 6 🔴 FALHOU — área em uso foi excluída';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE, v_msg = MESSAGE_TEXT;
    RAISE NOTICE 'CASO 6 (área em uso) RECUSADO por % — "%"  %', v_estado, v_msg,
      CASE WHEN v_estado = 'PO003' AND v_msg LIKE '%está nas Provas 1 e 3.%' THEN 'OK' ELSE '🔴' END;
  END;

  -- CASO 6a — no singular, quando a área está numa prova só.
  BEGIN
    DELETE FROM public.edital_areas_prova WHERE id = ar2;
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_msg = MESSAGE_TEXT;
    RAISE NOTICE 'CASO 6a (área numa prova só) "%"  %', v_msg, CASE WHEN v_msg LIKE '%está na Prova 1.%' THEN 'OK' ELSE '🔴' END;
  END;

  -- CASO 6b — ⭐ CONTROLE: área sem uso se exclui.
  ar3 := public.acrescentar_area_prova_do_edital(v_edital, 'Sem uso');
  DELETE FROM public.edital_areas_prova WHERE id = ar3;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RAISE NOTICE 'CASO 6b (área sem uso excluída) %', CASE WHEN v_n = 1 THEN 'OK' ELSE '🔴' END;

  -- ══ PARTE 4 — reordenar (o número da prova é a posição) ════════════════════════

  -- CASO 7 — ⭐ reordenar as provas: a Prova 3 vira a 1ª, e a área em uso agora está na
  -- "Prova 1, Prova 2" — o número se recalcula, não se grava.
  PERFORM public.reordenar_do_edital('edital_provas', v_edital, ARRAY[p3, p1, p2]);
  SELECT string_agg(CASE id WHEN p1 THEN 'p1' WHEN p2 THEN 'p2' ELSE 'p3' END, ',' ORDER BY ordem) INTO v_lista
    FROM public.edital_provas WHERE edital_id = v_edital;
  BEGIN
    DELETE FROM public.edital_areas_prova WHERE id = ar1;
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_msg = MESSAGE_TEXT;
  END;
  RAISE NOTICE 'CASO 7 (reordenar provas) % · "%"  %', v_lista, v_msg,
    CASE WHEN v_lista = 'p3,p1,p2' AND v_msg LIKE '%está nas Provas 1 e 2.%' THEN 'OK' ELSE '🔴' END;

  -- CASO 7b — prova de OUTRO edital na lista (intruso).
  BEGIN
    PERFORM public.reordenar_do_edital('edital_provas', v_edital, ARRAY[p3, p1, px]);
    RAISE NOTICE 'CASO 7b 🔴 FALHOU — aceitou intruso';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE;
    RAISE NOTICE 'CASO 7b (intruso) RECUSADO por %  %', v_estado, CASE WHEN v_estado = 'PO004' THEN 'OK' ELSE '🔴' END;
  END;

  -- CASO 7c — id repetido.
  BEGIN
    PERFORM public.reordenar_do_edital('edital_provas', v_edital, ARRAY[p3, p1, p1, p2]);
    RAISE NOTICE 'CASO 7c 🔴 FALHOU — aceitou repetido';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE;
    RAISE NOTICE 'CASO 7c (repetido) RECUSADO por %  %', v_estado, CASE WHEN v_estado = 'PO004' THEN 'OK' ELSE '🔴' END;
  END;

  -- CASO 7d — lista incompleta (alguém acrescentou outra prova enquanto se ordenava).
  BEGIN
    PERFORM public.reordenar_do_edital('edital_provas', v_edital, ARRAY[p3, p1]);
    RAISE NOTICE 'CASO 7d 🔴 FALHOU — aceitou lista incompleta';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE;
    RAISE NOTICE 'CASO 7d (incompleta) RECUSADO por %  %', v_estado, CASE WHEN v_estado = 'PO005' THEN 'OK' ELSE '🔴' END;
  END;

  -- CASO 7e — ⭐ reordenar as ÁREAS (as colunas do quadro).
  PERFORM public.reordenar_do_edital('edital_areas_prova', v_edital, ARRAY[ar2, ar1]);
  SELECT string_agg(nome, ' · ' ORDER BY ordem) INTO v_lista FROM public.edital_areas_prova WHERE edital_id = v_edital;
  RAISE NOTICE 'CASO 7e (reordenar áreas) %  %', v_lista, CASE WHEN v_lista = 'Matemática · Língua Portuguesa' THEN 'OK' ELSE '🔴' END;

  -- CASO 7f — tabela fora do domínio fechado.
  BEGIN
    PERFORM public.reordenar_do_edital('editais', v_edital, ARRAY[p1]);
    RAISE NOTICE 'CASO 7f 🔴 FALHOU — aceitou tabela qualquer';
  EXCEPTION WHEN invalid_parameter_value THEN
    RAISE NOTICE 'CASO 7f (tabela fora do domínio) RECUSADO OK';
  END;

  -- ══ PARTE 5 — exclusões (H e I) e troca de edital ═══════════════════════════════

  -- CASO 8 — 🔴 I: excluir a prova leva SÓ o que é dela; os cargos do edital e a área ficam.
  DELETE FROM public.edital_provas WHERE id = p1;
  RAISE NOTICE 'CASO 8 (excluir prova) vínculos de cargo % · de área % · cargos no edital % · áreas %  %',
    (SELECT count(*) FROM public.edital_prova_cargos WHERE prova_id = p1),
    (SELECT count(*) FROM public.edital_prova_areas WHERE prova_id = p1),
    (SELECT count(*) FROM public.edital_cargos WHERE id IN (ec1, ec2)),
    (SELECT count(*) FROM public.edital_areas_prova WHERE id IN (ar1, ar2)),
    CASE WHEN NOT EXISTS (SELECT 1 FROM public.edital_prova_cargos WHERE prova_id = p1)
          AND NOT EXISTS (SELECT 1 FROM public.edital_prova_areas WHERE prova_id = p1)
          AND (SELECT count(*) FROM public.edital_cargos WHERE id IN (ec1, ec2)) = 2
          AND (SELECT count(*) FROM public.edital_areas_prova WHERE id IN (ar1, ar2)) = 2
         THEN 'OK' ELSE '🔴' END;

  -- CASO 8b — ⭐ CONTROLE: o cargo que estava na prova excluída pode entrar em outra.
  INSERT INTO public.edital_prova_cargos (edital_id, prova_id, edital_cargo_id) VALUES (v_edital, p2, ec1);
  RAISE NOTICE 'CASO 8b (cargo liberado entra em outra prova) ACEITO OK';

  -- CASO 9 — H: remover o cargo do Quadro I o tira da prova; a prova fica.
  DELETE FROM public.edital_cargos WHERE id = ec1;
  RAISE NOTICE 'CASO 9 (remover cargo do Quadro I) vínculo % · prova %  %',
    (SELECT count(*) FROM public.edital_prova_cargos WHERE edital_cargo_id = ec1),
    (SELECT count(*) FROM public.edital_provas WHERE id = p2),
    CASE WHEN NOT EXISTS (SELECT 1 FROM public.edital_prova_cargos WHERE edital_cargo_id = ec1)
          AND EXISTS (SELECT 1 FROM public.edital_provas WHERE id = p2) THEN 'OK' ELSE '🔴' END;

  -- CASO 9b — 🔴 trocar o edital de uma prova com vínculo: a FK composta recusa (um trigger
  -- só nas tabelas de vínculo não veria este caminho).
  INSERT INTO public.edital_prova_cargos (edital_id, prova_id, edital_cargo_id) VALUES (v_edital, p2, ec2);
  BEGIN
    UPDATE public.edital_provas SET edital_id = v_outro WHERE id = p2;
    RAISE NOTICE 'CASO 9b 🔴 FALHOU — prova com vínculo mudou de edital';
  EXCEPTION WHEN foreign_key_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 9b (prova com vínculo muda de edital) RECUSADO por %  %', v_con,
      CASE WHEN v_con = 'edital_prova_cargos_prova_fkey' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- ══ PARTE 6 — a regra geral (B) ═════════════════════════════════════════════════

  -- CASO 10 — ⭐ CONTROLE: tempos IGUAIS à duração e corte 100 entram.
  INSERT INTO public.edital_regra_prova_objetiva
    (edital_id, duracao_minutos, tempo_minimo_permanencia_minutos, tempo_minimo_levar_caderno_minutos, nota_corte_percentual, permite_zerar_area)
    VALUES (v_edital, 180, 180, 180, 100, false);
  RAISE NOTICE 'CASO 10 (tempos = duração, corte 100) ACEITO OK';

  -- CASO 10b — permanência maior que a duração.
  BEGIN
    UPDATE public.edital_regra_prova_objetiva SET tempo_minimo_permanencia_minutos = 181 WHERE edital_id = v_edital;
    RAISE NOTICE 'CASO 10b 🔴 FALHOU — permanência > duração entrou';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 10b (permanência > duração) RECUSADO por %  %', v_con,
      CASE WHEN v_con = 'chk_regra_prova_permanencia_dentro_da_duracao' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 10c — corte zero.
  BEGIN
    UPDATE public.edital_regra_prova_objetiva SET nota_corte_percentual = 0 WHERE edital_id = v_edital;
    RAISE NOTICE 'CASO 10c 🔴 FALHOU — corte zero entrou';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 10c (corte zero) RECUSADO por %  %', v_con, CASE WHEN v_con = 'chk_regra_prova_corte' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 10d — uma regra só por edital.
  BEGIN
    INSERT INTO public.edital_regra_prova_objetiva (edital_id) VALUES (v_edital);
    RAISE NOTICE 'CASO 10d 🔴 FALHOU — segunda regra no mesmo edital';
  EXCEPTION WHEN unique_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 10d (segunda regra) RECUSADO por %  %', v_con, CASE WHEN v_con = 'edital_regra_prova_objetiva_pkey' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 10e — ⭐ CONTROLE: a regra pode nascer toda nula (preenche-se aos poucos).
  INSERT INTO public.edital_regra_prova_objetiva (edital_id) VALUES (v_outro);
  RAISE NOTICE 'CASO 10e (regra toda nula) ACEITA OK';

  -- ══ PARTE 7 — permissão ═════════════════════════════════════════════════════════

  -- CASO 11 — ⭐ admin pelo papel authenticated: cria prova e área, grava questões.
  SET LOCAL ROLE authenticated;
  p1 := public.acrescentar_prova_do_edital(v_edital);
  ar3 := public.acrescentar_area_prova_do_edital(v_edital, 'Específica');
  INSERT INTO public.edital_prova_areas (edital_id, prova_id, area_id, quantidade_questoes) VALUES (v_edital, p1, ar3, 25);
  SELECT created_by::text INTO v_lista FROM public.edital_provas WHERE id = p1;
  RESET ROLE;
  RAISE NOTICE 'CASO 11 (admin escreve; created_by = quem criou) %', CASE WHEN v_lista = v_admin::text THEN 'OK' ELSE '🔴 ' || coalesce(v_lista, 'nulo') END;

  -- CASO 11b — superadmin PURO também escreve (a hierarquia mora no has_role).
  PERFORM set_config('request.jwt.claims', jwt_super, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.acrescentar_prova_do_edital(v_edital);
    PERFORM public.reordenar_do_edital('edital_areas_prova', v_edital, ARRAY[ar3, ar1, ar2]);
    RESET ROLE; RAISE NOTICE 'CASO 11b (superadmin puro escreve e reordena) OK';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE; RESET ROLE;
    RAISE NOTICE 'CASO 11b 🔴 FALHOU — superadmin barrado: %', v_estado;
  END;

  -- CASO 12 — sem gestão: não lê nem escreve nada. Desde 2027-01-01 (20270101132229) ler exige gestão: 0 linhas.
  PERFORM set_config('request.jwt.claims', jwt_comum, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO v_n FROM public.edital_provas WHERE edital_id = v_edital;
  UPDATE public.edital_prova_areas SET quantidade_questoes = 99 WHERE prova_id = p1;
  GET DIAGNOSTICS v_con = ROW_COUNT;
  RESET ROLE;
  RAISE NOTICE 'CASO 12a (sem gestão lê % provas, esperado 0; UPDATE sem efeito: % linha)  %', v_n, v_con,
    CASE WHEN v_n = 0 AND v_con = '0' THEN 'OK' ELSE '🔴' END;
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.acrescentar_prova_do_edital(v_edital);
    RESET ROLE; RAISE NOTICE 'CASO 12b 🔴 FALHOU — não-admin criou prova';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE; RESET ROLE;
    RAISE NOTICE 'CASO 12b (não-admin cria prova) RECUSADO por %  %', v_estado, CASE WHEN v_estado = '42501' THEN 'OK' ELSE '🔴' END;
  END;
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.reordenar_do_edital('edital_provas', v_edital,
      ARRAY(SELECT id FROM public.edital_provas WHERE edital_id = v_edital ORDER BY ordem DESC));
    RESET ROLE; RAISE NOTICE 'CASO 12c 🔴 FALHOU — não-admin reordenou';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE; RESET ROLE;
    RAISE NOTICE 'CASO 12c (não-admin reordena) RECUSADO por %  %', v_estado, CASE WHEN v_estado = '42501' THEN 'OK' ELSE '🔴' END;
  END;
  SET LOCAL ROLE authenticated;
  BEGIN
    INSERT INTO public.edital_regra_prova_objetiva (edital_id) VALUES ((SELECT id FROM public.editais WHERE nome = 'BATERIA provas A'))
      ON CONFLICT (edital_id) DO UPDATE SET duracao_minutos = 1;
    RESET ROLE; RAISE NOTICE 'CASO 12d 🔴 FALHOU — não-admin gravou a regra geral';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE; RESET ROLE;
    RAISE NOTICE 'CASO 12d (não-admin grava a regra geral) RECUSADO por %  %', v_estado, CASE WHEN v_estado = '42501' THEN 'OK' ELSE '🔴' END;
  END;
END $$;

\echo '-- CASO 13 — anon: nem lê, nem executa as RPCs (esperado: 3 × permission denied)'
SAVEPOINT s;
SET LOCAL ROLE anon;
SELECT count(*) FROM public.edital_provas;
ROLLBACK TO SAVEPOINT s;
SET LOCAL ROLE anon;
SELECT public.acrescentar_prova_do_edital(gen_random_uuid());
ROLLBACK TO SAVEPOINT s;
SET LOCAL ROLE anon;
SELECT public.reordenar_do_edital('edital_provas', gen_random_uuid(), ARRAY[]::uuid[]);
ROLLBACK TO SAVEPOINT s;

ROLLBACK;
