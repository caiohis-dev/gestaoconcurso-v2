-- ═══════════════════════════════════════════════════════════════════════════════════
-- Conselhos de classe viram CADASTRO (tabela própria, com CRUD) — 2026-12-17
-- ═══════════════════════════════════════════════════════════════════════════════════
--
-- Até aqui, "conselho de classe" era uma lista de 14 siglas repetida em QUATRO lugares:
-- `chk_cargo_conselho_classe` (cargos), `chk_doc_inv_conselho` (documentos_investidura),
-- `CONSELHOS` em `edital-investidura.ts` e outra `CONSELHOS` em `QuadroDeCargos.tsx`.
-- Acrescentar o CAU (Arquiteto) exigia migration + duas edições de código, e nada
-- garantia que as quatro concordassem.
--
-- O usuário pediu cadastro próprio, com endereço, telefone e e-mail da unidade do
-- conselho (a de Volta Redonda quando existe; senão a mais próxima, ou a sede).
--
-- O QUE MUDA NAS DUAS TABELAS QUE JÁ USAVAM A SIGLA:
--
--   * `cargos.conselho_classe_obrigatorio` NÃO muda de forma: continua texto com três
--     estados (NULL = não declarado · 'NENHUM' = declarado, não exige · sigla = exige).
--     O que sai é a CHECK de lista fechada; no lugar dela entra uma coluna GERADA
--     `conselho_classe_sigla = NULLIF(conselho_classe_obrigatorio, 'NENHUM')` com FK
--     para `conselhos_classe(sigla)`.
--
--     🔴 Por que coluna gerada e não FK direta: 'NENHUM' é AFIRMAÇÃO ("não exige"), não
--     conselho. Uma FK direta obrigaria a cadastrar um conselho chamado NENHUM — e ele
--     apareceria na tela de cadastro, poderia ser editado, excluído... A gerada tira o
--     sentinela do caminho e deixa a FK valer para todo o resto. Conferido no banco
--     local antes de escrever: COREN, 'NENHUM' e NULL entram; 'XYZ' é recusado; apagar
--     ou renomear um conselho em uso é recusado.
--
--   * `documentos_investidura.conselho_exigido`: a CHECK vira FK. 'NENHUM' continua
--     recusado (não existe linha 'NENHUM' — a CHECK de sigla abaixo o proíbe), agora por
--     `foreign_key_violation` e não mais por `check_violation`. A bateria
--     `bateria-edital-investidura.sql` (CASO 6b) foi ajustada no mesmo passe.
--
-- 🔴 AS DUAS FKs SÃO RESTRICT, nos dois sentidos (DELETE e UPDATE da sigla). Conselho em
-- uso por cargo ou documento não se exclui nem troca de sigla — e a mensagem do banco
-- chega traduzida à tela (`mensagemErroConselho`). ON UPDATE CASCADE nem seria possível
-- para a coluna gerada.
--
-- ⚠️ AS LINHAS INICIAIS VÃO NESTA MIGRATION, e é exceção consciente ao §3 do CLAUDE.md
-- ("dado não vai em migration"). Elas não corrigem dado existente: são o domínio que já
-- estava escrito nas CHECKs, e a FK de `cargos` só pode ser criada com elas presentes —
-- em produção `cargos` NÃO está vazia quando o `db push` roda. As 14 siglas antigas
-- entram TODAS (nenhum valor que a CHECK aceitava pode ficar órfão), mais as 4 que os
-- cargos atuais pediam: CAU, CRBio, CRBM, CREFITO.
--
-- ⚠️ Endereços e telefones vieram de pesquisa na internet em 2026-12-17 e ENVELHECEM.
-- Os duvidosos estão marcados em `observacao` — a tela mostra.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. A tabela
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.conselhos_classe (
  -- A sigla é a chave natural e é ela que as duas tabelas gravam (texto, não uuid): é
  -- o que já estava lá, e trocar por uuid obrigaria a reescrever os dois domínios e os
  -- leitores do edital.
  sigla       text PRIMARY KEY,
  nome        text NOT NULL,
  -- "COREN-RJ", "CRP-05", "CREF1"... — a jurisdição que atende o RJ.
  regional    text,
  -- "Subseção de Volta Redonda", "Sede (Rio de Janeiro)"...
  unidade     text,
  endereco    text,
  telefone    text,
  email       text,
  site        text,
  observacao  text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  created_by  uuid REFERENCES auth.users(id) ON DELETE SET NULL,

  -- 🔴 Só LETRAS, de 2 a 10. Não é capricho de formato: a sigla vira expressão regular
  -- em `conselhoNoTexto` (casa como palavra inteira no texto livre do documento) e vira
  -- texto do edital ("Certidão Nada Consta do COREN"). Hífen ou número nela quebrariam
  -- as duas coisas. A regional ("COREN-RJ") tem campo próprio.
  CONSTRAINT chk_conselho_sigla CHECK (sigla ~ '^[A-Za-z]{2,10}$'),
  -- 'NENHUM' é o sentinela de `cargos` ("declarado, não exige"). Um conselho com essa
  -- sigla faria a afirmação "não exige" virar "exige o conselho NENHUM".
  CONSTRAINT chk_conselho_sigla_nao_sentinela CHECK (upper(sigla) <> 'NENHUM'),
  CONSTRAINT chk_conselho_nome CHECK (btrim(nome) <> '')
  -- ⚠️ SEM CHECK de formato para e-mail e telefone, de propósito: é a decisão de 01/08
  -- ("dado inválido entra cru") e o telefone frequentemente leva dois números.
);

