-- A Prova Objetiva nova: áreas do edital, provas, e cargos/áreas dentro de cada prova
-- (2026-12-18) — etapa 2 de 7.
--
-- Contrato e decisões do usuário: `my_rules/estrutura/modulos/editais/00-modulo.md`, seção
-- "A Prova Objetiva nova". O essencial para o banco:
--
--   A. um cargo fica em UMA prova só                  → UNIQUE(edital_cargo_id)
--   B. duração, tempos, corte e zerar são regra GERAL → uma linha por edital
--   C. o total da prova é a soma das áreas           → NÃO se persiste
--   E. áreas por edital                               → edital_areas_prova.edital_id
--   F. "Prova N" é a posição                          → só `ordem`; o número não se grava
--   H. remover o cargo do Quadro I o tira da prova    → CASCADE deliberado
--   I. excluir a prova apaga SÓ o que é da prova      → CASCADE nos vínculos; o cargo do
--      edital e a área ficam ("não pode excluir um cargo do Edital, mas exclui tudo da prova")
--   J. área em uso não se exclui                      → RESTRICT + mensagem com as provas
--
-- As tabelas antigas (`provas_objetivas_config`, `provas_disciplinas`) continuam até a etapa 6
-- (decisão G: saem sem migrar dado). Nada a medir: tudo nasce vazio.
--
-- 🔵 "Cargo e área do MESMO edital da prova" é FK COMPOSTA, e não trigger como o contrato
-- previa: cada vínculo carrega `edital_id`, e as FKs vão para (id, edital_id) dos pais. É
-- declarativo, e cobre também o UPDATE de `edital_id` num pai já vinculado, que um trigger
-- nas tabelas de vínculo não veria.

