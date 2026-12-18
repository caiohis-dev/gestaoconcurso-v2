-- ─────────────────────────────────────────────────────────────────────────────────────
-- edital_itens.depende_da_regra — o artigo que só sai com uma resposta Sim/Não (modelo 1.4)
-- ─────────────────────────────────────────────────────────────────────────────────────
--
-- 2026-12-18. Até aqui, 15 das 16 chaves das telas do edital não mudavam nada no documento: o
-- texto do modelo era literal. Quem respondia "Não" a "Exige rubrica em todas as folhas" via a
-- resposta na tela e o edital publicado seguia exigindo a rubrica.
--
-- O mecanismo é o da E12 (depende_do_capitulo), estendido: a coluna guarda uma expressão de
-- regras separadas por vírgula, cada uma podendo vir negada por '!'. Ex.: 'prorrogavel',
-- '!prorrogavel', 'isencao_doador,!isencao_redome_ano_vigente'. Quem a APLICA é a montagem do
-- documento (foraDoDocumento, src/lib/edital-itens.ts), com as respostas lidas das tabelas de
-- regras; o catálogo de regras mora no TS (src/lib/edital-regras.ts).
--
-- ⚠️ A CHECK confere só o FORMATO, como a da E12. Regra que não está no catálogo não tira o
-- artigo, e o linter acusa depende-de-regra-desconhecida.
--
-- Medido antes: coluna nova, todas as linhas NULL, nada a sanear.

ALTER TABLE public.edital_itens
  ADD COLUMN depende_da_regra text;

ALTER TABLE public.edital_itens
  ADD CONSTRAINT chk_edital_item_depende_da_regra CHECK (
    depende_da_regra IS NULL
    OR depende_da_regra ~ '^!?[a-z0-9_]+(,!?[a-z0-9_]+)*$'
  );

COMMENT ON COLUMN public.edital_itens.depende_da_regra IS
  'Expressão de regras Sim/Não (a,!b): um termo falso tira o artigo (e os filhos) do documento; termo sem resposta deixa o artigo e o portão acusa. NULL = sai sempre. A regra é foraDoDocumento (src/lib/edital-itens.ts) com o catálogo de src/lib/edital-regras.ts.';

-- A clonagem do modelo passa a copiar a marca. A função é a de 20261217005203, com UMA
-- mudança: a coluna nova no INSERT … SELECT. Assinatura igual; GRANT e COMMENT continuam.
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
  INSERT INTO public.edital_itens
    (edital_id, capitulo_chave, ordem, nivel, tipo, texto, ancora, quadro_fonte, depende_do_capitulo, depende_da_regra, created_by)
  SELECT p_destino, capitulo_chave, ordem, nivel, tipo, texto, ancora, quadro_fonte, depende_do_capitulo, depende_da_regra, auth.uid()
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
