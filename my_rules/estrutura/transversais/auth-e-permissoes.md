# Autenticação e Permissões

> Ver [`00-indice.md`](../00-indice.md). Cross-referenciado por [`colaboradores.md`](../modulos/aplicacao-provas/colaboradores.md) (portal do colaborador) e [`alocacao-e-funcoes.md`](../modulos/aplicacao-provas/alocacao-e-funcoes.md) (concessão de acesso de coordenador).

## Um só sistema de login (desde a subetapa 2A, 2026-07-14)

**Antes havia dois modelos de login separados; a refatoração do acesso do colaborador unificou tudo no Supabase Auth.** Hoje existe **um** provider (`useAuth`), montado em `App.tsx`, e uma porta única (`/auth`). Se você está lendo código ou migrations antigas que falam de "código de acesso", "sessão do colaborador no localStorage" ou `useColaboradorAuth`, isso é o mundo anterior — ver o histórico da mudança em [`../analises/roadmap-auth-colaborador.md`](../../analises/concluidos/roadmap-auth-colaborador.md).

### `useAuth` (`src/hooks/useAuth.tsx`) — para todo mundo

- Usa **Supabase Auth** (`supabase.auth.signInWithPassword`, sessão JWT, `onAuthStateChange`).
- **`role`** é o papel de **gestão**, resolvido de `user_roles` pela hierarquia `superadmin` > `admin` > `coordenador` > `user` (superadmin herda admin — ver `isAdmin = role === 'admin' || role === 'superadmin'`).
- **`colaborador` NÃO entra nessa hierarquia** — é dimensão paralela, exposta como **`isColaborador`** (`roles.includes('colaborador')`), não como valor de `role`. O hook guarda o array `roles` completo justamente porque uma pessoa acumula gestão + colaborador. Espremer num papel único rebaixaria os 11 coordenadores que também são colaboradores.
- **`rolesLoaded`**: há uma janela entre `setUser` e o fim do fetch de papéis em que o usuário existe e os papéis ainda não. Quem decide para onde navegar (o `/auth`, as guardas de rota) **espera `rolesLoaded`**, senão decide sobre um conjunto vazio.
  - 🔴 **A janela só reabre para usuário DIFERENTE** (desde 2026-12-22). O Supabase reanuncia a mesma sessão ao voltar para a aba (`SIGNED_IN`, do `visibilitychange` do `auth-js`) e a cada refresh de token. Até essa data cada reanúncio baixava `rolesLoaded`, o `RequireAcesso` trocava a página pelo spinner e **a página era desmontada** — o Studio de Editais voltava ao primeiro capítulo e perdia rascunho não gravado, e qualquer formulário atrás do guard perdia o estado. Hoje o `applySession` compara com o id dono dos papéis carregados (`papeisCarregadosDeRef`): mesma pessoa → reconsulta **em silêncio** (papel revogado ainda cai), e **falha nessa reconsulta mantém os papéis** — falha de rede não é revogação. Testes: bloco "reanúncio da sessão" em `useAuth.test.tsx`, com controle positivo (outra pessoa, e sair-e-entrar, reabrem a janela).
- Logout força `window.location.href = '/auth'` (reload completo, para não deixar estado React fantasma) e limpa as chaves `sb-*`/`supabase` do `localStorage`. **Cuidado herdado:** esse reload duro destrói qualquer `navigate(..., { state })` chamado logo depois de `signOut()` — foi o bug que sumiu com a mensagem de sucesso ao salvar o perfil, na 2A.
- **Logout por inatividade (2026-11-03)** — `src/components/ControleInatividade.tsx`, montado uma vez no `App` (vale para **todo** usuário logado, em qualquer tela); a regra mora em `src/lib/inatividade.ts`. **30 min** para a gestão e **5 min** para o colaborador sem gestão (quem tem os dois fica com os 30) — decisão do usuário. Um minuto antes abre o aviso "Você ainda está aí?" com contagem e o botão **Continuar conectado**; com ele aberto, mexer o mouse **não** estende (só o botão). Ao estourar, `signOut({ motivo: 'inatividade' })`.
  - **A conta é por NAVEGADOR, não por aba:** a última atividade fica numa marca no `localStorage` (`gc:ultima-atividade`), lida por todas as abas. ⚠️ O timer antigo do `PerfilColaborador` era por aba e deslogava a aba em uso porque **outra** ficou parada (a sessão é uma só).
  - **A marca sobrevive ao fechar o navegador**, de propósito: abrir o site com a sessão de ontem sai na hora. Sem sessão (depois de carregar o Auth), a marca é apagada — a próxima sessão, por qualquer caminho de entrada, conta do zero.
  - `signOut({ motivo: 'inatividade' })` usa **`scope: 'local'`** (só este navegador) e recarrega em **`/auth?sessao=inatividade`**, onde a porta única mostra o porquê. O botão Sair segue **`global`**. ⚠️ O timer antigo usava o `signOut` global: uma aba esquecida em casa derrubava a pessoa no trabalho.
  - **Não há tempo limite no servidor.** O tempo limite de sessão do Supabase Auth é, pelo que se sabia em 2026-11-03, recurso de plano pago — ⚠️ **não conferido no painel de produção**. É controle de navegador: resolve o computador compartilhado/esquecido, não um token roubado.
- **`isColaboradorSemGestao`**: é colaborador e **não** tem papel de gestão que abra alguma porta (`coordenador`, `admin`, `superadmin` — e, 🔵 desde 2026-09-24, **`financeiro`**, que é paralelo e por isso entra como terceiro parâmetro obrigatório; até então o colaborador promovido a financeiro ia ao portal e nunca via o card do módulo). Mora em [`src/lib/papeis.ts`](../../../src/lib/papeis.ts) como função pura e é exposto pelo hook; o `Auth.tsx`, o `Inicio.tsx` e o `Perfil.tsx` consomem **esse** campo, nunca uma cópia da expressão.
- Roteamento pós-login (em `Auth.tsx`): **colaborador sem gestão → `/perfil-colaborador`; todo o resto → `/`** (o hub por módulos — ver [`arquitetura-geral.md`](./arquitetura-geral.md) §6). Antes o admin ia direto a `/dashboard`; agora todo gestor passa pelo hub. Os 13 gestor+colaborador caem no hub e chegam ao cadastro pelo item de menu "Meu Cadastro".

> 🔴 **Isto MUDOU em 2026-09-18, e o que havia antes nunca funcionou.** A condição era `isColaborador && role === null` — a tal "colaborador puro" —, copiada em quatro pontos. Ela **nunca disparou para ninguém**: o trigger `handle_new_user` insere `'user'` em **toda** conta nova antes de conceder `'colaborador'`, então `role` nunca é `null`. Medido no banco local em 18/09: das **53** contas com papel `colaborador`, **nenhuma** está sem `user`, e **40** não têm gestão alguma — todas caíam no **hub vazio** ("Nenhum módulo disponível. Fale com a administração"), sem chegar ao próprio cadastro. O destino desenhado para elas existia e era inalcançável por construção.
>
> ⚠️ **O termo "colaborador puro" foi APOSENTADO, não redefinido.** Se você o encontrar em doc ou comentário, ele significa `role === null` — o estado que não acontece. O termo vivo é **colaborador sem gestão**.
>
> ⚠️ **Não reescreva o predicado como `!isAdmin && !isCoordenador`.** Hoje é equivalente, porque só sobram `user` e `null`; um degrau novo na escada de `resolveRoleGestao` passaria a cair no portal em silêncio. A forma `role === null || role === 'user'` **falha fechado**.

### Porta única "Estou sem minha senha" (2026-07-20)

A tela `/auth` tinha **dois links** — "Primeiro acesso (já sou cadastrado)" e "Esqueci minha senha" — que pediam à pessoa para se classificar segundo `user_id` e `email_confirmed_at`: estado do **banco**, a que ela não tem acesso nenhum. Hoje é **um link** e **um campo**, que aceita **CPF ou e-mail** (detecção pelo `@`). A pessoa diz quem é; **o servidor decide** entre `invite` e `recovery`. O botão **"Novo Colaborador" permanece** — é intenção diferente ("não estou cadastrado"), e a classificação que sobrou ("sou novo" vs. "sou eu, sem senha") é fácil.

Componente: `ReivindicarAcessoCard` com a prop **`permitirEmail`**. Sem ela (o `CadastroPublico`, que chega com o CPF já conferido) o comportamento é o antigo, só CPF.

**⚠️ As duas respostas são assimétricas de propósito — não uniformize.** Cada input vaza coisa diferente, com economia de ataque diferente:

| Input | EF | Política | Por quê |
|---|---|---|---|
| **CPF** | `reivindicar-acesso` | **Revela**: e-mail mascarado — 🔵 desde 19/09, em cadastro **vinculado**, o da **CONTA** e não o do cadastro, mais um sinalizador `divergente` — e distingue "sem e-mail" de "não encontrado". 🔵 Desde 2026-09-28 também diz se o envio **falhou** (`envio`), e manda o link a quem **já tem conta** |  Concessão já aceita e contida por rate limit. O mascarado diz **qual caixa abrir** — quem tem vários e-mails depende disso |
| **E-mail** | `recuperar-senha` | **Não revela nada**: resposta idêntica em todos os casos | Anti-enumeração: lista de e-mails se compra pronta e se testa em massa |
| **CPF + e-mail** (19/09) | `incluir-email-cadastro` | Revela **o mesmo que o CPF já revelava**; e a recusa é **colapsada** — "não é possível usar este e-mail" vale tanto para "já tem conta" quanto para "é de outro colaborador" | Distinguir as duas faria desta porta um oráculo de **quem tem conta**, que a linha de cima se recusa a ser. ⚠️ Esta porta **escreve**: ver a dívida §5 |

Uniformizar "para ficar consistente" quebra um dos dois lados: revelando, reabre a enumeração por e-mail; calando, mata o e-mail mascarado e o aviso que os **254 sem e-mail** recebem. Para esses 254 a tela do caminho do e-mail traz a dica **"tente pelo CPF"** — sem ela eles digitariam o e-mail pessoal, não receberiam nada e não teriam como saber por quê.

**Rate limit compartilhado.** As duas portas gastam do **mesmo** orçamento — o escopo `acesso`, 5/10 min por IP (🔵 era 5/15 até 2026-09-24), na tabela `reivindicacao_rate_limit`. Separadas, o atacante somaria 5 pelo CPF **mais** 5 pelo e-mail.

### O teto: quatro portas, um só mecanismo (✅ consertado em 2026-09-12)

