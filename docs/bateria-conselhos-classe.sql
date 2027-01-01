-- Bateria manual do CADASTRO DE CONSELHOS DE CLASSE — migration 20261218000002 (2026-12-17)
-- Rodar contra o banco LOCAL (tudo em transação, termina em ROLLBACK):
--   sg docker -c 'docker exec -i supabase_db_dqslqfzqukcahogkieet psql -U postgres -d postgres' < docs/bateria-conselhos-classe.sql
--
-- A suíte do Vitest mocka o Supabase: FK, CHECK, coluna gerada e RLS só se verificam aqui.
-- Cada caso de recusa afirma QUEM barrou (o nome da constraint), não só que houve recusa
-- — §8 do CLAUDE.md: regra nova pode ofuscar regra antiga.
--
-- Fixtures com prefixo 'BATERIA ' (cargos) e a sigla 'BATX' (conselho), que nenhuma origem
-- produz: roda em qualquer estado do banco.

BEGIN;

\echo '-- 0. As 18 linhas iniciais e o domínio antigo inteiro presente'
SELECT count(*) AS conselhos,
       count(*) FILTER (WHERE sigla IN ('COREN','CRM','CREF','OAB','CRO','CRF','CRP','CRN','CREA',
                                        'CRC','CRESS','CRMV','CRB','CRFa')) AS das_14_antigas,
       count(*) FILTER (WHERE sigla IN ('CAU','CRBio','CRBM','CREFITO')) AS das_4_novas
  FROM public.conselhos_classe;

DO $$
DECLARE
  v_con text; v_admin uuid; v_comum uuid; v_cargo uuid; v_n int;
