-- O edital IMPORTA a descrição sumária e as atribuições do cargo (2026-12-18) — etapa 3 de 6.
--
-- Contrato e decisões do usuário: `my_rules/estrutura/modulos/editais/00-modulo.md`, seção
-- "As atribuições do cargo entram no edital". O essencial:
--
--   * Na inclusão do cargo no edital, a descrição (`cargos.descricao_sumaria`, migration
--     20261218154653) e as atribuições (`cargo_atribuicoes`) são COPIADAS, e a cópia
--     "perde a ligação com a tabela de cargos no momento da importação".
--   * A cópia é EDITÁVEL no edital (ao contrário de nome, escolaridade e conselho, que são
--     travados pela EC001), e NÃO tem "Puxar do cadastro".
--   * Remover o cargo do edital leva a cópia junto (decisão F) — a confirmação na tela é a
--     etapa 5. Até lá não há tela que edite a cópia, então nada editado se perde.
--   * Editais existentes não são tratados (decisão C): não há preenchimento retroativo. As
--     linhas de `edital_cargos` que já existem ficam com descrição NULL e lista vazia.
--
-- Nada a medir: coluna e tabela nascem vazias, e o dump nomeia as colunas em cada INSERT.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. A descrição: coluna EDITÁVEL em `edital_cargos`
-- ─────────────────────────────────────────────────────────────────────────────
-- ⚠️ Sem o prefixo `cargo_` de propósito: ele marca a cópia TRAVADA (cargo_nome,
-- cargo_escolaridade_minima, cargo_conselho_classe_obrigatorio), que a EC001 recusa mudar.
-- A EC001 compara só aquelas três colunas, então esta se edita sem tocar no trigger.
--
-- 🔴 O upsert do Quadro I (ON CONFLICT DO UPDATE) NÃO pode mandar esta coluna: o EXCLUDED
-- dela vem do catálogo (o BEFORE INSERT roda antes do conflito), e mandá-la apagaria a
-- descrição editada no edital, calado. `useEditalCargos.salvar` a tira do payload (teste
-- próprio). Não há trava no banco aqui, ao contrário da EC001, porque o banco não distingue
-- "upsert que reescreve" de "edição legítima" — as duas são UPDATE da mesma coluna.
ALTER TABLE public.edital_cargos
  ADD COLUMN descricao_sumaria text,
  ADD CONSTRAINT chk_edital_cargo_descricao_sumaria
    CHECK (descricao_sumaria IS NULL OR btrim(descricao_sumaria) <> '');

COMMENT ON COLUMN public.edital_cargos.descricao_sumaria IS
  'Cópia EDITÁVEL de cargos.descricao_sumaria, feita na inclusão do cargo no edital. Sem ligação com o cadastro depois disso. NULL = sem descrição.';

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. As atribuições: tabela do edital, no molde de `cargo_atribuicoes`
-- ─────────────────────────────────────────────────────────────────────────────
-- CASCADE com a linha do cargo no edital: decisão F. A cópia é da linha — sem ela não há
-- a que pertencer. (As outras filhas de `edital_cargos` são RESTRICT e continuam.)
CREATE TABLE public.edital_cargo_atribuicoes (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edital_cargo_id  uuid NOT NULL REFERENCES public.edital_cargos(id) ON DELETE CASCADE,
  texto            text NOT NULL,
  ordem            integer NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  created_by       uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT chk_edital_cargo_atribuicao_texto CHECK (btrim(texto) <> ''),
  CONSTRAINT chk_edital_cargo_atribuicao_ordem CHECK (ordem >= 0),
  -- também é o índice de apoio à FK
  CONSTRAINT edital_cargo_atribuicoes_linha_ordem_key UNIQUE (edital_cargo_id, ordem)
);

COMMENT ON TABLE public.edital_cargo_atribuicoes IS
  'Atribuições do cargo NO EDITAL: cópia editável de cargo_atribuicoes, feita na inclusão. CASCADE com a linha de edital_cargos. Ver migration 20261218155620.';