Toda porta pública passa por **`supabase/functions/_shared/rate-limit.ts`**, que chama a RPC **`registrar_tentativa(p_escopo, p_chave, p_max, p_janela)`** (migration `20260912184822`). Nenhuma Edge Function monta a consulta à mão.

| Escopo | Portas | Teto | Por quê |
|---|---|---|---|
| `acesso` | `reivindicar-acesso` + `recuperar-senha` | **5 / 10 min** | orçamento compartilhado, como acima. 🔵 **Era 5/15 até 2026-09-24**, folgado por decisão do usuário: o teto conta **toda** requisição — a bem-sucedida também, e antes de saber o resultado —, então uma coordenação disparando o acesso de vários colaboradores do mesmo IP esbarrava nele. Um botão de "reenviar convite" foi preterido por dar mais trabalho ao coordenador. O 429 deste escopo tem **frase própria**: *"Sistema com excesso de acessos. Tente novamente após 10 minutos."* (`mensagemDoBloqueio`); ⚠️ o `ReivindicarAcessoCard` **não lê** a frase da EF, escreve a dele — mudou uma, mude a outra |
| `cadastro` | `public-create-colaborador` | **3 / 60 min** | o mais apertado: escreve PII e dispara e-mail com o domínio da FEVRE |
| `checagem-cpf` | `check-cpf-colaborador` | **30 / 15 min** | sem efeito colateral; o teto é contra **varredura**, não contra abuso pontual |
| `inclusao-email` | `incluir-email-cadastro` | **10 / 60 min** | 🔵 19/09. Folgado **de propósito**: aquela porta não tem prova de posse, então o teto por IP não detém o ataque dirigido (basta uma requisição) — só o abuso em massa. Apertá-lo barraria fiscais da mesma escola sem deter ninguém |
| `inclusao-email-global` | `incluir-email-cadastro` | **20 / 60 min**, **chave fixa** | 🔴 O único teto do sistema que **não é por IP**. Existe porque a auditoria daquela porta é um multiplicador de e-mail (1 convite + 1 aviso por admin) e rotação de IP é trivial — sem ele, a trilha vira o vetor e o domínio da FEVRE vai para blocklist |

🔴 **A regra que define o helper: na dúvida, BLOQUEIA.** Erro da RPC devolve `false`, não `true`.

> ✅ **Os três defeitos de mecânica morreram com a RPC** — e vale guardar a forma deles, porque é a que mais se repete:
>
> | Defeito | O que era | O que fechou |
> |---|---|---|
> | **Falhava ABERTO** | `const { count } = await …` descartava o `error`; com a consulta falhando, `count` vinha `undefined`, `0 >= 5` era falso e a requisição **passava** — o teto sumia exatamente quando o banco estava em apuros | o helper bloqueia em caso de erro |
> | **Não era atômico** | checar e inserir eram duas idas ao banco: 50 chamadas em paralelo liam `count = 0` e furavam o teto juntas | tudo numa transação, dentro da RPC |
> | **Crescia para sempre** | nada apagava linha velha | a RPC expurga a janela da chave **e** tudo acima de 24h |
>
> ⚠️ **A tentativa BARRADA também é registrada.** Se só as aprovadas contassem, a janela expiraria enquanto o atacante continua batendo, e ele voltaria a passar.
>
> 🔴 **A chave normaliza IPv6 para o prefixo `/64`, e isso é preventivo.** Hoje o endpoint é IPv4-only; se a Supabase publicar `AAAA`, cada casa passa a ter ~18 quintilhões de endereços, **rotacionados sozinhos** pelas privacy extensions — e um teto por endereço inteiro viraria pó em silêncio, por um caminho que ninguém associaria a rate limit.
>
> ⚠️ **`chave` nunca guarda CPF ou e-mail em claro** (a coluna chamava-se `ip` e foi renomeada por isso): a tabela viraria um registro de "quem tentou entrar", que hoje não existe e que ninguém pediu.
>
> 🧪 `docs/bateria-rate-limit.sql` (a mecânica no banco) + `supabase/functions/_shared/rate-limit.test.ts` (13 casos, `npm run test:ef`). Os dois foram **falsificados**: reintroduzir o "erro libera" derruba o caso do falha-fechado, e a versão que conta antes de inserir derruba o caso da tentativa barrada.
>
> ⏭️ **O que o roadmap ainda não executou:** o cooldown por **alvo** na `reivindicar-acesso` (etapa 4 — sem ele, quem rotaciona IP bombardeia UMA pessoa de e-mail), `minimum_password_length` acima de 6 (etapa 3) e a contagem de 429 (etapa 5). Ver [`../../analises/roadmap-rate-limit-fluxos-de-acesso.yaml`](../../analises/roadmap-rate-limit-fluxos-de-acesso.yaml).
>
> 🔵 **Medido contra produção em 2026-08-13**, e serve para não remedir: o IP que a Edge Function lê é o do **cliente real** e **não é forjável** por `X-Forwarded-For` (o edge sobrescreve, apesar da Cloudflare na frente); o endpoint é **IPv4-only** (sem `AAAA`); e a tabela de produção tinha **2 linhas no total**, ambas de teste — **nenhum colaborador real usou esses fluxos** desde que o site subiu.

**O login em si tem teto da plataforma, não nosso** (medido no dashboard em 2026-08-13): **30 requisições de sign-in/sign-up por 5 min por IP**, mais 150/5 min de token refresh e 30/5 min de verificação. ⚠️ **É por IP, não por conta** — não há bloqueio de conta, backoff nem aviso de tentativa falha, e `minimum_password_length` é **6**. Signup está **desligado** e *Confirm email* **ligado** no dashboard: ⚠️ isso **não** vem do `config.toml` (onde os valores são de dev, abertos), e é o que impede que uma conta criada por signup se vincule sozinha a um cadastro de colaborador pelo `handle_new_user`. 🔵 **Desde 2026-09-19 isso protege menos do que parece:** o gatilho `on_auth_user_signin` vincula no **login**, então uma conta que nascesse por signup se vincularia na primeira vez que entrasse. O que segura é o signup estar desligado — não o momento do vínculo.

**O que a porta única ainda não resolve:** 🔴 **a linha abaixo foi REVERTIDA em 2026-09-19** — os sem e-mail **deixaram de depender do coordenador**: eles informam o próprio e-mail em `/auth` (CPF + e-mail), pela EF `incluir-email-cadastro`. ⚠️ **Sem prova de posse, e isso é dívida escrita, não descuido** — ver [`../analises/dividas-auth-colaborador.md`](../../analises/dividas-auth-colaborador.md) §5 antes de mexer em qualquer guarda desse fluxo. E o número desta frase estava velho: são **243**, não 254 (medido em 19/09). *A frase original, que valeu até 19/09:* os **254 sem e-mail** seguem dependendo do coordenador (decisão explícita), e o CPF de quem **já tem conta** informa em vez de mandar o link — a pessoa precisa reinformar o e-mail. Fechar esse segundo caso esbarra no estado B, onde `colab_email` e o e-mail da conta divergem e mandar para a conta não ajudaria. 🔴 **Essa segunda parte também caiu, em 2026-09-28:** o CPF de quem já tem conta **manda o link de redefinição ao e-mail DA CONTA** (o estado B deixou de ser obstáculo quando, em 19/09, a EF passou a resolver esse e-mail), com o cooldown de 2 min por conta. Só o caso **divergente** segue com a coordenação. O motivo não era conforto: o convite **cria** a conta, então quem pedia pelo CPF, não achava o e-mail e pedia de novo ouvia *"já tem acesso"* sem nunca ter definido senha — 52 vinculados sem saída pelo CPF, medido em 16/09. Ver [`roadmap-cpf-link-para-conta-existente.yaml`](../../analises/roadmap-cpf-link-para-conta-existente.yaml).

### Recuperação de senha — EF própria, não o fluxo nativo (2026-07-20)

O "esqueci minha senha" de `/auth` **não usa mais** `supabase.auth.resetPasswordForEmail`. Agora chama a Edge Function **`recuperar-senha`**, que gera o link com `generateLink` — **`recovery` ou `invite`, conforme o estado da pessoa** (ver abaixo) — e o envia pela `send-email`.

**Por que sair do nativo:** os e-mails do fluxo nativo são compostos e enviados pelo **SMTP do próprio GoTrue** — local, o Mailpit (`[local_smtp]`, porta 54324); em produção, o serviço embutido do Supabase, fortemente limitado. Nenhum dos dois passa pela `send-email`, então aquele e-mail não tinha o visual da FEVRE nem saía pela Hostinger. A regra hoje é **todo e-mail sai pela `send-email`** (ver [`integracoes-externas.md`](./integracoes-externas.md)).

**O preço, e por que ele é obrigatório:** sair do nativo joga fora duas proteções que o GoTrue dava de graça, e a EF precisa repô-las **explicitamente**. Quem for mexer nessa função tem que preservar as duas:

1. **Anti-enumeração.** O nativo nunca revela se a conta existe. O `generateLink` **falha de forma distinguível** quando ela não existe, então *toda* saída da EF é a mesma frase genérica — conta existente, inexistente ou em cooldown. Inclusive o cooldown: devolver `429` ali revelaria que a conta existe. Quebrar isso transforma a tela de login num oráculo de quem tem cadastro.
2. **Rate limit.** Com `service_role` a EF passa por cima dos tetos do GoTrue. O limite voltou como **cooldown de 2 min por conta** — **sem tabela nova** —, mais o teto por IP compartilhado com a `reivindicar-acesso`. Ele cobre também a **rotação de token**: cada `generateLink` invalida o anterior, então dois cliques em "enviar" matariam o link do primeiro e-mail, que é justamente o que a pessoa costuma abrir.
   - 🔵 **A tela avisa do cooldown — para TODOS (2026-11-19).** As duas telas de "Link enviado" do `ReivindicarAcessoCard` (CPF e e-mail) trazem a frase fixa *"Já pediu há pouco? Aguarde 2 minutos…"*. Ela aparece **sempre**, inclusive quando o envio saiu, porque a tela não sabe — nem pode saber — se o servidor suprimiu o envio: condicionar a frase a isso reabriria a enumeração pela tela. Não aparece quando o envio **falhou** (ali nada saiu). O "2" repete `COOLDOWN_MIN` de `_shared/cooldown-link.ts`: mudou lá, mude a constante `MENSAGEM_COOLDOWN`.
   - **O cooldown olha três carimbos, não um.** `recovery_sent_at`, `confirmation_sent_at` e `invited_at` — porque `generateLink('invite')` grava os dois últimos e deixa `recovery_sent_at` **NULL**. Olhando só o recovery, quem acabou de receber um invite pediria de novo e receberia um link novo **que invalida o invite recém-enviado**; a pessoa abriria o primeiro e-mail, já morto. Foi bug real, pego no teste de 2026-07-20.