BEGIN
  SELECT user_id INTO v_admin FROM public.user_roles WHERE role='admin'::app_role LIMIT 1;
  SELECT u.id INTO v_comum FROM auth.users u
   WHERE NOT EXISTS (SELECT 1 FROM public.user_roles r
                      WHERE r.user_id=u.id AND r.role IN ('admin'::app_role,'superadmin'::app_role,'coordenador'::app_role))
   LIMIT 1;

  -- ══ A tabela ═════════════════════════════════════════════════════════════════════
  -- CASO 1 — ⭐ CONTROLE POSITIVO: um conselho novo entra.
  INSERT INTO public.conselhos_classe (sigla, nome) VALUES ('BATX', 'Conselho da Bateria');
  RAISE NOTICE 'CASO 1 (conselho novo entra) OK';

  -- CASO 2 — sigla com hífen/número: a regional tem campo próprio.
  BEGIN
    INSERT INTO public.conselhos_classe (sigla, nome) VALUES ('COREN-RJ', 'x');
    RAISE NOTICE 'CASO 2 🔴 FALHOU — sigla com hífen entrou';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 2 (sigla com hífen) RECUSADO por %  %', v_con,
      CASE WHEN v_con='chk_conselho_sigla' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 3 — 'NENHUM' é o sentinela de cargos, não conselho (em qualquer caixa).
  BEGIN
    INSERT INTO public.conselhos_classe (sigla, nome) VALUES ('Nenhum', 'x');
    RAISE NOTICE 'CASO 3 🔴 FALHOU — NENHUM virou conselho';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 3 (NENHUM como sigla) RECUSADO por %  %', v_con,
      CASE WHEN v_con='chk_conselho_sigla_nao_sentinela' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 4 — mesma sigla com outra caixa.
  BEGIN
    INSERT INTO public.conselhos_classe (sigla, nome) VALUES ('Coren', 'x');
    RAISE NOTICE 'CASO 4 🔴 FALHOU — "Coren" entrou ao lado de "COREN"';
  EXCEPTION WHEN unique_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 4 (sigla repetida sem caixa) RECUSADO por %  %', v_con,
      CASE WHEN v_con='conselhos_classe_sigla_sem_caixa_key' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 5 — nome em branco.
  BEGIN
    INSERT INTO public.conselhos_classe (sigla, nome) VALUES ('BATY', '   ');
    RAISE NOTICE 'CASO 5 🔴 FALHOU — nome em branco entrou';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 5 (nome em branco) RECUSADO por %  %', v_con,
      CASE WHEN v_con='chk_conselho_nome' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- ══ cargos: FK pela coluna gerada ════════════════════════════════════════════════
  INSERT INTO public.cargos (nome) VALUES ('BATERIA CARGO CONSELHO') RETURNING id INTO v_cargo;

  -- CASO 6 — ⭐ CONTROLE POSITIVO dos três estados: sigla cadastrada, 'NENHUM' e NULL.
  UPDATE public.cargos SET conselho_classe_obrigatorio = 'BATX'   WHERE id = v_cargo;
  UPDATE public.cargos SET conselho_classe_obrigatorio = 'NENHUM' WHERE id = v_cargo;
  SELECT count(*) INTO v_n FROM public.cargos WHERE id = v_cargo AND conselho_classe_sigla IS NULL;
  RAISE NOTICE 'CASO 6a (NENHUM entra e a gerada fica nula) %', CASE WHEN v_n=1 THEN 'OK' ELSE '🔴 FALHOU' END;
  UPDATE public.cargos SET conselho_classe_obrigatorio = NULL WHERE id = v_cargo;
  RAISE NOTICE 'CASO 6b (NULL = não declarado entra) OK';

  -- CASO 7 — sigla que não está no cadastro.
  BEGIN
    UPDATE public.cargos SET conselho_classe_obrigatorio = 'CONSELHO_INVENTADO' WHERE id = v_cargo;
    RAISE NOTICE 'CASO 7 🔴 FALHOU — conselho inventado entrou no cargo';
  EXCEPTION WHEN foreign_key_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 7 (conselho fora do cadastro) RECUSADO por %  %', v_con,
      CASE WHEN v_con='cargos_conselho_classe_sigla_fkey' THEN 'OK' ELSE '🔴 outra regra' END;
  END;

  -- CASO 8 — conselho EM USO não se exclui nem troca de sigla.
  UPDATE public.cargos SET conselho_classe_obrigatorio = 'BATX' WHERE id = v_cargo;
  BEGIN
    DELETE FROM public.conselhos_classe WHERE sigla = 'BATX';
    RAISE NOTICE 'CASO 8a 🔴 FALHOU — conselho em uso foi excluído';
  EXCEPTION WHEN foreign_key_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 8a (excluir conselho em uso) RECUSADO por %  %', v_con,
      CASE WHEN v_con='cargos_conselho_classe_sigla_fkey' THEN 'OK' ELSE '🔴 outra regra' END;
  END;
  BEGIN
    UPDATE public.conselhos_classe SET sigla = 'BATZ' WHERE sigla = 'BATX';
    RAISE NOTICE 'CASO 8b 🔴 FALHOU — sigla em uso foi trocada';
  EXCEPTION WHEN foreign_key_violation THEN
    RAISE NOTICE 'CASO 8b (trocar sigla em uso) RECUSADO  OK';
  END;

  -- CASO 9 — ⭐ CONTROLE POSITIVO: editar o CONTATO de um conselho em uso é livre.
  UPDATE public.conselhos_classe SET telefone = '(24) 0000-0000' WHERE sigla = 'BATX';
  RAISE NOTICE 'CASO 9 (editar contato de conselho em uso) OK';

  -- CASO 10 — ⭐ CONTROLE POSITIVO: livre do cargo, o conselho se exclui.
  UPDATE public.cargos SET conselho_classe_obrigatorio = 'NENHUM' WHERE id = v_cargo;
  DELETE FROM public.conselhos_classe WHERE sigla = 'BATX';
  RAISE NOTICE 'CASO 10 (excluir conselho sem uso) OK';

  -- ══ RLS ══════════════════════════════════════════════════════════════════════════
  -- CASO 11 — sem gestão: não lê nem escreve. Desde 2027-01-01 (20270101132229) ler exige gestão: 0 linhas.
  IF v_comum IS NULL THEN
    RAISE NOTICE 'CASO 11 NÃO EXERCITADO — não há usuário sem admin no banco';
  ELSE
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_comum)::text, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO v_n FROM public.conselhos_classe;
    RAISE NOTICE 'CASO 11a (sem gestão NÃO lê) % linhas %', v_n, CASE WHEN v_n = 0 THEN 'OK' ELSE '🔴' END;
    BEGIN
      INSERT INTO public.conselhos_classe (sigla, nome) VALUES ('BATW', 'x');
      RESET ROLE;
      RAISE NOTICE 'CASO 11b (não-admin insere) 🔴 FALHOU — a RLS deixou passar';
    EXCEPTION WHEN insufficient_privilege THEN
      RESET ROLE;
      RAISE NOTICE 'CASO 11b (não-admin insere) RECUSADO por % OK', SQLSTATE;
    END;
    -- UPDATE sem permissão não dá erro: só não acha linha. Afirma o efeito.
    SET LOCAL ROLE authenticated;
    UPDATE public.conselhos_classe SET telefone = 'invasor' WHERE sigla = 'COREN';
    RESET ROLE;
    SELECT count(*) INTO v_n FROM public.conselhos_classe WHERE telefone = 'invasor';
    RAISE NOTICE 'CASO 11c (não-admin altera) %', CASE WHEN v_n=0 THEN 'SEM EFEITO  OK' ELSE '🔴 FALHOU' END;
  END IF;

  -- CASO 12 — ⭐ CONTROLE POSITIVO: admin escreve.
  IF v_admin IS NULL THEN
    RAISE NOTICE 'CASO 12 NÃO EXERCITADO — não há admin no banco';
  ELSE
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin)::text, true);
    SET LOCAL ROLE authenticated;
    INSERT INTO public.conselhos_classe (sigla, nome) VALUES ('BATV', 'Conselho do admin');
    UPDATE public.conselhos_classe SET email = 'x@y' WHERE sigla = 'BATV';
    DELETE FROM public.conselhos_classe WHERE sigla = 'BATV';
    RESET ROLE;
    RAISE NOTICE 'CASO 12 (admin insere, altera e exclui) OK';
  END IF;
END $$;

\echo '-- 13. anon não lê (GRANT revogado) — espera "permission denied"'
SET LOCAL ROLE anon;
SAVEPOINT anon_le;
SELECT count(*) FROM public.conselhos_classe;
ROLLBACK TO anon_le;
RESET ROLE;

ROLLBACK;