-- "CRM" e "crm" seriam o mesmo conselho para quem lê, e a heurística do texto compara
-- sem caixa. A PK sozinha deixaria os dois entrarem.
CREATE UNIQUE INDEX conselhos_classe_sigla_sem_caixa_key ON public.conselhos_classe (upper(sigla));

CREATE TRIGGER update_conselhos_classe_updated_at
  BEFORE UPDATE ON public.conselhos_classe
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

COMMENT ON TABLE public.conselhos_classe IS
  'Cadastro dos conselhos de classe (2026-12-17). A sigla e referenciada por cargos.conselho_classe_sigla (gerada) e documentos_investidura.conselho_exigido, ambas FK RESTRICT.';

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. GRANTs e RLS — o mesmo desenho de `cargos`
-- ─────────────────────────────────────────────────────────────────────────────
-- ⚠️ O ALTER DEFAULT PRIVILEGES de 20260712010000 dá GRANT ALL a anon e authenticated em
-- toda tabela nova. Tirar de anon é o que impede leitura sem login (o vazamento de 07/2026
-- foi exatamente policy + GRANT abertos).
REVOKE ALL ON public.conselhos_classe FROM anon;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.conselhos_classe FROM authenticated;

ALTER TABLE public.conselhos_classe ENABLE ROW LEVEL SECURITY;

-- Leitura para todo autenticado: o checklist de investidura e o editor do edital leem.
CREATE POLICY "Authenticated can view conselhos_classe"
  ON public.conselhos_classe FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can insert conselhos_classe"
  ON public.conselhos_classe FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update conselhos_classe"
  ON public.conselhos_classe FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete conselhos_classe"
  ON public.conselhos_classe FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. As linhas iniciais (ver o cabeçalho: são o domínio das CHECKs que saem)
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO public.conselhos_classe
  (sigla, nome, regional, unidade, endereco, telefone, email, site, observacao)