-- ─────────────────────────────────────────────────────────────────────────────
-- 0. O alvo da FK composta em `edital_cargos`
-- ─────────────────────────────────────────────────────────────────────────────
-- `id` já é PK, então isto não pode ter violação; existe só para a FK composta ter alvo.
ALTER TABLE public.edital_cargos
  ADD CONSTRAINT edital_cargos_id_edital_key UNIQUE (id, edital_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. As áreas do edital — as colunas do Quadro II, na ordem do cadastro
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.edital_areas_prova (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edital_id   uuid NOT NULL REFERENCES public.editais(id) ON DELETE RESTRICT,
  nome        text NOT NULL,
  ordem       integer NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  created_by  uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT chk_edital_area_prova_nome CHECK (btrim(nome) <> ''),
  CONSTRAINT chk_edital_area_prova_ordem CHECK (ordem >= 0),
  CONSTRAINT edital_areas_prova_edital_ordem_key UNIQUE (edital_id, ordem),
  CONSTRAINT edital_areas_prova_id_edital_key UNIQUE (id, edital_id)
);

-- Mesmo critério de `provas_disciplinas_cargo_nome_key`: caixa e espaço das pontas, NÃO acento.
CREATE UNIQUE INDEX edital_areas_prova_nome_key
  ON public.edital_areas_prova (edital_id, lower(btrim(nome)));

COMMENT ON TABLE public.edital_areas_prova IS
  'Áreas de prova do edital (ex.: Língua Portuguesa). A ordem é a das colunas do Quadro II. Ver migration 20261218215319.';

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. As provas — "Prova N" é a posição pela ordem, nunca gravada
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.edital_provas (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edital_id   uuid NOT NULL REFERENCES public.editais(id) ON DELETE RESTRICT,
  ordem       integer NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  created_by  uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT chk_edital_prova_ordem CHECK (ordem >= 0),
  CONSTRAINT edital_provas_edital_ordem_key UNIQUE (edital_id, ordem),
  CONSTRAINT edital_provas_id_edital_key UNIQUE (id, edital_id)
);

COMMENT ON TABLE public.edital_provas IS
  'Provas do edital. O número publicado ("Prova 1") é a POSIÇÃO pela ordem — buraco depois de excluir não muda nada. Ver migration 20261218215319.';

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. O cargo na prova — decisão A no banco
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.edital_prova_cargos (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edital_id        uuid NOT NULL,
  prova_id         uuid NOT NULL,
  edital_cargo_id  uuid NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  created_by       uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  -- I: excluir a prova leva o VÍNCULO; a linha do cargo no edital fica.
  CONSTRAINT edital_prova_cargos_prova_fkey FOREIGN KEY (prova_id, edital_id)
    REFERENCES public.edital_provas (id, edital_id) ON DELETE CASCADE,
  -- H: remover o cargo do Quadro I o tira da prova.
  CONSTRAINT edital_prova_cargos_cargo_fkey FOREIGN KEY (edital_cargo_id, edital_id)
    REFERENCES public.edital_cargos (id, edital_id) ON DELETE CASCADE,
  -- A: um cargo, uma prova (também é o índice de apoio da FK do cargo).
  CONSTRAINT edital_prova_cargos_cargo_key UNIQUE (edital_cargo_id)
);

CREATE INDEX idx_edital_prova_cargos_prova ON public.edital_prova_cargos (prova_id, edital_id);

COMMENT ON TABLE public.edital_prova_cargos IS
  'Cargo do edital dentro de uma prova. UNIQUE(edital_cargo_id): um cargo em uma prova só. As FKs compostas garantem que prova e cargo são do mesmo edital.';

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. A área na prova, com as questões
-- ─────────────────────────────────────────────────────────────────────────────
-- `quantidade_questoes` pode ficar NULA: no arrasto a área entra na prova antes de o número
-- ser digitado. Quem cobra a falta é o portão (etapa 5), como a regra geral incompleta.
CREATE TABLE public.edital_prova_areas (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edital_id            uuid NOT NULL,
  prova_id             uuid NOT NULL,
  area_id              uuid NOT NULL,
  quantidade_questoes  integer,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  created_by           uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT chk_edital_prova_area_questoes CHECK (quantidade_questoes IS NULL OR quantidade_questoes > 0),
  CONSTRAINT edital_prova_areas_prova_fkey FOREIGN KEY (prova_id, edital_id)
    REFERENCES public.edital_provas (id, edital_id) ON DELETE CASCADE,
  -- J: área em uso não se exclui. O trigger da seção 6 dá a mensagem antes desta FK.
  CONSTRAINT edital_prova_areas_area_fkey FOREIGN KEY (area_id, edital_id)
    REFERENCES public.edital_areas_prova (id, edital_id) ON DELETE RESTRICT,
  CONSTRAINT edital_prova_areas_prova_area_key UNIQUE (prova_id, area_id)
);

CREATE INDEX idx_edital_prova_areas_area ON public.edital_prova_areas (area_id, edital_id);
CREATE INDEX idx_edital_prova_areas_prova ON public.edital_prova_areas (prova_id, edital_id);

COMMENT ON TABLE public.edital_prova_areas IS
  'Área dentro de uma prova, com a quantidade de questões (NULL = ainda não definida; o portão acusa). O total da prova é a soma — não se persiste.';

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. A regra geral do concurso — decisão B
-- ─────────────────────────────────────────────────────────────────────────────
-- As CHECKs são as de `provas_objetivas_config`, que mudam de tabela. Tudo pode ficar nulo
-- enquanto se preenche; quem cobra é o portão.
CREATE TABLE public.edital_regra_prova_objetiva (
  edital_id                           uuid PRIMARY KEY REFERENCES public.editais(id) ON DELETE RESTRICT,
  duracao_minutos                     integer,
  tempo_minimo_permanencia_minutos    integer,
  tempo_minimo_levar_caderno_minutos  integer,
  nota_corte_percentual               numeric(5,2),
  permite_zerar_area                  boolean,
  created_at                          timestamptz NOT NULL DEFAULT now(),
  updated_at                          timestamptz NOT NULL DEFAULT now(),
  created_by                          uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT chk_regra_prova_duracao CHECK (duracao_minutos IS NULL OR duracao_minutos > 0),
  CONSTRAINT chk_regra_prova_permanencia CHECK (tempo_minimo_permanencia_minutos IS NULL OR tempo_minimo_permanencia_minutos >= 0),
  CONSTRAINT chk_regra_prova_caderno CHECK (tempo_minimo_levar_caderno_minutos IS NULL OR tempo_minimo_levar_caderno_minutos >= 0),
  CONSTRAINT chk_regra_prova_corte CHECK (nota_corte_percentual IS NULL
    OR (nota_corte_percentual > 0 AND nota_corte_percentual <= 100)),
  CONSTRAINT chk_regra_prova_permanencia_dentro_da_duracao CHECK (
    tempo_minimo_permanencia_minutos IS NULL OR duracao_minutos IS NULL
    OR tempo_minimo_permanencia_minutos <= duracao_minutos),
  CONSTRAINT chk_regra_prova_caderno_dentro_da_duracao CHECK (
    tempo_minimo_levar_caderno_minutos IS NULL OR duracao_minutos IS NULL
    OR tempo_minimo_levar_caderno_minutos <= duracao_minutos)
);

COMMENT ON TABLE public.edital_regra_prova_objetiva IS
  'Regra geral da prova objetiva do concurso: uma linha por edital, valendo para todas as provas (decisão B).';

-- updated_at
CREATE TRIGGER update_edital_areas_prova_updated_at BEFORE UPDATE ON public.edital_areas_prova
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_edital_provas_updated_at BEFORE UPDATE ON public.edital_provas
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_edital_prova_areas_updated_at BEFORE UPDATE ON public.edital_prova_areas
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_edital_regra_prova_objetiva_updated_at BEFORE UPDATE ON public.edital_regra_prova_objetiva
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. Área em uso: a recusa NOMEIA as provas (J)
-- ─────────────────────────────────────────────────────────────────────────────
-- Sem isto a FK RESTRICT recusaria com um 23503 cru, que não diz onde a área está. O
-- número da prova é calculado aqui como na tela: a posição pela ordem.
CREATE FUNCTION public.edital_area_prova_recusa_exclusao_em_uso()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_numeros integer[];
  v_onde text;
  v_n integer;
BEGIN
  SELECT array_agg(n.numero ORDER BY n.numero) INTO v_numeros
    FROM (SELECT p.id, row_number() OVER (ORDER BY p.ordem)::integer AS numero
            FROM public.edital_provas p WHERE p.edital_id = OLD.edital_id) n
   WHERE EXISTS (SELECT 1 FROM public.edital_prova_areas pa WHERE pa.prova_id = n.id AND pa.area_id = OLD.id);
  IF v_numeros IS NOT NULL THEN
    v_n := array_length(v_numeros, 1);
    -- "na Prova 2" · "nas Provas 1 e 3" · "nas Provas 1, 2 e 4"
    v_onde := CASE WHEN v_n = 1 THEN 'na Prova ' || v_numeros[1]
                   ELSE 'nas Provas ' || array_to_string(v_numeros[1:v_n - 1], ', ') || ' e ' || v_numeros[v_n] END;
    RAISE EXCEPTION 'A área "%" está %. Tire-a das provas antes de excluí-la.', OLD.nome, v_onde
      USING ERRCODE = 'PO003';
  END IF;
  RETURN OLD;
END;
$$;

CREATE TRIGGER edital_area_prova_recusa_exclusao_em_uso
  BEFORE DELETE ON public.edital_areas_prova
  FOR EACH ROW EXECUTE FUNCTION public.edital_area_prova_recusa_exclusao_em_uso();

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. Acrescentar vai para o FIM, sob trava do edital
-- ─────────────────────────────────────────────────────────────────────────────
-- O cliente não manda `ordem`: duas abas leriam o mesmo máximo. As travas são por edital e
-- por tabela — as mesmas chaves que as RPCs de reordenar usam.
CREATE FUNCTION public.edital_prova_ou_area_ordem_no_fim()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext(TG_TABLE_NAME || ':' || NEW.edital_id::text));
  IF NEW.ordem IS NULL THEN
    IF TG_TABLE_NAME = 'edital_provas' THEN
      SELECT coalesce(max(ordem) + 1, 0) INTO NEW.ordem FROM public.edital_provas WHERE edital_id = NEW.edital_id;
    ELSE
      SELECT coalesce(max(ordem) + 1, 0) INTO NEW.ordem FROM public.edital_areas_prova WHERE edital_id = NEW.edital_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER edital_provas_ordem_no_fim BEFORE INSERT ON public.edital_provas
  FOR EACH ROW EXECUTE FUNCTION public.edital_prova_ou_area_ordem_no_fim();
