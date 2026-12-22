-- Bateria manual de CÓDIGO, GRUPO E CARGA HORÁRIA DO CARGO — e a herança da carga pelo edital
-- Migrations 20261222225813 e 20261222234756 (código único), ambas de 2026-12-22.
-- Rodar contra o banco LOCAL (tudo em transação, termina em ROLLBACK):
--   sg docker -c 'docker exec -i supabase_db_dqslqfzqukcahogkieet psql -U postgres -d postgres' < docs/bateria-cargo-carga-horaria.sql
--
-- As regras:
--   Parte 1 (cadastro) — código e grupo são texto, nunca só espaços; a carga é TODA ou NADA,
--     com valor > 0, medida MINUTOS/HORAS/HORAS_AULA e período SEMANA/MES; tudo opcional;
--     a CG001 (só o nome tranca) não impede preencher em cargo com inscrito.
--   Parte 1b — dois cargos não têm o mesmo código (ignora caixa e espaços nas pontas; sem
--     código, quantos forem).
--   Parte 2 (edital) — incluir o cargo COPIA a carga (as 6 combinações viram a unidade do
--     edital), só se a linha chegar sem carga; a cópia é EDITÁVEL; o upsert do Quadro I não
--     é contaminado pelo cadastro; mudar o cadastro e "puxar do cadastro" não a alcançam.
--
-- Cada recusa afirma QUEM barrou (o nome da constraint), porque CHECK nova pode ofuscar
-- CHECK antiga (CLAUDE.md §8). Cada regra tem CONTROLE POSITIVO. Fixtures 'BATERIA '.
-- Saída esperada: toda linha termina em OK.

BEGIN;

DO $$
DECLARE
  v_admin uuid; v_comum uuid; v_edital uuid;
  v_cargo uuid; v_vazio uuid; v_inscrito uuid; v_ec uuid; v_n int;
  v_con text; v_estado text;
  ec record; c record;
  jwt_admin text; jwt_comum text;
  combo record;
