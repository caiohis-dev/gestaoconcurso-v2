-- ═════════════════════════════════════════════════════════════════════════════════════════
-- Atribuições do cargo (CRUD + ordem) e exclusão de cargo COM SENHA — 2026-12-17
-- ═════════════════════════════════════════════════════════════════════════════════════════
--
-- Pedido do usuário: "cada cargo precisa ter um CRUD para Atribuições. Cada atribuição é uma
-- linha no banco e um cargo pode ter várias. Usuário pode alterar a ordem." E, na mesma
-- decisão: "excluir um cargo leva as atribuições junto (CASCADE). Exija senha para excluir.
-- Se estiver associado a edital ou a candidato, não exclui."
--
-- ─────────────────────────────────────────────────────────────────────────────────────────
-- PARTE 1 — `cargo_atribuicoes`
-- ─────────────────────────────────────────────────────────────────────────────────────────
-- • `cargo_id` ON DELETE CASCADE é ESCOLHA, não omissão (CLAUDE.md §2): decisão do usuário
--   em 2026-12-17. Atribuição é conteúdo do cargo e não tem vida sem ele — o mesmo raciocínio
--   de `cargo_apelidos`. Quem protege o cargo de ser apagado é a RPC da parte 2.
-- • UNIQUE (cargo_id, ordem): duas atribuições não disputam a mesma posição. Por causa dela a
--   reordenação é uma RPC (transação, dois passos) — trocar posições em UPDATEs soltos do
--   cliente esbarraria na UNIQUE no meio da troca, ou deixaria a ordem pela metade.
-- • Sem `ordem` no INSERT, a atribuição vai para o FIM — calculado no banco, sob trava por
--   cargo. Calculado no cliente, duas abas acrescentando juntas leriam o mesmo máximo.
-- • Tabela nasce VAZIA: não há seed nem cirurgia no dump. As atribuições que existem hoje são
--   texto dentro de editais (capítulo `atribuicoes_dos_cargos`), e não se migram sozinhas.

CREATE TABLE public.cargo_atribuicoes (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cargo_id    uuid NOT NULL REFERENCES public.cargos(id) ON DELETE CASCADE,
  texto       text NOT NULL,
  ordem       integer NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  created_by  uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT chk_cargo_atribuicao_texto CHECK (btrim(texto) <> ''),
  CONSTRAINT chk_cargo_atribuicao_ordem CHECK (ordem >= 0),
  CONSTRAINT cargo_atribuicoes_cargo_ordem_key UNIQUE (cargo_id, ordem)
);

COMMENT ON TABLE public.cargo_atribuicoes IS
  'Atribuições do cargo, uma por linha, em ordem. CASCADE com o cargo (decisão de 2026-12-17). Ver migration 20261218012129.';

-- A UNIQUE (cargo_id, ordem) já indexa por cargo_id na frente: serve de índice de apoio à FK
-- (o DELETE em `cargos` não faz seq scan aqui). Não precisa de um segundo índice.

CREATE TRIGGER update_cargo_atribuicoes_updated_at
  BEFORE UPDATE ON public.cargo_atribuicoes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- O fim da lista, sob trava do cargo. A trava é por transação e por cargo
-- (advisory lock): não bloqueia cargos diferentes, e a RPC de reordenar usa a mesma.
CREATE FUNCTION public.cargo_atribuicao_ordem_no_fim()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('cargo_atribuicoes:' || NEW.cargo_id::text));
  IF NEW.ordem IS NULL THEN
    SELECT coalesce(max(a.ordem) + 1, 0) INTO NEW.ordem
      FROM public.cargo_atribuicoes a
     WHERE a.cargo_id = NEW.cargo_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER cargo_atribuicao_ordem_no_fim
  BEFORE INSERT ON public.cargo_atribuicoes
  FOR EACH ROW EXECUTE FUNCTION public.cargo_atribuicao_ordem_no_fim();

-- GRANTs enxutos, como `cargos` (o default privileges da 20260712010000 dá ALL a anon).
REVOKE ALL ON public.cargo_atribuicoes FROM anon;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.cargo_atribuicoes FROM authenticated;

ALTER TABLE public.cargo_atribuicoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view cargo_atribuicoes"
  ON public.cargo_atribuicoes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can insert cargo_atribuicoes"
  ON public.cargo_atribuicoes FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update cargo_atribuicoes"
  ON public.cargo_atribuicoes FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete cargo_atribuicoes"
  ON public.cargo_atribuicoes FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Acrescentar no fim: o caminho do app. É um INSERT sem `ordem` — o trigger acima calcula o
