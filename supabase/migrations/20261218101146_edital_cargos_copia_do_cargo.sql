-- ═════════════════════════════════════════════════════════════════════════════
-- O EDITAL GUARDA A PRÓPRIA CÓPIA DO CARGO (2026-12-18)
-- ═════════════════════════════════════════════════════════════════════════════
--
-- Decisão do usuário: "O Edital deve herdar atributos e salvar na tabela de Edital sem
-- depender da tabela de origem. Sempre. Isso alteraria um edital numa tela que não é a do
-- Edital. Esse comportamento não pode ocorrer em nenhuma circunstância."
--
-- 🔴 O ACHADO. Até aqui `edital_cargos` guardava só `cargo_id`, e nome, escolaridade e
-- conselho eram lidos AO VIVO de `cargos` em 11 lugares do módulo Editais. Renomear um
-- cargo, ou trocar a escolaridade dele, na tela de Cargos mudava o texto de todo edital
-- que o usava — inclusive um já publicado, na próxima exportação — sem ninguém abrir o
-- edital. A decisão D2 (2026-09-16, "cargos é a fonte de verdade, não se duplica") foi
-- REVISTA aqui: o catálogo continua sendo a fonte, mas só no momento da INCLUSÃO.
--
-- O DESENHO:
--   1. Três colunas de cópia em `edital_cargos`, com o mesmo domínio do catálogo.
--   2. BEFORE INSERT copia de `cargos`, SEMPRE, ignorando o que o cliente mandar. A cópia
--      vale por qualquer caminho (PostgREST, script, service_role), não só pela tela.
--   3. BEFORE UPDATE recusa mexer na cópia (EC001) e trocar o `cargo_id` (EC002). A cópia
--      NÃO é editável na tela do edital (decisão do usuário, B = não).
--   4. A ÚNICA forma de atualizar a cópia é a RPC `puxar_cargo_do_cadastro`, chamada de
--      DENTRO do edital — "puxar do cadastro" (decisão A). Ela troca só os três campos;
--      vagas, taxa e vencimento ficam. Remover e incluir de novo apagaria tudo isso.
--
-- ⚠️ Atribuições NÃO entram aqui (decisão C): o edital ainda não as lê. Quando ler, a
-- cópia segue o mesmo desenho, numa tabela do edital.
-- ⚠️ Candidatos continuam lendo `cargos.nome` ao vivo (decisão D): a CG001 já impede
-- renomear cargo com inscritos.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. As colunas
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.edital_cargos
  ADD COLUMN cargo_nome text,
  ADD COLUMN cargo_escolaridade_minima text,
  ADD COLUMN cargo_conselho_classe_obrigatorio text;

-- O mesmo domínio de `chk_cargo_escolaridade_minima`.
ALTER TABLE public.edital_cargos
  ADD CONSTRAINT chk_edital_cargo_escolaridade_minima
  CHECK (cargo_escolaridade_minima IS NULL
         OR cargo_escolaridade_minima IN ('FUNDAMENTAL', 'MEDIO', 'TECNICO', 'SUPERIOR'));

ALTER TABLE public.edital_cargos
  ADD CONSTRAINT chk_edital_cargo_nome_preenchido CHECK (btrim(cargo_nome) <> '');

-- O conselho: o mesmo par de `cargos` (migration 20261218000002) — coluna GERADA sem o
-- sentinela 'NENHUM' e FK RESTRICT para o cadastro. Sem ela, excluir um conselho que só o
-- edital ainda cita deixaria a cópia apontando para o nada, e o checklist de investidura
-- ofereceria a certidão de um conselho que não existe mais no cadastro.
ALTER TABLE public.edital_cargos
  ADD COLUMN cargo_conselho_classe_sigla text
    GENERATED ALWAYS AS (NULLIF(cargo_conselho_classe_obrigatorio, 'NENHUM')) STORED;

