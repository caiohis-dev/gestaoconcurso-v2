-- ─────────────────────────────────────────────────────────────────────────────────────
-- Bateria — Editais v3, fatia 10: conteúdo programático
-- migrations 20260917115000_editais_conteudo_programatico e 🔵 20261218232939 (a ementa aponta
-- para a ÁREA de prova; etapa 6 da Prova Objetiva nova)
-- ─────────────────────────────────────────────────────────────────────────────────────
--
-- 🔵 Até 2026-12-18 a ementa guardava `nome_disciplina` (texto), e o CASO 5 provava que o banco
-- ACEITAVA o "LESGISLAÇÃO DO SUS" do Edital 003 — o cruzamento por nome era regra de linter.
-- Desde a etapa 6 a ementa aponta para `edital_areas_prova` por FK COMPOSTA `(area_id,
-- edital_id)`, e o CASO 5 virou o oposto: área de outro edital é RECUSADA pelo banco.
-- A cobertura (área da prova sem ementa, ementa fora da prova) segue no linter —
-- `src/lib/edital-conteudo.ts` —, porque cruza com as provas e não cabe em CHECK.
--
-- Rodar:  docker exec -i <supabase_db> psql -U postgres -d postgres < docs/bateria-edital-conteudo.sql

\set ON_ERROR_STOP off
BEGIN;

SELECT 'CASO 0' AS caso, c.relname, count(p.polname) AS policies, c.relrowsecurity AS rls,
       has_table_privilege('anon', c.oid, 'SELECT') AS anon_le,
       CASE WHEN count(p.polname)=4 AND c.relrowsecurity AND NOT has_table_privilege('anon', c.oid,'SELECT')
            THEN 'OK' ELSE '🔴 FALHOU' END AS veredito
FROM pg_class c LEFT JOIN pg_policy p ON p.polrelid = c.oid
WHERE c.relname = 'conteudo_programatico'
GROUP BY c.relname, c.relrowsecurity, c.oid;

DO $$
DECLARE
  v_ed uuid; v_outro uuid; v_c_enf uuid; v_c_tec uuid; v_con text; v_admin uuid; v_comum uuid; v_n int;
  v_lp uuid; v_sus uuid; v_esp uuid; v_mat uuid; v_lp_outro uuid;
