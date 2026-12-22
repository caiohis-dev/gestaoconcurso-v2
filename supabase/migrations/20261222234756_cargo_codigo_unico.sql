-- ═════════════════════════════════════════════════════════════════════════════
-- DOIS CARGOS NÃO TÊM O MESMO CÓDIGO (2026-12-22)
-- ═════════════════════════════════════════════════════════════════════════════
--
-- Decisão do usuário: "cargos não podem ter o mesmo código". A coluna nasceu sem unicidade
-- em `20261222225813` (a pergunta ficou sem resposta naquele dia).
--
-- MEDIDO ANTES: em produção os únicos códigos preenchidos são os 16 da carga das descrições
-- de cargo da PMVR (2026-12-22) — 16 distintos em 16; antes dela, todos NULL (CSV exportado
-- de produção). No banco local, 0 preenchidos. Se mesmo assim houver repetição na hora do
-- push, o CREATE INDEX falha e a migration não entra: falha segura, não perda.
--
-- A comparação ignora maiúsculas e espaços nas pontas — a mesma regra de `nome_chave`
-- (`lower(btrim(nome))`): "ab 1" e " AB 1 " são o mesmo código. Fora isso, o texto é
-- comparado como está ("002.175" e "002175" são códigos DIFERENTES: o usuário decidiu não
-- padronizar o formato).
--
-- NULL não colide com NULL (comportamento padrão do índice único): cargo sem código
-- continua permitido, quantos forem.
--
-- ⚠️ Índice de EXPRESSÃO, e não coluna gerada como `nome_chave`: a coluna gerada existe lá
-- porque o upsert do PostgREST (`?on_conflict=`) só sabe nomear colunas, e a importação faz
-- upsert por nome. Por código ninguém faz upsert; o índice basta.
CREATE UNIQUE INDEX cargos_codigo_sem_caixa_key
  ON public.cargos (lower(btrim(codigo)))
  WHERE codigo IS NOT NULL;

COMMENT ON INDEX public.cargos_codigo_sem_caixa_key IS
  'Dois cargos não têm o mesmo código (ignora maiúsculas e espaços nas pontas). Decisão do usuário, 2026-12-22. Migration 20261222234756.';
