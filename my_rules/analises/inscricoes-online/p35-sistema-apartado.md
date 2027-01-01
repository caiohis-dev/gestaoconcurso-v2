# P35. Sistema de inscrições apartado

**Status:** 📝 planejado (2027-01-01) · **Onda 1, primeiro item** · **Depende de:** P6

## Decisão do usuário (2027-01-01)
O sistema de inscrição é **apartado** do gestaoconcurso: diretório próprio, mesmas cores, estilos e experiência de uso, **mesmo banco**.

- **Diretório:** `~/dev/gestaoinscricao` (criado, vazio).
- **Endereços:** o sistema de inscrições assume `fevre.online`; o gestaoconcurso passa para `concurso.fevre.online`.
- **Painel da equipe:** fica no gestaoconcurso.

## Quem fica com o quê
- **Sistema novo (Inscrições):** tudo o que o candidato e o público usam. Página dos editais, criar conta, ficha, boleto, documentos, pedidos, recursos, local de prova, listas publicadas.
- **gestaoconcurso:** tudo o que a equipe usa. Abrir inscrições, analisar, julgar, publicar, conciliar pagamentos, homologar, suporte.
- **Banco (um só):** tabelas, regras, arquivos e contas dos dois.

## Regras do banco compartilhado
1. 🔴 **Só o gestaoconcurso tem migrations.** Dois repositórios migrando o mesmo banco dividem o histórico, e o `db push` passa a recusar ou a aplicar fora de ordem. O novo **não tem pasta `supabase/migrations`** e nunca é linkado.
2. **Edge Functions também ficam aqui,** inclusive as do candidato: dividem `_shared/`, segredos e testes.
3. **O novo só conversa por funções (RPC) e Edge Functions do contrato,** nunca por tabela. Assim, mudar uma tabela não quebra o outro site.
4. **Contrato escrito** em `estrutura/modulos/inscricoes/contrato.md`: nome, parâmetros, retorno e erros de cada função. Os tipos são gerados do banco e copiados para o novo por script.
5. **Mudança em dois tempos:** primeiro acrescenta a função nova, depois migra o site, só então remove a antiga. Antes de remover, procurar o uso nos **dois** repositórios e em `docs/bateria-*.sql`.

## 🔴 O que separar NÃO resolve
- **Segurança:** os dois sites usam o mesmo endereço de banco e a mesma chave pública. Um candidato logado pode chamar direto a API que o gestaoconcurso usa. Quem barra é a regra do banco: **o P6 continua obrigatório.**
- **Queda:** banco lento derruba os dois. Uma enxurrada de inscrições atinge a gestão, e uma consulta pesada da gestão atinge o candidato (P26, P29, P32).
- **Login:** mesmo banco significa mesma base de contas. A sessão é separada, porque cada endereço guarda a sua, mas um e-mail é uma conta só nos dois (P7).

## O que a separação traz
- O candidato não baixa código da gestão.
- Cada site sobe e volta atrás sozinho.
- Os guards do gestaoconcurso não precisam conhecer a área do candidato.

## Aparência igual
- Mesma base: React, Vite, TypeScript, Tailwind e os componentes de `src/components/ui`.
- **Cópia, não pacote compartilhado,** na primeira versão: `tailwind.config.ts`, `src/index.css`, `components/ui` e logo. Um pacote exigiria publicação e versão para dois consumidores.
- O gestaoconcurso é a origem. Um script `visual:conferir` no novo compara os arquivos copiados e acusa diferença.
- Copiar só o que for usado, e nada de regra de gestão.

## Troca de endereços
`fevre.online` está em uso hoje pelo gestaoconcurso, então a troca é em três passos, e nunca de uma vez:

1. **Somar:** o gestaoconcurso passa a responder também em `concurso.fevre.online`. Nada muda para quem usa o atual.
2. **Mudar a equipe:** `SITE_URL` e links de e-mail passam para `concurso.fevre.online`; avisar equipe e colaboradores. Os dois endereços seguem funcionando.
3. **Entregar `fevre.online`** ao sistema de inscrições, quando ele estiver pronto. Não fazer na semana de prova: a do RPA Superior é 21/03/2027.

