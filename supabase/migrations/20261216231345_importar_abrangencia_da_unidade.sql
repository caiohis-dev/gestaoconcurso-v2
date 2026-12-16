-- ─────────────────────────────────────────────────────────────────────────────────────
-- Editais, territorialidade — importar o Anexo I de uma unidade numa TRANSAÇÃO só
-- (E4 de my_rules/analises/roadmap-editais-consertos.yaml)
-- ─────────────────────────────────────────────────────────────────────────────────────
--
-- 🔴 O DEFEITO: `importarAbrangencia` (useTerritorialidade.tsx) fazia DOIS passos PostgREST —
-- DELETE de todas as ruas da unidade, depois INSERT das novas. Se o segundo falhasse (rede,
-- linha recusada por constraint), o primeiro já tinha valido: a unidade ficava SEM NENHUMA
-- rua, o toast mostrava só o erro do insert e nada dizia que as antigas tinham sumido. É o
-- "vários passos sem transação" do CLAUDE.md §8, no dado que a exportação publica.
--
-- O CONSERTO pelo §2: vários passos → RPC. Ou tudo vale, ou nada.
--
-- ⚠️ SECURITY INVOKER, de propósito (o padrão de `reordenar_itens_do_capitulo`): quem
-- autoriza são as policies da tabela, que exigem `has_role(auth.uid(),'admin')` para DELETE
-- e INSERT. Um não-admin chega ao INSERT e recebe 42501 — e o DELETE, que a RLS já tinha
-- filtrado para zero linhas, volta junto. Não há segunda cópia da regra de papel aqui.
--
-- ⚠️ Medido antes de desenhar (2026-12-16): o Anexo I INTEIRO do Edital 004, como se fosse
-- de uma unidade só, dá 878 linhas e ~71 KiB de JSON. Cabe num POST com folga — o gate da
-- importação de candidatos era 4 MB. Por isso `p_linhas` vai inteiro, sem tabela de preparo.
--
-- O dado entra CRU (decisão de 01/08 e da fatia 7): bairro e logradouro como vieram, sem
-- trim nem parsing. Quem recusa logradouro vazio é `chk_abrangencia_logradouro`, e a
-- recusa desfaz a importação inteira.

CREATE OR REPLACE FUNCTION public.importar_abrangencia_da_unidade(
  p_edital_id          UUID,
  p_unidade_lotacao_id UUID,
  p_linhas             JSONB
) RETURNS INTEGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_n INTEGER;
BEGIN
  -- TA001 — o formato do parâmetro. Sem esta guarda, um objeto ou um escalar faria o
  -- jsonb_array_elements falhar com mensagem do Postgres, que não diz o que mandar.
  IF p_linhas IS NULL OR jsonb_typeof(p_linhas) <> 'array' THEN
    RAISE EXCEPTION
      'TA001: a lista de logradouros tem de ser um array JSON de {bairro, logradouro}.'
      USING ERRCODE = 'invalid_parameter_value';
  END IF;

  -- Duas importações simultâneas da MESMA unidade: sem a trava, cada uma apagaria só as
  -- linhas que enxergava e as duas listas sobreviveriam somadas. A segunda espera a primeira
  -- terminar e então a substitui inteira.
  PERFORM pg_advisory_xact_lock(
    hashtextextended('importar_abrangencia:' || p_edital_id || ':' || p_unidade_lotacao_id, 0));

  -- TROCA TOTAL da unidade, neste edital. As outras unidades e os outros editais não se tocam.
  DELETE FROM public.territorialidade_abrangencia
   WHERE edital_id = p_edital_id
     AND unidade_lotacao_id = p_unidade_lotacao_id;

  -- `ordem` é a posição no array, 0..n-1: a numeração do documento é recalculada, nunca
  -- copiada da colagem.
  INSERT INTO public.territorialidade_abrangencia
    (edital_id, unidade_lotacao_id, bairro, logradouro, ordem)
  SELECT p_edital_id, p_unidade_lotacao_id, l.e ->> 'bairro', l.e ->> 'logradouro', l.pos - 1
    FROM jsonb_array_elements(p_linhas) WITH ORDINALITY AS l(e, pos);

  -- O número volta para quem chamou: quem importa precisa saber quantas entraram.
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n;
END;
$$;

REVOKE ALL ON FUNCTION public.importar_abrangencia_da_unidade(UUID, UUID, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.importar_abrangencia_da_unidade(UUID, UUID, JSONB)
  TO authenticated, service_role;

COMMENT ON FUNCTION public.importar_abrangencia_da_unidade(UUID, UUID, JSONB) IS
  'Troca total do Anexo I de UMA unidade num edital, numa transacao: apaga e reinsere, ou nada muda. SECURITY INVOKER: quem autoriza sao as policies de territorialidade_abrangencia (admin). Devolve o numero de linhas inseridas.';
