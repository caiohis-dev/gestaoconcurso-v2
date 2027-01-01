# P8. Proteção contra abuso

**Status:** 📝 planejado (2026-12-31, revisto em 2027-01-01) · **Onda 1** · **Depende de:** P7

## O que existe
RPC atômica `registrar_tentativa` + `_shared/rate-limit.ts`, que **bloqueia na dúvida**. O login tem teto da plataforma de 30 por 5 min **por IP**. O nginx não tem limite de requisições e não envia CSP.

## Decisões
- Reusar o mecanismo atual, com escopos novos: criar conta (30/h por IP e 3/dia por CPF e por e-mail), pedir link (cooldown por conta), emitir boleto (10/h por inscrição), enviar arquivo (60/h por conta), consulta pública (120/min por IP).
- **IP compartilhado é o caso normal** (escola, posto, operadora móvel). Limite por IP folgado; limite por conta ou CPF apertado. O teto de login da plataforma pode barrar o posto: conferir se é ajustável.
- **Captcha** (Cloudflare Turnstile) em criar conta e recuperar acesso. O login só pede após falhas. Alternativa acessível pelo atendimento.
- **Segundo fator fica para uma próxima versão** (usuário, 01/01/2027). Desenho já pensado: TOTP para superadmin e admin, exigido no banco (nível `aal2`), com códigos de recuperação e dois superadmins ativos antes de ligar. Até lá: laudo só para admin, cada abertura registrada (P9, P10) e aviso ao superadmin quando alguém abrir documentos em volume fora do normal.
- **Respostas iguais** para CPF ou e-mail existente ou não, inclusive no tempo.
- CSP e limite de requisições no nginx, para os dois sites; o ferramental fica no repo `configura_server_gestaoconcurso`.

## Etapas
1. Migration com os escopos; testes Deno, com caso de erro do banco (deve bloquear).
2. Turnstile: chave no front do sistema de inscrições, validação só na Edge Function.
3. Aviso de abertura de documentos em volume.
4. CSP em modo de relatório; depois, bloqueio.

## Verificação
50 chamadas simultâneas não furam o teto; conta que não é admin não abre laudo **por API**, não só pela tela; 20 cadastros seguidos do mesmo IP passam (posto de atendimento).

## Riscos
🔴 Sem segundo fator, a senha de um admin basta para ver laudos. Risco aceito nesta versão; a senha mínima maior (P7) deve valer também para a equipe.
