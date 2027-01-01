# P12. Motor de prazos

**Status:** 📝 planejado (2026-12-31) · **Onda 1** · **Depende de:** P11, P23.1

## O que existe e o que falta em `cronograma_etapas`
- Tem `datas date[]`, `horario_limite`, `permite_prorrogacao` e 22 chaves sugeridas.
- 🔴 **Nada impede duas etapas com a mesma chave** no edital: não há índice único.
- 🔴 **Etapa sem chave não é reconhecível.** No RPA Superior, período de isenção, resultado preliminar, recurso da isenção e impugnação foram gravados com chave nula.
- Falta o horário de **início**: o edital abre às 12h e fecha às 12h.

## Decisões
- Chaves novas: `solicitacao_isencao`, `resultado_preliminar_isencao`, `recurso_isencao`, `publicacao_conteudo`, `impugnacao`, `resultado_pedidos`, `pedido_especial_tardio`, `segunda_via`.
- Índice único `(edital_id, chave)` quando a chave não é nula. **Medir duplicatas em produção antes.**
- Coluna `horario_inicio`. Sem horário: abre 00h00 e fecha 23h59min59s.
- **Uma função só:** `etapa_aberta(edital, chave)`, com `now()` do servidor em `America/Sao_Paulo`. Toda RPC de escrita a chama; a tela só mostra.
- **ALTERNATIVAS viram intervalo no digital:** "dia 15, 16 ou 17" para entregar envelope passa a "de 15 a 17", com tipo INTERVALO no modelo novo.
- **Prorrogar é ação própria:** só amplia, exige motivo, avisa inscritos e gera retificação.
- Quem começou antes do fim e enviou depois perde o prazo: vale o envio. A tela mostra contagem regressiva nos 30 minutos finais.
- Boleto: o vencimento sai de `pagamento_boleto`.

## Etapas
1. Migration (chaves, índice, coluna) + `ETAPAS_SUGERIDAS` + formulário do cronograma.
2. Função e testes nas bordas: 1 segundo antes e depois, fim de ano, etapa sem data (fechada).
3. Conferência que impede abrir inscrições com etapa obrigatória sem data.
4. Rotina a cada 5 minutos para efeitos de prazo (vencer boleto, encerrar etapa). A **regra** nunca depende da rotina.

## Verificação
Alterar o relógio do navegador não abre etapa. Chamada direta à API fora do prazo é recusada com mensagem clara.
