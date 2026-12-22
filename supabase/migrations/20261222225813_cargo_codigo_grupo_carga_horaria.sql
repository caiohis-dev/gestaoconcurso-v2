-- ═════════════════════════════════════════════════════════════════════════════
-- O CARGO GANHA CÓDIGO, GRUPO E CARGA HORÁRIA (2026-12-22)
-- ═════════════════════════════════════════════════════════════════════════════
--
-- Pedido do usuário: "Cada cargo deve ter código alfanumérico, grupo alfanumérico, carga
-- horária numérica e carga horária (minutos ou horas), carga horária (semana ou mês)."
--
-- Decisões do usuário (2026-12-22):
--   * O CÓDIGO do cargo é do CADASTRO e NÃO vai para o edital. Não confundir com
--     `edital_cargos.codigo_inscricao` ("MT 22", "EF 4"), que é o código da INSCRIÇÃO para o
--     cargo naquele edital e varia de edital para edital (medido em 2026-09-16,
--     `20260916184254`). São duas coisas, e as duas ficam.
--   * O GRUPO também é só do cadastro.
--   * A CARGA HORÁRIA é do cargo, e o EDITAL A HERDA na inclusão, como cópia EDITÁVEL (o
--     molde da descrição sumária, `20261218155620`, e não o da cópia travada da EC001):
--     o catálogo é global, e o mesmo cargo pode ter carga diferente em outro município.
--   * Hora-aula entra na medida, ao lado de minutos e horas.
--   * Todos OPCIONAIS. Cargos existentes ficam vazios até alguém editá-los.
--
-- Nada a medir: as colunas de `cargos` nascem vazias, e o dump nomeia as colunas em cada
-- INSERT (não as conhece). O domínio de `edital_cargos.carga_horaria_unidade` só CRESCE.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. As colunas do cadastro
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.cargos
  ADD COLUMN codigo text,
  ADD COLUMN grupo text,
  ADD COLUMN carga_horaria_valor numeric(8,2),
  ADD COLUMN carga_horaria_medida text,
  ADD COLUMN carga_horaria_periodo text;

-- "Alfanumérico" = texto, sem opinião de formato (o código de inscrição real tem espaço:
-- "MT 22"). `NULL` é a única forma do vazio, como em `chk_cargo_descricao_sumaria`.
-- ⚠️ SEM unicidade: o usuário não a pediu. Se um dia pedir, é índice único aditivo — e
-- antes MEÇA se já há repetição.
ALTER TABLE public.cargos
  ADD CONSTRAINT chk_cargo_codigo CHECK (codigo IS NULL OR btrim(codigo) <> ''),
  ADD CONSTRAINT chk_cargo_grupo  CHECK (grupo  IS NULL OR btrim(grupo)  <> ''),
  ADD CONSTRAINT chk_cargo_carga_horaria_valor
    CHECK (carga_horaria_valor IS NULL OR carga_horaria_valor > 0),
  ADD CONSTRAINT chk_cargo_carga_horaria_medida
    CHECK (carga_horaria_medida IS NULL OR carga_horaria_medida IN ('MINUTOS', 'HORAS', 'HORAS_AULA')),
  ADD CONSTRAINT chk_cargo_carga_horaria_periodo
    CHECK (carga_horaria_periodo IS NULL OR carga_horaria_periodo IN ('SEMANA', 'MES')),
  -- 🔴 Toda ou nada. "40" sem medida nem período não é carga horária — e copiado para o
  -- edital sairia "40h" no Quadro I, com a unidade inventada pela formatação.
  ADD CONSTRAINT chk_cargo_carga_horaria_completa
    CHECK ((carga_horaria_valor IS NULL) = (carga_horaria_medida IS NULL)
       AND (carga_horaria_medida IS NULL) = (carga_horaria_periodo IS NULL));

COMMENT ON COLUMN public.cargos.codigo IS
  'Código do cargo no cadastro. NÃO é o código de inscrição (edital_cargos.codigo_inscricao, por edital) e não vai para o edital. Migration 20261222225813.';
COMMENT ON COLUMN public.cargos.grupo IS
  'Grupo do cargo no cadastro. Só do cadastro. Migration 20261222225813.';
COMMENT ON COLUMN public.cargos.carga_horaria_valor IS
  'Carga horária: o número. Os três campos são todos ou nenhum (chk_cargo_carga_horaria_completa). O edital a COPIA na inclusão do cargo, como cópia editável.';
COMMENT ON COLUMN public.cargos.carga_horaria_medida IS
  'MINUTOS · HORAS · HORAS_AULA. Ver carga_horaria_valor.';