**O que precisa de cuidado:**
- 🔴 **`concurso.fevre.online` já aponta para o nosso servidor e mostra outro site** (medido em 01/01/2027): um gerador de avatar de campanha eleitoral, hospedado na mesma máquina. Provável causa: o nginx não tem site com esse nome e entrega outro. Conferir no servidor; o passo 1 corrige. Ainda falta o certificado do nome.
- 🔴 **Sessão herdada:** o navegador guarda o login por endereço. Quem usou a gestão em `fevre.online` abriria o sistema de inscrições já logado com a conta da equipe. O novo usa **chave de sessão própria** (`storageKey`) e apaga a antiga.
- **Links antigos:** `/auth`, `/auth-admin`, `/redefinir-senha`, `/cadastro`, `/cadastro-publico`, `/perfil-colaborador` e as demais rotas da gestão, em `fevre.online`, redirecionam para o mesmo caminho em `concurso.fevre.online`. Começar com redirecionamento temporário (302): o permanente fica gravado no navegador e não dá para desfazer. O sistema novo **não usa esses caminhos**.
- **Página inicial:** quem digitar só `fevre.online` verá as inscrições. Ela precisa de um link discreto "Acesso da equipe e colaboradores".
- **Todos entram de novo** uma vez, porque o login não passa de um endereço para outro.
- **Citações no código:** logo e rodapé dos e-mails (`_shared/enviar-link-acesso.ts`) e o modelo `atualizacao-dados.tsx`. O logo `fevre.online/fevre-logo.png` precisa existir também no site novo: e-mails já enviados apontam para ele.
- **Não muda:** o remetente `naoresponda@fevre.online`.
- **Auth:** as URLs de retorno precisam dos dois endereços durante a troca.
- **Servidor:** `configura_server_gestaoconcurso` (domínios, certificado, nginx), vigia (P28) e docs de deploy.

## Publicação
- Os dois sites no mesmo servidor, cada um com bloco nginx, certificado e script de publicação próprios.
- Nome desconhecido não pode cair no site de outro: criar um bloco padrão que recusa.
- **Segredo `SITE_URL_INSCRICOES`** para os links de e-mail do candidato. A função escolhe pelo fluxo, nunca por endereço vindo do navegador. Sem o segredo, **falha com erro**: o `SITE_URL` atual cai em `127.0.0.1` calado, e isso não se repete.
- Incluir o endereço novo nas URLs de retorno permitidas do Auth, em produção e no `config.toml`.
- Edge Functions do candidato aceitam chamadas só dos endereços do sistema novo. É higiene, não autorização.
- **Ordem de subida:** banco e funções → gestaoconcurso → Inscrições.
- Versão e tag próprias em cada repositório; a nota da release diz qual versão do contrato usa.

## Ambiente local
- Um Supabase local só, o deste repositório. Gestão na porta 8080, Inscrições na 8081.
- `.env.local`, `.env.production` e `.env.example` próprios, só com a chave pública. A `service_role` nunca entra no repositório novo.

## Etapas
1. **Usuário:** criar o repositório no GitHub. Diretório e endereços já definidos.
2. Esqueleto: Vite, aparência copiada, cliente do banco, página inicial, testes, lint e CI.
3. `CLAUDE.md` próprio e curto: as regras do banco compartilhado e o caminho para os planos, que **continuam aqui**.
4. Contrato, geração de tipos e `visual:conferir`.
5. Homologação dos dois sites no mesmo banco de homologação (P5).
6. Passos 1 e 2 da troca de endereços. Não dependem do sistema novo e podem ser feitos antes.
7. Passo 3: publicar em `fevre.online`, ainda sem edital aberto.

## Verificação
- O pacote publicado não contém nome de tela, tabela ou função de gestão, nem `127.0.0.1`.
- Teste que falha se o código novo usar `.from(` ou uma função fora do contrato.
- Conta só de candidato, chamando a API direto, lê zero das tabelas de gestão.
- Link de e-mail do candidato abre o site novo; o do colaborador abre `concurso.fevre.online`.
- Cada rota antiga da gestão em `fevre.online` chega ao mesmo caminho no endereço novo, inclusive um link de senha real.
- Navegador com sessão antiga da gestão abre o sistema de inscrições deslogado.

## Riscos
- Copiar a aparência cria divergência com o tempo: o script acusa, mas alguém precisa agir.
- Duas publicações por entrega. Regra única de ordem e mudança em dois tempos evitam tela quebrada.