**A EF atende os dois estados.** Se o e-mail tem conta, manda `recovery`. Se não tem conta mas **existe cadastro em estado A** com aquele `colab_email`, manda `invite` — é o mesmo raciocínio que o servidor já faz pelo CPF. Sem esse ramo, a porta única prometeria à maioria (os 759 do estado A) e não entregaria nada. **Não custa privacidade:** a resposta segue genérica nos dois casos.

**Por que o teto por conta não bastou.** O raciocínio inicial era que ele bastaria, porque `generateLink` só produz link para conta **existente** — não dá para varrer endereços quaisquer. **O ramo do estado A derrubou isso:** ali o `invite` **cria** a conta, então a *primeira* chamada de cada e-mail não tem carimbo anterior para o cooldown olhar. Com uma lista de e-mails, alguém dispararia uma leva inteira. Por isso entrou também o teto por IP, compartilhado com a `reivindicar-acesso` (ver acima).

### Como uma conta de colaborador nasce e se vincula (subetapa 2B)

- **Reivindicação (os 759 que já eram cadastrados, sem conta):** em `/auth`, **"Estou sem minha senha"** (a porta única — era "Primeiro acesso" até 2026-07-20) abre o `ReivindicarAcessoCard` → CPF → a Edge Function **`reivindicar-acesso`** localiza o cadastro e devolve **`{existe, ja_vinculado, email_mascarado}`** (+ `divergente` e, 🔵 desde 2026-09-28, `envio`: `enviado`/`falhou`; o e-mail inteiro nunca sai do servidor), disparando um `generateLink` enviado com HTML da FEVRE via `send-email` (🔵 era `'invite'` fixo até 2026-09-19; hoje o helper escolhe entre `invite` e `recovery`). A pessoa clica, cai em `/redefinir-senha`, define a senha, entra. Rate limit de 5/10 min por IP (🔵 era 5/15 até 2026-09-24; tabela `reivindicacao_rate_limit`, migration `20260714201650`), **compartilhado com a `recuperar-senha`**.
- **Cadastro público (subetapa 2C):** `/cadastro-publico` → CPF novo → o `ColaboradorDialog` em `publicMode` (sem código de 4 dígitos, e-mail obrigatório) → `public-create-colaborador` cria a linha e **dispara o mesmo link** da reivindicação (🔵 `invite` ou `recovery`, conforme o e-mail já ter conta — até 2026-09-19 era invite fixo, e a linha nascia sem que nada chegasse quando a conta existia). Se o CPF já existe, a página mostra o `ReivindicarAcessoCard` inline — as duas portas convergem.
- **O vínculo é automático, nos triggers — dois, desde 2026-09-19.** A regra mora numa função só, **`vincular_colaborador_a_conta(p_user_id, p_email)`** (migration `20260919121555`): se o e-mail da conta casa com um colaborador de **`user_id IS NULL`**, ela preenche `user_id` e concede **`colaborador`**. Quem a chama são **`on_auth_user_created` → `handle_new_user`** (nascimento da conta, o de sempre) e **`on_auth_user_signin` → `vincular_colaborador_no_signin`** (`AFTER UPDATE OF last_sign_in_at, email_confirmed_at`). 🔵 Esta linha dizia só "no trigger", e o vínculo valia **apenas para conta nova** — era esse o buraco: quem já tinha conta não se vinculava por caminho nenhum. Isso vale para *qualquer* conta nova — reivindicação, cadastro público ou uma conta criada por admin. Nada vem do cliente; o casamento é por `auth.users.email` (único) contra o índice único de `colab_email`. É o backfill dos 12 virado mecanismo contínuo.
- 🔵 **Desde 2026-09-20 o gatilho de login faz MAIS UMA coisa: carimba `colaboradores.colab_ultimo_acesso` com `NEW.last_sign_in_at`** (migration `20260921002249_carimbar_ultimo_acesso_no_login.sql`). A coluna estava sem escritor desde 15/07 e a tela `/colaboradores` mentia para **263 de 263** pessoas em produção. 🔴 **O carimbo mora num bloco `EXCEPTION` SEPARADO do vínculo, e isso é estrutural:** fundidos, a exceção do carimbo desfaz o vínculo junto — a subtransação do bloco é anulada inteira. Falsificado no caso 14 de `docs/bateria-vinculo-colaborador.sql`. ⚠️ O carimbo só acontece quando `last_sign_in_at` **muda** — confirmar e-mail não é acesso, e sem essa guarda a coluna voltaria a mentir por outro caminho (caso 10). ⚠️ **Não houve backfill** (decisão do usuário): cada pessoa se corrige no primeiro login seguinte.
- **O link é compartilhado:** o helper `supabase/functions/_shared/enviar-link-acesso.ts` (generateLink + HTML da FEVRE + `send-email`) é usado por `reivindicar-acesso` **e** `public-create-colaborador`. 🔵 Desde 2026-09-19 o padrão dele é **`'auto'`**: consulta o Auth (`_shared/auth-lookup.ts`) e escolhe entre `invite` e `recovery`. Esta linha dizia "o **invite** é compartilhado" — era o padrão fixo, e o defeito.

  🔵 **Desde 2026-09-20 o helper também grava a trilha de envio** — tabela `log_envio_link_acesso` (migration `20260921005259_trilha_envio_link_acesso.sql`), escrita NUM PONTO ÚNICO dentro do helper (nunca em cada chamador — a mesma lição do `registrarFalhaDeEnvio`). Responde "o e-mail saiu?" sem depender dos carimbos do GoTrue. RLS: SELECT só admin. Best-effort — falha da gravação nunca derruba o envio real. Ver [`../../analises/analise-ultimo-acesso-e-convite.md`](../../analises/analise-ultimo-acesso-e-convite.md) §6.2.
- **`check-cpf-colaborador`** ainda existe, mas **endurecida**: devolve só `{exists}` (o `CadastroPublico` usa para decidir cadastrar-ou-reivindicar). Antes devolvia o e-mail inteiro — um oráculo. Mantida separada da `reivindicar-acesso` de propósito: é a checagem **sem efeito colateral** (a `reivindicar-acesso` envia e-mail).
- **Dívida contida:** reivindicar um CPF alheio dispara um invite ao e-mail da vítima e marca o registro como vinculado — mas à conta do próprio dono daquele e-mail (recuperável por "esqueci senha"); o rate limit limita o abuso.

### O acesso do colaborador aos próprios dados

- A página é `/perfil-colaborador`. O "usuário logado" é **`auth.uid()`** — não há mais objeto de sessão em `localStorage`.
- Os dados vêm das RPCs **`get_meu_colaborador` / `update_meu_colaborador` / `update_meus_dados_bancarios`** (migration `20260714193057`), que resolvem o colaborador por `auth.uid() → colaboradores.user_id` (via `meu_colaborador_id()`), **sem receber id do cliente**. Nascem com `GRANT` só a `authenticated`.
- O logout por inatividade do colaborador (5 min) é o `ControleInatividade` geral — ver "Logout por inatividade" acima. ⚠️ Até 2026-11-03 era um `INACTIVITY_TIMEOUT` próprio desta página.
- **Recorte de leitura das tabelas operacionais (2026-07-26):** quatro tabelas tinham `SELECT ... USING (true)` — `meta_colaboradores_unidade`, `valores_funcao_prova`, `colaboradores_prova` e `salas_prova_distribuidas`. O recorte por coordenador existia **só na UI**. Fechadas nas migrations `20260726260000` e `20260726270000`: admin (e superadmin, pela hierarquia dentro do `has_role`) vê tudo; coordenador vê o seu escopo; **qualquer outro autenticado não vê nada**. Medido depois: admin 24/554/58/186, coordenador 17/531/42/17, autenticado sem papel 0/0/0/0. ⚠️ **Os níveis diferem de propósito** — metas por *unidade*, as outras três por *prova*, porque `OcorrenciasProva` lê alocações da prova inteira e a RLS de ocorrências já era por prova; igualar criaria desencontro. Detalhe em [`invariantes.md`](./invariantes.md).
- **Leitura das tabelas de gestão fechada (2027-01-01):** 38 policies ainda tinham `SELECT ... USING (true)` — editais e tudo abaixo deles, cargos, provas, unidades, salas, funções, vínculos de coordenador. Conta comum lia edital em rascunho. Migration `20270101132229`: 37 passaram a exigir **`tem_gestao()`** (superadmin, admin ou coordenador), e `bancos` aceita também `colaborador`, por causa da lista em `/perfil-colaborador`. **`user`, `colaborador` e `financeiro` leem zero.** Tabela nova de gestão usa `USING ((SELECT public.tem_gestao()))`, nunca `true`. No mesmo passe, `is_coordenador_prova` e `get_coordenador_prova_unidade_ids` deixaram de responder sobre **outra** pessoa (salvo para admin), e 5 funções sem uso externo perderam o EXECUTE. 🧪 `docs/bateria-leituras-fechadas.sql`: o caso 1.1 falha se surgir qualquer policy de leitura com `true`.
- **RLS de verdade na tabela (2D, 2026-07-15):** o SELECT de `colaboradores` deixou de ser `USING (true)`. Agora **admin/coordenador veem tudo** (via `has_role`) e **toda outra conta autenticada vê só a própria linha** (`user_id = auth.uid()`); `anon` vê nada. Antes, como o colaborador virou `authenticated` na 2A, o `USING (true)` deixava qualquer um ler as 771 linhas — era um vazamento. As RPCs `get_meu_colaborador`/… são SECURITY DEFINER e contornam RLS, então o perfil não muda. Migration `20260715073500_*`.
- **As RPCs do modelo `/auth` velho foram embora (subetapa 2D — 2026-07-15):** primeiro tiveram o `EXECUTE` **revogado de `PUBLIC`** (item 1, migration `20260715072758_*`, fechando a **fragilidade 1**) e em seguida foram **dropadas** (item 3, migration `20260715125720_*`): `get_colaborador_full_data`, `get_colaborador_by_id`, `set_colaborador_password`, `update_colaborador_data_full`, `update_colaborador_data` (3 overloads), `update_colaborador_bank_data`, `verify_colaborador_codigo_acesso`, `verify_colaborador_password`, `verify_colaborador_first_access`, `check_colaborador_has_password`, `register/unregister/update_colaborador_session_activity`. A Edge Function `reset-codigo-acesso` também foi removida. **Continuam vivas, de propósito:** `is_colaborador_logged_in` (na policy de UPDATE — some com a retirada da trava), `get_coordenador_colaboradores` (lado gestão) e a Edge Function `check-cpf-colaborador` (checagem sem efeito colateral do pré-cadastro).
- **Trava de edição concorrente removida (2D, 2026-07-15):** a policy de UPDATE de `colaboradores` perdeu o `AND NOT is_colaborador_logged_in(id)` — agora é só `has_role(admin) OR has_role(coordenador)`. A função `is_colaborador_logged_in` e a tabela `colaborador_sessions` foram **dropadas** (migration `20260715130603_*`). A proteção contra edição concorrente vira dívida assumida (last-write-wins). Sobra órfão do template `codigo-acesso.tsx` — removido no mesmo passo.
- **Coluna `colab_codigo_acesso` removida (2D, 2026-07-15):** era a credencial do login por código, morta desde 2A–2C. Dropada (migration `20260715131321_*`, com o CHECK `colab_codigo_acesso_format`) depois de limpar suas últimas pontas no front — o e-mail em massa do `PainelDadosColaboradores` foi **aposentado** e a coluna "Código de acesso" saiu de dois exports. **Com isso a subetapa 2D está completa e a refatoração inteira do acesso do colaborador (etapas 1–3) está fechada.**

