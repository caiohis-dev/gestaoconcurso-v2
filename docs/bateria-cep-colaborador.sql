-- Bateria: CEP do colaborador em TEXT, com 8 dígitos no CEP novo ou alterado (CE001).
-- Migration coberta: 20261128233944_cep_colaborador_texto_com_8_digitos.sql
--   ⚠️ o nome do arquivo é UTC; a sessão que a escreveu foi 2026-11-28 local
--
-- COMO RODAR
--   sg docker -c "docker exec -i \$(docker ps --format '{{.Names}}' | grep supabase_db) \
--     psql -U postgres -d postgres" < docs/bateria-cep-colaborador.sql
--   Toda linha de resultado começa com OK ou FALHOU.
--
-- O QUE ELA PROVA
-- 1. A regra RECUSA o que deve: CEP novo ou alterado fora de 8 dígitos, por PostgREST
--    direto (INSERT/UPDATE) e pela RPC do próprio colaborador.
-- 2. 🔴 CONTROLE POSITIVO — a regra NÃO trava o que é legítimo: os 25 CEPs tortos que o dump
--    trouxe (decisão do usuário: o colaborador corrige depois) seguem editáveis em todos os
--    OUTROS campos, inclusive o carimbo de login; e o CEP com zero à esquerda, que o
--    `bigint` apagava, agora fica.
-- Cada recusa afirma o SQLSTATE CE001 — recusa por OUTRA regra seria cobertura fantasma.
--
-- ⚠️ PRÉ-CONDIÇÃO: banco local logo depois de `db reset`. Transação com ROLLBACK; cada
-- caso num SAVEPOINT próprio.

\set ON_ERROR_STOP on
\timing off
\pset tuples_only on
\pset format unaligned

BEGIN;

CREATE FUNCTION pg_temp.conferir(p_caso text, p_obtido text, p_esperado text)
RETURNS text LANGUAGE sql AS $$
  SELECT CASE WHEN p_obtido = p_esperado THEN 'OK — ' || p_caso
              ELSE 'FALHOU — ' || p_caso || E'\n    esperado: ' || p_esperado
                   || E'\n    obtido:   ' || coalesce(p_obtido, 'NULL') END
$$;

-- Roda um comando e devolve 'OK' ou o SQLSTATE de quem recusou.
CREATE FUNCTION pg_temp.tentar(p_sql text)
RETURNS text LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE p_sql;
  RETURN 'OK';
EXCEPTION WHEN OTHERS THEN
  RETURN SQLSTATE;
END $$;