VALUES
  ('COREN', 'Conselho Regional de Enfermagem', 'COREN-RJ', 'Subseção de Volta Redonda',
   'Largo 9 de Abril, 27, salas 813/815, Ed. Cecisa II, Vila Santa Cecília, Volta Redonda/RJ, CEP 27260-180',
   '(24) 3342-7210', 'voltaredonda@coren-rj.org.br', 'https://www.coren-rj.org.br',
   'Telefone tirado de listas antigas do próprio Coren-RJ; a central da sede é (21) 3232-3232.'),
  ('CRM', 'Conselho Regional de Medicina', 'CREMERJ', 'Delegacia de Volta Redonda',
   'Av. Sete de Setembro, 300, sala 204, Ed. Independência, Aterrado, Volta Redonda/RJ, CEP 27213-160',
   '(21) 3184-7154', 'voltaredonda@crm-rj.gov.br', 'https://portal.cremerj.org.br', NULL),
  ('CREF', 'Conselho Regional de Educação Física', 'CREF1 (RJ/ES)', 'Sede (Rio de Janeiro)',
   'Rua Adolfo Mota, 104, Tijuca, Rio de Janeiro/RJ, CEP 20540-100',
   '(21) 2569-2398', 'atendimentocref1@cref1.org.br', 'https://www.cref1.org.br',
   'O posto do Sul Fluminense (Rua 60, 363, Volta Redonda) aparece em fontes antigas e pode estar fechado.'),
  ('OAB', 'Ordem dos Advogados do Brasil', 'OAB/RJ', '5ª Subseção — Volta Redonda',
   'Rua 535, 325, Nossa Senhora das Graças, Volta Redonda/RJ, CEP 27215-450',
   '(24) 3347-4466', 'volta.redonda@oabrj.org.br', 'https://www.oabvr.org.br', NULL),
  ('CRO', 'Conselho Regional de Odontologia', 'CRO-RJ', 'Delegacia de Volta Redonda',
   'Largo 9 de Abril, 27, sala 706, Ed. Cecisa II, Vila Santa Cecília, Volta Redonda/RJ, CEP 27260-180',
   '(24) 3342-4098', 'voltaredonda@cro-rj.org.br', 'https://www.cro-rj.org.br', NULL),
  ('CRF', 'Conselho Regional de Farmácia', 'CRF-RJ', 'Seccional Sul e Centro-Sul Fluminense (Barra Mansa)',
   'Rua Francisco Vilela de Andrade Neto, 44, sala 803, Centro, Barra Mansa/RJ, CEP 27330-590',
   '(24) 3323-5756', 'barra-mansa@crf-rj.org.br', 'https://www.crf-rj.org.br',
   'Não há unidade em Volta Redonda; esta é a mais próxima.'),
  ('CRP', 'Conselho Regional de Psicologia', 'CRP-05 (RJ)', 'Subsede Sul Fluminense — Volta Redonda',
   'Rua Lucas Evangelista de Oliveira Franco, 65, sala 204, Jardim Paraíba, Volta Redonda/RJ, CEP 27215-630',
   '(21) 3613-8700', 'atendimento@crprj.org.br', 'https://www.crprj.org.br',
   'Atendimento com agendamento; o e-mail é o geral do conselho.'),
  ('CRN', 'Conselho Regional de Nutricionistas', 'CRN-4 (RJ/ES)', 'Sede (Rio de Janeiro)',
   'Av. Almirante Barroso, 22, 14º andar, Centro, Rio de Janeiro/RJ, CEP 20031-000',
   '(21) 2517-8178', 'crn4@crn4.org.br', 'https://www.crn4.org.br',
   'Não foi encontrada unidade no Sul Fluminense.'),
  ('CREA', 'Conselho Regional de Engenharia e Agronomia', 'CREA-RJ', 'Inspetoria de Volta Redonda',
   'Rua 21, 48, Vila Santa Cecília, Volta Redonda/RJ, CEP 27260-280',
   '(24) 3342-4570', 'voltaredonda@crea-rj.org.br', 'https://www.crea-rj.org.br',
   'Fonte de 2018; a inspetoria ganhou instalações novas em 2023 — confirmar o endereço.'),
  ('CRC', 'Conselho Regional de Contabilidade', 'CRC-RJ', 'Sede (Rio de Janeiro)',
   'Rua Primeiro de Março, 33, Centro, Rio de Janeiro/RJ, CEP 20010-000',
   '(21) 3180-6800', 'crcrj@crcrj.org.br', 'https://www.crc.org.br',
   'As delegacias regionais deixaram de fazer registro e fiscalização; a única fonte da de Volta Redonda é de 2018.'),
  ('CRESS', 'Conselho Regional de Serviço Social', 'CRESS-RJ (7ª Região)', 'Seccional Sul Fluminense — Volta Redonda',
   'Rua General Oswaldo Pinto da Veiga, 350, salas 1001 a 1003, Pontual Shopping, Vila Santa Cecília, Volta Redonda/RJ, CEP 27260-140',
   '(24) 2124-0606', 'sul.fluminense@cressrj.org.br', 'https://www.cressrj.org.br',
   'Atendimento com agendamento.'),
  ('CRMV', 'Conselho Regional de Medicina Veterinária', 'CRMV-RJ', 'Sede (Rio de Janeiro)',
   'Rua da Alfândega, 91, 14º andar, Centro, Rio de Janeiro/RJ, CEP 20070-003',
   '(21) 2576-7281', 'crmvrj@crmvrj.org.br', 'https://www.crmvrj.org.br',
   'A única subsede é em Campos dos Goytacazes.'),
  ('CRB', 'Conselho Regional de Biblioteconomia', 'CRB-7 (RJ)', 'Sede (Rio de Janeiro)',
   'Av. Rio Branco, 277, sala 710, Centro, Rio de Janeiro/RJ, CEP 20040-009',
   '(21) 2533-3312', 'crb7@crb7.org.br', 'https://www.crb7.org.br',
   'Atendimento presencial com agendamento.'),
  ('CRFa', 'Conselho Regional de Fonoaudiologia', 'CRFa 1ª Região (RJ)', 'Sede (Rio de Janeiro)',
   'Rua Álvaro Alvim, 21, 5º andar, Centro, Rio de Janeiro/RJ, CEP 20031-010',
   '(21) 2533-2916', 'contato@crefono1.org.br', 'https://www.crefono1.org.br',
   'A única subsede é em Campos dos Goytacazes.'),
  ('CAU', 'Conselho de Arquitetura e Urbanismo', 'CAU/RJ', 'Sede (Rio de Janeiro)',
   'Av. República do Chile, 230, 23º andar, Centro, Rio de Janeiro/RJ',
   '(21) 3916-3925', 'atendimento@caurj.gov.br', 'https://www.caurj.gov.br',
   'Em Volta Redonda só há atendimento itinerante. CEP da sede não conferido.'),
  ('CRBio', 'Conselho Regional de Biologia', 'CRBio-02 (RJ/ES)', 'Sede (Rio de Janeiro)',
   'Rua Álvaro Alvim, 21, 12º andar, Centro, Rio de Janeiro/RJ, CEP 20031-010',
   '(21) 2142-5700', 'crbio02@crbio02.gov.br', 'https://www.crbio02.gov.br', NULL),
  ('CRBM', 'Conselho Regional de Biomedicina', 'CRBM-7 (RJ/ES)', 'Sede (Rio de Janeiro)',
   'Av. Nilo Peçanha, 50, sala 1813, Centro, Rio de Janeiro/RJ',
   '(21) 3176-6445', 'contato@crbm7.org.br', 'https://crbm7.org.br',
   'CEP da sede não conferido.'),
  ('CREFITO', 'Conselho Regional de Fisioterapia e Terapia Ocupacional', 'CREFITO-2 (RJ)', 'Subsede de Volta Redonda',
   'Rua 18-B, 43, sala 405, Ed. Centro Empresarial, Vila Santa Cecília, Volta Redonda/RJ, CEP 27260-100',
   '(24) 3343-3930', 'subsedevoltaredonda@crefito2.org.br', 'https://www.crefito2.gov.br',
   'Dados de páginas antigas (domínio .org.br); o site atual é .gov.br — confirmar e-mail e telefone.');

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. `cargos`: a lista fechada vira FK (via coluna gerada)
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.cargos DROP CONSTRAINT IF EXISTS chk_cargo_conselho_classe;

