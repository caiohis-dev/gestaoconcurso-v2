# P10. Auditoria e protocolo

**Status:** 📝 planejado (2026-12-31) · **Onda 1** · **Depende de:** P11

## Objetivo
Responder, meses depois e em juízo: quem fez, o quê, quando e com base em qual documento.

## Decisões
- Tabela única `inscricao_eventos`: quando (hora do servidor), quem, em nome de quem, ação, alvo, resumo do antes e depois, IP e protocolo.
- **Só acrescenta.** `UPDATE`, `DELETE` e `TRUNCATE` revogados de todos, inclusive `service_role`, e barrados por gatilho. O descarte do P34 é a única exceção, por função própria e registrada.
- **Gravada na mesma transação** da ação, por gatilho ou RPC. Se a trilha falhar, a ação falha.
- **Sem dado sensível no evento:** guarda o id do documento e o SHA-256, não o conteúdo nem o CPF.
- **Protocolo** legível e único por edital, com dígito verificador, mostrado na tela e no e-mail.
- **Abrir documento é evento** (P9). Consulta comum de listagem não é.
- IP lido pela função, como já medido em 13/08 (não é forjável pelo cabeçalho).

## Eventos mínimos
Conta criada; inscrição enviada e alterada; aceite (versão do edital e do aviso de privacidade); documento enviado e aberto; pedido decidido; recurso; boleto emitido, pago e baixado; publicação; retificação; intervenção de admin.

## Verificação
Bateria: superadmin e `service_role` não conseguem alterar nem apagar; ação com trilha forçada a falhar não grava nada.

## Riscos
Cresce rápido: índice por inscrição e por data desde o início; medir com 8 mil inscrições no P29.
