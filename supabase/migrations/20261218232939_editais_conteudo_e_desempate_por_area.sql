-- ─────────────────────────────────────────────────────────────────────────────────────
-- Editais — o Anexo I e o desempate apontam para a ÁREA de prova; saem as tabelas antigas
-- (Prova Objetiva nova, etapa 6 de 7 — 2026-12-18)
-- ─────────────────────────────────────────────────────────────────────────────────────
--
-- Até aqui a ementa (`conteudo_programatico.nome_disciplina`) e o critério de desempate
-- (`criterios_desempate.disciplina_referencia`) guardavam o NOME da disciplina como texto. As
-- migrations de 2026-09-17 diziam por quê: uma FK para `provas_disciplinas` pendia de cargo, e
-- "um catálogo de disciplinas por edital resolveria — ao custo de migrar a fatia 5". O catálogo
-- agora existe: `edital_areas_prova` (20261218215319). Então:
--
--   · a ementa aponta para a área por FK COMPOSTA `(area_id, edital_id)` — a área é do MESMO
--     edital, garantido pelo banco. O escopo por cargo e o "comum a todos" FICAM: a ementa de
--     "Específica" muda por cargo na mesma prova (Docente I – Matemática × – Português, 002);
--   · o critério "maior pontuação na área" aponta para a área do mesmo jeito;
--   · `conteudo_programatico.ordem` SAI (decisão V): a ordem do anexo é a das ÁREAS no cadastro.
--     A coluna só guardava a ordem de inclusão — a tela nunca reordenou ementa;
--   · `provas_disciplinas` e `provas_objetivas_config` SAEM (decisão G). `regras_vista_prova`,
--     criada na mesma migration da fatia 5, FICA.
--
-- 🔴 DECISÃO U(b) DO USUÁRIO: o nome digitado não tem para onde ir — não há área nenhuma num
-- edital antigo para casar. As ementas e os critérios por disciplina que existirem são APAGADOS
-- junto, com NOTICE dizendo quantos. Medido no banco local (cópia de produção): 0 e 0. Em
-- produção só há editais de teste. Os outros critérios de desempate (idade, jurado, títulos,
-- PCD) não mudam e ficam.
--
-- 🔴 Excluir área com ementa ou critério: RESTRICT (as FKs abaixo), traduzido na tela pelo nome
-- da constraint (`mensagemErroProva`). Nunca CASCADE: levaria a ementa — texto longo — calada.
-- O gatilho PO003 (área em prova) roda ANTES e fala primeiro.
--
-- ⚠️ `criterio_tipo = 'PONTUACAO_DISCIPLINA'` mantém o NOME interno: trocá-lo reescreveria a
-- CHECK `chk_desempate_tipo_da_lista` sem ganho. A tela diz "Maior pontuação na área".

DO $$
DECLARE
  v_ementas   INTEGER;
  v_criterios INTEGER;
  v_matriz    INTEGER;
BEGIN
  SELECT count(*) INTO v_ementas FROM public.conteudo_programatico;
  SELECT count(*) INTO v_criterios FROM public.criterios_desempate WHERE disciplina_referencia IS NOT NULL;
  SELECT (SELECT count(*) FROM public.provas_disciplinas) + (SELECT count(*) FROM public.provas_objetivas_config)
    INTO v_matriz;
  RAISE NOTICE 'Prova Objetiva nova, etapa 6: apagando % ementa(s), % critério(s) de desempate por disciplina e % linha(s) da matriz antiga (decisões U e G).',
    v_ementas, v_criterios, v_matriz;
END $$;

DELETE FROM public.conteudo_programatico;
DELETE FROM public.criterios_desempate WHERE disciplina_referencia IS NOT NULL;

-- ── A ementa ────────────────────────────────────────────────────────────────────────────
DROP INDEX IF EXISTS public.conteudo_programatico_comum_key;
DROP INDEX IF EXISTS public.conteudo_programatico_por_cargo_key;
DROP INDEX IF EXISTS public.idx_conteudo_edital;
ALTER TABLE public.conteudo_programatico
  DROP CONSTRAINT IF EXISTS chk_conteudo_disciplina,
  DROP CONSTRAINT IF EXISTS chk_conteudo_ordem,
  DROP COLUMN nome_disciplina,
  DROP COLUMN ordem,
  ADD COLUMN area_id UUID NOT NULL,
  ADD CONSTRAINT conteudo_programatico_area_fkey
    FOREIGN KEY (area_id, edital_id) REFERENCES public.edital_areas_prova (id, edital_id) ON DELETE RESTRICT;

-- 🔴 Ainda DOIS índices parciais, pela razão de sempre: nulos são distintos, e um UNIQUE comum
-- deixaria duas ementas "comum a todos" da mesma área.
CREATE UNIQUE INDEX conteudo_programatico_comum_key
  ON public.conteudo_programatico (edital_id, area_id) WHERE cargo_id IS NULL;
CREATE UNIQUE INDEX conteudo_programatico_por_cargo_key
  ON public.conteudo_programatico (edital_id, cargo_id, area_id) WHERE cargo_id IS NOT NULL;
CREATE INDEX idx_conteudo_area ON public.conteudo_programatico (area_id, edital_id);

COMMENT ON COLUMN public.conteudo_programatico.area_id IS
  'A área de prova da ementa (FK composta: área do mesmo edital). Desde 2026-12-18; até ali era nome_disciplina, texto.';

-- ── O critério de desempate ─────────────────────────────────────────────────────────────
ALTER TABLE public.criterios_desempate
  DROP CONSTRAINT IF EXISTS chk_desempate_disciplina,
  DROP COLUMN disciplina_referencia,
  ADD COLUMN area_id UUID,
  -- MATCH SIMPLE (o padrão): com area_id nulo a FK não confere nada — é o caso dos critérios
  -- que não são de área.
  ADD CONSTRAINT criterios_desempate_area_fkey
    FOREIGN KEY (area_id, edital_id) REFERENCES public.edital_areas_prova (id, edital_id) ON DELETE RESTRICT,
  -- 🔴 BICONDICIONAL, como a anterior: "maior pontuação na área" sem área é inaplicável, e área
  -- num critério que não a usa é incoerente.
  ADD CONSTRAINT chk_desempate_area CHECK ((criterio_tipo = 'PONTUACAO_DISCIPLINA') = (area_id IS NOT NULL));

CREATE INDEX idx_desempate_area ON public.criterios_desempate (area_id, edital_id) WHERE area_id IS NOT NULL;

COMMENT ON COLUMN public.criterios_desempate.area_id IS
  'A área do critério PONTUACAO_DISCIPLINA (FK composta: área do mesmo edital). Desde 2026-12-18; até ali era disciplina_referencia, texto.';

-- ── As tabelas antigas da matriz por cargo ──────────────────────────────────────────────
DROP TABLE public.provas_disciplinas;
DROP TABLE public.provas_objetivas_config;
