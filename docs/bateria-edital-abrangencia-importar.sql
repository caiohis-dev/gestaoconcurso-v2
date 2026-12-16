-- ─────────────────────────────────────────────────────────────────────────────────────
-- Bateria — Editais, territorialidade: importar o Anexo I de uma unidade em TRANSAÇÃO
-- migration 20261216231345_importar_abrangencia_da_unidade (E4 do roadmap de consertos)
-- ─────────────────────────────────────────────────────────────────────────────────────
--
-- 🔴 O CASO 4 é o que importa: uma linha inválida no MEIO da importação não pode deixar a
-- unidade sem nenhuma rua. Era o que o par DELETE + INSERT do cliente fazia.
-- ⭐ Os CASOS 1 a 3 são o controle positivo: a importação legítima continua funcionando,
-- troca a lista inteira e não toca outra unidade nem outro edital.
--
-- As tabelas e as regras da fatia 7 estão em `bateria-edital-territorialidade.sql`. Aqui
-- fica só a RPC.
--
-- Rodar (o container é supabase_db_<project_id> de supabase/config.toml — com mais de um
-- projeto Supabase de pé, `grep '^supabase_db'` casa o errado):
--   sg docker -c "docker exec -i supabase_db_dqslqfzqukcahogkieet psql -U postgres -d postgres" \
--     < docs/bateria-edital-abrangencia-importar.sql
-- ⚠️ Roda em TRANSAÇÃO com ROLLBACK.

\set ON_ERROR_STOP off
BEGIN;

SELECT 'CASO 0' AS caso,
       NOT p.prosecdef AS invoker,
       has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_executa,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') AS auth_executa,
       CASE WHEN NOT p.prosecdef
             AND NOT has_function_privilege('anon', p.oid, 'EXECUTE')
             AND has_function_privilege('authenticated', p.oid, 'EXECUTE')
            THEN 'OK' ELSE '🔴 FALHOU' END AS veredito
FROM pg_proc p
WHERE p.proname = 'importar_abrangencia_da_unidade' AND p.pronamespace = 'public'::regnamespace;

DO $$
DECLARE
  v_a uuid; v_b uuid; v_u1 uuid; v_u2 uuid; v_admin uuid; v_comum uuid;
  v_n int; v_antes int; v_ret int; v_con text; v_msg text; v_ordens text;
