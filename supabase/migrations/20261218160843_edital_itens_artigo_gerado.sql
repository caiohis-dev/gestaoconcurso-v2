-- O artigo GERADO (2026-12-18) — etapa 4 de "o edital importa as atribuições do cargo".
--
-- Até aqui todo artigo era escrito (item, prosa) ou era uma TABELA gerada (quadro). O capítulo
-- "Das Atribuições dos Cargos" precisa de uma terceira coisa: um artigo que, na montagem do
-- documento, vira VÁRIOS artigos comuns — para cada cargo do Quadro I, o nome (item), a
-- descrição (prosa), "Atribuições:" (subitem) e uma alínea por atribuição, lidos da cópia que o
-- edital guarda (`edital_cargos.descricao_sumaria`, `edital_cargo_atribuicoes`, migration
-- 20261218155620). A expansão é feita ANTES da numeração (`src/lib/edital-atribuicoes.ts`), e por
-- isso número, letra, âncora, quadro e exportação seguem sem mudança.
--
-- O `texto` do artigo gerado é só a LEGENDA que a tela de edição mostra; não sai no documento.
--
-- Mesmo desenho do `quadro`: domínio fechado para a fonte, e uma CHECK bicondicional entre o
-- tipo e a coluna. Nada a medir: nenhuma linha tem `tipo = 'gerado'` antes desta migration.

ALTER TABLE public.edital_itens
  DROP CONSTRAINT chk_edital_item_tipo,
  ADD CONSTRAINT chk_edital_item_tipo CHECK (tipo IN ('item', 'prosa', 'quadro', 'gerado')),
  ADD COLUMN gerado_de text,
  ADD CONSTRAINT chk_edital_item_gerado CHECK ((tipo = 'gerado') = (gerado_de IS NOT NULL)),
  -- Domínio fechado. Fonte nova = valor novo aqui + a expansão dela em src/lib.
  ADD CONSTRAINT chk_edital_item_gerado_de CHECK (gerado_de IS NULL OR gerado_de IN ('atribuicoes_dos_cargos'));

COMMENT ON COLUMN public.edital_itens.gerado_de IS
  'Só em tipo = gerado: de onde o artigo é gerado na montagem do documento. O texto do artigo é só a legenda da tela.';