### `colab_email` é âncora de identidade, não campo comum (Etapa 1, 2026-07-16)

Depois da refatoração do acesso, `colab_email` acumulou **dois papéis**: dado de contato **e** identidade de login (é por ele que o trigger `handle_new_user` casa conta com cadastro). Enquanto ninguém reivindicou, os dois coincidem; **assim que existe conta, quem manda no login é `auth.users.email`**, e `colab_email` vira projeção dele. Editá-lo numa linha vinculada **dessincroniza** cadastro e conta — e não é só política: um `UPDATE` vindo do front **não alcança `auth.users`** (exige admin API / `service_role`), então o caminho normal de edição é *fisicamente incapaz* de manter os dois em sincronia.

**O estado da linha decide o que a edição significa** — os três estados, e o que hoje está implementado:

| Estado | Condição | Comportamento |
|---|---|---|
| **A** | `user_id IS NULL` | ✅ **Livre** — é o caminho dos **243** sem e-mail (🔵 era "254" e era o coordenador quem preenchia; desde 19/09 a **própria pessoa** informa, sem prova de posse) e do conserto de typo *antes* da reivindicação |
| **B** | Vinculado, conta não-confirmada | 🚫 Travado no formulário, ✅ **corrigível pela ação deliberada** — a EF `corrigir-email-acesso` (Etapa 2) |

> 🔴 **O estado B dessincronizado era um CICLO FECHADO, com mensagem de sucesso — corrigido em 2026-09-19.** Quem tem `colab_email` diferente do e-mail da conta ouvia, pelo CPF, *"informe o seu e-mail neste mesmo campo"*; informava o do cadastro; a `recuperar-senha` não achava conta com ele e caía no ramo de estado A, **que exige `user_id IS NULL`** — e a linha dele é vinculada. Resposta: *"link enviado"*, **sem enviar nada**. E a dica de escape ("tente pelo CPF") devolvia ao começo. Medido: **1 pessoa real**, o coordenador do item "Sanear as contas do Auth" (login `ab@ab.…`, cadastro `joao.0…`).
>
> **O conserto foi na porta do CPF, não na do e-mail:** a `reivindicar-acesso` passou a resolver o e-mail **da conta** (`auth.admin.getUserById`) e a devolver `divergente`. Quando diverge, a tela para de mandar informar um e-mail que não vai funcionar e aponta para a coordenação. ⚠️ **Não é revelação nova** — a porta do CPF já revela e-mail mascarado por desenho; o que mudou é passar a revelar o endereço **certo**. A porta do e-mail continua sem revelar nada.
>
> ⚠️ **E entrar com a senha antiga, nesse estado, mostrava `"Email not confirmed"` em inglês.** O `Auth.tsx` traduzia só `Invalid login credentials`; hoje usa [`src/lib/auth-erros.ts`](../../../src/lib/auth-erros.ts), cujos códigos foram **medidos** contra o GoTrue local. Medido junto: **6 contas não confirmadas, 5 com cadastro** — e esse estado é o que a `corrigir-email-acesso` cria **de propósito** (`email_confirm: false`).
| **C** | Vinculado, conta confirmada | 🚫 Travado — a troca pertence ao dono, e **não há caminho no app** (dívida aberta) |

**O que a Etapa 1 fez (só front, sem migration):**

- **`Colaborador` (em `useColaboradores.tsx`) passou a declarar `user_id`.** A coluna já vinha nos `select('*')`; faltava no tipo. `ColaboradorInsert` a exclui — quem preenche `user_id` é o trigger, nunca o cliente.
- **`ColaboradorDialog` (gestão):** `colab_email` fica **read-only quando `user_id` não é nulo** (`isVinculado`), com nota explicando que aquele e-mail virou o login. Nesse caso o campo sai **do payload do update e da validação** (`colaboradorSchema.omit({ colab_email: true })`) — o `omit` também evita travar o salvamento de uma linha vinculada cujo `colab_email` fosse nulo, já que o schema o exige.
- **`PerfilColaborador` (o próprio colaborador):** `colab_email` **read-only sempre**. Quem enxerga essa página está logado, logo a linha é sempre vinculada — é o estado C por definição. Esta tela **não estava no desenho original** da Etapa 1 e foi incluída em 2026-07-16: sem ela, o dialog de gestão remeteria a troca "ao próprio colaborador" enquanto o caminho do colaborador (`update_meu_colaborador`, que escreve `colab_email` e não toca `auth.users`) produzia exatamente a dessincronia que a etapa existe para impedir.

**Limite conhecido e aceito:** a trava é **de UI**. Decidiu-se (2026-07-16) **não** pôr trigger no banco: um `BEFORE UPDATE` barrando `colab_email` em linha vinculada fecharia junto o caminho da **Etapa 2** — a `corrigir-email-acesso` também faz `UPDATE` em `colab_email`, e trigger **dispara mesmo para `service_role`** (ao contrário de RLS, que ele contorna) —, exigindo escape por flag de sessão. Logo, **a RPC `update_meu_colaborador` ainda aceita `p_email`** e a policy de UPDATE de admin/coordenador ainda alcança a coluna: uma chamada direta ao PostgREST contorna a trava. Ver a dívida em [`../analises/dividas-auth-colaborador.md`](../../analises/dividas-auth-colaborador.md) e o desenho completo em [`../analises/roadmap-edicao-email-colaborador.md`](../../analises/roadmap-edicao-email-colaborador.md).

### A saída do estado B: `corrigir-email-acesso` (Etapa 2, 2026-07-16)

Travar o campo (Etapa 1) impede o estrago novo, mas não conserta quem já está preso. A **Edge Function `corrigir-email-acesso`** é a saída deliberada — no lugar certo, e não como edição casual de formulário. Ponto de entrada: um link discreto sob o campo travado do `ColaboradorDialog` ("Clique aqui caso queira corrigir o e-mail de acesso" (🔵 era "O e-mail está errado e ele nunca conseguiu entrar?" até 2026-09-24)), que abre o `CorrigirEmailAcessoDialog`.

- **Uma função, dois modos.** `consultar` devolve `{ estado, email_cadastro, email_conta, divergentes }`; `corrigir` executa. O modo `consultar` existe porque **separar B de C exige ler `auth.users`, e isso só a EF faz** — o front nunca vê o Auth. É a UI perguntando o que renderizar.
- **Autorização:** espelha exatamente a policy de UPDATE de `colaboradores` — `has_role(admin) OR has_role(coordenador)`. *(Até 2026-07-25 isto valia com a ressalva de que um superadmin sem linha `admin` não passava; desde a migration `20260725195530_*` o `has_role` faz superadmin herdar admin — ver "A hierarquia de papéis vive dentro do `has_role`" abaixo.)*
- **A mecânica é renomear, não apagar.** `admin.updateUserById(user_id, { email, email_confirm: false })` → atualiza `colab_email` → atualiza `profiles.email` (o trigger só o escreve no nascimento da conta; ele **não** acompanha o rename) → envia link **`recovery`** (o `invite` falharia: a conta existe). A conta **segue pendente** — quem confirma é a pessoa, ao abrir o link no endereço novo. É a prova de posse da caixa.
- **Por que não apagar** (o desenho original mandava `deleteUser` + reinvite): **15 colunas em 11 tabelas** referenciam `auth.users`. As de `CASCADE` (`profiles`, `user_roles`, `coordenadores_prova.user_id`) sumiriam **em silêncio** — um papel `coordenador` concedido por admin seria **perdido**, porque o trigger só reconcede `user` e `colaborador` — e as **11 de `NO ACTION`** (`created_by`/`sent_by`) fariam o DELETE **falhar**. Renomear preserva o `user_id` e, com ele, todos os vínculos **por construção**. A análise inteira está em [`../analises/roadmap-edicao-email-colaborador.md`](../../analises/roadmap-edicao-email-colaborador.md).
- **Tudo que pode recusar, recusa antes de escrever:** estado ≠ B, e-mail já no cadastro de outro (o índice único é funcional sobre `lower(trim(...))`), conta já existente no destino, e-mail igual ao da conta. **A comparação é contra o e-mail da CONTA, não contra `colab_email`** — o caso típico é `colab_email` já corrigido e a conta parada no endereço velho.
- **O helper compartilhado mudou:** `_shared/enviar-link-acesso.ts` ganhou `tipo?: 'invite' | 'recovery'`. ⚠️ **O padrão era `'invite'`, e `reivindicar-acesso` e `public-create-colaborador` seguiam intactos — as duas coisas deixaram de valer em 2026-09-19.** O padrão virou **`'auto'`** e os dois passaram a mandar `recovery` quando o e-mail já tem conta. Quem passa o tipo **explícito** (esta função, com `'recovery'`, e a `recuperar-senha`, com os dois) é que continua intacto.

**Consequência operacional:** o **estado B tem saída no app**; o **estado C não tem caminho nenhum** — nem pelo dono, nem pela coordenação —, e a correção segue manual (dashboard do Auth). Isso é **decisão, não esquecimento**: ver a dívida em [`../analises/dividas-auth-colaborador.md`](../../analises/dividas-auth-colaborador.md) §1-bis. O banco local tem **1 linha em B já dessincronizada** (`colab_email` `contato@caioteixeira.net.br` contra login `exemplo2@exemplo3.com`) — o caso travado em carne e osso, preservado de propósito como caso de teste.

