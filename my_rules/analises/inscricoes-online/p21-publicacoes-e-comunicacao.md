# P21. Publicações e comunicação

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 1 (avisos), 2 e 3 (listas)** · **Depende de:** P5, P11, P12

## Publicações
- **Publicar é um ato:** gera o lote, congela a lista, torna as decisões visíveis e registra quem publicou.
- Pode ser **agendada** para a data e hora do edital (ex.: 16h).
- Lista pública com número, nome, cargo e situação; em página e PDF. Sem CPF e sem motivo.
- Corrigir uma lista publicada gera versão nova; a antiga continua acessível, marcada como substituída.
- **Publicar é no gestaoconcurso; ver é no sistema de inscrições** (P35).
- **Página pública por edital:** documento, retificações, cronograma, listas, gabarito, resultado.

## Resultado sem notas no sistema
Notas estão fora do escopo. A equipe envia o PDF do resultado preliminar e do final, e a área do candidato mostra o link. Notas individuais só apareceriam com importação futura.

## E-mails ao candidato
Conta criada · inscrição recebida · boleto disponível · lembrete 2 dias antes do vencimento · pagamento confirmado · resultado publicado · recurso recebido e julgado · retificação · local de prova.

## Decisões
- **E-mail avisa, não informa resultado:** traz o link para a área, no endereço do sistema de inscrições (`SITE_URL_INSCRICOES`, P35). A área é a fonte oficial.
- **Fila no banco** com situação por mensagem (na fila, enviada, devolvida) e nova tentativa. O envio não trava a ação.
- **Provedor transacional** para o volume (cerca de 37 mil por ciclo, hipótese), escolhido por custo, retorno de devoluções e reputação. A `send-email` continua como porta única. Recomendo Amazon SES; exige conta do usuário e SPF, DKIM e DMARC no domínio.
- Sem SMS e WhatsApp nesta versão.
- Testar com o **assunto real**, longo e acentuado: foi o que quebrou os e-mails em 09/09.

## Etapas
1. Fila, rotina de envio e modelos de mensagem.
2. Provedor, DNS e retorno de devoluções.
3. Publicações e página pública com cache.
4. Local de prova (P23.4).

## Verificação
Nenhum endpoint público mostra decisão não publicada. Publicar duas vezes não reenvia e-mails.
