-- ─────────────────────────────────────────────────────────────────────────────────────
-- Edital modelo, versão 1.5 — as atribuições dos cargos são GERADAS (2026-12-18)
-- ─────────────────────────────────────────────────────────────────────────────────────
--
-- Pedido do usuário: "ao inserir os cargos, o sistema importe as atribuições no formato que o
-- edital padrão prevê". Até a 1.4 o capítulo `atribuicoes_dos_cargos` era um MOLDE de 4 artigos
-- com {{redigir:}}, que o autor duplicava à mão por cargo. Aqui ele vira UM artigo
-- `tipo = 'gerado'` (coluna de 20261218160843): na montagem do documento, ele se expande num
-- bloco por cargo do Quadro I — nome, descrição sumária, "Atribuições:" e uma alínea por
-- atribuição — lido da cópia que o edital guarda (20261218155620).
--
-- ⚠️ Gerada de src/lib/edital-modelo (sqlDaTrocaDoCapitulo). edital-modelo.test.ts confere que
-- todo texto do TS está numa migration modelo_edital_*.
--
-- 🔴 GUARDA POR IMPRESSÃO DIGITAL: o capítulo só é trocado se ainda for, coluna por coluna, o
-- da 1.4 — md5 56206915adaefe72873342e0cd711771, medido no TS da 1.4 E no banco local (batiam).
-- Capítulo editado pela tela NÃO é trocado, e o NOTICE o nomeia. Reaplicar é no-op.
--
-- ⚠️ Só o MODELO muda. Editais que já absorveram a 1.0–1.4 seguem com o molde (decisão do
-- usuário: não tratar editais existentes). modelo_versao diz quais são.

DO $$
DECLARE
  v_modelo    UUID;
  v_impressao TEXT;
BEGIN
  SELECT id INTO v_modelo FROM public.editais WHERE eh_modelo;
  IF v_modelo IS NULL THEN RETURN; END IF;

  -- atribuicoes_dos_cargos
  SELECT md5(string_agg(concat_ws('|', ordem, nivel, tipo, texto, coalesce(ancora, ''), coalesce(quadro_fonte, ''),
                                  coalesce(depende_do_capitulo, '')), E'\n' ORDER BY ordem))
    INTO v_impressao
    FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'atribuicoes_dos_cargos';
  IF v_impressao IS DISTINCT FROM '56206915adaefe72873342e0cd711771' THEN
    RAISE NOTICE 'Modelo 1.5: o capitulo % NAO e o da versao anterior (editado pela tela?) e NAO foi trocado.', 'atribuicoes_dos_cargos';
  ELSE
    DELETE FROM public.edital_itens WHERE edital_id = v_modelo AND capitulo_chave = 'atribuicoes_dos_cargos';
    INSERT INTO public.edital_itens
      (edital_id, capitulo_chave, ordem, nivel, tipo, texto, ancora, quadro_fonte, gerado_de, depende_do_capitulo, depende_da_regra)
    VALUES
      (v_modelo, 'atribuicoes_dos_cargos', 0, 0, 'gerado', 'Gerado pelo sistema: um bloco por cargo do Quadro I, com o nome, a descrição sumária, "Atribuições:" e uma alínea por atribuição, lidos da cópia que o edital guarda de cada cargo.', NULL, NULL, 'atribuicoes_dos_cargos', NULL, NULL);
  END IF;

  UPDATE public.editais SET modelo_versao = '1.5' WHERE eh_modelo;
END $$;