### "Resetar senha" pelo superadmin: `resetar-senha-colaborador` (2026-11-25)

A saída para quem **não acessa a caixa de e-mail** — o "Estou sem minha senha" manda link, e o link não chega. Em `/colaboradores`, o superadmin clica no ícone de chave da linha, confirma, e recebe uma **senha provisória** e o **e-mail de login** da conta, para repassar à pessoa.

- 🔴 **É decisão consciente do usuário, não o defeito antigo voltando.** O repo aposentou duas vezes o gestor que conhece a senha de outra pessoa (`create-coordenador` em 12/09, `create-admin` em 24/09 — esta sobrescrevia a senha *calada*, de carona na concessão de papel). Aqui a sobrescrita **é a função**: explícita, só superadmin, confirmada na tela e com trilha. Não "conserte" achando que é a `create-admin`.
- **Autorização:** superadmin, por `has_role` (o teste cria um superadmin **sem linha `admin`**). Botão escondido para os demais é conveniência; a recusa (403) é da EF.
- **O alvo é derivado, não informado:** a requisição leva só `colaborador_id`; a conta é `colaboradores.user_id`, resolvida no servidor. Sem conta → 409 com a providência (convite pelo "Estou sem minha senha") — a EF **não cria conta**, porque criar conta com senha e e-mail confirmado sem prova de posse é exatamente o que a `create-admin` fazia. A própria conta → 409 (para isso há o `AlterarSenhaCard`).
- **A senha é gerada no servidor** (`_shared/senha-provisoria.ts`: 12 caracteres de um alfabeto de 56 sem `0 O o 1 l I`, sorteio sem viés de módulo), nunca digitada pelo superadmin — senha escolhida por gestor tende a ser a mesma para todos.
- **Trilha `log_reset_senha`** (migration `20261125161819`): quem, sobre quem, quando, com snapshots de nome/e-mail e as três FKs `ON DELETE SET NULL` (mesmo raciocínio de `log_email_autoinformado`). **Gravada ANTES da troca**: se não registrar, não troca; se a troca falhar, o registro é apagado. Leitura só superadmin; escrita só `service_role`. Bateria: `docs/bateria-log-reset-senha.sql` (falsificada trocando a policy para `admin` e a FK para `RESTRICT`).
- 🔴 **As sessões abertas morrem na troca — e quem faz isso é o GoTrue, não a EF.** Medido em 2026-11-25 com controle positivo: `updateUserById` **com** `password` invalida access e refresh tokens da conta; a mesma chamada **sem** `password` os mantém. O teste de integração afirma isso, para avisar se uma atualização do GoTrue mudar o comportamento.
- ⚠️ **O que fica em aberto (backlog):** a pessoa não é obrigada a trocar a provisória no primeiro login — enquanto não trocar, o superadmin conhece a senha dela.

### Perfis

- `/perfil` — a conta do Supabase Auth do próprio usuário (nome em `profiles` + senha). **Restrita a gestão desde 2026-07-26**: colaborador sem gestão é mandado para `/perfil-colaborador`, que é a página dele. Quem tem `role === 'user'` **e não é colaborador** (3 contas) **entra**, de propósito — tem conta no Auth, o hub o aceita, e é aqui que ele troca a própria senha.
  - 🔵 **Até 2026-09-18 o combo `user` + `colaborador` também entrava**, pelo mesmo motivo. Agora ele é rebatido — e **a troca de senha foi junto**: o formulário virou o componente **`AlterarSenhaCard`**, montado nas **duas** páginas. Sem isso a mudança seria regressão, porque `/perfil-colaborador` não monta o `Layout` e portanto não alcança o link "Alterar Cadastro" do menu do usuário, que era o caminho logado dessas 40 pessoas. O fluxo deslogado ("Estou sem minha senha") continua existindo, mas cobrar e-mail de quem já está logado para trocar a própria senha não é caminho.
- `/perfil-colaborador` — o cadastro de colaborador de quem tem `isColaborador`, **mais** o card de senha.
  - 🔴 **O ramo "cadastro não localizado" era um BECO SEM SAÍDA até 2026-09-18**: renderizava só "Dados não encontrados.", sem header e **sem botão Sair** — e `/auth` rebate quem está logado, então a única saída era esperar os 5 min do `INACTIVITY_TIMEOUT`. Quem cai nele é quem tem o papel `colaborador` **sem linha em `colaboradores`** (1 conta em 53, medido em 18/09): o papel sobrevive à exclusão da linha e **nada o revoga**. Era teórico enquanto ninguém era mandado para a página; deixou de ser no mesmo dia. Hoje o ramo tem header, "Sair" e diz a providência ("fale com a coordenação").

## Modelo de roles (equipe admin)

- Enum `app_role`: `superadmin`, `admin`, `coordenador`, `user` — e, desde 2026-07-14, **`colaborador`** (migration `20260714162027_*`). Desde a subetapa 2A o front **lê** esse papel, via `isColaborador` no `useAuth` (guarda de `/perfil-colaborador`, item de menu "Meu Cadastro"). Ele **não** entra na hierarquia acima: não é um degrau abaixo de `user`, e sim uma dimensão paralela — das **58 contas** atuais, **53 são colaboradores** (medido em 2026-09-18), e apenas **13 delas** têm gestão: 2 admins e 11 coordenadores. ⚠️ Esta linha dizia "dos 15 usuários atuais, 12 são colaboradores" — era de julho, e a proporção que ela sugeria (o colaborador como exceção entre gestores) inverteu-se: hoje a regra é o colaborador **sem** gestão, que são 40. Uma pessoa acumula os dois papéis sem contradição, e é por isso que ele vive em `user_roles` (multi-papel) e não numa coluna `tipo` em `profiles`, que forçaria escolher entre gestor e colaborador.
- **O papel já é concedido, e o elo já existe:** desde 2026-07-14, `colaboradores.user_id` (UNIQUE, FK para `auth.users` com `ON DELETE SET NULL`, migration `20260714162029_*`) liga o cadastro à conta, e o **backfill** do `supabase/seed.pos.sql` preencheu-o para esses 12, concedendo-lhes o papel `colaborador`. As outras 759 linhas têm `user_id` NULL e o receberão quando a pessoa se cadastrar (etapa 2). É esse `user_id` que vai ancorar RLS e RPCs em `auth.uid()` no lugar do `p_colaborador_id` que hoje vem do cliente.
- Tabela `user_roles` (`user_id`, `role`) — um usuário pode ter mais de uma role.

### A hierarquia de papéis vive dentro do `has_role` (2026-07-25)

`has_role(_user_id, _role)` **não é** um match literal em `user_roles`. Ela implementa **uma** regra de herança:

> **superadmin satisfaz também as checagens de `admin`** — implicação de mão única. `has_role(x, 'superadmin')` continua estrito.

**Por que isso mora na função, e não nas policies.** Auditoria do banco local em 2026-07-25: **40 policies em 15 tabelas** checavam `'admin'` sem mencionar `superadmin`, contra apenas **3** que traziam o `OR has_role(..., 'superadmin')` explícito. Um superadmin **sem linha `admin`** não conseguia escrever praticamente nada — enquanto a UI, que usa `isAdmin` (inclui superadmin), mostrava todos os botões. Não explodiu porque os dois superadmins existentes **também têm linha `admin`**: estava armada, não detonada. Corrigir as 40 policies seria repetir a mesma regra 40 vezes e deixar a próxima livre para esquecê-la de novo — foi exatamente assim que a policy de `editais` (a mais nova, de 2026-07-24) nasceu errada.

**Por que só `admin`, e não "superadmin passa em tudo".** Duas razões: (1) espelha o front, onde admin/superadmin **não** são `isCoordenador` e `colaborador` é outra dimensão; (2) não é preciso — não existe ponto onde coordenador é autorizado e admin não. A única policy sem `'admin'` literal (`ocorrencias_colaborador` → "Coordenadores gerenciam ocorrências de suas provas") convive com "Admins e superadmins gerenciam todas as ocorrências", e **policies do mesmo comando são OR**.

⚠️ **Ao escrever policy nova, escreva `has_role(auth.uid(), 'admin')` e pare por aí.** Acrescentar `OR has_role(..., 'superadmin')` não está errado, mas é ruído — e as 3 policies que ainda o fazem são história, não padrão. **Nunca** troque `has_role` por um `SELECT` direto em `user_roles`: isso contorna a hierarquia e recria o bug.

**Seguro por construção:** `has_role` só é usada como porteira (RLS e `IF NOT has_role(...) THEN RAISE` nas RPCs `assign_coordenador_role`, `encerrar_ocorrencias_unidade`, `finalizar_prova_unidade`, `reabrir_prova_unidade`) — 🔵 desde 2026-11-27 `encerrar_ocorrencias_unidade` checa só `superadmin` (admin comum saiu) e confere a **senha recente pelo `amr` do JWT**, o único caso no repo de reautenticação exigida pelo banco; ver `modulos/aplicacao-provas/ocorrencias.md`, nunca para filtrar linhas num `WHERE` de listagem — então a mudança só concede, nunca esconde dado.
- `coordenador` é a role mais restrita das "de equipe": um coordenador só enxerga as provas/unidades a que foi explicitamente vinculado via `coordenadores_prova` (ver `useCoordenadorUnidades.tsx`, que resolve os `prova_unidade_id`s permitidos via RPC `get_coordenador_prova_unidade_ids`). Páginas de gestão (`GerenciarProva`, `OcorrenciasProva`) filtram listas no client usando esse resultado — a filtragem client-side é só UX; a proteção real está nas policies/RPCs que também checam `is_coordenador_prova`.
- Gestão de usuários/roles é feita em `/gerenciar-usuarios` (`useUsers.tsx`), restrita a `superadmin` na navegação.

### Papel de sistema nasce de COLABORADOR (desde 2026-09-24)

`/gerenciar-usuarios` tem **dois caminhos**, e eles não se sobrepõem:

| Caminho | Para quem | Mecânica |
|---|---|---|
| **Switches da tabela** (Super Admin / Admin / Financeiro) | quem **já tem conta** — a tabela lista `profiles`, ou seja, contas | `INSERT`/`DELETE` direto em `user_roles`; senha e vínculo intocados |
| **"Conceder acesso"** (diálogo) | qualquer **colaborador**, com ou sem conta | EF `conceder-papel-sistema` — ver [`integracoes-externas.md`](./integracoes-externas.md) |