BEGIN
  SELECT r.user_id INTO v_admin FROM public.user_roles r WHERE r.role = 'admin'::app_role LIMIT 1;
  SELECT u.id INTO v_comum FROM auth.users u
   WHERE NOT EXISTS (SELECT 1 FROM public.user_roles r
                      WHERE r.user_id = u.id AND r.role IN ('admin'::app_role, 'superadmin'::app_role))
   LIMIT 1;
  jwt_admin := json_build_object('sub', v_admin, 'role', 'authenticated')::text;
  jwt_comum := json_build_object('sub', v_comum, 'role', 'authenticated')::text;
  SELECT id INTO v_edital FROM public.editais WHERE eh_modelo IS NOT TRUE LIMIT 1;
  RAISE NOTICE 'pré-condições: admin % · comum % · edital %  %',
    v_admin IS NOT NULL, v_comum IS NOT NULL, v_edital IS NOT NULL,
    CASE WHEN v_admin IS NOT NULL AND v_comum IS NOT NULL AND v_edital IS NOT NULL THEN 'OK' ELSE '🔴 faltou fixture' END;

  -- ═══════════════════════ PARTE 1 — o cadastro ═══════════════════════

  -- CASO 1 — ⭐ CONTROLE POSITIVO: tudo preenchido, por admin via RLS.
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  INSERT INTO public.cargos (nome, codigo, grupo, carga_horaria_valor, carga_horaria_medida, carga_horaria_periodo)
    VALUES ('BATERIA CARGA', 'AG 1', 'G-2', 18, 'HORAS_AULA', 'SEMANA') RETURNING id INTO v_cargo;
  RESET ROLE;
  SELECT * INTO c FROM public.cargos WHERE id = v_cargo;
  RAISE NOTICE 'CASO 1 (tudo preenchido entra) % · % · % % %  %', c.codigo, c.grupo,
    c.carga_horaria_valor, c.carga_horaria_medida, c.carga_horaria_periodo,
    CASE WHEN (c.codigo, c.grupo, c.carga_horaria_valor, c.carga_horaria_medida, c.carga_horaria_periodo)
              = ('AG 1', 'G-2', 18::numeric, 'HORAS_AULA', 'SEMANA') THEN 'OK' ELSE '🔴' END;

  -- CASO 1b — ⭐ CONTROLE POSITIVO: tudo opcional.
  INSERT INTO public.cargos (nome) VALUES ('BATERIA SEM NADA') RETURNING id INTO v_vazio;
  RAISE NOTICE 'CASO 1b (nada preenchido entra)  %', CASE WHEN v_vazio IS NOT NULL THEN 'OK' ELSE '🔴' END;

  -- CASO 1c — minutos por mês, valor fracionário.
  BEGIN
    INSERT INTO public.cargos (nome, carga_horaria_valor, carga_horaria_medida, carga_horaria_periodo)
      VALUES ('BATERIA MINUTOS', 37.5, 'MINUTOS', 'MES');
    RAISE NOTICE 'CASO 1c (37,5 minutos por mês entra)  OK';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'CASO 1c 🔴 recusado: %', SQLERRM;
  END;

  -- CASOS 2 a 7 — cada recusa nomeia a SUA constraint. Os campos irmãos vão preenchidos e
  -- válidos, para a regra de "toda ou nada" não ofuscar as de domínio.
  FOR combo IN
    SELECT * FROM (VALUES
      ('2',  'código só espaços',          '   ',  'G',   30::numeric, 'HORAS',  'SEMANA', 'chk_cargo_codigo'),
      ('3',  'grupo só espaços',           'X1',   ' ',   30::numeric, 'HORAS',  'SEMANA', 'chk_cargo_grupo'),
      ('4',  'valor zero',                 'X1',   'G',   0::numeric,  'HORAS',  'SEMANA', 'chk_cargo_carga_horaria_valor'),
      ('4b', 'valor negativo',             'X1',   'G',   -5::numeric, 'HORAS',  'SEMANA', 'chk_cargo_carga_horaria_valor'),
      ('5',  'medida fora do domínio',     'X1',   'G',   30::numeric, 'DIAS',   'SEMANA', 'chk_cargo_carga_horaria_medida'),
      ('5b', 'medida em minúsculas',       'X1',   'G',   30::numeric, 'horas',  'SEMANA', 'chk_cargo_carga_horaria_medida'),
      ('6',  'período fora do domínio',    'X1',   'G',   30::numeric, 'HORAS',  'ANO',    'chk_cargo_carga_horaria_periodo'),
      ('7',  'valor sem medida e período', 'X1',   'G',   30::numeric, NULL,     NULL,     'chk_cargo_carga_horaria_completa'),
      ('7b', 'medida e período sem valor', 'X1',   'G',   NULL,        'HORAS',  'MES',    'chk_cargo_carga_horaria_completa'),
      ('7c', 'só o período',               'X1',   'G',   NULL,        NULL,     'MES',    'chk_cargo_carga_horaria_completa')
    ) AS t(caso, descricao, codigo, grupo, valor, medida, periodo, esperada)
  LOOP
    BEGIN
      INSERT INTO public.cargos (nome, codigo, grupo, carga_horaria_valor, carga_horaria_medida, carga_horaria_periodo)
        VALUES ('BATERIA RECUSA ' || combo.caso, combo.codigo, combo.grupo, combo.valor, combo.medida, combo.periodo);
      RAISE NOTICE 'CASO % (%) 🔴 FALHOU — aceito', combo.caso, combo.descricao;
    EXCEPTION WHEN check_violation THEN
      GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
      RAISE NOTICE 'CASO % (%) RECUSADO por %  %', combo.caso, combo.descricao, v_con,
        CASE WHEN v_con = combo.esperada THEN 'OK' ELSE '🔴 outra regra (esperada ' || combo.esperada || ')' END;
    END;
  END LOOP;

  -- CASO 8 — a CG001 só tranca o NOME: cargo com inscrito ganha código, grupo e carga.
  INSERT INTO public.cargos (nome) VALUES ('BATERIA COM INSCRITO') RETURNING id INTO v_inscrito;
  INSERT INTO public.candidatos (edital_id, n_inscricao, nome, cargo, cargo_id)
    VALUES (v_edital, '999801', 'INSCRITO DE TESTE', 'BATERIA COM INSCRITO', v_inscrito);
  BEGIN
    UPDATE public.cargos SET codigo = 'C9', grupo = 'G9',
           carga_horaria_valor = 40, carga_horaria_medida = 'HORAS', carga_horaria_periodo = 'SEMANA'
     WHERE id = v_inscrito;
    RAISE NOTICE 'CASO 8 (cargo com inscrito ganha código e carga)  OK';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE;
    RAISE NOTICE 'CASO 8 🔴 recusado por %: %', v_estado, SQLERRM;
  END;
  -- CASO 8b — controle: renomear o mesmo cargo continua recusado pela CG001.
  BEGIN
    UPDATE public.cargos SET nome = 'BATERIA RENOMEADO' WHERE id = v_inscrito;
    RAISE NOTICE 'CASO 8b 🔴 FALHOU — renomeou cargo com inscrito';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE;
    RAISE NOTICE 'CASO 8b (renomear cargo com inscrito) RECUSADO por %  %', v_estado,
      CASE WHEN v_estado = 'CG001' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 9 — RLS: não-admin não grava (0 linhas, sem erro — é assim que a RLS recusa UPDATE).
  PERFORM set_config('request.jwt.claims', jwt_comum, true);
  SET LOCAL ROLE authenticated;
  UPDATE public.cargos SET codigo = 'INVADIDO' WHERE id = v_cargo;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RESET ROLE;
  RAISE NOTICE 'CASO 9 (não-admin altera o código) % linha(s)  %', v_n, CASE WHEN v_n = 0 THEN 'OK' ELSE '🔴' END;

  -- ═══════════ PARTE 1b — dois cargos não têm o mesmo código (20261222234756) ═══════════
  -- O CASO 1 deixou 'AG 1' gravado. Cada recusa afirma o NOME do índice.

  -- CASO U1 — o mesmo código, exato.
  BEGIN
    INSERT INTO public.cargos (nome, codigo) VALUES ('BATERIA DUP 1', 'AG 1');
    RAISE NOTICE 'CASO U1 🔴 código repetido ENTROU';
  EXCEPTION WHEN unique_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO U1 (código repetido recusado por %)  %', v_con,
      CASE WHEN v_con = 'cargos_codigo_sem_caixa_key' THEN 'OK' ELSE '🔴' END;
  END;

  -- CASO U2 — o mesmo código com outra caixa e espaços nas pontas.
  BEGIN
    INSERT INTO public.cargos (nome, codigo) VALUES ('BATERIA DUP 2', '  ag 1 ');
    RAISE NOTICE 'CASO U2 🔴 "  ag 1 " ENTROU ao lado de "AG 1"';
  EXCEPTION WHEN unique_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO U2 (caixa/espaço não disfarçam, recusado por %)  %', v_con,
      CASE WHEN v_con = 'cargos_codigo_sem_caixa_key' THEN 'OK' ELSE '🔴' END;
  END;

  -- CASO U3 — ⭐ CONTROLE POSITIVO: só caixa e pontas se ignoram; o resto do texto conta
  -- ("AG1" ≠ "AG 1"; "002.175" ≠ "002175" — o usuário decidiu não padronizar o formato).
  BEGIN
    INSERT INTO public.cargos (nome, codigo) VALUES ('BATERIA COD A', 'AG1'),
                                                    ('BATERIA COD B', '002.175'),
                                                    ('BATERIA COD C', '002175');
    RAISE NOTICE 'CASO U3 (AG1, 002.175 e 002175 entram ao lado de AG 1)  OK';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'CASO U3 🔴 recusado: %', SQLERRM;
  END;

  -- CASO U4 — ⭐ CONTROLE POSITIVO: cargo SEM código não colide com outro sem código.
  BEGIN
    INSERT INTO public.cargos (nome) VALUES ('BATERIA SEM CODIGO 2'), ('BATERIA SEM CODIGO 3');
    SELECT count(*) INTO v_n FROM public.cargos WHERE codigo IS NULL AND nome LIKE 'BATERIA SEM%';
    RAISE NOTICE 'CASO U4 (3 cargos sem código convivem: %)  %', v_n, CASE WHEN v_n = 3 THEN 'OK' ELSE '🔴' END;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'CASO U4 🔴 recusado: %', SQLERRM;
  END;

  -- CASO U5 — EDITAR um cargo para o código de outro também é recusado.
  BEGIN
    UPDATE public.cargos SET codigo = 'ag 1' WHERE id = v_vazio;
    RAISE NOTICE 'CASO U5 🔴 a edição repetiu o código';
  EXCEPTION WHEN unique_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO U5 (edição para código de outro recusada por %)  %', v_con,
      CASE WHEN v_con = 'cargos_codigo_sem_caixa_key' THEN 'OK' ELSE '🔴' END;
  END;

  -- CASO U6 — ⭐ CONTROLE POSITIVO: salvar o cargo mantendo o PRÓPRIO código (o diálogo de
  -- edição manda o código de volta a cada salvar) não colide consigo mesmo.
  BEGIN
    UPDATE public.cargos SET codigo = 'AG 1', grupo = 'G-3' WHERE id = v_cargo;
    RAISE NOTICE 'CASO U6 (salvar com o próprio código passa)  OK';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'CASO U6 🔴 recusado: %', SQLERRM;
  END;

  -- ═══════════════════════ PARTE 2 — a herança pelo edital ═══════════════════════

  -- CASO 10 — ⭐ as 6 combinações viram a unidade do edital, na inclusão por admin via RLS.
  FOR combo IN
    SELECT * FROM (VALUES
      ('HORAS_AULA', 'SEMANA', 'HORAS_AULA_SEMANAIS'),
      ('HORAS_AULA', 'MES',    'HORAS_AULA_MENSAIS'),
      ('HORAS',      'SEMANA', 'HORAS_SEMANAIS'),
      ('HORAS',      'MES',    'HORAS_MENSAIS'),
      ('MINUTOS',    'SEMANA', 'MINUTOS_SEMANAIS'),
      ('MINUTOS',    'MES',    'MINUTOS_MENSAIS')
    ) AS t(medida, periodo, esperada)
  LOOP
    INSERT INTO public.cargos (nome, carga_horaria_valor, carga_horaria_medida, carga_horaria_periodo)
      VALUES ('BATERIA HERDA ' || combo.esperada, 12.5, combo.medida, combo.periodo) RETURNING id INTO c;
    PERFORM set_config('request.jwt.claims', jwt_admin, true);
    SET LOCAL ROLE authenticated;
    -- o gesto do Quadro I ao incluir: `salvar({ cargo_id })`, sem carga.
    INSERT INTO public.edital_cargos (edital_id, cargo_id) VALUES (v_edital, c.id) RETURNING id INTO v_ec;
    RESET ROLE;
    SELECT * INTO ec FROM public.edital_cargos WHERE id = v_ec;
    RAISE NOTICE 'CASO 10 (% + % → %) herdou % %  %', combo.medida, combo.periodo, combo.esperada,
      ec.carga_horaria_valor, ec.carga_horaria_unidade,
      CASE WHEN ec.carga_horaria_valor = 12.5 AND ec.carga_horaria_unidade = combo.esperada THEN 'OK' ELSE '🔴' END;
  END LOOP;

  -- CASO 11 — controle: cargo sem carga → edital sem carga (nada inventado).
  INSERT INTO public.edital_cargos (edital_id, cargo_id) VALUES (v_edital, v_vazio) RETURNING id INTO v_ec;
  SELECT * INTO ec FROM public.edital_cargos WHERE id = v_ec;
  RAISE NOTICE 'CASO 11 (cargo sem carga) edital fica % %  %', ec.carga_horaria_valor, ec.carga_horaria_unidade,
    CASE WHEN ec.carga_horaria_valor IS NULL AND ec.carga_horaria_unidade IS NULL THEN 'OK' ELSE '🔴' END;

  -- CASO 12 — 🔴 a linha que CHEGA com carga a mantém. É o caso do dump: a carga digitada
  -- no edital não pode ser trocada pela do cadastro a cada `db reset`.
  INSERT INTO public.edital_cargos (edital_id, cargo_id, carga_horaria_valor, carga_horaria_unidade)
    VALUES (v_edital, v_cargo, 220, 'HORAS_MENSAIS') RETURNING id INTO v_ec;
  SELECT * INTO ec FROM public.edital_cargos WHERE id = v_ec;
  RAISE NOTICE 'CASO 12 (linha chega com carga; cadastro tem 18 h-aula/sem) fica % %  %',
    ec.carga_horaria_valor, ec.carga_horaria_unidade,
    CASE WHEN ec.carga_horaria_valor = 220 AND ec.carga_horaria_unidade = 'HORAS_MENSAIS' THEN 'OK' ELSE '🔴' END;
  -- CASO 12b — só a unidade, sem valor, também conta como "chegou com carga".
  DELETE FROM public.edital_cargos WHERE id = v_ec;
  INSERT INTO public.edital_cargos (edital_id, cargo_id, carga_horaria_unidade)
    VALUES (v_edital, v_cargo, 'HORAS_SEMANAIS') RETURNING id INTO v_ec;
  SELECT * INTO ec FROM public.edital_cargos WHERE id = v_ec;
  RAISE NOTICE 'CASO 12b (chega só com a unidade) fica % %  %', ec.carga_horaria_valor, ec.carga_horaria_unidade,
    CASE WHEN ec.carga_horaria_valor IS NULL AND ec.carga_horaria_unidade = 'HORAS_SEMANAIS' THEN 'OK' ELSE '🔴' END;
  DELETE FROM public.edital_cargos WHERE id = v_ec;

  -- Daqui em diante, a linha herdada de `v_cargo` (18 h-aula/semana).
  INSERT INTO public.edital_cargos (edital_id, cargo_id) VALUES (v_edital, v_cargo) RETURNING id INTO v_ec;

  -- CASO 13 — 🔴 O RISCO DO DESENHO: digitar a carga no Quadro I é um UPSERT, e no conflito
  -- o valor vem do EXCLUDED. Se a cópia morasse no BEFORE INSERT, o EXCLUDED traria a do
  -- cadastro (18) por cima do digitado (27), calado. Simula o PostgREST, como admin.
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  INSERT INTO public.edital_cargos (edital_id, cargo_id, carga_horaria_valor)
    VALUES (v_edital, v_cargo, 27)
    ON CONFLICT (edital_id, cargo_id) DO UPDATE SET carga_horaria_valor = EXCLUDED.carga_horaria_valor;
  RESET ROLE;
  SELECT * INTO ec FROM public.edital_cargos WHERE id = v_ec;
  RAISE NOTICE 'CASO 13 (upsert do Quadro I digita 27) fica % %  %', ec.carga_horaria_valor, ec.carga_horaria_unidade,
    CASE WHEN ec.carga_horaria_valor = 27 AND ec.carga_horaria_unidade = 'HORAS_AULA_SEMANAIS' THEN 'OK' ELSE '🔴' END;

  -- CASO 13b — 🔴 esvaziar a carga no Quadro I fica vazia (não volta a do cadastro).
  INSERT INTO public.edital_cargos (edital_id, cargo_id, carga_horaria_valor)
    VALUES (v_edital, v_cargo, NULL)
    ON CONFLICT (edital_id, cargo_id) DO UPDATE SET carga_horaria_valor = EXCLUDED.carga_horaria_valor;
  SELECT * INTO ec FROM public.edital_cargos WHERE id = v_ec;
  RAISE NOTICE 'CASO 13b (upsert esvazia o valor) fica %  %', ec.carga_horaria_valor,
    CASE WHEN ec.carga_horaria_valor IS NULL THEN 'OK' ELSE '🔴 voltou a do cadastro' END;

  -- CASO 13c — upsert de OUTRA coluna (vagas) não toca a carga.
  UPDATE public.edital_cargos SET carga_horaria_valor = 30 WHERE id = v_ec;
  INSERT INTO public.edital_cargos (edital_id, cargo_id, vagas_total, vagas_ampla_concorrencia)
    VALUES (v_edital, v_cargo, 5, 5)
    ON CONFLICT (edital_id, cargo_id) DO UPDATE
      SET vagas_total = EXCLUDED.vagas_total, vagas_ampla_concorrencia = EXCLUDED.vagas_ampla_concorrencia;
  SELECT * INTO ec FROM public.edital_cargos WHERE id = v_ec;
  RAISE NOTICE 'CASO 13c (upsert de vagas) carga fica %  %', ec.carga_horaria_valor,
    CASE WHEN ec.carga_horaria_valor = 30 THEN 'OK' ELSE '🔴' END;

  -- CASO 14 — a cópia é EDITÁVEL por UPDATE direto (não é EC001), inclusive as unidades novas.
  BEGIN
    UPDATE public.edital_cargos SET carga_horaria_valor = 90, carga_horaria_unidade = 'MINUTOS_SEMANAIS' WHERE id = v_ec;
    RAISE NOTICE 'CASO 14 (editar a carga herdada no edital)  OK';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_estado = RETURNED_SQLSTATE;
    RAISE NOTICE 'CASO 14 🔴 recusado por %: %', v_estado, SQLERRM;
  END;

  -- CASO 15 — mudar a carga no cadastro NÃO muda o edital.
  UPDATE public.cargos SET carga_horaria_valor = 44, carga_horaria_medida = 'HORAS', carga_horaria_periodo = 'MES'
   WHERE id = v_cargo;
  SELECT * INTO ec FROM public.edital_cargos WHERE id = v_ec;
  RAISE NOTICE 'CASO 15 (cadastro mudou para 44 h/mês) edital fica % %  %', ec.carga_horaria_valor, ec.carga_horaria_unidade,
    CASE WHEN ec.carga_horaria_valor = 90 AND ec.carga_horaria_unidade = 'MINUTOS_SEMANAIS' THEN 'OK' ELSE '🔴' END;

  -- CASO 16 — "Puxar do cadastro" traz nome/escolaridade/conselho e NÃO a carga.
  PERFORM set_config('request.jwt.claims', jwt_admin, true);
  SET LOCAL ROLE authenticated;
  PERFORM public.puxar_cargo_do_cadastro(v_ec);
  RESET ROLE;
  SELECT * INTO ec FROM public.edital_cargos WHERE id = v_ec;
  RAISE NOTICE 'CASO 16 (puxar do cadastro) carga fica % %  %', ec.carga_horaria_valor, ec.carga_horaria_unidade,
    CASE WHEN ec.carga_horaria_valor = 90 AND ec.carga_horaria_unidade = 'MINUTOS_SEMANAIS' THEN 'OK' ELSE '🔴' END;

  -- CASO 17 — o domínio do edital: as 3 antigas continuam valendo (controle) e o resto recusa.
  BEGIN
    UPDATE public.edital_cargos SET carga_horaria_unidade = 'HORAS_SEMANAIS' WHERE id = v_ec;
    UPDATE public.edital_cargos SET carga_horaria_unidade = 'HORAS_MENSAIS' WHERE id = v_ec;
    UPDATE public.edital_cargos SET carga_horaria_unidade = 'HORAS_AULA_SEMANAIS' WHERE id = v_ec;
    UPDATE public.edital_cargos SET carga_horaria_unidade = 'HORAS_AULA_MENSAIS' WHERE id = v_ec;
    UPDATE public.edital_cargos SET carga_horaria_unidade = 'MINUTOS_MENSAIS' WHERE id = v_ec;
    RAISE NOTICE 'CASO 17 (as unidades antigas e novas valem no edital)  OK';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'CASO 17 🔴 recusado: %', SQLERRM;
  END;
  BEGIN
    UPDATE public.edital_cargos SET carga_horaria_unidade = 'DIAS_SEMANAIS' WHERE id = v_ec;
    RAISE NOTICE 'CASO 17b 🔴 FALHOU — aceitou unidade fora do domínio';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 17b (unidade fora do domínio no edital) RECUSADO por %  %', v_con,
      CASE WHEN v_con = 'chk_edital_cargo_carga_unidade' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 18 — a função do trigger não é chamável como RPC.
  SELECT count(*) INTO v_n FROM information_schema.role_routine_grants
   WHERE routine_name = 'edital_cargo_copia_a_carga_horaria' AND grantee IN ('anon', 'authenticated', 'PUBLIC');
  RAISE NOTICE 'CASO 18 (trigger sem GRANT para anon/authenticated) % grant(s)  %', v_n,
    CASE WHEN v_n = 0 THEN 'OK' ELSE '🔴' END;
END;
$$;

ROLLBACK;