CREATE TRIGGER update_edital_cargo_atribuicoes_updated_at
  BEFORE UPDATE ON public.edital_cargo_atribuicoes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Acrescentar vai para o FIM, calculado no banco sob trava da linha (duas abas não leem o
-- mesmo máximo). `ordem` explícita (a cópia da importação) passa direto.
CREATE FUNCTION public.edital_cargo_atribuicao_ordem_no_fim()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('edital_cargo_atribuicoes:' || NEW.edital_cargo_id::text));
  IF NEW.ordem IS NULL THEN
    SELECT coalesce(max(a.ordem) + 1, 0) INTO NEW.ordem
      FROM public.edital_cargo_atribuicoes a
     WHERE a.edital_cargo_id = NEW.edital_cargo_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER edital_cargo_atribuicao_ordem_no_fim
  BEFORE INSERT ON public.edital_cargo_atribuicoes
  FOR EACH ROW EXECUTE FUNCTION public.edital_cargo_atribuicao_ordem_no_fim();

REVOKE ALL ON public.edital_cargo_atribuicoes FROM anon;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.edital_cargo_atribuicoes FROM authenticated;

ALTER TABLE public.edital_cargo_atribuicoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view edital_cargo_atribuicoes"
  ON public.edital_cargo_atribuicoes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can insert edital_cargo_atribuicoes"
  ON public.edital_cargo_atribuicoes FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update edital_cargo_atribuicoes"
  ON public.edital_cargo_atribuicoes FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete edital_cargo_atribuicoes"
  ON public.edital_cargo_atribuicoes FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Acrescentar pela RPC, e não por `.insert`: com `ordem` NOT NULL sem default, o tipo gerado
-- do INSERT exigiria `ordem` (o mesmo motivo de `acrescentar_atribuicao`, 20261218012129).
CREATE FUNCTION public.acrescentar_atribuicao_do_edital(p_edital_cargo_id uuid, p_texto text)
RETURNS uuid
LANGUAGE sql
SECURITY INVOKER
SET search_path = public
AS $$
  INSERT INTO public.edital_cargo_atribuicoes (edital_cargo_id, texto, ordem)
  VALUES (p_edital_cargo_id, btrim(p_texto), NULL)
  RETURNING id;
$$;

