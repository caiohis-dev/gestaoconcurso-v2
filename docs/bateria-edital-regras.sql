-- Bateria manual das REGRAS Sim/Não nos artigos do edital
-- Migrations 20261218104759 (coluna) e 20261218105216 (modelo 1.4), 2026-12-18.
-- Rodar contra o banco LOCAL (tudo em transação, termina em ROLLBACK):
--   sg docker -c 'docker exec -i supabase_db_dqslqfzqukcahogkieet psql -U postgres -d postgres' < docs/bateria-edital-regras.sql
--
-- A coluna `edital_itens.depende_da_regra` só tem opinião sobre FORMATO (o catálogo de regras
-- mora no TS, como o de capítulos na E12). Quem aplica a regra é a montagem do documento. Cada
-- recusa afirma o NOME da constraint que barrou; cada regra tem CONTROLE POSITIVO.
-- A cópia da marca pelo `aplicar_edital_modelo` está em bateria-edital-modelo.sql (CASO 2g).

BEGIN;

DO $$
DECLARE
  v_modelo uuid; v_edital uuid; v_con text; v_n int; v_versao text;
  v_expr text;
BEGIN
  SELECT id, modelo_versao INTO v_modelo, v_versao FROM public.editais WHERE eh_modelo;
  INSERT INTO public.editais (nome) VALUES ('BATERIA regras') RETURNING id INTO v_edital;

  -- CASO 1 — ⭐ CONTROLE POSITIVO: os três formatos do catálogo entram.
  INSERT INTO public.edital_itens (edital_id, capitulo_chave, ordem, nivel, tipo, texto, depende_da_regra)
  VALUES (v_edital, 'disposicoes_gerais', 0, 0, 'item', 'BATERIA a', 'prorrogavel'),
         (v_edital, 'disposicoes_gerais', 1, 0, 'item', 'BATERIA !a', '!prorrogavel'),
         (v_edital, 'disposicoes_gerais', 2, 0, 'item', 'BATERIA a,!b', 'isencao_doador,!isencao_redome_ano_vigente');
  SELECT count(*) INTO v_n FROM public.edital_itens WHERE edital_id = v_edital AND depende_da_regra IS NOT NULL;
  RAISE NOTICE 'CASO 1 (a · !a · a,!b entram) % de 3  %', v_n, CASE WHEN v_n = 3 THEN 'OK' ELSE '🔴' END;

  -- CASOS 2 a 6 — formatos que a CHECK recusa, cada um afirmando QUEM barrou.
  FOREACH v_expr IN ARRAY ARRAY['Prorrogavel', 'a,,b', '!!a', 'a b', 'a,'] LOOP
    BEGIN
      INSERT INTO public.edital_itens (edital_id, capitulo_chave, ordem, nivel, tipo, texto, depende_da_regra)
      VALUES (v_edital, 'disposicoes_gerais', 9, 0, 'item', 'BATERIA ruim', v_expr);
      RAISE NOTICE 'CASO recusa "%" 🔴 FALHOU — entrou', v_expr;
    EXCEPTION WHEN check_violation THEN
      GET STACKED DIAGNOSTICS v_con = CONSTRAINT_NAME;
      RAISE NOTICE 'CASO recusa "%" barrado por %  %', v_expr, v_con,
        CASE WHEN v_con = 'chk_edital_item_depende_da_regra' THEN 'OK' ELSE '🔴 outra regra' END;
    END;
  END LOOP;

  -- CASO 7 — NULL continua valendo (artigo sem regra, o caso de todo edital antigo).
  INSERT INTO public.edital_itens (edital_id, capitulo_chave, ordem, nivel, tipo, texto)
  VALUES (v_edital, 'disposicoes_gerais', 3, 0, 'item', 'BATERIA sem regra');
  RAISE NOTICE 'CASO 7 (sem regra entra) OK';

  -- CASO 8 — o modelo está na 1.6 ou depois, e os 7 capítulos têm as marcas.
  -- 🔵 Até 2026-12-18 exigia `= '1.4'`, e a 1.5 (atribuições geradas, que não toca as marcas)
  -- o derrubou: a versão sobe a cada rodada, e o que este caso guarda são as marcas.
  SELECT count(DISTINCT capitulo_chave), count(*) INTO v_n, v_con
    FROM public.edital_itens WHERE edital_id = v_modelo AND depende_da_regra IS NOT NULL;
  RAISE NOTICE 'CASO 8 (modelo %; % capítulos com marca, % marcas)  %', v_versao, v_n, v_con,
    -- 🔵 6 capítulos / 40 marcas até a 1.5; a 1.6 pôs as duas variantes da aprovação na prova
    -- objetiva (prova_permite_zerar_area): 7 / 42.
    CASE WHEN v_versao::numeric >= 1.6 AND v_n = 7 AND v_con::int = 42 THEN 'OK' ELSE '🔴' END;

  -- CASO 9 — 🔴 a âncora citada nunca mora num artigo alternativo: toda âncora do modelo que
  -- é citada por `{{item:}}` fica num artigo SEM regra, ou num cujas citações têm a MESMA regra.
  -- Medido aqui só o caso do laudo, o que exigiu o caput novo.
  SELECT count(*) INTO v_n FROM public.edital_itens
   WHERE edital_id = v_modelo AND ancora = 'laudo_medico_pcd' AND depende_da_regra IS NULL;
  RAISE NOTICE 'CASO 9 (âncora do laudo em artigo sem regra) %  %', v_n, CASE WHEN v_n = 1 THEN 'OK' ELSE '🔴' END;
END $$;

ROLLBACK;
