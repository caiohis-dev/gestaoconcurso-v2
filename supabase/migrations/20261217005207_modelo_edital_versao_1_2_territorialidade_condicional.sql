-- ─────────────────────────────────────────────────────────────────────────────────────
-- Edital modelo, versão 1.2 — os artigos territoriais saem sozinhos (E12, 2026-12-16)
-- ─────────────────────────────────────────────────────────────────────────────────────
--
-- Marca com depende_do_capitulo = 'distribuicao_geografica' os 4 artigos que só fazem sentido com
-- restrição territorial. Com o capítulo desligado, que é o padrão, eles saem do documento e
-- não ocupam número. Antes o portão os acusava como erro e o operador os apagava à mão.
--
-- ⚠️ Gerada de src/lib/edital-modelo (sqlDaMarca). edital-modelo.test.ts confere que cada
-- artigo com soComCapitulo tem o seu UPDATE numa migration modelo_edital_*.
--
-- 🔴 GUARDA POR CONTEÚDO, como a 1.1: só marca o artigo cujo texto ainda é exatamente o do
-- TS. Um artigo editado pela tela não é marcado, e o NOTICE o nomeia. Reaplicar é no-op.
--
-- ⚠️ Só o MODELO muda. Editais que já absorveram a 1.0 ou a 1.1 são documentos próprios e não
-- recebem a marca: neles os artigos territoriais seguem como antes (o portão acusa, e o
-- operador apaga ou liga o capítulo). modelo_versao diz quais são.

DO $$
DECLARE
  v_modelo UUID;
  v_n      INTEGER;
BEGIN
  SELECT id INTO v_modelo FROM public.editais WHERE eh_modelo;
  IF v_modelo IS NULL THEN RETURN; END IF;

  -- quadro_de_cargos, artigo de ordem 1
  UPDATE public.edital_itens SET depende_do_capitulo = 'distribuicao_geografica'
   WHERE edital_id = v_modelo AND capitulo_chave = 'quadro_de_cargos'
     AND texto = 'O número de vagas oferecidas por unidade está descrito no capítulo {{cap:distribuicao_geografica}}.';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  IF v_n = 0 THEN
    RAISE NOTICE 'Modelo 1.2: o artigo de % (ordem %) foi editado pela tela e NAO foi marcado — marque-o a mao se ainda depender de %.', 'quadro_de_cargos', 1, 'distribuicao_geografica';
  END IF;
  -- quadro_de_cargos, artigo de ordem 2
  UPDATE public.edital_itens SET depende_do_capitulo = 'distribuicao_geografica'
   WHERE edital_id = v_modelo AND capitulo_chave = 'quadro_de_cargos'
     AND texto = 'Para os cargos com restrição territorial, o candidato só poderá concorrer **à vaga da unidade correspondente à sua área de residência**, devendo comprovar o domicílio fixo na localidade **desde a data de publicação deste Edital**, conforme as delimitações territoriais indicadas no capítulo {{cap:distribuicao_geografica}}.';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  IF v_n = 0 THEN
    RAISE NOTICE 'Modelo 1.2: o artigo de % (ordem %) foi editado pela tela e NAO foi marcado — marque-o a mao se ainda depender de %.', 'quadro_de_cargos', 2, 'distribuicao_geografica';
  END IF;
  -- requisitos_investidura, artigo de ordem 3
  UPDATE public.edital_itens SET depende_do_capitulo = 'distribuicao_geografica'
   WHERE edital_id = v_modelo AND capitulo_chave = 'requisitos_investidura'
     AND texto = 'Residir dentro da área geográfica oferecida, quando o cargo tiver restrição territorial, conforme o capítulo {{cap:distribuicao_geografica}};';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  IF v_n = 0 THEN
    RAISE NOTICE 'Modelo 1.2: o artigo de % (ordem %) foi editado pela tela e NAO foi marcado — marque-o a mao se ainda depender de %.', 'requisitos_investidura', 3, 'distribuicao_geografica';
  END IF;
  -- anexos, artigo de ordem 3
  UPDATE public.edital_itens SET depende_do_capitulo = 'distribuicao_geografica'
   WHERE edital_id = v_modelo AND capitulo_chave = 'anexos'
     AND texto = 'As áreas de abrangência das unidades, quando houver restrição territorial, seguem como anexo deste Edital, nos termos do capítulo {{cap:distribuicao_geografica}}.';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  IF v_n = 0 THEN
    RAISE NOTICE 'Modelo 1.2: o artigo de % (ordem %) foi editado pela tela e NAO foi marcado — marque-o a mao se ainda depender de %.', 'anexos', 3, 'distribuicao_geografica';
  END IF;

  UPDATE public.editais SET modelo_versao = '1.2' WHERE eh_modelo;
END $$;