ALTER TABLE public.edital_cargos
  ADD CONSTRAINT edital_cargos_cargo_conselho_classe_sigla_fkey
  FOREIGN KEY (cargo_conselho_classe_sigla) REFERENCES public.conselhos_classe(sigla)
  ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX idx_edital_cargos_conselho_sigla ON public.edital_cargos (cargo_conselho_classe_sigla);

COMMENT ON COLUMN public.edital_cargos.cargo_nome IS
  'Cópia de cargos.nome feita na INCLUSÃO (trigger). Mudar o cargo no catálogo NÃO muda o edital; só puxar_cargo_do_cadastro atualiza. Migration 20261218101146.';
COMMENT ON COLUMN public.edital_cargos.cargo_escolaridade_minima IS
  'Cópia de cargos.escolaridade_minima feita na INCLUSÃO. Ver cargo_nome.';
COMMENT ON COLUMN public.edital_cargos.cargo_conselho_classe_obrigatorio IS
  'Cópia de cargos.conselho_classe_obrigatorio feita na INCLUSÃO. null = não declarado, NENHUM = não exige, sigla = exige. Ver cargo_nome.';

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. O preenchimento das linhas que já existem
-- ─────────────────────────────────────────────────────────────────────────────
-- ⚠️ É schema, não correção de dado: a coluna nasce aqui e precisa nascer preenchida para
-- receber o NOT NULL logo abaixo. Em base vazia (db reset local) é no-op, e as linhas que o
-- dump trouxer passam pelo trigger de INSERT, que copia sozinho.
UPDATE public.edital_cargos ec
   SET cargo_nome = c.nome,
       cargo_escolaridade_minima = c.escolaridade_minima,
       cargo_conselho_classe_obrigatorio = c.conselho_classe_obrigatorio
  FROM public.cargos c
 WHERE c.id = ec.cargo_id;

ALTER TABLE public.edital_cargos ALTER COLUMN cargo_nome SET NOT NULL;

-- ⚠️ O DEFAULT '' NUNCA fica gravado: o trigger de INSERT sempre o sobrescreve (ou recusa), e
-- a `chk_edital_cargo_nome_preenchido` recusaria o vazio se um dia não sobrescrevesse. Ele
-- existe só para os tipos gerados não exigirem `cargo_nome` no insert do app — que não deve
-- mandá-lo, porque a cópia é do banco. (Precedente: `acrescentar_atribuicao`, 20261218012129.)
ALTER TABLE public.edital_cargos ALTER COLUMN cargo_nome SET DEFAULT '';

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. INSERT copia do catálogo — sempre
-- ─────────────────────────────────────────────────────────────────────────────
-- SECURITY DEFINER: a cópia não pode depender de o chamador conseguir LER o cargo. Hoje a
-- leitura de `cargos` é livre para authenticated, mas uma RLS futura mais estreita faria a
-- cópia sair NULL e o NOT NULL recusar com uma mensagem que não diz por quê.
CREATE FUNCTION public.edital_cargo_copia_do_cargo()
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
  -- da inclusão. Aceitar valor do cliente seria tornar a cópia editável por PostgREST
  -- direto, que é o que a decisão B recusa.
  NEW.cargo_nome := v_cargo.nome;
  NEW.cargo_escolaridade_minima := v_cargo.escolaridade_minima;
  NEW.cargo_conselho_classe_obrigatorio := v_cargo.conselho_classe_obrigatorio;
  RETURN NEW;
END;
$$;