BEGIN
  SELECT id INTO v_a FROM public.editais ORDER BY created_at LIMIT 1;
  SELECT id INTO v_b FROM public.editais ORDER BY created_at OFFSET 1 LIMIT 1;
  SELECT user_id INTO v_admin FROM public.user_roles WHERE role = 'admin'::app_role LIMIT 1;
  SELECT u.id INTO v_comum FROM auth.users u
   WHERE NOT EXISTS (SELECT 1 FROM public.user_roles r
                      WHERE r.user_id = u.id AND r.role IN ('admin'::app_role, 'superadmin'::app_role))
   LIMIT 1;

  IF v_b IS NULL OR v_admin IS NULL OR v_comum IS NULL THEN
    RAISE NOTICE '🔴 FIXTURE: precisa de 2 editais, 1 admin e 1 usuário sem papel — achados: %, %, %',
      v_b IS NOT NULL, v_admin IS NOT NULL, v_comum IS NOT NULL;
    RETURN;
  END IF;

  INSERT INTO public.unidades_lotacao (nome) VALUES ('BATERIA IMPORT UBSF Belmonte') RETURNING id INTO v_u1;
  INSERT INTO public.unidades_lotacao (nome) VALUES ('BATERIA IMPORT UBSF Água Limpa') RETURNING id INTO v_u2;

  -- As vizinhas que NÃO podem ser tocadas (CASO 3): outra unidade no mesmo edital, e a
  -- mesma unidade em outro edital.
  INSERT INTO public.territorialidade_abrangencia (edital_id, unidade_lotacao_id, logradouro, ordem)
  VALUES (v_a, v_u2, 'RUA VIZINHA DE UNIDADE', 0),
         (v_b, v_u1, 'RUA VIZINHA DE EDITAL', 0);

  -- Sessão de ADMIN, como o PostgREST a monta.
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin)::text, true);
  SET LOCAL ROLE authenticated;

  -- ══ CONTROLE POSITIVO ══════════════════════════════════════════════════════════════
  -- CASO 1 — ⭐ importa três linhas do Anexo I, inclusive uma SEM bairro (12 das 28 seções
  -- publicadas não desdobram por bairro) e uma com faixa, que entra crua.
  v_ret := public.importar_abrangencia_da_unidade(v_a, v_u1, jsonb_build_array(
    jsonb_build_object('bairro', 'BELMONTE', 'logradouro', 'RUA A'),
    jsonb_build_object('bairro', 'BELMONTE', 'logradouro', 'RUA B'),
    jsonb_build_object('bairro', NULL,       'logradouro', 'ALAMEDAS 1 A 7')));
  SELECT count(*), string_agg(ordem || ':' || logradouro || ':' || coalesce(bairro, '∅'), ' | ' ORDER BY ordem)
    INTO v_n, v_ordens
    FROM public.territorialidade_abrangencia WHERE edital_id = v_a AND unidade_lotacao_id = v_u1;
  RAISE NOTICE 'CASO 1 (importa 3, bairro nulo incluso) devolveu=% gravou=% [%]  %', v_ret, v_n, v_ordens,
    CASE WHEN v_ret = 3 AND v_n = 3
          AND v_ordens = '0:RUA A:BELMONTE | 1:RUA B:BELMONTE | 2:ALAMEDAS 1 A 7:∅'
         THEN 'OK' ELSE '🔴 FALHOU' END;

  -- CASO 2 — ⭐ TROCA TOTAL: reimportar com outra lista substitui a anterior inteira.
  v_ret := public.importar_abrangencia_da_unidade(v_a, v_u1, jsonb_build_array(
    jsonb_build_object('bairro', 'CENTRO', 'logradouro', 'RUA C'),
    jsonb_build_object('bairro', 'CENTRO', 'logradouro', 'RUA D')));
  SELECT count(*), string_agg(ordem || ':' || logradouro, ' | ' ORDER BY ordem) INTO v_n, v_ordens
    FROM public.territorialidade_abrangencia WHERE edital_id = v_a AND unidade_lotacao_id = v_u1;
  RAISE NOTICE 'CASO 2 (troca total) devolveu=% gravou=% [%]  %', v_ret, v_n, v_ordens,
    CASE WHEN v_ret = 2 AND v_n = 2 AND v_ordens = '0:RUA C | 1:RUA D' THEN 'OK' ELSE '🔴 FALHOU' END;

  -- CASO 3 — ⭐ ESCOPO: a outra unidade do mesmo edital e a mesma unidade em outro edital
  -- seguem com a sua linha.
  SELECT count(*) INTO v_n FROM public.territorialidade_abrangencia
   WHERE (edital_id = v_a AND unidade_lotacao_id = v_u2 AND logradouro = 'RUA VIZINHA DE UNIDADE')
      OR (edital_id = v_b AND unidade_lotacao_id = v_u1 AND logradouro = 'RUA VIZINHA DE EDITAL');
  RAISE NOTICE 'CASO 3 (vizinhas intactas) %/2  %', v_n, CASE WHEN v_n = 2 THEN 'OK' ELSE '🔴 FALHOU' END;

  -- ══ O DEFEITO DA E4 ════════════════════════════════════════════════════════════════
  -- CASO 4 — 🔴 logradouro em branco no MEIO da lista. A importação é recusada pela CHECK
  -- e a lista ANTERIOR (RUA C, RUA D) tem de continuar lá. Com o par DELETE + INSERT do
  -- cliente, a unidade terminava vazia.
  BEGIN
    v_ret := public.importar_abrangencia_da_unidade(v_a, v_u1, jsonb_build_array(
      jsonb_build_object('bairro', NULL, 'logradouro', 'RUA NOVA 1'),
      jsonb_build_object('bairro', NULL, 'logradouro', '   '),
      jsonb_build_object('bairro', NULL, 'logradouro', 'RUA NOVA 3')));
    RAISE NOTICE 'CASO 4 (linha vazia no meio) 🔴 FALHOU — aceita, devolveu %', v_ret;
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 4 (linha vazia no meio) RECUSADA por %  %', v_con,
      CASE WHEN v_con = 'chk_abrangencia_logradouro' THEN 'OK' ELSE '🔴 outra regra' END;
  END;
  SELECT count(*), string_agg(logradouro, ' | ' ORDER BY ordem) INTO v_n, v_ordens
    FROM public.territorialidade_abrangencia WHERE edital_id = v_a AND unidade_lotacao_id = v_u1;
  RAISE NOTICE 'CASO 4b (a lista anterior sobreviveu à recusa) % linha(s) [%]  %', v_n, v_ordens,
    CASE WHEN v_n = 2 AND v_ordens = 'RUA C | RUA D' THEN 'OK'
         WHEN v_n = 0 THEN '🔴 FALHOU — a unidade ficou SEM rua (o defeito da E4)'
         ELSE '🔴 FALHOU' END;

  -- CASO 4c — elemento sem a chave `logradouro`: NOT NULL recusa, e a lista sobrevive.
  --   Compara com a contagem de ANTES, não com 2: assim só cai pelo que ele mesmo guarda.
  SELECT count(*) INTO v_antes FROM public.territorialidade_abrangencia
   WHERE edital_id = v_a AND unidade_lotacao_id = v_u1;
  BEGIN
    v_ret := public.importar_abrangencia_da_unidade(v_a, v_u1,
      jsonb_build_array(jsonb_build_object('bairro', 'X')));
    RAISE NOTICE 'CASO 4c (sem logradouro) 🔴 FALHOU — aceito';
  EXCEPTION WHEN not_null_violation THEN
    SELECT count(*) INTO v_n FROM public.territorialidade_abrangencia
     WHERE edital_id = v_a AND unidade_lotacao_id = v_u1;
    RAISE NOTICE 'CASO 4c (sem logradouro) RECUSADO por %, lista com %/% linha(s)  %', SQLSTATE, v_n, v_antes,
      CASE WHEN v_n = v_antes AND v_n > 0 THEN 'OK' ELSE '🔴 FALHOU' END;
  END;

  -- CASO 4d — unidade inexistente: a FK recusa.
  BEGIN
    v_ret := public.importar_abrangencia_da_unidade(v_a, gen_random_uuid(),
      jsonb_build_array(jsonb_build_object('logradouro', 'RUA ÓRFÃ')));
    RAISE NOTICE 'CASO 4d (unidade inexistente) 🔴 FALHOU — aceita';
  EXCEPTION WHEN foreign_key_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 4d (unidade inexistente) RECUSADA por %  %', v_con,
      CASE WHEN v_con = 'territorialidade_abrangencia_unidade_lotacao_id_fkey' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 5 — TA001: parâmetro que não é array.
  BEGIN
    v_ret := public.importar_abrangencia_da_unidade(v_a, v_u1, '{"logradouro":"RUA A"}'::jsonb);
    RAISE NOTICE 'CASO 5 (objeto em vez de array) 🔴 FALHOU — aceito';
  EXCEPTION WHEN invalid_parameter_value THEN
    GET STACKED DIAGNOSTICS v_msg = MESSAGE_TEXT;
    RAISE NOTICE 'CASO 5 (objeto em vez de array) RECUSADO  %',
      CASE WHEN v_msg LIKE 'TA001:%' THEN 'OK' ELSE '🔴 outra mensagem: ' || v_msg END;
  END;

  -- CASO 6 — ⭐ CONTROLE: lista VAZIA de admin é troca por nada — apaga a unidade e devolve
  -- 0. É a semântica de troca total; a tela não chega aqui (o botão exige ≥ 1 linha).
  --   Roda num sub-bloco que desfaz no fim, para os casos seguintes terem a lista.
  BEGIN
    v_ret := public.importar_abrangencia_da_unidade(v_a, v_u1, '[]'::jsonb);
    SELECT count(*) INTO v_n FROM public.territorialidade_abrangencia
     WHERE edital_id = v_a AND unidade_lotacao_id = v_u1;
    RAISE NOTICE 'CASO 6 (admin, lista vazia) devolveu=% sobrou=%  %', v_ret, v_n,
      CASE WHEN v_ret = 0 AND v_n = 0 THEN 'OK' ELSE '🔴 FALHOU' END;
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'desfaz o CASO 6';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;

  -- ══ AUTORIZAÇÃO (pelas policies — a função é INVOKER) ══════════════════════════════
  SELECT count(*) INTO v_antes FROM public.territorialidade_abrangencia
   WHERE edital_id = v_a AND unidade_lotacao_id = v_u1;
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_comum)::text, true);
  SET LOCAL ROLE authenticated;

  -- CASO 7 — não-admin importa: o INSERT bate na policy, e o DELETE volta junto.
  BEGIN
    v_ret := public.importar_abrangencia_da_unidade(v_a, v_u1,
      jsonb_build_array(jsonb_build_object('logradouro', 'RUA INTRUSA')));
    RAISE NOTICE 'CASO 7 (não-admin importa) 🔴 FALHOU — a RLS deixou passar';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'CASO 7 (não-admin importa) RECUSADO por %  OK', SQLSTATE;
  END;

  -- CASO 7b — não-admin com lista VAZIA: o DELETE é filtrado pela RLS para zero linhas,
  -- então nada some. Devolve 0, que é verdade: nada entrou.
  v_ret := public.importar_abrangencia_da_unidade(v_a, v_u1, '[]'::jsonb);
  RESET ROLE;
  SELECT count(*) INTO v_n FROM public.territorialidade_abrangencia
   WHERE edital_id = v_a AND unidade_lotacao_id = v_u1;
  RAISE NOTICE 'CASO 7b (não-admin, lista vazia) devolveu=%, lista com %/% linha(s)  %', v_ret, v_n, v_antes,
    CASE WHEN v_antes = 0 THEN '🔴 NÃO EXERCITADO — a unidade já chegou vazia (veja os casos acima)'
         WHEN v_ret = 0 AND v_n = v_antes THEN 'OK — a RLS filtrou o DELETE'
         ELSE '🔴 FALHOU — não-admin apagou' END;
END $$;

ROLLBACK;

SELECT 'CASO 8' AS caso, count(*) AS unidades_da_bateria_apos_rollback,
       CASE WHEN count(*) = 0 THEN 'OK' ELSE '⚠️ sobrou linha' END AS veredito
FROM public.unidades_lotacao WHERE nome LIKE 'BATERIA IMPORT%';