O diálogo busca o colaborador (`useBuscarColaboradoresParaAcesso`, mesmo filtro sem acento de `/colaboradores`) e mostra, **antes do clique**, o que vai acontecer — a regra é `situacaoAcesso` em `src/lib/acesso-sistema.ts`, espelho da decisão da EF:

| Situação | O que a EF faz |
|---|---|
| `tem-conta` (`user_id` preenchido) | só o papel. Nenhum e-mail, **nenhuma senha tocada** |
| `convite` (sem conta, com e-mail) | `invite` **cria a conta na hora**, `handle_new_user` vincula e concede `colaborador`, e o papel entra na mesma chamada. A pessoa aparece na tabela já com o papel e cria a própria senha pelo link |
| `sem-email` | aparece **desabilitado com o motivo** (sumir seria perda silenciosa); a EF recusaria com 400 nomeando a providência |

⚠️ **Por que a busca é separada da de `/colaboradores`:** ela precisa de `colab_email`, e a listagem compartilhada roda no navegador de coordenador e **não pode trazê-lo** (teste "NÃO seleciona `*`" em `useColaboradores.test.tsx`). A primeira tentativa desta entrega ampliou a listagem compartilhada, e foi esse teste que recusou.

⚠️ **O nome exibido na tabela vem de DOIS lugares, nesta ordem:** `profiles.full_name` e, se vazio, `colaboradores.colab_nome_completo` do cadastro vinculado (`useUsers`). 🔴 **Até 2026-09-24 era só o primeiro**, e a tela dizia "Sem nome" para **40 de 58** contas (medido no local): `handle_new_user` copia o nome de `raw_user_meta_data.full_name`, e a conta que nasce pelo `generateLink` do convite de colaborador **não traz metadado nenhum**. Conserto só na leitura, por decisão — nenhuma linha de produção reescrita, e o cadastro, onde o nome é editado, segue a fonte. ⚠️ **Os outros leitores de `profiles.full_name` não ganharam o reserva:** o "Criado por" do `ProvaCard`/`GerenciarProva` e o "finalizada por" de `GerenciarColaboradoresProva` — hoje quem cria e finaliza prova é admin, com nome no perfil, mas um colaborador promovido a admin pela `conceder-papel-sistema` apareceria ali como "Desconhecido".

⚠️ **O que ficou de fora, por decisão:** criar conta de sistema para quem **não** é colaborador. As 3 contas `user` puras que existem hoje continuam existindo; uma nova passaria antes pelo cadastro de colaborador.

### Módulos: o que cada papel vê no hub (2026-07-24, linha do colaborador corrigida em 2026-09-18)

A tela de entrada por módulos (o mecanismo em [`arquitetura-geral.md`](./arquitetura-geral.md) §6) deriva o acesso **dos papéis que já existem** — sem tabela nem enum de módulos no banco. 🔵 Desde 2026-12-17 são **seis** módulos: Aplicação de Provas (todo gestor), Cargos/Editais/Candidatos/Alocação de Candidatos (só admin/superadmin — Cargos era link de Candidatos até essa data) e **Financeiro** (só **superadmin + financeiro** — `admin` comum fica de fora, a única assimetria desse tipo no registro; ver [`modulos/financeiro/00-modulo.md`](../modulos/financeiro/00-modulo.md)).

| Papel | Vê o hub? | Módulos no hub | Entrada do card *Aplicação de Provas* |
|---|---|---|---|
| `superadmin` | sim | Cargos + Editais + Candidatos + Alocação de Candidatos + Aplicação de Provas + Financeiro (+ "Usuários" no header, fora dos cards) | `/provas` |
| `admin` | sim | Cargos + Editais + Candidatos + Alocação de Candidatos + Aplicação de Provas — **não** Financeiro | `/provas` |
| `coordenador` | sim | Aplicação de Provas (os demais são só admin/superadmin) | `/provas` |
| `user` puro (**sem** `colaborador`) | sim | **nenhum** — vê o estado vazio ("fale com a administração") | — |
| **`colaborador` sem gestão** (`role` é `user` ou nulo) | **não** | — cai direto em `/perfil-colaborador` | — |
| `financeiro` (sem outro papel de gestão) | sim | **só** Financeiro | — |
| `colaborador` + `financeiro` (🔵 2026-09-24) | sim | **só** Financeiro (+ "Meu Cadastro" no menu) | — |

> 🔴 **A última linha era "não vê o hub" até 2026-09-24.** `role` desse combo é `user` (financeiro não entra na escada), e o predicado de destino só contava a escada — então o colaborador promovido a financeiro caía em `/perfil-colaborador`, com a rota `/financeiro` aberta mas sem nada na tela que levasse até ela. Era o "degrau novo" que o comentário de `papeis.ts` previa, só que num papel **paralelo**. Controle na matriz de `guards.test.tsx` (papel `colaboradorFinanceiro`), falsificado: sem o conserto caem exatamente os casos dele.

🔵 **2026-12-17:** as listas seguem a ordem dos cards no hub (Cargos primeiro). A última coluna dizia `/dashboard` para admin e `/colaboradores` para coordenador — desvio por papel que saiu em 2026-09-10, quando a entrada virou `/provas` para todos; a tabela ficou três meses atrasada.

⚠️ **A linha de `superadmin`/`admin` acima corrige uma omissão que já existia antes do Financeiro**: Alocação de Candidatos (criado em 2026-08-04) nunca tinha entrado nesta tabela, embora sempre tenha aparecido no hub — o doc ficou 7 semanas sem citar um módulo que já existia no código.

**O combo `user` + `colaborador` é o caso MAIS COMUM do sistema — 40 das 53 contas com o papel** (medido em 2026-09-18), e é ele que a linha "colaborador" da tabela acima descreve. `resolveRoleGestao` devolve `'user'` (não `null`), mas isso **não** decide mais o destino: quem decide é `isColaboradorSemGestao`, e `user` não abre módulo nenhum.

> 🔵 **Invertido em 2026-09-18.** Este parágrafo afirmava o oposto: *"`user` prevalece … cai no hub (estado vazio), não no portal do colaborador. Foi decisão explícita (2026-07-24): a dimensão de gestão manda sobre a de colaborador na hora de escolher o destino."* A premissa daquela decisão era que a gestão leva a algum lugar — e `user` não leva. O resultado prático era mandar a maior fatia das contas do sistema para uma tela que lhes dizia "fale com a administração", com o cadastro delas escondido atrás do item "Meu Cadastro" do header. **A dimensão de gestão só manda quando abre porta.**

**Reforço — hub e `navLinks` são UX, não autorização.** Esconder um card ou um link não protege rota nenhuma; quem barra é RLS + as checagens das Edge Functions + o **`RequireAcesso`** das rotas (ver a seção adiante). Desde 2026-07-26 os guards são um só, e os papéis são declarados rota a rota no `App.tsx` — **não** lidos deste registro, justamente porque ele é UX e conhece papel por módulo, que é mais grosso que a rota.

### Uma guarda só: `RequireAcesso` (desde 2026-07-26)

As páginas de gestão **não guardam mais a si mesmas**. A autorização de rota mora em `src/components/RequireAcesso.tsx`, aplicado no `App.tsx`:

```tsx
<Route path="/dashboard" element={<RequireAcesso papeis={["admin"]}><Dashboard /></RequireAcesso>} />
```

**O que a guarda faz, e por que é isto que valia centralizar:** os três bugs que apareceram eram todos de MECÂNICA, nunca de política — `Colaboradores` e `FuncoesColaboradores` mandavam o deslogado ao login e paravam aí, `/perfil` não tinha guard nenhum, e o `Dashboard` usava `role !== null` como proxy de `rolesLoaded` e prendia o colaborador puro numa tela branca. Então a engrenagem é que ficou num lugar só: esperar `rolesLoaded`, respeitar `isLoggingOut`, deslogado para `/auth`, papel insuficiente para o hub.

⚠️ **Os papéis continuam na tabela de rotas, e NÃO vêm do registro de módulos** — ao contrário do que o backlog propunha. O registro conhece papel por **módulo**, e as rotas são mais finas: `aplicacao-provas` admite `coordenador`, mas `/dashboard`, `/unidades-prova`, `/salas-prova`, `/gerenciar-salas-distribuidas`, `/funcoes-colaboradores`, `/documentos-impressao` e `/painel-dados-colaboradores` são **só admin**. Ler os papéis do registro daria a essas sete um acesso que nunca tiveram — afrouxamento, não refatoração. E `modulos.ts` diz no cabeçalho que segurança não mora lá: ele é UX.

**Duas ressalvas viraram invariante:**

| Antes | Agora |
|---|---|
| 13 páginas decidiam sem esperar `rolesLoaded`; 4 esperavam | **nenhuma** decide sem os papéis |
| 3 páginas respeitavam `isLoggingOut`; 15 mandavam ao login | as de gestão ficam **todas** quietas |

**Três rotas seguem com guarda própria, de propósito**, porque não são páginas de módulo e cada uma decide diferente: `/` (o hub, que roteia por papel), `/perfil` e `/perfil-colaborador`.

🧪 **A especificação é `src/pages/guards.test.tsx`** — 235 testes, matriz **25 páginas × 7 papéis**. ⚠️ Dizia "137 testes, 19 páginas × 5 papéis" até 2026-09-18; os dois papéis novos são `colaboradorUser` (o caso dos 40) e `user` puro, que entrou como **controle positivo**: sem ele, um predicado escrito sem o `isColaborador &&` passaria verde e mandaria as 3 contas de `user` puro para um portal que não existe para elas. O harness compõe rota + wrapper como o `App.tsx` faz; se um teste dali quebrar numa refatoração de autorização, a decisão mudou de comportamento.

### Conceder acesso de coordenador — a conta vem do CADASTRO (desde 2026-09-12)

**A RPC `conceder_coordenador(p_colaborador_prova_id)`**, chamada pelo `CoordenadoresProvaDialog` através do `useCoordenadoresProva`. O cliente manda **só o id da alocação**: prova e conta são derivadas no banco, dentro de uma transação.

A regra que isso estabelece: **`coordenadores_prova.user_id` é sempre `colaboradores.user_id` do colaborador daquela alocação.** Não é um campo a preencher, é uma derivação — e um **trigger** (`check_coordenador_prova_coerente_trigger`, migration `20260912165246`) a faz valer também por PostgREST direto e `psql`, junto com a coerência do `prova_id`.

A RPC exige, nesta ordem, e cada recusa **nomeia a providência**: chamador `admin` (via `has_role`, `42501`) · alocação existente · função em `FUNCOES_COORDENACAO` · **o colaborador já ter conta** · o alvo não ser admin · não haver acesso já concedido naquela prova.