CREATE TRIGGER edital_cargo_copia_do_cargo
  BEFORE INSERT ON public.edital_cargos
  FOR EACH ROW EXECUTE FUNCTION public.edital_cargo_copia_do_cargo();

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. UPDATE não mexe na cópia nem troca o cargo
-- ─────────────────────────────────────────────────────────────────────────────
-- ⚠️ O upsert do `useEditalCargos` (ON CONFLICT DO UPDATE) passa por aqui: ele só manda as
-- colunas do formulário, então a cópia chega igual e passa. Se um dia o cliente incluir a
-- cópia no payload, o EXCLUDED dela já vem do catálogo (o BEFORE INSERT roda antes do
-- conflito) — e seria um "puxar do cadastro" calado. Este trigger o recusa.
--
-- A RPC abaixo é a única exceção, e se identifica por uma configuração LOCAL à transação.
-- `set_config` não é alcançável pelo PostgREST (só o schema public é exposto), então um
-- cliente não consegue ligá-la sem passar pela RPC.
CREATE FUNCTION public.edital_cargo_recusa_mexer_na_copia()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.cargo_id IS DISTINCT FROM OLD.cargo_id THEN
    RAISE EXCEPTION 'Não se troca o cargo de uma linha do Quadro I. Remova o cargo do edital e inclua o outro.'
      USING ERRCODE = 'EC002';
  END IF;

  IF (NEW.cargo_nome, NEW.cargo_escolaridade_minima, NEW.cargo_conselho_classe_obrigatorio)
       IS DISTINCT FROM
     (OLD.cargo_nome, OLD.cargo_escolaridade_minima, OLD.cargo_conselho_classe_obrigatorio)
     AND coalesce(current_setting('app.puxar_cargo_do_cadastro', true), '') <> 'on' THEN
    RAISE EXCEPTION 'Nome, escolaridade e conselho do cargo no edital são a cópia feita na inclusão e não se editam. Para trazer o cadastro atual, use "Puxar do cadastro" no Quadro I do edital.'
      USING ERRCODE = 'EC001';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER edital_cargo_recusa_mexer_na_copia
  BEFORE UPDATE ON public.edital_cargos
  FOR EACH ROW EXECUTE FUNCTION public.edital_cargo_recusa_mexer_na_copia();

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. "Puxar do cadastro" — a única forma de atualizar a cópia
-- ─────────────────────────────────────────────────────────────────────────────
-- SECURITY INVOKER: a RLS de UPDATE (admin) vale. Mas RLS que zera linhas termina "com
-- sucesso" sem fazer nada — por isso a checagem de papel e de linha encontrada é explícita.
CREATE FUNCTION public.puxar_cargo_do_cadastro(p_edital_cargo_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_linhas integer;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Só administrador atualiza o cargo de um edital.'
      USING ERRCODE = '42501';
  END IF;

  PERFORM set_config('app.puxar_cargo_do_cadastro', 'on', true);

  UPDATE public.edital_cargos ec
     SET cargo_nome = c.nome,
         cargo_escolaridade_minima = c.escolaridade_minima,
         cargo_conselho_classe_obrigatorio = c.conselho_classe_obrigatorio
    FROM public.cargos c
   WHERE ec.id = p_edital_cargo_id
     AND c.id = ec.cargo_id;
  GET DIAGNOSTICS v_linhas = ROW_COUNT;

  -- Desliga já: o resto da transação não herda a exceção.
  PERFORM set_config('app.puxar_cargo_do_cadastro', '', true);

  IF v_linhas = 0 THEN
    RAISE EXCEPTION 'Este cargo não está mais no edital. Recarregue a página.'
      USING ERRCODE = 'P0002';
  END IF;
END;
$$;

COMMENT ON FUNCTION public.puxar_cargo_do_cadastro(uuid) IS
  'Atualiza a cópia (nome, escolaridade, conselho) de um cargo do edital a partir do catálogo. Única exceção ao EC001. Vagas, taxa e vencimento não mudam. Migration 20261218101146.';

REVOKE ALL ON FUNCTION public.puxar_cargo_do_cadastro(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.puxar_cargo_do_cadastro(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.puxar_cargo_do_cadastro(uuid) TO authenticated, service_role;

-- As funções de trigger não são chamáveis como RPC por ninguém.
REVOKE ALL ON FUNCTION public.edital_cargo_copia_do_cargo() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.edital_cargo_recusa_mexer_na_copia() FROM PUBLIC, anon, authenticated;