COMMENT ON COLUMN public.cargos.carga_horaria_periodo IS
  'SEMANA · MES. Ver carga_horaria_valor.';

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. O edital passa a aceitar as 6 combinações
-- ─────────────────────────────────────────────────────────────────────────────
-- O edital guarda a unidade numa coluna só desde a fatia 2. Ela continua assim: separar em
-- duas obrigaria a reescrever as linhas existentes, e o dump (que nomeia a coluna antiga)
-- quebraria o `db reset`. As três novas cobrem o que o cadastro pode mandar.
ALTER TABLE public.edital_cargos DROP CONSTRAINT chk_edital_cargo_carga_unidade;
ALTER TABLE public.edital_cargos
  ADD CONSTRAINT chk_edital_cargo_carga_unidade CHECK (
    carga_horaria_unidade IS NULL
    OR carga_horaria_unidade IN (
      'HORAS_AULA_SEMANAIS', 'HORAS_SEMANAIS', 'HORAS_MENSAIS',
      -- 🔵 2026-12-22
      'HORAS_AULA_MENSAIS', 'MINUTOS_SEMANAIS', 'MINUTOS_MENSAIS'));

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. A herança: AFTER INSERT, e só para linha que chega SEM carga
-- ─────────────────────────────────────────────────────────────────────────────
-- 🔴 POR QUE NÃO NO `BEFORE INSERT` que já copia nome, escolaridade e descrição: o Quadro I
-- grava cada campo por UPSERT (`useEditalCargos.salvar`, ON CONFLICT DO UPDATE), e no
-- conflito o valor "novo" da coluna é o EXCLUDED — que já passou pelo BEFORE INSERT. Se a
-- carga fosse copiada lá, digitar a carga no Quadro I gravaria a do CADASTRO por cima, calado.
-- (A descrição escapa disso porque o upsert não a manda; a carga, o Quadro I manda.)
--
-- O AFTER INSERT NÃO dispara no ramo de conflito do upsert — a linha foi atualizada, não
-- inserida. É o mesmo mecanismo que protege as atribuições editadas (`20261218155620`, 3b).
--
-- 🔴 POR QUE "só se chegar sem carga": o dump carrega `edital_cargos` com a carga que o autor
-- digitou, e as linhas passam por este trigger. Copiar sempre apagaria essa carga com a do
-- cadastro (vazia para todo cargo existente) a cada `db reset` e no bootstrap de produção.
--
-- SECURITY DEFINER, como as outras cópias: não pode depender de o chamador ler `cargos`. O
-- INSERT que dispara isto já passou pela RLS (só admin insere). O UPDATE passa pela EC001,
-- que compara só as três colunas travadas, e a carga não é uma delas.
CREATE FUNCTION public.edital_cargo_copia_a_carga_horaria()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.carga_horaria_valor IS NOT NULL OR NEW.carga_horaria_unidade IS NOT NULL THEN
    RETURN NULL;
  END IF;

  UPDATE public.edital_cargos ec
     SET carga_horaria_valor = c.carga_horaria_valor,
         carga_horaria_unidade = CASE
           WHEN c.carga_horaria_medida = 'HORAS_AULA' AND c.carga_horaria_periodo = 'SEMANA' THEN 'HORAS_AULA_SEMANAIS'
           WHEN c.carga_horaria_medida = 'HORAS_AULA' AND c.carga_horaria_periodo = 'MES'    THEN 'HORAS_AULA_MENSAIS'
           WHEN c.carga_horaria_medida = 'HORAS'      AND c.carga_horaria_periodo = 'SEMANA' THEN 'HORAS_SEMANAIS'
           WHEN c.carga_horaria_medida = 'HORAS'      AND c.carga_horaria_periodo = 'MES'    THEN 'HORAS_MENSAIS'
           WHEN c.carga_horaria_medida = 'MINUTOS'    AND c.carga_horaria_periodo = 'SEMANA' THEN 'MINUTOS_SEMANAIS'
           WHEN c.carga_horaria_medida = 'MINUTOS'    AND c.carga_horaria_periodo = 'MES'    THEN 'MINUTOS_MENSAIS'
         END
    FROM public.cargos c
   WHERE ec.id = NEW.id
     AND c.id = NEW.cargo_id
     AND c.carga_horaria_valor IS NOT NULL;

  RETURN NULL;
END;
$$;

CREATE TRIGGER edital_cargo_copia_a_carga_horaria
  AFTER INSERT ON public.edital_cargos
  FOR EACH ROW EXECUTE FUNCTION public.edital_cargo_copia_a_carga_horaria();

REVOKE ALL ON FUNCTION public.edital_cargo_copia_a_carga_horaria() FROM PUBLIC, anon, authenticated;

-- ⚠️ `puxar_cargo_do_cadastro` NÃO muda: ela troca só as três colunas travadas. Trazer a
-- carga apagaria calado a que o autor ajustou no edital — o mesmo motivo pelo qual ela não
-- traz a descrição. Editais existentes não recebem a carga retroativamente.
