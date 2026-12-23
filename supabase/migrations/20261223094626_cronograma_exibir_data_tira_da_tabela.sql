-- Cronograma do edital: a chave "Exibir data" passa a decidir se a ETAPA sai na tabela.
--
-- Mudança pedida pelo usuário em 2026-12-23, no mesmo dia da migration
-- `20261223093726_cronograma_exibir_data`, cujo cabeçalho descreve a primeira versão:
-- desligada, a etapa saía na tabela com "A definir". Agora desligada = fora da tabela.
-- A coluna não muda; só o que ela significa, e é o COMMENT que o diz a quem lê o banco.

COMMENT ON COLUMN public.cronograma_etapas.exibir_data IS
  'true = a etapa sai na tabela do cronograma. false = não sai, a data fica guardada, e os artigos que a citam dizem "data a ser divulgada".';
