# P3. LGPD

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 0** · **Depende de:** P1

## Objetivo
Tratar dado sensível (raça, saúde/deficiência) e renda com base legal, acesso mínimo e prazo de descarte.

## Pontos levantados
- **Raça e saúde são dados sensíveis** (Lei 13.709/2018, art. 5º, II). A base provável é obrigação legal e política pública, não consentimento. O jurídico confirma.
- **Papéis:** a Prefeitura tende a ser controladora e a FEVRE, operadora ou controladora conjunta. Precisa constar do contrato.
- 🔴 **O banco de produção fica em `us-west-2` (EUA).** Laudo e raça sairiam do país: é transferência internacional (art. 33). Reforça a mudança para São Paulo, no P5.

## Decisões
- **Coletar o mínimo.** Não pedir renda; NIS só no pedido de isenção; laudo só em PcD e atendimento especial.
- **Hora de nascimento** fica opcional: é critério de desempate e só 3.089 de 7.416 a preencheram no arquivo de 2026.
- **Telefone, endereço e identidade** seguem na ficha porque o módulo Candidatos já os usa.
- **Listas públicas:** número de inscrição e nome. Nunca CPF completo, laudo, motivo de saúde ou critério de isenção.
- **Descarte (proposta ao jurídico):** documentos de saúde, raça e isenção apagados ao fim da validade do concurso, salvo processo aberto; dados de pagamento pelo prazo fiscal; conta sem inscrição, após 12 meses.
- **Laudo sem segundo fator na primeira versão** (usuário, 01/01/2027): compensado por acesso só de admin e registro de cada abertura (P9). Entra no relatório de impacto como risco aceito.
- **Direitos do titular:** ver e corrigir dados na área do candidato; exclusão por pedido, recusada durante o certame, com motivo.

## Etapas
1. Inventário: campo, finalidade, base legal, quem vê, prazo.
2. Relatório de impacto (RIPD, art. 38).
3. Aviso de privacidade e texto de ciência na ficha, com versão gravada.
4. Rotina de descarte por edital (P34) e roteiro de incidente (P32).
5. Nomear o encarregado (DPO) e publicar o contato.

## Verificação
Teste que confere que nenhuma listagem pública devolve CPF, `raca`, laudo ou critério.

## Pendência externa
Todas as bases legais e prazos daqui são **proposta técnica**, a validar por advogado.