-- Cadastro novo mínimo, com o CEP pedido. CPF válido de teste (529.982.247-25).
CREATE FUNCTION pg_temp.inserir(p_cep text) RETURNS text LANGUAGE sql AS $$
  SELECT pg_temp.tentar(format(
    'INSERT INTO colaboradores (colab_nome_completo, colab_cpf, colab_data_nascimento, colab_cep)
     VALUES (''BATERIA CEP'', ''52998224725'', ''1990-01-01'', %L)', p_cep))
$$;

\o /dev/null
-- Fixtures: um cadastro com CEP torto vindo do dump (T), e um colaborador com conta (A).
SELECT set_config('bat.t_id',  t.id::text, true),
       set_config('bat.t_cep', t.colab_cep, true)
  FROM colaboradores t WHERE t.colab_cep !~ '^[0-9]{8}$' ORDER BY t.id LIMIT 1;
SELECT set_config('bat.uid',  a.user_id::text, true),
       set_config('bat.a_id', a.id::text, true),
       set_config('bat.nome', a.colab_nome_completo, true),
       set_config('bat.cpf',  a.colab_cpf, true),
       set_config('bat.nasc', a.colab_data_nascimento::text, true),
       set_config('bat.email', coalesce(a.colab_email, ''), true)
  FROM colaboradores a
 WHERE a.user_id IS NOT NULL AND a.colab_data_nascimento IS NOT NULL
 ORDER BY a.id LIMIT 1;
\o

-- A RPC como o colaborador A, só com o CEP variando.
CREATE FUNCTION pg_temp.rpc_cep(p_cep text)
RETURNS text LANGUAGE plpgsql AS $$
DECLARE r boolean;
BEGIN
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', current_setting('bat.uid'), 'role', 'authenticated')::text, true);
  PERFORM set_config('role', 'authenticated', true);
  r := public.update_meu_colaborador(
    current_setting('bat.nome'), current_setting('bat.cpf'), NULL, current_setting('bat.nasc')::date,
    NULL, NULL, NULL, NULL, NULL, NULL, NULL, p_cep, NULL, NULL, NULL, NULL, false,
    current_setting('bat.email'), NULL);
  PERFORM set_config('role', 'postgres', true);
  RETURN CASE WHEN r THEN 'OK' ELSE 'RETORNOU FALSE' END;
EXCEPTION WHEN OTHERS THEN
  RETURN SQLSTATE;
END $$;

\echo ''
\echo '── 0. PRÉ-CONDIÇÕES'
SELECT pg_temp.conferir('colab_cep é text',
  (SELECT data_type FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'colaboradores' AND column_name = 'colab_cep'),
  'text');
SELECT pg_temp.conferir('há CEP torto vindo do dump (o dump não dispara trigger)',
  (current_setting('bat.t_id', true) IS NOT NULL)::text, 'true');
SELECT pg_temp.conferir('há colaborador com conta para a RPC',
  (current_setting('bat.uid', true) IS NOT NULL)::text, 'true');
SELECT pg_temp.conferir('o CPF de teste não pertence a ninguém',
  (NOT EXISTS (SELECT 1 FROM colaboradores WHERE colab_cpf = '52998224725'))::text, 'true');
SELECT pg_temp.conferir('nenhum CEP começa com zero (a conversão não teve o que preencher)',
  (SELECT count(*)::text FROM colaboradores WHERE colab_cep LIKE '0%'), '0');
SELECT pg_temp.conferir('get_meu_colaborador e update_meu_colaborador: anon NÃO executa',
  (SELECT bool_and(NOT has_function_privilege('anon', p.oid, 'EXECUTE')
               AND has_function_privilege('authenticated', p.oid, 'EXECUTE'))::text
     FROM pg_proc p WHERE p.proname IN ('get_meu_colaborador', 'update_meu_colaborador')),
  'true');
SELECT pg_temp.conferir('a assinatura antiga (bigint) não sobreviveu como sobrecarga',
  (SELECT count(*)::text FROM pg_proc WHERE proname = 'update_meu_colaborador'), '1');

\echo ''
\echo '── 1. INSERT (PostgREST direto)'
SAVEPOINT s; SELECT pg_temp.conferir('⭐ CEP de 8 dígitos entra', pg_temp.inserir('27255000'), 'OK'); ROLLBACK TO SAVEPOINT s;
SAVEPOINT s; SELECT pg_temp.conferir('⭐ CEP vazio (NULL) entra', pg_temp.inserir(NULL), 'OK'); ROLLBACK TO SAVEPOINT s;
SAVEPOINT s;
SELECT pg_temp.conferir('⭐ CEP com zero à esquerda entra', pg_temp.inserir('01310100'), 'OK');
SELECT pg_temp.conferir('   e GUARDA o zero (o que o bigint apagava)',
  (SELECT colab_cep FROM colaboradores WHERE colab_cpf = '52998224725'), '01310100');
ROLLBACK TO SAVEPOINT s;
SAVEPOINT s; SELECT pg_temp.conferir('7 dígitos é recusado por CE001', pg_temp.inserir('2727356'), 'CE001'); ROLLBACK TO SAVEPOINT s;
SAVEPOINT s; SELECT pg_temp.conferir('9 dígitos é recusado por CE001', pg_temp.inserir('272723510'), 'CE001'); ROLLBACK TO SAVEPOINT s;
SAVEPOINT s; SELECT pg_temp.conferir('com máscara é recusado por CE001', pg_temp.inserir('27255-000'), 'CE001'); ROLLBACK TO SAVEPOINT s;
SAVEPOINT s; SELECT pg_temp.conferir('texto vazio é recusado por CE001', pg_temp.inserir(''), 'CE001'); ROLLBACK TO SAVEPOINT s;

\echo ''
\echo '── 2. UPDATE de um cadastro com CEP TORTO do dump'
SAVEPOINT s;
SELECT pg_temp.conferir('⭐ mudar OUTRO campo passa (o CEP torto não trava a linha)',
  pg_temp.tentar(format('UPDATE colaboradores SET colab_bairro = ''BATERIA'' WHERE id = %L', current_setting('bat.t_id'))),
  'OK');
ROLLBACK TO SAVEPOINT s;
SAVEPOINT s;
SELECT pg_temp.conferir('⭐ o carimbo de último acesso (o que o login grava) passa',
  pg_temp.tentar(format('UPDATE colaboradores SET colab_ultimo_acesso = now() WHERE id = %L', current_setting('bat.t_id'))),
  'OK');
ROLLBACK TO SAVEPOINT s;
SAVEPOINT s;
SELECT pg_temp.conferir('⭐ regravar o MESMO CEP torto passa (é o que o formulário faz)',
  pg_temp.tentar(format('UPDATE colaboradores SET colab_cep = colab_cep WHERE id = %L', current_setting('bat.t_id'))),
  'OK');
ROLLBACK TO SAVEPOINT s;
SAVEPOINT s;
SELECT pg_temp.conferir('trocar por OUTRO CEP torto é recusado por CE001',
  pg_temp.tentar(format('UPDATE colaboradores SET colab_cep = ''2725'' WHERE id = %L', current_setting('bat.t_id'))),
  'CE001');
ROLLBACK TO SAVEPOINT s;
SAVEPOINT s;
SELECT pg_temp.conferir('⭐ corrigir para 8 dígitos passa (o caminho de saída)',
  pg_temp.tentar(format('UPDATE colaboradores SET colab_cep = ''27255000'' WHERE id = %L', current_setting('bat.t_id'))),
  'OK');
ROLLBACK TO SAVEPOINT s;

\echo ''
\echo '── 3. RPC do colaborador (update_meu_colaborador)'
SAVEPOINT s;
SELECT pg_temp.conferir('⭐ CEP com máscara é limpo pela RPC e aceito', pg_temp.rpc_cep('27255-000'), 'OK');
SELECT pg_temp.conferir('   e gravado só com os dígitos',
  (SELECT colab_cep FROM colaboradores WHERE id = current_setting('bat.a_id')::uuid), '27255000');
ROLLBACK TO SAVEPOINT s;
SAVEPOINT s;
SELECT pg_temp.conferir('⭐ CEP vazio vira NULL', pg_temp.rpc_cep(''), 'OK');
SELECT pg_temp.conferir('   (NULL de fato, não texto vazio)',
  (SELECT (colab_cep IS NULL)::text FROM colaboradores WHERE id = current_setting('bat.a_id')::uuid), 'true');
ROLLBACK TO SAVEPOINT s;
SAVEPOINT s;
SELECT pg_temp.conferir('CEP de 4 dígitos é recusado por CE001', pg_temp.rpc_cep('2725'), 'CE001');
ROLLBACK TO SAVEPOINT s;
SAVEPOINT s;
-- A com CEP torto, plantado como o dump planta (sem disparar trigger).
SET LOCAL session_replication_role = replica;
UPDATE colaboradores SET colab_cep = '2727356' WHERE id = current_setting('bat.a_id')::uuid;
SET LOCAL session_replication_role = origin;
SELECT pg_temp.conferir('⭐ quem tem CEP torto salva o perfil sem mexer nele', pg_temp.rpc_cep('2727356'), 'OK');
ROLLBACK TO SAVEPOINT s;
SAVEPOINT s;
SELECT pg_temp.conferir('get_meu_colaborador devolve o CEP como texto',
  (SELECT (pg_get_function_result('public.get_meu_colaborador()'::regprocedure) LIKE '%colab_cep text%')::text),
  'true');
ROLLBACK TO SAVEPOINT s;

ROLLBACK;
