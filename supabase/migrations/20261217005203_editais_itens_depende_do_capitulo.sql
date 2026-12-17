-- ─────────────────────────────────────────────────────────────────────────────────────
-- edital_itens.depende_do_capitulo — o artigo que só sai com outro capítulo incluído (E12)
-- ─────────────────────────────────────────────────────────────────────────────────────
--
-- O caso: os artigos territoriais do modelo (2.2, 2.3, 4.1.3 e um parágrafo dos anexos) citam o
-- capítulo de distribuição geográfica, que nasce desligado. Até aqui o portão os acusava como
-- erro e o operador os apagava à mão em quase todo edital. A restrição territorial é rara
-- (decisão do usuário, 2026-12-16), então o custo caía no caso comum.
--
-- A coluna é a marca. Quem a aplica é a MONTAGEM do documento (`foraDoDocumento`, em
-- src/lib/edital-itens.ts), porque é lá que o documento existe. O banco só guarda a marca, e
-- ela não é barreira de integridade.
--
-- CHECK de formato (chave do catálogo: minúsculas e _) e de não depender do próprio capítulo,
-- que tiraria o artigo junto com o capítulo de qualquer forma. ⚠️ A chave NÃO é conferida
-- contra o catálogo: ele mora no TS. Chave inexistente não tira o artigo, e o linter acusa
-- `depende-de-capitulo-desconhecido`.
--
-- Medido antes: coluna nova, todas as linhas NULL, nada a sanear.

ALTER TABLE public.edital_itens
  ADD COLUMN depende_do_capitulo text;

ALTER TABLE public.edital_itens
  ADD CONSTRAINT chk_edital_item_depende_do_capitulo CHECK (
    depende_do_capitulo IS NULL
    OR (depende_do_capitulo ~ '^[a-z0-9_]+$' AND depende_do_capitulo <> capitulo_chave)
  );

COMMENT ON COLUMN public.edital_itens.depende_do_capitulo IS
  'Chave de capítulo: com ele desligado, o artigo (e os filhos) sai do documento. NULL = sai sempre. A regra é foraDoDocumento (src/lib/edital-itens.ts).';

-- A clonagem do modelo passa a copiar a marca. A função é a de 20260918183433, com UMA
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
  INSERT INTO public.edital_itens
    (edital_id, capitulo_chave, ordem, nivel, tipo, texto, ancora, quadro_fonte, depende_do_capitulo, created_by)
  SELECT p_destino, capitulo_chave, ordem, nivel, tipo, texto, ancora, quadro_fonte, depende_do_capitulo, auth.uid()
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
