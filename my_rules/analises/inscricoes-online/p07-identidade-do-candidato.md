# P7. Identidade do candidato

**Status:** 📝 planejado (2026-12-31, reescrito em 2027-01-01) · **Onda 1** · **Onde:** telas no sistema de inscrições, funções neste repositório (P35) · **Depende de:** P6, P35

## Decisão do usuário (2027-01-01)
**Qualquer pessoa com internet cria a própria conta,** sem convite, sem aprovação e sem falar com a FEVRE. A redação anterior ("conta criada por convite de e-mail") sugeria o contrário: "convite" era só o nome técnico do link de confirmação.

## Como a pessoa cria a conta
1. Abre o sistema de inscrições e clica em **Criar conta**.
2. Informa nome, CPF, nascimento e e-mail.
3. Recebe na hora um e-mail com o botão **Confirmar e criar senha**.
4. Cria a senha e já está dentro.

Depois, entra com e-mail e senha.

## Por que a senha vem depois do e-mail
Se a senha fosse escolhida no passo 2, alguém poderia cadastrar o e-mail de outra pessoa com uma senha conhecida e esperar que ela confirmasse. Criando a senha só pelo link, a conta é de quem abre a caixa de e-mail.

## O que existe
- O banco é o mesmo, e a base de contas também (P35). Toda conta nova recebe o papel `user`, que não abre módulo nenhum.
- 🔴 `handle_new_user` vincula a conta ao colaborador de mesmo e-mail **na criação**, antes de confirmar. É mais um motivo para a senha nascer só pelo link.
- O cadastro direto do Supabase está desligado em produção.

## Decisões
- **O cadastro é aberto pela nossa função `criar-conta-candidato`.** O cadastro direto do Supabase **segue desligado**: ligado, aceitaria contas pela API sem conferir CPF, captcha nem nossos limites. Para o candidato não há diferença.
- **Um e-mail é uma conta só, nos dois sistemas.** Quem já é colaborador ou da equipe entra no sistema de inscrições com a mesma senha e completa os dados de candidato no primeiro acesso. As sessões são separadas.
- **E-mail já cadastrado:** a tela responde igual ("enviamos um e-mail"), e a mensagem diz que a conta já existe, com os botões entrar e recuperar senha. Não revela a estranhos quem tem conta.
- **Candidato não é papel.** É ter linha em `candidato_contas(user_id, cpf, …)`, lida por `minha_conta_candidato()` a partir de `auth.uid()`. O enum `app_role` não muda.
- **CPF único entre contas confirmadas.** Conta não confirmada em 48 h libera o CPF, sem apagar a conta, que pode estar vinculada a um colaborador.
- **CPF já usado por outra conta confirmada:** só é dito a quem confirmou o e-mail, com a saída "recuperar acesso" ou atendimento.
- **Senha mínima de 10** para todos os cadastros novos (hoje é 6).
- **CPF tomado por outra pessoa:** atendimento confere documento e o admin libera. Tudo na trilha (P10).
- **CPF digitado diferente do CPF do colaborador vinculado:** recusar, após o login, e mandar ao atendimento.
- gov.br e segundo fator ficam para depois.

## Etapas
1. Migration `candidato_contas` + RLS "só a própria linha" + função.
2. Edge Function `criar-conta-candidato` com limite, captcha (P8) e validação de CPF (`_shared/cpf.ts`).
3. `_shared/enviar-link-acesso.ts` passa a receber o destino pelo **fluxo** (equipe ou candidato), com textos próprios e o segredo `SITE_URL_INSCRICOES`.
4. Telas: criar conta, criar senha, entrar, recuperar acesso, reenviar e-mail, completar dados.
5. Recuperação e troca de e-mail com confirmação nos dois endereços.

## Verificação
- Pessoa sem nenhum vínculo cria a conta e entra sem ajuda, no celular.
- Candidato A não lê nem altera B; conta de candidato nunca ganha papel de gestão.
- Colaborador que se inscreve mantém os dois acessos, com a mesma senha.
- E-mail existente e inexistente dão a mesma resposta na tela.
- Cadastro direto pela API do Supabase é recusado.

## Riscos
- 🔴 **Cadastro aberto depende do e-mail chegar.** Caixa de spam ou limite do provedor impede a inscrição: o provedor de volume (P21) vira requisito para abrir, e a tela precisa de "reenviar" e "corrigir e-mail".
- Alguém pode digitar o e-mail de um colaborador que ainda não tem conta: a conta nasce vinculada, sem senha, e só o dono da caixa consegue abri-la. Conferir que o "Estou sem minha senha" continua funcionando para ele.
- 🔴 A dívida do autosserviço de e-mail do colaborador (CPF + e-mail, sem prova) não pode ser reaproveitada aqui.