CREATE TRIGGER edital_areas_prova_ordem_no_fim BEFORE INSERT ON public.edital_areas_prova
  FOR EACH ROW EXECUTE FUNCTION public.edital_prova_ou_area_ordem_no_fim();

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. Permissão: autenticado lê, admin escreve, anon sem GRANT
-- ─────────────────────────────────────────────────────────────────────────────
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['edital_areas_prova', 'edital_provas', 'edital_prova_cargos',
                           'edital_prova_areas', 'edital_regra_prova_objetiva'] LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM anon', t);
    EXECUTE format('REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.%I FROM authenticated', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "Authenticated can view %s" ON public.%I FOR SELECT TO authenticated USING (true)', t, t);
    EXECUTE format('CREATE POLICY "Admins can insert %s" ON public.%I FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), ''admin''::app_role))', t, t);
    EXECUTE format('CREATE POLICY "Admins can update %s" ON public.%I FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), ''admin''::app_role)) WITH CHECK (public.has_role(auth.uid(), ''admin''::app_role))', t, t);
    EXECUTE format('CREATE POLICY "Admins can delete %s" ON public.%I FOR DELETE TO authenticated USING (public.has_role(auth.uid(), ''admin''::app_role))', t, t);
  END LOOP;
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 9. RPCs: acrescentar (sem `ordem`) e reordenar (lista inteira, em transação)
-- ─────────────────────────────────────────────────────────────────────────────
-- Acrescentar pela RPC, e não por `.insert`: com `ordem` NOT NULL sem default, o tipo gerado
-- do INSERT exigiria `ordem` (o motivo de `acrescentar_atribuicao_do_edital`).
CREATE FUNCTION public.acrescentar_prova_do_edital(p_edital_id uuid)
RETURNS uuid
LANGUAGE sql
SECURITY INVOKER
SET search_path = public
AS $$
  INSERT INTO public.edital_provas (edital_id, ordem) VALUES (p_edital_id, NULL) RETURNING id;
$$;

CREATE FUNCTION public.acrescentar_area_prova_do_edital(p_edital_id uuid, p_nome text)
RETURNS uuid
LANGUAGE sql
SECURITY INVOKER
SET search_path = public
AS $$
  INSERT INTO public.edital_areas_prova (edital_id, nome, ordem) VALUES (p_edital_id, btrim(p_nome), NULL) RETURNING id;
$$;

-- Reordenar provas OU áreas do edital. `p_tabela` é fechado ('edital_provas' |
-- 'edital_areas_prova'); o SQL dinâmico usa %I sobre esse valor já conferido.
-- Códigos: PO004 intruso/repetido, PO005 incompleta (alguém mexeu ao mesmo tempo),
-- 42501 não-admin (sem isto a RLS zeraria o UPDATE e a função terminaria "com sucesso").
CREATE FUNCTION public.reordenar_do_edital(p_tabela text, p_edital_id uuid, p_ids uuid[])
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_intrusos integer;
  v_repetidos integer;
  v_faltando integer;
  v_o_que text;
BEGIN
  IF p_tabela NOT IN ('edital_provas', 'edital_areas_prova') THEN
    RAISE EXCEPTION 'Tabela de reordenação desconhecida: %', p_tabela USING ERRCODE = 'invalid_parameter_value';
  END IF;
  v_o_que := CASE p_tabela WHEN 'edital_provas' THEN 'prova(s)' ELSE 'área(s)' END;

  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Só um administrador pode mudar a ordem.' USING ERRCODE = 'insufficient_privilege';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext(p_tabela || ':' || p_edital_id::text));

  EXECUTE format('SELECT count(*) FROM unnest($1) AS t(id)
                   WHERE NOT EXISTS (SELECT 1 FROM public.%I x WHERE x.id = t.id AND x.edital_id = $2)', p_tabela)
    INTO v_intrusos USING p_ids, p_edital_id;
  SELECT count(*) - count(DISTINCT id) INTO v_repetidos FROM unnest(p_ids) AS t(id);
  IF v_intrusos > 0 OR v_repetidos > 0 THEN
    RAISE EXCEPTION 'A lista tem % % que não são deste edital ou repetidas. Recarregue a página e tente de novo.',
      v_intrusos + v_repetidos, v_o_que USING ERRCODE = 'PO004';
  END IF;

  EXECUTE format('SELECT count(*) FROM public.%I x WHERE x.edital_id = $1 AND NOT (x.id = ANY ($2))', p_tabela)
    INTO v_faltando USING p_edital_id, p_ids;
  IF v_faltando > 0 THEN
    RAISE EXCEPTION 'Faltam % % na lista — alguém mexeu enquanto você ordenava. Recarregue a página e tente de novo.',
      v_faltando, v_o_que USING ERRCODE = 'PO005';
  END IF;

  -- Dois passos (faixa livre, depois final): num passo só, a troca 0↔1 esbarraria na UNIQUE.
  EXECUTE format('UPDATE public.%I x SET ordem = 1000000 + t.pos
                    FROM unnest($1) WITH ORDINALITY AS t(id, pos) WHERE x.id = t.id', p_tabela) USING p_ids;
  EXECUTE format('UPDATE public.%I x SET ordem = t.pos - 1
                    FROM unnest($1) WITH ORDINALITY AS t(id, pos) WHERE x.id = t.id', p_tabela) USING p_ids;
END;
$$;

REVOKE ALL ON FUNCTION public.acrescentar_prova_do_edital(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.acrescentar_area_prova_do_edital(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.reordenar_do_edital(text, uuid, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.acrescentar_prova_do_edital(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.acrescentar_area_prova_do_edital(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reordenar_do_edital(text, uuid, uuid[]) TO authenticated, service_role;
