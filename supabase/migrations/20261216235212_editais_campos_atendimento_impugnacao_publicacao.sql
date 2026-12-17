-- ─────────────────────────────────────────────────────────────────────────────────────
-- Editais — três campos do documento que eram `{{redigir:}}` (M5, 2026-12-16)
-- ─────────────────────────────────────────────────────────────────────────────────────
--
-- Os capítulos 15 e 16 do modelo pediam por instrução: o local de atendimento ao candidato,
-- o e-mail da impugnação e o órgão oficial de publicação. Medidos nos três editais publicados
-- (002, 003, 004): IGUAIS nos três. Viraram coluna por decisão do usuário, não por variação.
--
-- 🔴 O LOCAL DE ATENDIMENTO NÃO É O ÓRGÃO DEMANDANTE. Os três publicados mandam o candidato
-- ao Departamento de Gestão de Pessoas da Secretaria Municipal de Administração (SMA), Rua 1º
-- de Maio, 106 – Aterrado; o demandante é a Educação (002) ou a Saúde (003, 004). O modelo 1.0
-- escrevia "ao {{campo:orgao_demandante}}" — a migration seguinte corrige o texto.
--
-- Anuláveis e SEM CHECK, como as cinco de 20260918103305: produção tem editais sem estes
-- dados, e dado inválido entra cru (decisão de 01/08) — quem acusa vazio é o linter
-- (`campo-sem-valor`), nomeando o Preâmbulo.

ALTER TABLE public.editais
  ADD COLUMN IF NOT EXISTS local_atendimento_candidato text,
  ADD COLUMN IF NOT EXISTS email_impugnacao text,
  ADD COLUMN IF NOT EXISTS orgao_oficial_publicacao text;

COMMENT ON COLUMN public.editais.local_atendimento_candidato IS
  'Onde o convocado se apresenta (cap. 15) e onde se pede alteracao de dados (cap. 16). NAO e o orgao demandante: nos tres publicados e o Departamento de Gestao de Pessoas da SMA.';
COMMENT ON COLUMN public.editais.email_impugnacao IS
  'E-mail para protocolo de impugnacao do edital (cap. 16). Nao e o e-mail da vista da folha de respostas.';
COMMENT ON COLUMN public.editais.orgao_oficial_publicacao IS
  'Onde a homologacao e divulgada (cap. 16) - ex.: Orgao Oficial do Municipio - Jornal Volta Redonda em Destaque.';
