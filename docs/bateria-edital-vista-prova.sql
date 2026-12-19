-- ─────────────────────────────────────────────────────────────────────────────────────
-- Bateria — Editais v3: as regras da vista de prova
-- migration 20260916194709_editais_prova_objetiva (a parte que ficou)
-- ─────────────────────────────────────────────────────────────────────────────────────
--
-- 🔵 Até 2026-12-18 este arquivo era `bateria-edital-prova-objetiva.sql`, e cobria também a
-- matriz por cargo (`provas_objetivas_config`, `provas_disciplinas`). As duas tabelas saíram
-- na etapa 6 da Prova Objetiva nova (`20261218232939`); a prova por área tem a própria
-- bateria, `bateria-edital-provas.sql`. Aqui sobrou só `regras_vista_prova`, que nasceu na
-- mesma migration e segue viva. O CASO 6 confere que as duas tabelas velhas não existem.
--
-- Rodar:  docker exec -i <supabase_db> psql -U postgres -d postgres < docs/bateria-edital-vista-prova.sql

\set ON_ERROR_STOP off
BEGIN;

SELECT 'CASO 0' AS caso, c.relname, count(p.polname) AS policies, c.relrowsecurity AS rls,
       has_table_privilege('anon', c.oid, 'SELECT') AS anon_le,
       CASE WHEN count(p.polname)=4 AND c.relrowsecurity AND NOT has_table_privilege('anon', c.oid,'SELECT')
            THEN 'OK' ELSE '🔴 FALHOU' END AS veredito
FROM pg_class c LEFT JOIN pg_policy p ON p.polrelid = c.oid
WHERE c.relname = 'regras_vista_prova'
GROUP BY c.relname, c.relrowsecurity, c.oid;

DO $$
DECLARE v_edital uuid; v_con text;
BEGIN
  INSERT INTO public.editais (nome) VALUES ('ZZZ bateria vista ' || gen_random_uuid()) RETURNING id INTO v_edital;

  -- CASO 5 — vista presencial com e-mail em branco.
  BEGIN
    INSERT INTO public.regras_vista_prova (edital_id, tipo_procedimento, email_solicitacao)
    VALUES (v_edital, 'VISTA_PRESENCIAL_ASSISTIDA', '   ');
    RAISE NOTICE 'CASO 5 (vista presencial sem e-mail) 🔴 FALHOU';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
    RAISE NOTICE 'CASO 5 (vista presencial com e-mail em branco) RECUSADO por %  OK', v_con;
  END;

  -- CASO 5b — ⭐ CONTROLE POSITIVO: os dois regimes de vista convivem.
  INSERT INTO public.regras_vista_prova (edital_id, tipo_procedimento, email_solicitacao, intersticio_minimo_horas)
  VALUES (v_edital, 'VISTA_PRESENCIAL_ASSISTIDA', 'visto_fr@fevre.com.br', 72);
  RAISE NOTICE 'CASO 5b (regime do Edital 003) OK';
  UPDATE public.regras_vista_prova SET tipo_procedimento='APENAS_RECURSO_ONLINE', email_solicitacao=NULL
   WHERE edital_id = v_edital;
  RAISE NOTICE 'CASO 5c (regime do Edital 002) OK — o modelo cabe nos dois';
END $$;

ROLLBACK;

-- CASO 6 — 🔵 as tabelas da matriz por cargo SAÍRAM (etapa 6, 2026-12-18).
SELECT 'CASO 6' AS caso,
       to_regclass('public.provas_objetivas_config') IS NULL AND to_regclass('public.provas_disciplinas') IS NULL AS sairam,
       CASE WHEN to_regclass('public.provas_objetivas_config') IS NULL AND to_regclass('public.provas_disciplinas') IS NULL
            THEN 'OK' ELSE '🔴 FALHOU — ainda existem' END AS veredito;

SELECT 'CASO 7' AS caso, (SELECT count(*) FROM public.regras_vista_prova r JOIN public.editais e ON e.id = r.edital_id
                          WHERE e.nome LIKE 'ZZZ bateria vista %') AS linhas_apos_rollback, 'esperado 0' AS veredito;
