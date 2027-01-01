-- Bateria: leituras fechadas a quem não é gestão (P6 da versão 4).
-- Migration coberta: 20270101132229_fechar_leituras_abertas.sql
--
-- COMO RODAR
--   sg docker -c "docker exec -i \$(docker ps --format '{{.Names}}' | grep supabase_db_dqslqfzqukcahogkieet) \
--     psql -U postgres -d postgres -v ON_ERROR_STOP=1" < docs/bateria-leituras-fechadas.sql
--   Toda linha de resultado começa com OK ou FALHOU.
--
-- POR QUE ELA EXISTE
-- Conta comum lia editais em rascunho, provas e vínculos de coordenador. O caso 1 é o que
-- pega a volta do defeito: falha se surgir QUALQUER policy de leitura com `true`.
-- O caso 2 é o controle positivo: fechar para todos também "passaria" nos casos 3 e 4.
--
-- Os usuários nascem aqui, para não depender dos papéis do dado local. ROLLBACK no fim.

\set ON_ERROR_STOP on
\pset tuples_only on
\pset format unaligned
BEGIN;
\o /dev/null
CREATE TEMP TABLE atores (ator text PRIMARY KEY, id uuid DEFAULT gen_random_uuid(), papel app_role);
INSERT INTO atores (ator, papel) VALUES
  ('superadmin', 'superadmin'), ('admin', 'admin'), ('coordenador', 'coordenador'),
  ('comum', NULL), ('colaborador', 'colaborador'), ('financeiro', 'financeiro');
INSERT INTO auth.users (id, email, aud, role)
  SELECT id, ator || '-bateria@exemplo.invalid', 'authenticated', 'authenticated' FROM atores;
-- `handle_new_user` já deu `user` a todos: é o papel com que o candidato nascerá.
INSERT INTO public.user_roles (user_id, role) SELECT id, papel FROM atores WHERE papel IS NOT NULL;

CREATE TEMP TABLE fechadas AS
  SELECT tablename::text AS tabela FROM pg_policies
   WHERE schemaname = 'public' AND cmd = 'SELECT' AND policyname = 'Gestao le ' || tablename;
CREATE TEMP TABLE totais (tabela text, n bigint);
DO $$ DECLARE t text; BEGIN
  FOR t IN SELECT tabela FROM fechadas UNION SELECT 'bancos' LOOP
    EXECUTE format('INSERT INTO totais SELECT %L, count(*) FROM public.%I', t, t);
  END LOOP; END $$;

-- Quantas linhas `p_ator` lê, pela RLS, em `p_tabela`.
CREATE FUNCTION pg_temp.le(p_ator text, p_tabela text) RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE n bigint; v uuid := (SELECT id FROM atores WHERE ator = p_ator);
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  EXECUTE format('SELECT count(*) FROM public.%I', p_tabela) INTO n;
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);
  RETURN n;
END $$;
-- Executa um SELECT escalar como `p_ator`; devolve o valor ou o SQLSTATE.
CREATE FUNCTION pg_temp.como(p_ator text, p_sql text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE r text; v uuid := (SELECT id FROM atores WHERE ator = p_ator);
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v, 'role', 'authenticated')::text, true);
  BEGIN
    SET LOCAL ROLE authenticated;
    EXECUTE p_sql INTO r;
  EXCEPTION WHEN OTHERS THEN r := SQLSTATE;
  END;
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);
  RETURN r;
END $$;
\o

SELECT CASE WHEN count(*) = 0 THEN 'OK' ELSE 'FALHOU' END
       || ' 1.1 nenhuma policy de leitura com true: ' || coalesce(string_agg(tablename, ', '), 'nenhuma')
  FROM pg_policies WHERE schemaname = 'public' AND cmd IN ('SELECT', 'ALL') AND qual = 'true';
-- A expressão tem de ser a MESMA nas 37: é o que vale também para as tabelas vazias no local.
SELECT CASE WHEN count(*) = 37 AND count(DISTINCT p.qual) = 1 AND min(p.qual) LIKE '%tem_gestao()%' THEN 'OK' ELSE 'FALHOU' END
       || ' 1.2 tabelas fechadas pela mesma regra, tem_gestao: ' || count(*)
  FROM fechadas f JOIN pg_policies p ON p.tablename = f.tabela AND p.policyname = 'Gestao le ' || f.tabela;