REVOKE ALL ON FUNCTION public.acrescentar_atribuicao_do_edital(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.acrescentar_atribuicao_do_edital(uuid, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.acrescentar_atribuicao_do_edital(uuid, text) TO authenticated, service_role;

-- Reordenar: lista INTEIRA, em transação, sob a mesma trava. Mesmos códigos da RPC do
-- cadastro (CA001 intruso/repetido, CA002 incompleta, 42501 não-admin), para a etapa 5
-- reaproveitar `mensagemErroAtribuicao`.
CREATE FUNCTION public.reordenar_atribuicoes_do_edital(p_edital_cargo_id uuid, p_ids uuid[])
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_intrusos integer;
  v_faltando integer;
  v_repetidos integer;
BEGIN
  -- Sem isto, um não-admin "reordenaria" em silêncio: a RLS de UPDATE zera as linhas
  -- afetadas e a função termina com sucesso sem ter feito nada.
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Só um administrador pode reordenar as atribuições.' USING ERRCODE = 'insufficient_privilege';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('edital_cargo_atribuicoes:' || p_edital_cargo_id::text));

  SELECT count(*) INTO v_intrusos
    FROM unnest(p_ids) AS t(id)
   WHERE NOT EXISTS (SELECT 1 FROM public.edital_cargo_atribuicoes a
                      WHERE a.id = t.id AND a.edital_cargo_id = p_edital_cargo_id);
  SELECT count(*) - count(DISTINCT id) INTO v_repetidos FROM unnest(p_ids) AS t(id);
  IF v_intrusos > 0 OR v_repetidos > 0 THEN
    RAISE EXCEPTION 'CA001: a lista de reordenação tem % atribuição(ões) que não são deste cargo no edital ou repetidas. Recarregue a página e tente de novo.',
      v_intrusos + v_repetidos
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT count(*) INTO v_faltando
    FROM public.edital_cargo_atribuicoes a
   WHERE a.edital_cargo_id = p_edital_cargo_id AND NOT (a.id = ANY (p_ids));
  IF v_faltando > 0 THEN
    RAISE EXCEPTION 'CA002: faltam % atribuição(ões) deste cargo na lista de reordenação — alguém acrescentou outra enquanto você ordenava. Recarregue a página e tente de novo.',
      v_faltando
      USING ERRCODE = 'check_violation';
  END IF;

  -- Dois passos (faixa livre, depois final): num passo só, a troca 0↔1 esbarraria na UNIQUE.
  UPDATE public.edital_cargo_atribuicoes a
     SET ordem = 1000000 + t.pos
    FROM unnest(p_ids) WITH ORDINALITY AS t(id, pos)
   WHERE a.id = t.id;
  UPDATE public.edital_cargo_atribuicoes a
     SET ordem = t.pos - 1
    FROM unnest(p_ids) WITH ORDINALITY AS t(id, pos)
   WHERE a.id = t.id;
END;
$$;

REVOKE ALL ON FUNCTION public.reordenar_atribuicoes_do_edital(uuid, uuid[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reordenar_atribuicoes_do_edital(uuid, uuid[]) FROM anon;
GRANT EXECUTE ON FUNCTION public.reordenar_atribuicoes_do_edital(uuid, uuid[]) TO authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. A importação
-- ─────────────────────────────────────────────────────────────────────────────
-- 3a. A descrição entra pelo BEFORE INSERT que já copia nome, escolaridade e conselho
-- (20261218101146). Mesma regra: sobrescreve o que o cliente mandou — a cópia É o cadastro
-- no momento da inclusão. Depois disso, ela se edita (seção 1).
CREATE OR REPLACE FUNCTION public.edital_cargo_copia_do_cargo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cargo public.cargos%ROWTYPE;
BEGIN
  SELECT * INTO v_cargo FROM public.cargos WHERE id = NEW.cargo_id;
  -- ⚠️ Cargo inexistente: recusa AQUI, com o mesmo SQLSTATE e o nome da FK. Deixar para a
  -- FK não funciona — o NOT NULL de `cargo_nome` é conferido antes dela, e o usuário leria
  -- "null value in column cargo_nome" (a bateria pegou isso no caso 13).
  IF NOT FOUND THEN
    RAISE EXCEPTION 'O cargo % não existe no cadastro.', NEW.cargo_id
      USING ERRCODE = 'foreign_key_violation', CONSTRAINT = 'edital_cargos_cargo_id_fkey';
  END IF;
  -- 🔴 Sobrescreve o que o cliente mandou, de propósito: a cópia É o catálogo no momento
  -- da inclusão.
  NEW.cargo_nome := v_cargo.nome;
  NEW.cargo_escolaridade_minima := v_cargo.escolaridade_minima;
  NEW.cargo_conselho_classe_obrigatorio := v_cargo.conselho_classe_obrigatorio;
  -- 🔵 2026-12-18 (20261218155620): a descrição também — mas esta, ao contrário das três
  -- acima, se edita depois no edital.
  NEW.descricao_sumaria := v_cargo.descricao_sumaria;
  RETURN NEW;
END;
$$;

-- 3b. As atribuições entram por um AFTER INSERT: precisam do `id` da linha já gravada.
--
-- 🔴 No upsert do Quadro I com conflito (salvar a vaga de um cargo que já está no edital),
-- o Postgres NÃO dispara AFTER INSERT — a linha não foi inserida, foi atualizada. É isso que
-- impede "salvar uma vaga" de recopiar as atribuições por cima das editadas. A bateria
-- afirma este comportamento (caso de controle), porque é ele que protege a edição.
--
-- Renumera 0, 1, 2…: o cadastro pode ter buracos na `ordem` depois de exclusões.
--
-- SECURITY DEFINER, como a cópia do nome: não pode depender de o chamador conseguir ler
-- `cargo_atribuicoes`. O INSERT em `edital_cargos` que dispara isto já passou pela RLS
-- (só admin insere), então o definer não abre caminho novo.
CREATE FUNCTION public.edital_cargo_copia_as_atribuicoes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.edital_cargo_atribuicoes (edital_cargo_id, texto, ordem, created_by)
  SELECT NEW.id, a.texto, (row_number() OVER (ORDER BY a.ordem, a.id)) - 1, auth.uid()
    FROM public.cargo_atribuicoes a
   WHERE a.cargo_id = NEW.cargo_id;
  RETURN NULL;
END;
$$;

CREATE TRIGGER edital_cargo_copia_as_atribuicoes
  AFTER INSERT ON public.edital_cargos
  FOR EACH ROW EXECUTE FUNCTION public.edital_cargo_copia_as_atribuicoes();

REVOKE ALL ON FUNCTION public.edital_cargo_copia_as_atribuicoes() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.edital_cargo_atribuicao_ordem_no_fim() FROM PUBLIC, anon, authenticated;

-- ⚠️ `puxar_cargo_do_cadastro` NÃO muda: ela troca só as três colunas travadas, e é assim
-- que tem de ficar — se trouxesse a descrição ou as atribuições, apagaria calado o que o
-- autor editou no edital (decisão B: sem ligação depois da importação).