> ⚠️ **O que mudou de fato, e por quê.** Até 2026-09-12 o diálogo pedia **e-mail e senha** e chamava a Edge Function **`create-coordenador`**, que **criava uma conta no Auth** (`admin.createUser` com `email_confirm: true`) e devolvia a senha num toast para o admin repassar. Era o fluxo de antes da v2, quando colaborador não era usuário do sistema — e convivia mal com o mecanismo próprio da v2 (invite + `handle_new_user`): senha escolhida pelo admin, e-mail marcado como confirmado sem prova de posse da caixa, e um campo de e-mail livre que ninguém conferia contra o cadastro.
>
> 🔴 **Três defeitos morreram com a EF** — vale guardar a forma deles:
> 1. Ela criava a conta **antes** de gravar `colab_email`, então `handle_new_user` não casava nada: `colaboradores.user_id` ficava NULL e o papel `colaborador` não era concedido — **coordenador que não é colaborador**. E sem conserto no app: reivindicar pelo CPF disparava `generateLink('invite')` num e-mail que já tem conta, o invite falhava, e `reivindicar-acesso` respondia sucesso assim mesmo. 🟢 **Essa segunda parte foi CONSERTADA em 2026-09-19** — é o item de backlog que este aviso anunciava: o helper agora manda `recovery` quando a conta existe, o `reivindicar-acesso` loga a falha em vez de engoli-la, e o gatilho de login faz o vínculo que faltava.
> 2. No rollback chamava `deleteUser` **inclusive quando reaproveitara conta existente** (`isExistingUser` era atribuída e nunca lida) — com `profiles`/`user_roles` em CASCADE, apagava conta e papéis de gente real.
> 3. `listUsers()` sem paginação (50/página): passando de 50 contas deixaria de achar a conta existente.
>
> ⚠️ **Esta seção afirmava, desde 2026-07-26, que quem concedia era `useCoordenadoresProva.createMutation` e que ele "só vinculava o `user_id` ao `colaborador_prova_id` que já existe".** Era falso: o `createMutation` nunca teve chamador — quem agia era a EF, que criava conta. É a classe de erro que o `docs:conferir` não pega (símbolo certo, comportamento mentindo), e só releitura dirigida ao código encontra.

**Quem ainda NÃO tem conta aparece na lista, desabilitado, com o motivo escrito** — e os dois motivos pedem providências diferentes: *sem conta* (a pessoa entra em `/auth` por "Estou sem minha senha") × *sem e-mail no cadastro* (🔵 desde 19/09 a **própria pessoa** pode cadastrar o e-mail em `/auth`, além do coordenador; são **243**, medido em 2026-09-19 — a frase dizia 255, de 12/09). Sumir da lista seria perda silenciosa: o admin procuraria o nome e nada diria por quê.

**A concessão por `/gerenciar-usuarios` saiu em 2026-07-26**, junto com a **fabricação de alocação** que existia em dois lugares (`useUsers.addCoordenadorAccess` e `createCoordenadorAccess`, na EF `create-admin`): quando não havia alocação elegível, pegava-se **qualquer colaborador** (`.limit(1)`, sem ordenação) e criava-se uma linha em `colaboradores_prova` — a tabela de alocação real, base de relatório e pagamento. A `create-admin` passou a **recusar `role: "coordenador"` com 400**.

> **Por que recusar em vez de só ignorar o papel:** o papel sozinho não é inofensivo. `RequireAcesso` deriva `isCoordenador` de `user_roles` — quem o recebesse sem vínculo **passaria pelos guards** das rotas de coordenação e entraria, para ver listas vazias (as consultas se apoiam em `coordenadores_prova`). Rebaixar em silêncio para `user` seria pior: papel errado, sem sinal.
>
> ⚠️ Quem mexer na `conceder-papel-sistema` (sucessora da `create-admin` desde 2026-09-24) roda `npm run test:ef -- supabase/functions/conceder-papel-sistema/`, cujo caso **A9/A10** confere a **contagem** de `colaboradores_prova`, `coordenadores_prova` e `user_roles` antes e depois, porque o 400 sozinho não prova nada.

**Revogar** acontece no mesmo diálogo: o `deleteMutation` do `useCoordenadoresProva` apaga o vínculo e, **se era o último**, remove também o papel. A ordem é a segura — apaga o acesso antes do papel, então falhar no fim deixa papel sem acesso, que não concede nada (`is_coordenador_prova` lê só `coordenadores_prova`).

A revogação em massa por `updateRole` (`action: "remove"`) continua existindo no hook, hoje sem chamador na UI, e passa pela RPC transacional `revogar_coordenador`.

✅ **Isso eram dois passos SEM transação até 2026-07-26, e na pior ordem:** `updateRole` apagava `user_roles` **e só depois** `coordenadores_prova`. Como `is_coordenador_prova` consulta **apenas** `coordenadores_prova` — nunca `user_roles` —, falhar no segundo passo **tirava o papel da tela e mantinha o acesso real pela RLS**: a pessoa sumia da lista de coordenadores e seguia entrando nas provas dela.

Agora é uma transação só, pela RPC **`revogar_coordenador(p_user_id)`** (migration `20260726160000`). O corpo de uma função roda dentro de uma transação, então falhar em qualquer um dos DELETEs desfaz o outro. A autorização é `has_role(auth.uid(), 'admin')`, e a função é cirúrgica: apaga o papel `coordenador` e os vínculos, preservando os outros papéis da pessoa. **A `conceder_coordenador` é a simétrica dela, e nasceu pelo mesmo motivo.**

> **Só o coordenador passa pela RPC.** Revogar `admin` ou `user` segue sendo um `DELETE` direto, que já é atômico por ser uma operação só. RPC ali seria cerimônia sem ganho.

✅ **O superadmin voltou a poder conceder acesso de coordenador (corrigido em 2026-07-26).** A EF `create-coordenador` autorizava o chamador com `SELECT` em `user_roles` filtrando `role = 'admin'` — match literal. Superadmin não tem linha `admin` (a `create-admin` insere só o papel escolhido), então levava **403** justamente no caminho canônico da concessão. Era a **terceira ocorrência** da classe que a migration `20260725195530_superadmin_implica_admin_em_has_role.sql` existe para resolver. Com a EF removida, a checagem vive num lugar só — `has_role(auth.uid(), 'admin')` dentro da `conceder_coordenador` —, e o **caso 3.2 da bateria fabrica um superadmin SEM linha `admin`** para provar que ele passa. Usar as contas de superadmin do banco local não provaria nada: elas também têm linha `admin`.

**A regra, para não voltar:** papel para **autorizar** sai do `has_role`. `SELECT` literal em `user_roles` só se presta a duas coisas — apagar uma linha específica, ou checar se ela já existe antes de inserir (idempotência).

🧪 **A verificação real é a bateria [`../../../docs/bateria-conceder-coordenador.sql`](../../../docs/bateria-conceder-coordenador.sql)** — 14 casos em transação com `ROLLBACK`, com **controle positivo** (a concessão legítima continua passando, conferida por contagem) e afirmando **o nome de quem barrou**, não só que houve recusa. A suíte Vitest mocka o Supabase e não alcança RPC nem trigger; `CoordenadoresProvaDialog.ui.test.tsx` e `useCoordenadoresProva.test.tsx` cobrem só o lado do cliente.

### RLS não é o único portão: sem `GRANT`, a policy nem é avaliada

Toda tabela de `public` tem RLS ativa e policies — mas o Postgres checa o **privilégio de tabela antes** da RLS. Se `authenticated` não tiver `GRANT SELECT`, o PostgREST devolve `42501 permission denied` e a policy nunca roda. Foi exatamente isso que quebrou o login em dev local até 2026-07-12: os `GRANT`s existiam em produção (criados implicitamente pelo dashboard do Lovable) mas nunca tinham sido registrados em migration. A migration `20260712010000_grant_api_roles_table_privileges.sql` corrigiu isso e ajustou o `ALTER DEFAULT PRIVILEGES` para que tabelas futuras já nasçam certas. Detalhes em [`desenvolvimento-local.md`](./desenvolvimento-local.md).

Consequência prática ao criar uma tabela nova: RLS ativa + policy correta **não basta** se o role não tiver GRANT.

#### ✅ …e o inverso também mordia: o `ALTER DEFAULT PRIVILEGES` dava DEMAIS

> ✅ **RESOLVIDO em 2026-07-31**, migration `20260731110000`. O texto abaixo descreve o que era, porque a **forma** do defeito se repete; o estado atual está na seção seguinte.

O ajuste que resolveu o login deixou `ALTER DEFAULT PRIVILEGES ... GRANT ALL ON TABLES TO anon, authenticated, service_role`. **`ALL` inclui TRUNCATE — e TRUNCATE não passa por RLS.** Toda tabela nova de `public` nascia com `anon` podendo esvaziá-la; o que segurava era o PostgREST não expor TRUNCATE, um detalhe de implementação de terceiro.

Foi assim que `candidatos` nasceu — a tabela com CPF, endereço e telefone de milhares de cidadãos.

**As primeiras tabelas do repo a NÃO herdar isso foram `cargos` e `cargo_apelidos`** (migration `20260727210000`), que revogam na própria migration de criação. Esse padrão virou o global:

```sql
REVOKE ALL ON public.cargos, public.cargo_apelidos FROM anon;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON ... FROM authenticated;
```

Sobra para `authenticated` só o DML, que é o mínimo para o PostgREST **chegar** a avaliar a RLS.

### 🔴 O vazamento de leitura para `anon`, e a premissa que o escondeu (2026-07-31)

**Ao executar o item "enxugar os grants", a medição derrubou a premissa do próprio item.** Ele afirmava: *"só a RLS impede o estrago: `anon` não tem policy, então cai em default deny"*. **Falso.** As 46 policies de `public` foram criadas **`TO public`** — e no Postgres o papel `public` **inclui `anon`**. Oito delas ainda usavam `USING (true)`, apesar de se chamarem *"Authenticated users can view …"*:

`bancos` · `coordenadores_prova` · `editais` · `funcoes_colaboradores` · `prova_edit_locks` (virou `prova_unidade_edit_locks` em 2026-09-16) · `prova_unidades` · `provas` · `sala_prova`

Medido contra o PostgREST local com a anon key e **sem login**: as sete primeiras devolviam **dado real**. `prova_edit_locks` devolveu `[]` só porque estava vazia — a policy dela era igualmente permissiva. (Essa tabela virou `prova_unidade_edit_locks` em 2026-09-16.)