-- Ler zero em tabela vazia não prova nada: estas, as do achado original, precisam ter linhas.
SELECT CASE WHEN count(*) FILTER (WHERE n > 0) = 6 THEN 'OK' ELSE 'FALHOU' END
       || ' 1.3 as 6 tabelas do achado tem linhas no local: ' || count(*) FILTER (WHERE n > 0)
  FROM totais WHERE tabela IN ('editais', 'provas', 'coordenadores_prova', 'unidades_prova', 'sala_prova', 'prova_unidades');

-- 2. CONTROLE POSITIVO: a gestão continua lendo tudo.
SELECT CASE WHEN bool_and(pg_temp.le(a.ator, t.tabela) = t.n) THEN 'OK' ELSE 'FALHOU' END
       || ' 2 ' || a.ator || ' le todas as linhas das ' || count(*) || ' tabelas'
  FROM (VALUES ('superadmin'), ('admin'), ('coordenador')) a(ator) CROSS JOIN totais t GROUP BY a.ator ORDER BY a.ator;

-- 3. Quem não é gestão lê zero.
SELECT CASE WHEN sum(pg_temp.le(a.ator, f.tabela)) = 0 THEN 'OK' ELSE 'FALHOU' END
       || ' 3 ' || a.ator || ' le 0 linhas nas ' || count(*) || ' tabelas'
  FROM (VALUES ('comum'), ('colaborador'), ('financeiro')) a(ator) CROSS JOIN fechadas f GROUP BY a.ator ORDER BY a.ator;

-- 4. bancos: o colaborador precisa da lista; a conta comum, não.
SELECT CASE WHEN n > 0 AND pg_temp.le('colaborador', 'bancos') = n THEN 'OK' ELSE 'FALHOU' END || ' 4.1 colaborador le bancos' FROM totais WHERE tabela = 'bancos';
SELECT CASE WHEN pg_temp.le('comum', 'bancos') = 0 THEN 'OK' ELSE 'FALHOU' END || ' 4.2 conta comum nao le bancos';

-- 5. Funções: cada um só pergunta sobre si; admin pergunta sobre qualquer um.
\o /dev/null
CREATE TEMP TABLE alvo AS
  SELECT cp.user_id, cp.prova_id,
         (SELECT count(DISTINCT x.prova_unidade_id) FROM coordenadores_prova c2
            JOIN colaboradores_prova x ON x.id = c2.colaborador_prova_id WHERE c2.user_id = cp.user_id) AS n
    FROM coordenadores_prova cp JOIN colaboradores_prova c ON c.id = cp.colaborador_prova_id LIMIT 1;
INSERT INTO atores SELECT 'coord_real', user_id, NULL FROM alvo;
\o
SELECT CASE WHEN pg_temp.como(a.ator, format('SELECT is_coordenador_prova(%L, %L)', v.user_id, v.prova_id)) = a.esperado THEN 'OK' ELSE 'FALHOU' END
       || ' 5.1 is_coordenador_prova de outra pessoa, como ' || a.ator || ' = ' || a.esperado
  FROM alvo v, (VALUES ('comum', 'false'), ('coordenador', 'false'), ('admin', 'true'), ('coord_real', 'true')) a(ator, esperado);
SELECT CASE WHEN n > 0 AND pg_temp.como(a.ator, format('SELECT count(*) FROM get_coordenador_prova_unidade_ids(%L)', v.user_id))
                 = (CASE WHEN a.ve THEN v.n ELSE 0 END)::text THEN 'OK' ELSE 'FALHOU' END
       || ' 5.2 unidades do coordenador, como ' || a.ator || ': ' || CASE WHEN a.ve THEN 've' ELSE 'nao ve' END
  FROM alvo v, (VALUES ('comum', false), ('coordenador', false), ('admin', true), ('coord_real', true)) a(ator, ve);
SELECT CASE WHEN pg_temp.como('admin', f.chamada) = '42501' THEN 'OK' ELSE 'FALHOU' END || ' 5.3 sem EXECUTE: ' || f.chamada
  FROM (VALUES ('SELECT hash_password(''x'')'),
               ('SELECT count(*) FROM get_coordenador_colaboradores(gen_random_uuid())'),
               ('SELECT count(*) FROM get_coordenador_prova_ids(gen_random_uuid())'),
               ('SELECT recusa_alocacao_se_finalizada(gen_random_uuid(), gen_random_uuid())'),
               ('SELECT recusa_sala_se_finalizada(gen_random_uuid(), gen_random_uuid())')) f(chamada);
ROLLBACK;
