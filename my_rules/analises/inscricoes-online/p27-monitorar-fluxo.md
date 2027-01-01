# P27. Monitorar o fluxo de negócio

**Status:** 📝 planejado (2026-12-31) · **Onda 1** · **Depende de:** P11, P15, P21

## Por que
A falha típica deste sistema é silenciosa: máquina saudável e inscrição que não entra.

## O que medir e quando avisar
- Inscrições por hora: **zero em 2 h, em horário comercial, com inscrição aberta**.
- Rascunhos que chegam ao envio e falham, por motivo.
- Boleto "a registrar" há mais de 10 min; rejeição da Caixa; cálculo divergente.
- **Dois dias úteis sem arquivo retorno;** valor recebido diferente do esperado.
- Fila de e-mail parada há 15 min; devolvidos acima de 5%.
- Arquivos iniciados e não concluídos acima de 10%.
- Pedidos sem análise a 2 dias do resultado.
- Divergência: pago e não confirmado; confirmado e não homologado; homologado sem sala.

## Decisões
- Uma função `saude_das_inscricoes()` devolve tudo em números, sem dado pessoal. O coletor a chama por Edge Function com chave própria, no modelo do `keep-alive`.
- As conferências de divergência rodam todo dia, às 7h, e **valem mesmo com zero problemas**: enviam "tudo certo", para o silêncio não parecer saúde.
- Painel no módulo para superadmin e admin.

## Etapas
1. Função e bateria com cada defeito plantado.
2. Coleta e limites.
3. Resumo diário por e-mail.

## Verificação
Plantar em homologação um pago não confirmado: aparece no resumo do dia seguinte.