> ⚠️ **Nota de 2026-09-16, sobre essa última frase.** Ela estava certa e escondia outra coisa: a tabela estava vazia porque o lock de edição **nunca funcionou** — a tela mandava um id de `prova_unidades` para uma coluna com FK para `provas(id)`, e todo INSERT morria em 23503. Ninguém ligou os pontos na época. A tabela virou `prova_unidade_edit_locks` na migration `20260916100732`; ver [`provas-e-unidades.md`](../modulos/aplicacao-provas/provas-e-unidades.md).

⚠️ **O nome da policy era a armadilha.** *"Authenticated users can view editais"* descrevia a intenção do autor, não o que a policy fazia. Quem auditasse por leitura de nome passaria batido — e passou, por meses.

**O que salvou o pior:** `candidatos`, `colaboradores` e `user_roles` recusavam, porque suas policies checam `has_role(auth.uid(), …)` e `auth.uid()` é nulo sem sessão. E **nenhuma** policy de escrita era permissiva — um POST anônimo em `editais` recusa com 42501. Era vazamento de **leitura**, não de escrita. Nada estava no ar, então não houve exposição real; teria subido junto com a v2.

**O conserto, em quatro partes** (migration `20260731110000`):

| Parte | O quê |
|---|---|
| 1 | `REVOKE ALL ... FROM anon` em todas as tabelas de `public` — `anon` não precisa de nenhuma |
| 2 | `REVOKE TRUNCATE, REFERENCES, TRIGGER ... FROM authenticated` |
| 3 | O `ALTER DEFAULT PRIVILEGES` para de reconceder aos dois — **sem isto as partes 1 e 2 duram até a próxima tabela** |
| 4 | As 46 policies passaram de `TO public` para **`TO authenticated`** |

**Por que a parte 4, se a parte 1 já basta?** Porque são camadas diferentes: sem GRANT não se lê, policy nenhuma salva. `TO authenticated` é o que sobrevive a alguém reconceder um GRANT no futuro — e vale para **todas** as 46, não só as 8 permissivas, porque a próxima policy copiada de uma vizinha herdaria o `TO public` e bastaria um `USING (true)` para reabrir tudo. **O modo de falhar passa a ser "ninguém vê" em vez de "todo mundo vê".**

Seguro para carga de dados: `postgres` e `service_role` têm **BYPASSRLS** (conferido), então seed, dump e Edge Function não passam por policy.

**Verificado antes de revogar — e é o que autorizou tirar tudo de `anon`:** nenhum fluxo público lê tabela com a anon key. `/cadastro-publico` fala só com Edge Function; as páginas alcançáveis deslogado não têm `.from(...)`; `useBancos` — a única leitura cujo nome sugeria ser pública — é consumida só por `ColaboradorDialog` e `PerfilColaborador`, ambos autenticados.

🧪 Bateria em [`../../../docs/bateria-grants-e-policies.sql`](../../../docs/bateria-grants-e-policies.sql) — 7 casos, com **controle positivo**: o caso 5c prova que tabela nova continua usável por `authenticated`, porque "sem grants" poderia significar que quebramos o acesso de todo mundo, que é o bug de 2026-07-12 de volta. A parte via PostgREST é **manual** e está no rodapé do arquivo: o Postgres prova o privilégio, só o PostgREST prova o que o mundo vê.

⚠️ **A suíte Vitest não cobre nada disto** — ela mocka o Supabase, então não exercita GRANT, RLS nem policy. Os 1017 testes ficaram verdes o tempo todo, durante e depois do vazamento.

**É a quarta vez que um item do backlog carrega premissa errada** (as outras: guards lendo papéis de `modulos.ts`, `coordenador` sem vínculo ser inofensivo, e os "dois `useEffect`" que eram três). **Conferir a premissa antes de executar o item continua sendo obrigatório** — aqui foi a diferença entre revogar TRUNCATE e achar dado aberto na internet.

#### 🔴 O que a de 31/07 NÃO cobriu: FUNÇÃO (fechado em 2026-09-08)

A `20260731110000` zerou tabela e policy, e **parou aí**. Função ficou de fora — e era o caminho que sobrava, porque `anon` **tem `GRANT USAGE ON SCHEMA public`** (`20260712010000`, nunca revogado) e o Postgres concede `EXECUTE` a **`PUBLIC`** em toda função criada, por padrão.

Medido em 08/09 contra o banco local: das 53 funções de `public`, **38** eram executáveis por `anon`; tirando as 14 de trigger (que o PostgREST não expõe), **24 chamáveis por `POST /rest/v1/rpc/<nome>`** com a chave publishable — que vai no bundle.

**A distinção que organiza tudo:**

| | Alcance do `anon` |
|---|---|
| `SECURITY INVOKER` | **já estava fechado** — roda como `anon` e esbarra nos grants de tabela de 31/07 (`contar_candidatos_por_edital` devolvia `permission denied for table candidatos`) |
| **`SECURITY DEFINER`** | 🔴 **aberto** — roda como o dono e **ignora** aquele revoke. Eram **20** |

**O conserto** (migration `20260908231620`): `REVOKE EXECUTE ... FROM PUBLIC` (revogar só de `anon` não faz nada — o acesso dele vem de ser membro de `PUBLIC`, e o Postgres não subtrai de `PUBLIC`), `GRANT` de volta a `authenticated`/`service_role`, `ALTER DEFAULT PRIVILEGES` para não renascer, e `DROP` da `verify_user_password`.

🔴 **Corrigido em 2026-09-23 — o "para não renascer" NÃO estava funcionando.** Esta linha
afirmava que o `ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE
EXECUTE ON FUNCTIONS FROM PUBLIC` bastava para que **toda função nova** já nascesse sem
`PUBLIC`/`anon`. **Medido, e é falso**: criei uma função de teste (`LANGUAGE sql`, sem
nada especial) como `postgres` bem depois daquela migration, e ela nasceu com
`anon`/`authenticated` executáveis — `proacl` saiu `NULL` (o default embutido do
Postgres, PUBLIC=EXECUTE), como se o `ALTER DEFAULT PRIVILEGES` não existisse. A migration
`20260923232343_falta_remove_colaborador_da_prova.sql` reproduziu o mesmo: as duas RPCs
novas nasceram com `anon` podendo chamá-las, até eu acrescentar `REVOKE ALL ON FUNCTION
... FROM PUBLIC` explícito antes do `GRANT ... TO authenticated`.

⚠️ **Não investiguei a causa raiz** (por que o default registrado em `pg_default_acl` não
se aplica) — só o efeito, reproduzido duas vezes. `conceder_coordenador` (12/09) já fazia
esse `REVOKE ALL ... FROM PUBLIC` explícito antes de cada `GRANT`; quem escreveu aquela
migration parece ter topado com o mesmo problema e contornado, sem documentar. **A partir
de agora, toda `SECURITY DEFINER` nova PRECISA do `REVOKE ALL ON FUNCTION ... FROM
PUBLIC` explícito, na própria migration — não confie no `ALTER DEFAULT PRIVILEGES` para
isso.** `has_role(auth.uid(), ...)` dentro da função ainda barraria um `anon` que
chamasse mesmo assim (devolve `false` com `auth.uid()` nulo), mas isso é rede de baixo:
o `anon` não deveria alcançar o RPC pela ACL, ponto.

⚠️ **O `GRANT` de volta é em bloco, e isso foi medido antes:** havia **uma única** função que `authenticated` não podia executar. Devolver em bloco preserva o estado de quem está logado sem afrouxar nada. **Estreitar `authenticated` função a função é outro tema** — misturá-lo aqui trocaria um conserto verificável por uma refatoração ampla.

**`verify_user_password` era o pior achado, e não era o que o nome dizia.** Ela **nunca conferiu senha** — `p_password` não era lido. Fazia `IF v_user_id IS NULL OR v_user_id != auth.uid() THEN RETURN FALSE`; para um anônimo, `auth.uid()` é `NULL`, `v_user_id != NULL` avalia como **`NULL`**, o `IF` não dispara e cai em `RETURN TRUE`. Medido: e-mail real → `true`, inexistente → `false` — **oráculo de enumeração de contas**. Era órfã e foi **dropada**.

⚠️ **Dois alarmes que a medição derrubou** — ficam aqui para ninguém "reabrir": `assign_coordenador_role` **não** era escalada de privilégio (`has_role` usa `SELECT EXISTS`, que devolve `false` e **nunca `NULL`**, então a guarda dispara mesmo com `auth.uid()` nulo), e `salvar_salas_distribuidas` tem guarda real de admin. `get_coordenador_colaboradores` vazava **UUIDs internos, não PII**.

✅ **FECHADO em 2026-09-12 — era o que sobrava, e valia para usuário LOGADO.** `finalizar_prova`/`reabrir_prova` e as `_unidade` decidiam a autorização sobre **`p_user_id`, parâmetro do chamador**: não era autorização, era uma conferência que o atacante controlava dos dois lados. O parâmetro foi **removido da assinatura** e as quatro passaram a ler `auth.uid()` (migration `20260912191749`).

⚠️ **Elas NÃO têm a mesma política, e a nota do backlog descrevia só as duas primeiras** — reescrever as quatro igual teria tirado acesso do coordenador no dia da prova:

| RPC | Quem pode |
|---|---|
| `finalizar_prova` · `reabrir_prova` | superadmin **ou** o criador da prova *(o superadmin entrou em 12/09 — antes era só o criador, e nem as contas superadmin socorriam)* |
| `finalizar_prova_unidade` | superadmin **ou** criador **ou** **coordenador da prova** |
| `reabrir_prova_unidade` | superadmin **ou** quem finalizou aquela unidade |

🧪 `docs/bateria-finalizacao-autorizacao.sql` — 9 casos. ⚠️ Ela existe porque **nada mais guarda isto**: nenhum teste caiu quando o defeito foi consertado, e o `tsc` não impede reintroduzir `p_user_id` na chamada (medido).

#### RLS de `cargos` e `cargo_apelidos`

| | `anon` | `authenticated` (não-admin) | admin / superadmin |
|---|---|---|---|
| Ler | ❌ (barrado no GRANT) | ✅ | ✅ |
| Escrever | ❌ | ❌ (RLS) | ✅ |

Leitura aberta a autenticado **de propósito**: nome de cargo não é dado de ninguém, como em `editais`. Contrasta com `candidatos`, fechada em admin nas 4 operações. As oito policies usam `TO authenticated` explícito e `has_role(auth.uid(), 'admin')` — que cobre o superadmin pela hierarquia interna da função.
