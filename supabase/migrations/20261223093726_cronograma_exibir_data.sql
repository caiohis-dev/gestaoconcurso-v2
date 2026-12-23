-- ============================================================================
-- Cronograma do edital: cada etapa diz se a DATA dela é publicada
-- ============================================================================
--
-- Pedido do usuário (2026-12-23): uma chave por item do cronograma, para a etapa sair no
-- edital com ou sem a data preenchida.
--
-- 🔴 "Sem data de propósito" e "sem data porque esqueceram" são estados DIFERENTES, e só esta
-- coluna os separa. Com `true` (o padrão), etapa sem data segue sendo erro no linter — é a
-- proteção contra o "dia XX/xx/2026" do Edital 004. Com `false`, o quadro publica "A definir"
-- e o corpo do edital, "data a ser divulgada".
--
-- Sem CHECK ligando `exibir_data` a `datas`: data gravada com a chave desligada é estado
-- válido (a data fica guardada e volta ao religar). NOT NULL DEFAULT true: as etapas que já
-- existem continuam exatamente como estavam.

ALTER TABLE public.cronograma_etapas
  ADD COLUMN IF NOT EXISTS exibir_data BOOLEAN NOT NULL DEFAULT true;

COMMENT ON COLUMN public.cronograma_etapas.exibir_data IS
  'false = a etapa sai no edital sem a data, de propósito ("A definir"), mesmo que datas esteja preenchida.';
