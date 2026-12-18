-- Descrição sumária do cargo (2026-12-18) — etapa 2 de "o edital importa as atribuições".
--
-- O bloco de cada cargo no capítulo "Das Atribuições dos Cargos" do modelo tem quatro partes:
-- o nome, a DESCRIÇÃO SUMÁRIA (um parágrafo sem número), "Atribuições:" e as alíneas. As
-- atribuições já têm tabela (`cargo_atribuicoes`, migration 20261218012129); a descrição não
-- tinha onde morar. Decisão do usuário: ela vem do cadastro, como o resto do bloco, e é
-- copiada para o edital quando o cargo entra nele (etapa 3). Ver `editais/00-modulo.md`,
-- seção "As atribuições do cargo entram no edital".
--
-- NULL = ainda não escrita. A CHECK recusa o texto só de espaços, para "vazio" ter UMA forma
-- só — o portão do edital (etapa 4) pergunta "tem descrição?", e `''` responderia sim.
--
-- Nada a medir: a coluna nasce vazia. E o dump nomeia as colunas em cada INSERT, então uma
-- coluna NOVA não o quebra (o que quebra é DROP COLUMN).
--
-- Não precisa de policy nem de mudança na CG001: o UPDATE de admin já é coberto por
-- "Admins can update cargos", e o trigger `cargos_recusa_alterar_com_inscritos` só tranca a
-- troca do NOME (desde 20260916184254) — cargo com inscritos pode ganhar descrição.

ALTER TABLE public.cargos
  ADD COLUMN descricao_sumaria text,
  ADD CONSTRAINT chk_cargo_descricao_sumaria
    CHECK (descricao_sumaria IS NULL OR btrim(descricao_sumaria) <> '');

COMMENT ON COLUMN public.cargos.descricao_sumaria IS
  'O parágrafo que abre o bloco do cargo no capítulo de atribuições do edital. NULL = não escrita. Copiada para o edital na inclusão do cargo.';