-- fim sob a trava do cargo. Existe como RPC porque, com `ordem` NOT NULL sem default, o tipo
-- gerado para o INSERT a exige, e calculá-la no cliente é justamente o que não se deve fazer.
-- (Um `DEFAULT NULL` explícito não resolve: o Postgres o descarta e não grava default.)
-- SECURITY INVOKER: quem decide se pode é a RLS de INSERT.
CREATE FUNCTION public.acrescentar_atribuicao(p_cargo_id uuid, p_texto text)
RETURNS uuid
LANGUAGE sql
SECURITY INVOKER
SET search_path = public
AS $$
  INSERT INTO public.cargo_atribuicoes (cargo_id, texto, ordem)
  VALUES (p_cargo_id, btrim(p_texto), NULL)
  RETURNING id;
$$;

REVOKE ALL ON FUNCTION public.acrescentar_atribuicao(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.acrescentar_atribuicao(uuid, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.acrescentar_atribuicao(uuid, text) TO authenticated, service_role;

-- Reordenar: a lista INTEIRA de ids do cargo, na ordem nova. Molde de
-- `reordenar_itens_do_capitulo`. SECURITY INVOKER: a RLS de UPDATE é quem diz se pode.
--   CA001 — id que não é atribuição deste cargo (intruso)
--   CA002 — falta atribuição do cargo na lista (a ordem ficaria pela metade)
--   42501 — quem chama não é admin
CREATE FUNCTION public.reordenar_atribuicoes(p_cargo_id uuid, p_ids uuid[])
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

  PERFORM pg_advisory_xact_lock(hashtext('cargo_atribuicoes:' || p_cargo_id::text));

  SELECT count(*) INTO v_intrusos
    FROM unnest(p_ids) AS t(id)
   WHERE NOT EXISTS (SELECT 1 FROM public.cargo_atribuicoes a WHERE a.id = t.id AND a.cargo_id = p_cargo_id);
  SELECT count(*) - count(DISTINCT id) INTO v_repetidos FROM unnest(p_ids) AS t(id);
  IF v_intrusos > 0 OR v_repetidos > 0 THEN
    RAISE EXCEPTION 'CA001: a lista de reordenação tem % atribuição(ões) que não são deste cargo ou repetidas. Recarregue a página e tente de novo.',
      v_intrusos + v_repetidos
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT count(*) INTO v_faltando
    FROM public.cargo_atribuicoes a
   WHERE a.cargo_id = p_cargo_id AND NOT (a.id = ANY (p_ids));
  IF v_faltando > 0 THEN
    RAISE EXCEPTION 'CA002: faltam % atribuição(ões) deste cargo na lista de reordenação — alguém acrescentou outra enquanto você ordenava. Recarregue a página e tente de novo.',
      v_faltando
      USING ERRCODE = 'check_violation';
  END IF;

  -- Dois passos: primeiro todas para uma faixa livre, depois para a posição final. Num passo
  -- só, a troca 0↔1 esbarraria na UNIQUE no meio do caminho.
  UPDATE public.cargo_atribuicoes a
     SET ordem = 1000000 + t.pos
    FROM unnest(p_ids) WITH ORDINALITY AS t(id, pos)
   WHERE a.id = t.id;
  UPDATE public.cargo_atribuicoes a
     SET ordem = t.pos - 1
    FROM unnest(p_ids) WITH ORDINALITY AS t(id, pos)
   WHERE a.id = t.id;
END;
$$;

REVOKE ALL ON FUNCTION public.reordenar_atribuicoes(uuid, uuid[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reordenar_atribuicoes(uuid, uuid[]) FROM anon;
GRANT EXECUTE ON FUNCTION public.reordenar_atribuicoes(uuid, uuid[]) TO authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────────────────
-- PARTE 2 — excluir cargo: só pela RPC, com senha, e nunca se estiver em uso
-- ─────────────────────────────────────────────────────────────────────────────────────────
-- 🔴 A senha só é barreira se for o ÚNICO caminho. Com a policy de DELETE de pé, qualquer
-- admin apagaria o cargo por PostgREST direto, sem senha nenhuma. Por isso a policy cai e o
-- GRANT de DELETE sai de `authenticated`: para quem usa o app, excluir cargo passa a ser só
-- `excluir_cargo()`. `service_role` e `postgres` (scripts, baterias) seguem podendo.
--
-- A senha é conferida como em `encerrar_ocorrencias_unidade` (20261128002649): o JWT de um
-- login por senha traz `amr: [{"method":"password","timestamp":…}]`, e o banco exige que
-- esse login tenha no máximo 5 minutos. A senha nunca trafega para o Postgres; quem a confere
-- é o GoTrue, no `signInWithPassword` que o diálogo faz.
--
-- "Associado a edital ou a candidato não exclui": as FKs RESTRICT já recusariam (são cinco:
-- candidatos e quatro tabelas do edital), mas com 23503 cru, nomeando constraint. A RPC
-- confere antes e diz QUAIS editais / QUANTOS inscritos — a mensagem do banco tem de chegar
-- ao usuário nomeando o que fazer (§2). As FKs continuam lá como rede.
--
-- SQLSTATEs: CA010 sem sessão · CA011 sem permissão · CA012 senha não recente ·
-- CA013 em uso por edital · CA014 em uso por inscritos · P0002 cargo inexistente.
DROP POLICY IF EXISTS "Admins can delete cargos" ON public.cargos;
REVOKE DELETE ON public.cargos FROM authenticated;

CREATE FUNCTION public.excluir_cargo(p_cargo_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_nome text;
  v_editais text;
  v_inscritos integer;
  v_senha_recente boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Sessão não identificada. Entre novamente para excluir o cargo.' USING ERRCODE = 'CA010';
  END IF;
  IF NOT public.has_role(v_uid, 'admin'::app_role) THEN
    RAISE EXCEPTION 'Só um administrador pode excluir cargos.' USING ERRCODE = 'CA011';
  END IF;

  SELECT nome INTO v_nome FROM public.cargos WHERE id = p_cargo_id FOR UPDATE;
  IF v_nome IS NULL THEN
    RAISE EXCEPTION 'Cargo não encontrado — talvez já tenha sido excluído.' USING ERRCODE = 'P0002';
  END IF;

  SELECT string_agg(DISTINCT e.nome, ', ' ORDER BY e.nome) INTO v_editais
    FROM (
      SELECT edital_id FROM public.edital_cargos          WHERE cargo_id = p_cargo_id
      UNION SELECT edital_id FROM public.conteudo_programatico  WHERE cargo_id = p_cargo_id
      UNION SELECT edital_id FROM public.criterios_desempate    WHERE cargo_id = p_cargo_id
      UNION SELECT edital_id FROM public.documentos_investidura WHERE cargo_id = p_cargo_id
    ) u
    JOIN public.editais e ON e.id = u.edital_id;
  IF v_editais IS NOT NULL THEN
    RAISE EXCEPTION 'O cargo "%" está associado ao(s) edital(is) %, e não pode ser excluído. Tire-o desses editais antes.',
      v_nome, v_editais
      USING ERRCODE = 'CA013';
  END IF;

  SELECT count(*) INTO v_inscritos FROM public.candidatos WHERE cargo_id = p_cargo_id;
  IF v_inscritos > 0 THEN
    RAISE EXCEPTION 'O cargo "%" tem % inscrito(s), e não pode ser excluído.', v_nome, v_inscritos
      USING ERRCODE = 'CA014';
  END IF;

  SELECT EXISTS (
    SELECT 1
      FROM jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) AS m
     WHERE m ->> 'method' = 'password'
       AND (m ->> 'timestamp')::bigint >= extract(epoch FROM now())::bigint - 300
  ) INTO v_senha_recente;
  IF NOT v_senha_recente THEN
    RAISE EXCEPTION 'Para excluir o cargo, confirme sua senha novamente.' USING ERRCODE = 'CA012';
  END IF;

  -- Apelidos e atribuições vão junto, por CASCADE (escolhido nas duas FKs).
  DELETE FROM public.cargos WHERE id = p_cargo_id;
END;
$$;

COMMENT ON FUNCTION public.excluir_cargo(uuid) IS
  'Único caminho de exclusão de cargo para authenticated. Admin, senha de no máximo 5 min (amr do JWT), e recusa cargo em edital (CA013) ou com inscritos (CA014). Ver migration 20261218012129.';

REVOKE ALL ON FUNCTION public.excluir_cargo(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.excluir_cargo(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.excluir_cargo(uuid) TO authenticated, service_role;