BEGIN
  SELECT user_id INTO v_admin FROM public.user_roles WHERE role='admin'::app_role LIMIT 1;
  SELECT u.id INTO v_comum FROM auth.users u
   WHERE NOT EXISTS (SELECT 1 FROM public.user_roles r
                      WHERE r.user_id=u.id AND r.role IN ('admin'::app_role,'superadmin'::app_role))
   LIMIT 1;

  INSERT INTO public.editais (nome) VALUES ('ZZZ bateria conteudo ' || gen_random_uuid())
    RETURNING id INTO v_ed;
  INSERT INTO public.editais (nome) VALUES ('ZZZ bateria conteudo outro ' || gen_random_uuid())
    RETURNING id INTO v_outro;
  INSERT INTO public.cargos (nome) VALUES ('BATERIA CONT ENFERMEIRO') RETURNING id INTO v_c_enf;
  INSERT INTO public.cargos (nome) VALUES ('BATERIA CONT TECNICO ENF') RETURNING id INTO v_c_tec;
  INSERT INTO public.edital_areas_prova (edital_id, nome) VALUES (v_ed, 'Língua Portuguesa') RETURNING id INTO v_lp;
  INSERT INTO public.edital_areas_prova (edital_id, nome) VALUES (v_ed, 'Legislação do SUS') RETURNING id INTO v_sus;
  INSERT INTO public.edital_areas_prova (edital_id, nome) VALUES (v_ed, 'Conhecimentos Específicos') RETURNING id INTO v_esp;
  INSERT INTO public.edital_areas_prova (edital_id, nome) VALUES (v_ed, 'Matemática') RETURNING id INTO v_mat;
  INSERT INTO public.edital_areas_prova (edital_id, nome) VALUES (v_outro, 'Língua Portuguesa') RETURNING id INTO v_lp_outro;

  -- ══ ⭐ CONTROLE POSITIVO: o Anexo I do Edital 003 ══════════════════════════════════
  -- 🔴 6 blocos publicados viram 4 LINHAS: Português e SUS são IDÊNTICOS byte a byte entre os
  -- dois cargos, então são "comuns a todos". Só os Conhecimentos Específicos diferem — e a
  -- MESMA área tem duas ementas, uma por cargo (o achado da etapa 1 da Prova Objetiva nova).
  INSERT INTO public.conteudo_programatico
    (edital_id, cargo_id, aplica_a_todos_os_cargos, area_id, texto_ementa) VALUES
    (v_ed, NULL, true, v_lp, 'Compreensão e interpretação de textos. Tipologia e gêneros textuais.'),
    (v_ed, NULL, true, v_sus, 'Lei nº 8.080/1990 – princípios, diretrizes, organização e gestão do SUS.'),
    (v_ed, v_c_enf, false, v_esp, 'Ementa do Enfermeiro.'),
    (v_ed, v_c_tec, false, v_esp, 'Ementa do Técnico em Enfermagem.');
  SELECT count(*) INTO v_n FROM public.conteudo_programatico WHERE edital_id = v_ed;
  RAISE NOTICE 'CASO 1 (Anexo I do 003: 2 comuns + 2 específicas da mesma área) n=%  %', v_n,
    CASE WHEN v_n = 4 THEN 'OK' ELSE '🔴 FALHOU' END;

  -- ══ OS DOIS ÍNDICES PARCIAIS ══════════════════════════════════════════════════════
  -- CASO 2 — 🔴 A ÁREA COMUM REPETIDA. É o caso que um `UNIQUE` comum deixaria passar: em
  -- Postgres nulos são DISTINTOS, então `UNIQUE (edital_id, cargo_id, area_id)` aceitaria duas
  -- comuns da mesma área com `cargo_id` nulo. Daí o índice PARCIAL.
  BEGIN
    INSERT INTO public.conteudo_programatico (edital_id, aplica_a_todos_os_cargos, area_id, texto_ementa)
    VALUES (v_ed, true, v_lp, 'Ementa duplicada.');
    RAISE NOTICE 'CASO 2 🔴 FALHOU — duas ementas comuns da mesma área entraram';
  EXCEPTION WHEN unique_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 2 (área comum repetida) RECUSADA por %  %', v_con,
      CASE WHEN v_con='conteudo_programatico_comum_key' THEN 'OK — e foi o índice PARCIAL'
           ELSE '🔴 outra regra' END;
  END;

  -- CASO 2b — a mesma área repetida NO MESMO cargo.
  BEGIN
    INSERT INTO public.conteudo_programatico (edital_id, cargo_id, aplica_a_todos_os_cargos, area_id, texto_ementa)
    VALUES (v_ed, v_c_enf, false, v_esp, 'Outra ementa.');
    RAISE NOTICE 'CASO 2b 🔴 FALHOU — área repetida no mesmo cargo entrou';
  EXCEPTION WHEN unique_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 2b (repetida no mesmo cargo) RECUSADA por %  %', v_con,
      CASE WHEN v_con='conteudo_programatico_por_cargo_key' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 2c — ⭐ CONTROLE POSITIVO: a MESMA área em OUTRO cargo é o normal (provado no CASO 1).
  RAISE NOTICE 'CASO 2c (mesma área, outro cargo) OK — provado no CASO 1';

  -- CASO 2d — ⭐ CONTROLE: comum e por-cargo da MESMA área convivem. O Edital 002 tem
  -- "LÍNGUA PORTUGUESA (comum a todos)" e também "DOCENTE I – LÍNGUA PORTUGUESA".
  INSERT INTO public.conteudo_programatico (edital_id, cargo_id, aplica_a_todos_os_cargos, area_id, texto_ementa)
  VALUES (v_ed, v_c_enf, false, v_lp, 'Específica do Enfermeiro.');
  RAISE NOTICE 'CASO 2d (comum + específica da mesma área) OK — o 002 faz isso';

  -- ══ O ESCOPO ══════════════════════════════════════════════════════════════════════
  -- CASO 3 — "vale para todos" e "esqueci de escolher" não podem ser o mesmo estado.
  BEGIN
    INSERT INTO public.conteudo_programatico (edital_id, area_id, texto_ementa)
    VALUES (v_ed, v_mat, 'Ementa.');
    RAISE NOTICE 'CASO 3 🔴 FALHOU — entrou sem escopo declarado';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 3 (sem escopo) RECUSADO por %  %', v_con,
      CASE WHEN v_con='chk_conteudo_escopo' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 3b — cargo específico marcado como "todos".
  BEGIN
    INSERT INTO public.conteudo_programatico (edital_id, cargo_id, aplica_a_todos_os_cargos, area_id, texto_ementa)
    VALUES (v_ed, v_c_tec, true, v_mat, 'Ementa.');
    RAISE NOTICE 'CASO 3b 🔴 FALHOU — cargo E todos ao mesmo tempo';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 3b (cargo E todos) RECUSADO por %  %', v_con,
      CASE WHEN v_con='chk_conteudo_escopo' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- ══ EMENTA VAZIA E ÁREA AUSENTE ═══════════════════════════════════════════════════
  -- CASO 4 — 🔴 EMENTA VAZIA É RECUSADA: uma área no anexo sem ementa é uma seção com título
  -- e nada embaixo, e o candidato não tem o que estudar.
  BEGIN
    INSERT INTO public.conteudo_programatico (edital_id, aplica_a_todos_os_cargos, area_id, texto_ementa)
    VALUES (v_ed, true, v_mat, '   ');
    RAISE NOTICE 'CASO 4 🔴 FALHOU — ementa em branco entrou';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 4 (ementa em branco) RECUSADA por %  %', v_con,
      CASE WHEN v_con='chk_conteudo_ementa' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 4b — ementa sem área. 🔵 Era "disciplina sem nome" (`chk_conteudo_disciplina`).
  BEGIN
    INSERT INTO public.conteudo_programatico (edital_id, aplica_a_todos_os_cargos, texto_ementa)
    VALUES (v_ed, true, 'Ementa.');
    RAISE NOTICE 'CASO 4b 🔴 FALHOU — ementa sem área entrou';
  EXCEPTION WHEN not_null_violation THEN
    GET STACKED DIAGNOSTICS v_con = COLUMN_NAME;
    RAISE NOTICE 'CASO 4b (ementa sem área) RECUSADA na coluna %  %', v_con,
      CASE WHEN v_con='area_id' THEN 'OK' ELSE '🔴 outra coluna' END;
  END;

  -- ══ 🔵 O DEFEITO PUBLICADO, AGORA BARRADO PELO BANCO ══════════════════════════════
  -- CASO 5 — a ementa de um edital apontando para a área de OUTRO edital. Com o nome digitado,
  -- o "LESGISLAÇÃO DO SUS" entrava sem reclamação (era este caso, com o veredito "ACEITO").
  -- Com a FK composta, o nome sai da área e a área tem de ser DESTE edital.
  BEGIN
    INSERT INTO public.conteudo_programatico (edital_id, aplica_a_todos_os_cargos, area_id, texto_ementa)
    VALUES (v_ed, true, v_lp_outro, 'Ementa.');
    RAISE NOTICE 'CASO 5 🔴 FALHOU — a ementa apontou para área de outro edital';
  EXCEPTION WHEN foreign_key_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 5 (área de outro edital) RECUSADA por %  %', v_con,
      CASE WHEN v_con='conteudo_programatico_area_fkey' THEN 'OK — a FK composta' ELSE '🔴 outra regra' END;
  END;

  -- CASO 5b — ⭐ CONTROLE POSITIVO: a mesma área do OUTRO edital, na ementa DELE, entra.
  INSERT INTO public.conteudo_programatico (edital_id, aplica_a_todos_os_cargos, area_id, texto_ementa)
  VALUES (v_outro, true, v_lp_outro, 'Ementa do outro edital.');
  RAISE NOTICE 'CASO 5b (área do próprio edital) OK';

  -- CASO 5c — 🔴 área com ementa NÃO se exclui (RESTRICT), e quem barra é a FK da ementa.
  -- ⚠️ `v_sus` não está em prova nenhuma: com ela numa prova, o gatilho PO003 falaria antes,
  -- e o caso passaria verde sem tocar nesta FK.
  BEGIN
    DELETE FROM public.edital_areas_prova WHERE id = v_sus;
    RAISE NOTICE 'CASO 5c 🔴 FALHOU — a área sumiu e levou (ou órfã deixou) a ementa';
  EXCEPTION WHEN foreign_key_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 5c (excluir área com ementa) RECUSADA por %  %', v_con,
      CASE WHEN v_con='conteudo_programatico_area_fkey' THEN 'OK — RESTRICT, e foi ESTA FK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 5d — ⭐ CONTROLE POSITIVO: área SEM ementa (nem prova) se exclui.
  DELETE FROM public.edital_areas_prova WHERE id = v_mat;
  SELECT count(*) INTO v_n FROM public.edital_areas_prova WHERE id = v_mat;
  RAISE NOTICE 'CASO 5d (excluir área sem uso) %', CASE WHEN v_n = 0 THEN 'OK' ELSE '🔴 FALHOU — não saiu' END;

  -- ══ RLS ═══════════════════════════════════════════════════════════════════════════
  -- CASO 6 — não-admin autenticado NÃO escreve.
  IF v_comum IS NULL THEN
    RAISE NOTICE 'CASO 6 NÃO EXERCITADO — não há usuário sem admin no banco';
  ELSE
    BEGIN
      PERFORM set_config('request.jwt.claims', json_build_object('sub', v_comum)::text, true);
      SET LOCAL ROLE authenticated;
      INSERT INTO public.conteudo_programatico (edital_id, cargo_id, aplica_a_todos_os_cargos, area_id, texto_ementa)
      VALUES (v_ed, v_c_tec, false, v_lp, 'x');
      RESET ROLE;
      RAISE NOTICE 'CASO 6 (não-admin insere) 🔴 FALHOU — a RLS deixou passar';
    EXCEPTION WHEN insufficient_privilege THEN
      RESET ROLE;
      RAISE NOTICE 'CASO 6 (não-admin insere) RECUSADO por % OK', SQLSTATE;
    END;
  END IF;

  -- CASO 7 — ⭐ CONTROLE POSITIVO: admin escreve.
  IF v_admin IS NULL THEN
    RAISE NOTICE 'CASO 7 NÃO EXERCITADO — não há admin no banco';
  ELSE
    BEGIN
      PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin)::text, true);
      SET LOCAL ROLE authenticated;
      INSERT INTO public.conteudo_programatico (edital_id, cargo_id, aplica_a_todos_os_cargos, area_id, texto_ementa)
      VALUES (v_ed, v_c_tec, false, v_lp, 'x');
      RESET ROLE;
      RAISE NOTICE 'CASO 7 (admin insere) OK';
    EXCEPTION WHEN insufficient_privilege THEN
      RESET ROLE;
      RAISE NOTICE 'CASO 7 (admin insere) 🔴 FALHOU — a policy travou o admin';
    END;
  END IF;

  -- ══ FK RESTRICT ═══════════════════════════════════════════════════════════════════
  -- CASO 8 — apagar edital com ementa é recusado, e a ementa não some.
  -- ⚠️ Desde a etapa 6 uma ementa exige uma ÁREA do mesmo edital, e a área também é RESTRICT
  -- para o edital — então DUAS FKs podem barrar, na ordem interna do Postgres. O caso aceita as
  -- duas e confere, pelo catálogo, que a da ementa é RESTRICT (nunca CASCADE).
  DECLARE v_limpo uuid; v_ar uuid; v_tipo "char";
  BEGIN
    INSERT INTO public.editais (nome) VALUES ('ZZZ bateria cont limpo ' || gen_random_uuid())
      RETURNING id INTO v_limpo;
    INSERT INTO public.edital_areas_prova (edital_id, nome) VALUES (v_limpo, 'Língua Portuguesa') RETURNING id INTO v_ar;
    INSERT INTO public.conteudo_programatico (edital_id, aplica_a_todos_os_cargos, area_id, texto_ementa)
    VALUES (v_limpo, true, v_ar, 'Ementa.');
    SELECT confdeltype INTO v_tipo FROM pg_constraint WHERE conname = 'conteudo_programatico_edital_id_fkey';
    BEGIN
      DELETE FROM public.editais WHERE id = v_limpo;
      RAISE NOTICE 'CASO 8 🔴 FALHOU — a ementa sumiu junto';
    EXCEPTION WHEN foreign_key_violation THEN
      GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
      RAISE NOTICE 'CASO 8 (apagar edital com ementa) RECUSADO por %, FK da ementa = %  %', v_con, v_tipo,
        CASE WHEN v_con IN ('conteudo_programatico_edital_id_fkey', 'edital_areas_prova_edital_id_fkey') AND v_tipo = 'r'
             THEN 'OK — RESTRICT' ELSE '🔴 outra regra, ou a FK da ementa não é RESTRICT' END;
    END;
  END;

  -- CASO 9 — cargo com ementa própria não se apaga.
  -- ⚠️ Cargo criado AQUI e fora de `edital_cargos`: com o Enfermeiro, quem barraria seria
  -- `edital_cargos_cargo_id_fkey`, e o caso passaria verde sem tocar na FK deste módulo.
  DECLARE v_c_solto uuid;
  BEGIN
    INSERT INTO public.cargos (nome) VALUES ('BATERIA CONT CARGO SOLTO') RETURNING id INTO v_c_solto;
    INSERT INTO public.conteudo_programatico (edital_id, cargo_id, aplica_a_todos_os_cargos, area_id, texto_ementa)
    VALUES (v_ed, v_c_solto, false, v_esp, 'Ementa.');
    BEGIN
      DELETE FROM public.cargos WHERE id = v_c_solto;
      RAISE NOTICE 'CASO 9 🔴 FALHOU — apagou o cargo com ementa';
    EXCEPTION WHEN foreign_key_violation THEN
      GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
      RAISE NOTICE 'CASO 9 (apagar cargo com ementa) RECUSADO por %  %', v_con,
        CASE WHEN v_con='conteudo_programatico_cargo_id_fkey' THEN 'OK — RESTRICT, e foi ESTA FK'
             ELSE '🔴 barrou outra FK: o caso não exercita o que diz' END;
    END;
  END;
END $$;

ROLLBACK;

SELECT 'CASO 10' AS caso,
       (SELECT count(*) FROM public.conteudo_programatico) AS linhas_apos_rollback,
       'esperado 0' AS veredito;