-- ⚠️ A coluna é só o ALVO da FK. Ninguém escreve nela (gerada não aceita escrita), e quem
-- lê o estado de três valores continua lendo `conselho_classe_obrigatorio`.
ALTER TABLE public.cargos
  ADD COLUMN conselho_classe_sigla text
    GENERATED ALWAYS AS (NULLIF(conselho_classe_obrigatorio, 'NENHUM')) STORED;

ALTER TABLE public.cargos
  ADD CONSTRAINT cargos_conselho_classe_sigla_fkey
  FOREIGN KEY (conselho_classe_sigla) REFERENCES public.conselhos_classe(sigla)
  ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX idx_cargos_conselho_classe_sigla ON public.cargos (conselho_classe_sigla);

COMMENT ON COLUMN public.cargos.conselho_classe_sigla IS
  'Gerada: NULLIF(conselho_classe_obrigatorio, NENHUM). Existe so para a FK a conselhos_classe — NENHUM e afirmacao, nao conselho.';

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. `documentos_investidura`: idem, direto (aqui 'NENHUM' nunca foi valor válido)
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.documentos_investidura DROP CONSTRAINT IF EXISTS chk_doc_inv_conselho;

ALTER TABLE public.documentos_investidura
  ADD CONSTRAINT documentos_investidura_conselho_exigido_fkey
  FOREIGN KEY (conselho_exigido) REFERENCES public.conselhos_classe(sigla)
  ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX idx_doc_inv_conselho_exigido ON public.documentos_investidura (conselho_exigido);

COMMENT ON COLUMN public.documentos_investidura.conselho_exigido IS
  'FK RESTRICT para conselhos_classe(sigla) desde 2026-12-17 (antes, CHECK de lista fechada). O trigger IN001 recusa valor que nenhum cargo do edital exija.';
