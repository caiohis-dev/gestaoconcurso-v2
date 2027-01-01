# P15. Boleto da Caixa

**Status:** 📝 planejado (2026-12-31) · **Onda 1** · **Depende de:** P11, P12 e **convênio com a Caixa (começar já)**

## Fontes lidas (caixa.gov.br, pasta Downloads/cobranca-caixa)
- Especificações para emissão de boletos, 67.119 v014 (out/2022).
- Webservice XML de cobrança, 38.239 v010 (jan/2023).
- Transmissão de arquivos no Internet Banking. CNAB 240, 67.118 v020 (out/2020), em cópia de terceiro.
- ⚠️ Podem existir versões mais novas: pedir as vigentes à agência. Os manuais proíbem reprodução: não versionar os PDFs.

## Como será
1. **Registro na hora** pelo webservice `INCLUI_BOLETO` (24 h por dia). Alteração, baixa e consulta: 8h às 22h em dias úteis e até 20h no fim de semana e feriado, a confirmar com a Caixa.
2. **Boleto nosso**, em PDF, com linha digitável e código de barras. A resposta da Caixa traz linha, código e URL: **o nosso cálculo tem de bater com o dela**; se não bater, não entrega e alerta.
3. **Baixa pelo arquivo retorno CNAB 240**, que é a fonte da verdade. A consulta ao webservice só adianta a notícia.

## Regras do padrão
- Banco 104, moeda 9, 44 posições; DV geral módulo 11, **nunca 0**; DV do campo livre módulo 11, admite 0.
- Campo livre: beneficiário (7) + NN 3–5 + "1" + NN 6–8 + "4" + NN 9–17 + DV.
- **Beneficiário:** até 999999 são 6 dígitos + DV; a partir de 1100000 são 7 dígitos, sem DV no código de barras.
- **Nosso Número:** 17 posições, começa com **14** (registrada, emissão pelo beneficiário).
- **Fator de vencimento:** voltou a 1000 em 22/02/2025. Vencimento em 16/02/2027 é 1724.
- Autenticação: SHA-256 em Base64 de beneficiário (7) + NN (17) + vencimento DDMMAAAA + valor (15) + CNPJ (14). A versão 4.0 do cabeçalho prevê token: perguntar qual vale para convênio novo.
- Textos aceitos: sem acento, nome com até 40 caracteres.

## Caso de teste do manual, já conferido por script
Beneficiário 005507-7, NN 14222333777777777, fator 3242, R$ 321,12 → `10490.05505 77222.133348 77777.777713 4 32420000032112`. Bateu dígito a dígito, assim como os exemplos de DV do beneficiário (7) e do Nosso Número (7).

## Decisões
- **Só boleto:** o tipo HÍBRIDO, que traz QR Code Pix, não é usado.
- **Nosso Número é gerado por nós.** Se a resposta se perder, repetir com o mesmo número é seguro: a Caixa responde 0038 (já cadastrado) e consultamos.
- 🔴 **Convênio separado do sistema atual.** Sem acesso a ele, não sabemos quais números já usou, e os dois rodarão juntos no RPA Superior. Se a Caixa não abrir outro código, combinar uma faixa exclusiva.
- **Vencimento** = data do cronograma. Sem juros, multa ou desconto. `NAO_ACEITA_VALOR_DIVERGENTE`. `DEVOLVER` em **1 dia**: com 0, o manual diz que a baixa ocorre na própria data do vencimento, e um pagamento à noite poderia falhar. Pago depois do vencimento cai na fila de exceções.
- **Taxa** lida de `edital_cargos.taxa_inscricao` no envio e copiada para o boleto.
- **Segunda via** é o mesmo boleto. Só gera outro se o primeiro for baixado ou rejeitado.
- **Isento** não gera boleto. Isenção em análise: emite só após indeferimento definitivo.
- **Retorno:** na primeira versão, o admin baixa o arquivo no Internet Banking e o envia numa tela, todo dia útil. Automação fica para depois. ⚠️ O arquivo fica disponível por 15 dias corridos: alerta se passarem 2 dias úteis sem retorno.
- **Exceções vão para uma fila:** pago em dobro, valor diferente, pago após cancelamento, estorno (movimentos 44 e 47). Nada é confirmado ou devolvido sozinho.
- Credenciais e chamadas só em Edge Function. Boleto nunca é montado no navegador.

## Etapas
1. **Agora, com o gerente:** convênio, código do beneficiário, versão do manual, endereço de testes, WSDL/XSD, token ou hash, restrição de IP de origem, espécie do título (`99 OU` ou `04 DS`), tarifas por boleto.
2. `boleto-caixa.ts` puro: cálculo, linha, barras; testes com o exemplo acima e todos os DVs.
3. Cliente do webservice, com simulador local e repetição segura.
4. PDF conforme o modelo (ficha no rodapé, barras 103 × 13 mm, "2 de 5 intercalado").
5. **Homologação obrigatória:** 10 a 20 boletos de amostra cobrindo DV geral 1 a 9 e DV do campo livre 0 a 9.
6. Leitor do retorno: movimentos 06, 46, 09, 02, 03, 44, 47. Mesmo arquivo duas vezes não duplica.
7. Tela de conciliação e relatório diário: boletos, pagos, valor, divergências.

## Verificação
Pagamento real de um boleto de valor baixo antes de abrir. Retorno repetido, fora de ordem e com linha estranha. Queda da Caixa no meio do registro.

## Riscos
- 🔴 **Prazo externo:** convênio e homologação não dependem de nós. É o item que mais pode atrasar tudo.
- Se a Caixa exigir IP fixo, a Edge Function não serve: o envio sairia do servidor da Hostinger.