-- `aplicar_edital_modelo` passa a copiar `gerado_de`. Única mudança: a coluna no INSERT … SELECT.
-- Assinatura igual; GRANT e COMMENT continuam.
CREATE OR REPLACE FUNCTION public.aplicar_edital_modelo(
  p_destino        UUID,
  -- NULL = o documento inteiro, que é a primeira absorção. Preenchido = só estes
  -- capítulos, que é como uma rodada NOVA alcança um edital que já absorveu o modelo
  -- antigo, sem tocar no que já foi redigido.
  p_capitulos_alvo TEXT[] DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_eh_modelo BOOLEAN;
  v_aplicado  TIMESTAMPTZ;
  v_modelo    UUID;
  v_versao    TEXT;
  v_ocupados  TEXT;
  v_inseridos INTEGER;
BEGIN
  -- Travar ANTES de testar. Ver o comentário acima.
  SELECT eh_modelo, modelo_aplicado_em
    INTO v_eh_modelo, v_aplicado
  FROM public.editais
  WHERE id = p_destino
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Edital não encontrado.' USING ERRCODE = 'EM001';
  END IF;

  IF v_eh_modelo THEN
    RAISE EXCEPTION 'Este é o próprio edital modelo — ele não absorve a si mesmo.'
      USING ERRCODE = 'EM004',
            HINT = 'Edite o texto padrão aqui; a absorção acontece nos editais dos concursos.';
  END IF;

  IF p_capitulos_alvo IS NULL AND v_aplicado IS NOT NULL THEN
    RAISE EXCEPTION 'Este edital já absorveu o modelo padrão em %.', v_aplicado::date
      USING ERRCODE = 'EM002',
            HINT = 'Para trazer um capítulo novo do modelo, aplique só aquele capítulo.';
  END IF;

  SELECT id, modelo_versao INTO v_modelo, v_versao
  FROM public.editais WHERE eh_modelo;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Não existe edital modelo neste banco.'
      USING ERRCODE = 'EM005',
            HINT = 'A linha do modelo nasce por migration; confira se as migrations foram aplicadas.';
  END IF;

  -- ⚠️ Recusa NOMEANDO os capítulos ocupados. "Não foi possível aplicar" mandaria o autor
  -- procurar em 19 capítulos qual deles tem texto — a dívida do §2 que este repo já pagou
  -- duas vezes.
  SELECT string_agg(DISTINCT capitulo_chave, ', ' ORDER BY capitulo_chave)
    INTO v_ocupados
  FROM public.edital_itens
  WHERE edital_id = p_destino
    AND (p_capitulos_alvo IS NULL OR capitulo_chave = ANY (p_capitulos_alvo));

  IF v_ocupados IS NOT NULL THEN
    RAISE EXCEPTION 'Estes capítulos já têm texto redigido e não serão sobrescritos: %.', v_ocupados
      USING ERRCODE = 'EM003',
            HINT = 'Apague os artigos do capítulo antes de trazer a versão do modelo.';
  END IF;

  -- 🔵 E12 (2026-12-16): `depende_do_capitulo` entra na cópia. Sem ela, o edital absorveria
  -- os artigos territoriais SEM a marca, e eles voltariam a sair com o capítulo desligado.
  -- 🔵 Modelo 1.4 (2026-12-18): `depende_da_regra` também. Sem ela, o edital absorveria os
  -- artigos alternativos (o do "Sim" e o do "Não") SEM a marca, e os dois sairiam juntos.
  -- 🔵 Modelo 1.5 (2026-12-18): `gerado_de` também. Sem ela, o INSERT do artigo gerado seria
  -- recusado pela `chk_edital_item_gerado` e a absorção inteira do modelo falharia.
  INSERT INTO public.edital_itens
    (edital_id, capitulo_chave, ordem, nivel, tipo, texto, ancora, quadro_fonte, gerado_de, depende_do_capitulo, depende_da_regra, created_by)
  SELECT p_destino, capitulo_chave, ordem, nivel, tipo, texto, ancora, quadro_fonte, gerado_de, depende_do_capitulo, depende_da_regra, auth.uid()
  FROM public.edital_itens
  WHERE edital_id = v_modelo
    AND (p_capitulos_alvo IS NULL OR capitulo_chave = ANY (p_capitulos_alvo));

  GET DIAGNOSTICS v_inseridos = ROW_COUNT;

  -- 🔴 NENHUMA linha de `edital_capitulos` é escrita, e isso é decisão registrada.
  --
  -- A linha de capítulo é um OVERRIDE: capítulo sem linha vale pelo padrão do catálogo. Se
  -- o modelo copiasse os overrides, ele LIGARIA `distribuicao_geografica` em todo edital
  -- novo — porque o Edital 004, que é a base do texto, tem territorialidade. Isso é
  -- exatamente o mapa carreira→funcionalidade que o usuário desmentiu em 2026-09-16: toda
  -- peculiaridade é ortogonal, e a carreira pode no máximo sugerir.
  --
  -- O modelo entrega TEXTO para todos os capítulos, inclusive os que nascem desligados. Em
  -- capítulo desligado o texto fica dormente e invisível — `analisarCapitulo` não analisa
  -- capítulo excluído —, e aparece no dia em que o autor ligar o capítulo. O CASO 8 da
  -- bateria guarda esta ausência.

  IF p_capitulos_alvo IS NULL THEN
    UPDATE public.editais
       SET modelo_aplicado_em = now(),
           modelo_versao      = v_versao
     WHERE id = p_destino;
  END IF;

  RETURN v_inseridos;
END;
$$;

REVOKE ALL ON FUNCTION public.aplicar_edital_modelo(UUID, TEXT[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.aplicar_edital_modelo(UUID, TEXT[]) TO authenticated, service_role;
