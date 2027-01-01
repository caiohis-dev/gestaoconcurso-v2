# P16. Isenção da taxa

**Status:** 📝 planejado (2026-12-31) · **Onda 1 (pedir) e 2 (decidir)** · **Depende de:** P9, P11, P12, P13

## O que existe
`regras_isencao` (critérios por edital, mínimo de doações) e `inscricao_config` (documentação vale para um cargo).

## Fluxo
Inscrição → pedido no período próprio → análise → resultado preliminar → recurso de 1 dia útil, **sem documento novo** → resultado definitivo → isento ou boleto liberado.

## Formulário por critério
- **CadÚnico:** NIS + comprovante com chave de validação. Data de atualização de até 24 meses antes da publicação.
- **Sangue:** comprovantes, com quantidade mínima do edital em 12 meses.
- **REDOME:** carteira com código ou QR, emitida nos anos aceitos pelo edital.
- **Serviço eleitoral:** declaração da Justiça Eleitoral.

## Decisões
- Um pedido por inscrição: isenção para dois cargos são dois pedidos completos (regra do edital). A tela oferece reaproveitar os arquivos.
- O sistema **confere formato e datas e avisa**; quem defere é gente.
- **Documento faltando impede o envio,** em vez de virar indeferimento depois. É a maior vantagem sobre o envelope.
- Motivo de indeferimento por lista + texto; o candidato vê o motivo dele, a lista pública só mostra a situação.
- Fraude: marcar e tratar fora do fluxo, com registro.
- Consulta automática ao CadÚnico (API do Conecta gov.br) fica para depois: depende de adesão do órgão público.

## Etapas
1. Formulários e validações por critério.
2. Fila no painel (P19) e publicação dos dois resultados (P21).
3. Recurso com trava de documento novo.
4. Efeito: deferido definitivo confirma a inscrição; indeferido gera boleto e e-mail com o vencimento.

## Verificação
Candidato isento não tem boleto; indeferido definitivo tem; quem não paga é cancelado no vencimento. Recurso às 23h59 do dia seguinte ao prazo é recusado.
