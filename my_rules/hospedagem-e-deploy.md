# Hospedagem e Deploy do Frontend

Como o gestaoconcurso vai ao ar. Par de [`banco-producao.md`](./banco-producao.md), que cobre o **banco**; este cobre o **site**. Nenhum dos dois basta sozinho: uma release sobe os dois, no mesmo evento.

> 🔵 **Estado em 2026-08-13: O SITE ESTÁ NO AR.** Medido, não presumido: `https://fevre.online` responde **200** por nginx sobre **HTTP/2 com TLS válido**, servindo o build (`<title>FEVRE - Sistema de Cadastro de Colaboradores</title>`), e o bundle publicado aponta para **`https://zugigdpuxbpogoepdawm.supabase.co`** com a publishable key `sb_publishable_mN1jgi…` — a de `.env.production`. Ou seja: **site de produção falando com o banco de produção**, e a armadilha do `.env` da raiz (que aponta para o Docker local) **não mordeu**.
>
> O deploy foi executado em outra sessão; o ferramental vive fora deste repo, em `configura_server_gestaoconcurso`. 🟢 **O secret `SITE_URL` e as redirect URLs — que ficaram como ressalva aqui desde 13/08 — foram CONFIRMADOS em 2026-09-09**, por uma recuperação de senha real: o e-mail chegou com o visual da FEVRE e o link abriu `fevre.online/redefinir-senha`.
>
> 🟢 **Deploy mais recente: 2026-12-27, release `v3.23.2`** (commit `64b2d01`) — Editais: a descrição
> sumária do cargo é opcional. **Só site.** Conferido: bundle servido `index-CSGHg46T.js` igual ao
> buildado (sha256), **0** de `127.0.0.1`, 8 do projeto de produção, **0** de `cargo-sem-descricao`,
> HTTPS 200, HTTP 301, logo 200. Detalhe em [`versionamento.md`](./versionamento.md).
>
> 🔵 **Deploy anterior: 2026-12-23, release `v3.23.1`** (commit `81e82c1`) — Editais: mensagem
> de tela não cita edital anterior. Ritual inteiro, banco antes do site: `link` → `prod:push:dry`
> (só a `20261223102656`) → `prod:push` → dry (*"up to date"*) → `prod:unlink` → `deploy.sh`.
> Conferido: bundle servido `index-BRvBDkC_.js` igual ao buildado (sha256), **0** de `127.0.0.1`,
> **0** citações dos editais 002 a 004, HTTPS 200, HTTP 301, logo 200. Detalhe em
> [`versionamento.md`](./versionamento.md).
>
> 🔵 **Deploy anterior: 2026-12-23, release `v3.23.0`** (commit `0f2f7e1`) — Editais: a chave
> "Exibir data" decide se cada etapa sai na tabela do cronograma. Ritual inteiro, banco antes do
> site: `link` → `prod:push:dry` (só as 2, `20261223093726` e `20261223094626`) → `prod:push` →
> dry (*"up to date"*) → `prod:unlink` → `deploy.sh`. Conferido: bundle servido `index-ChGb9Pp5.js`
> igual ao buildado (sha256), **0** de `127.0.0.1`, **8** da URL de produção, os textos novos
> presentes, HTTPS 200, HTTP 301, logo 200. Detalhe em [`versionamento.md`](./versionamento.md).
>
> 🔵 **Deploy anterior: 2026-12-22, release `v3.22.0`** (commit `19351f2`) — Cargos: dois
> cargos não têm o mesmo código (índice `cargos_codigo_sem_caixa_key`). Ritual inteiro, banco antes
> do site: `link` → `prod:push:dry` (só a `20261222234756`) → `prod:push` → dry (*"up to date"*) →
> `prod:unlink` → `deploy.sh`. Conferido: bundle servido `index-BmD5jcuU.js` igual ao buildado,
> **0** de `127.0.0.1`, a tradução nova presente, HTTPS 200, HTTP 301, logo 200. Detalhe em
> [`versionamento.md`](./versionamento.md).
>
> 🔵 **Deploy anterior: 2026-12-22, release `v3.21.0`** (commit `ec69388`) — Cargos: código,
> grupo e carga horária no cadastro, e o edital herda a carga na inclusão do cargo; e voltar para a
> aba não desmonta mais a página (o Studio voltava ao 1º capítulo). Ritual inteiro, banco antes do
> site: `link` → `prod:push:dry` (só a `20261222225813`) → `prod:push` → dry (*"up to date"*) →
> `prod:unlink` → `deploy.sh`. Conferido: bundle servido `index-TbUVi25H.js` igual ao buildado
> (sha256), **0** de `127.0.0.1`, **8** da URL de produção, os rótulos novos presentes, HTTPS 200,
> HTTP 301, logo 200. Detalhe em [`versionamento.md`](./versionamento.md).
>
> 🔵 **Deploy anterior: 2026-12-20, release `v3.20.0`** (commit `ac2d276`) — Editais:
> exportar o edital em .docx (botões "Exportar .md" e "Exportar .docx", mesmo portão), "Marcar
> todas" no diálogo de exportar, e o arrasto da Prova Objetiva mostrando a peça no destino na hora.
> **Só site**, sem migration nem Edge Function. ⚠️ **O site subiu ANTES da tag** (`deploy.sh`
> builda a árvore, que estava na `dev`); merge e tag vieram logo depois, no mesmo commit. Conferido:
> bundle servido `index-CKWuIdjk.js` igual ao buildado (sha256), **0** de `127.0.0.1`, **8** da URL
> de produção, "Exportar .docx" e "Marcar todas" presentes, chunk do docx `index-CSJEv712.js`
> servido (200), HTTPS 200, HTTP 301, logo 200. Detalhe em [`versionamento.md`](./versionamento.md).
>
> 🔵 **Deploy anterior: 2026-12-19, release `v3.19.0`** (commit `7d35e8d`) — o campo do
> artigo do Editais cresce com o texto e alterna "Marcadores ↔ Valores", com destaque. **Só site**,
> sem migration nem Edge Function. Conferido: bundle servido `index-DX3XfI70.js` igual ao buildado
> (sha256), **0** de `127.0.0.1`, **8** da URL de produção, "Mostrar o texto com" presente, HTTPS
> 200, HTTP 301, logo 200. Detalhe em [`versionamento.md`](./versionamento.md).
>
> 🔵 **Deploy de 2026-12-18, release `v3.18.0`** (commit `0e43ccf`) — a Prova Objetiva
> nova: áreas, provas e arrasto; Quadro II por prova; Anexo I e desempate pela área (modelos 1.6 e
> 1.7). Banco antes do site (`prod:push` das 4 migrations, depois `deploy.sh`). Conferido: bundle
> servido `index-BVfiHQcz.js` igual ao buildado (sha256), **0** de `127.0.0.1`, **4** da URL de
> produção, HTTPS 200, HTTP 301. Detalhe em [`versionamento.md`](./versionamento.md).
>
> 🔵 **Deploy anterior: 2026-12-18, release `v3.17.0`** (commit `71ad25f`) — o edital importa
> a descrição sumária e as atribuições do cargo (modelo 1.5: capítulo gerado, painel de edição,
> confirmação ao remover do Quadro I). Banco antes do site (`prod:push` das 4 migrations, depois
> `deploy.sh`). Conferido: bundle servido `index-Dk-V6ZmK.js` igual ao buildado (sha256), **0** de
> `127.0.0.1`, **8** da URL de produção, HTTPS 200, HTTP 301, logo 200. Detalhe em
> [`versionamento.md`](./versionamento.md).
>
> 🔵 **Deploy anterior: 2026-12-18, release `v3.16.0`** (commit `81d3fee`) — Cargos:
> atribuições, exclusão com senha, ações por ícone; Editais: o edital guarda a cópia do cargo, e
> as chaves Sim/Não respondem ao clique e mudam o documento (modelo 1.4). Banco antes do site
> (`prod:push` das 4 migrations, depois `deploy.sh`). Conferido: bundle servido `index-BGc1Tdc2.js`
> igual ao buildado (sha256), **0** de `127.0.0.1`, **8** da URL de produção, HTTPS 200, HTTP 301,
> logo 200. Detalhe em [`versionamento.md`](./versionamento.md).
>
> 🔵 *(Anterior.)* **2026-12-17, release `v3.15.1`** (commit `a75c08b`) — Editais:
> formulário de datas, boleto só no capítulo de inscrição, lista do Exportar com rolagem. **Só
> site**. Conferido: bundle servido `index-DiHVK27a.js` igual ao buildado (sha256), **0** de
> `127.0.0.1`, **8** da URL de produção, HTTPS 200, HTTP 301, logo 200.
>
> 🔵 *(Anterior.)* **2026-12-17, release `v3.15.0`** (commit `1a0b4b6`) — cadastro de
> conselhos de classe em `/cargos/conselhos`. Banco antes do site (`prod:push` de 1 migration,
> depois `deploy.sh`). Conferido: bundle servido `index-Cvu-VvIv.js` igual ao buildado (sha256),
> **0** de `127.0.0.1`, **8** da URL de produção, HTTPS 200, HTTP 301, logo 200. Detalhe em
> [`versionamento.md`](./versionamento.md).
>
> 🔵 *(Anterior.)* **2026-12-17, release `v3.14.1`** (commit `9b2b643`) — consertos do
> cadastro de cargos (criar/renomear/nome repetido). **Só site**, sem migration. Conferido: bundle
> servido `index-O8QoOPrV.js` igual ao buildado (sha256), **0** de `127.0.0.1`, **8** da URL de
> produção, HTTPS 200, HTTP 301, logo 200. Detalhe em [`versionamento.md`](./versionamento.md).
>
> 🔵 *(Anterior.)* **2026-12-17, release `v3.14.0`** (commit `c4b1987`) — Cargos vira
> módulo próprio em `/cargos` e a ordem dos cards muda; consertos e melhorias do Editais. Banco
> antes do site (`prod:push` das 6 migrations, depois `deploy.sh`). Conferido: bundle servido
> `index-rIfP5Qyj.js` igual ao buildado (sha256), **0** de `127.0.0.1`, **8** da URL de produção,
> HTTPS 200, HTTP 301, logo 200. Detalhe em [`versionamento.md`](./versionamento.md).
>
> ⚠️ **A `v3.13.0` (2026-11-28) nunca foi registrada nesta nota** — está em `versionamento.md`.
>
> 🔵 *(Anterior.)* **2026-11-27, release `v3.12.1`** (commit `5791bf3`) — ícone de
> totais em `/provas` (gráfico de colunas no lugar da lanterna). Só site. Conferido: bundle
> servido `index-DP58mKCK.js` igual ao buildado, **0** de `127.0.0.1`, **8** da URL de produção,
> HTTPS 200, HTTP 301, logo 200, `ChartColumn` no bundle e `Flashlight` fora.
>
> 🔵 *(Anterior, do mesmo dia.)* **Release `v3.12.0`** (commit `88f5e82`, fast-forward de
> `main` até `dev`) — **banco + site, sem Edge Function**. 3 migrations (`prod:push --include-all`:
> a do Editais tinha timestamp anterior à última de produção) antes do `deploy.sh`. Conferido:
> bundle servido `index-Bqgt6Pp6.js` igual ao buildado, **0** de `127.0.0.1`, **8** da URL de
> produção, HTTPS 200, HTTP 301, logo 200; e a RPC de encerramento recusando `anon` (`42501`) e
> sem a assinatura antiga (`PGRST202`). Detalhe em `versionamento.md`.
>
> ⚠️ *Esta nota ficou parada na v3.10.0 durante a v3.10.1 e a v3.11.0* (as duas por cherry-pick,
> registradas só em `versionamento.md`) — corrigido em 2026-11-27.
>
> 🔵 *(Anterior.)* **2026-11-03, release `v3.10.0`** (commit `2821b3e`) — logout por
> inatividade. Só site. Conferido: bundle `index-C0spikr1.js` igual ao buildado, **0** de
> `127.0.0.1`, **8** da URL de produção, HTTPS 200, HTTP 301, logo 200.
>
> 🔵 *(Anterior, do mesmo dia.)* **Release `v3.9.2`** (commit `91aeccf`) — Financeiro com
> CPF do favorecido validado. Só site. Conferido: bundle `index-cttUdlQW.js` igual ao buildado,
> **0** de `127.0.0.1`, **8** da URL de produção, HTTPS 200, HTTP 301, logo 200.
>
> 🔵 *(Anterior, do mesmo dia.)* **Release `v3.9.1`** (commit `087f491`) — Financeiro sem
> perda calada de linha. Só site. Conferido: bundle `index-9c1bmO3Y.js` igual ao buildado, **0** de
> `127.0.0.1`, **8** da URL de produção, HTTPS 200, HTTP 301, logo 200.
>
> 🔵 *(Anterior, do mesmo dia.)* **Release `v3.9.0`** (commit `65d2459`) — fiscal de sala
> marcado na função e Financeiro em reais inteiros. 2 migrations (`prod:push`) antes do
> `deploy.sh`, sem Edge Function. Conferido: bundle servido `index-vnDLp_0j.js` igual ao buildado,
> **0** de `127.0.0.1`, **8** da URL de produção, HTTPS 200, HTTP 301, logo 200. Detalhe em
> `versionamento.md`.
>
> 🔵 *(Anterior.)* **2026-09-28, release `v3.8.1`** (commit `3fc06a2`) — a porta do CPF
> manda link a quem já tem conta. Sem migration; 2 Edge Functions (`reivindicar-acesso`,
> `recuperar-senha`) antes do `deploy.sh`. Conferido: bundle servido `index-BVEag_VV.js` igual ao
> buildado, **0** de `127.0.0.1`, **8** da URL de produção, HTTPS 200, logo 200. Detalhe em
> `versionamento.md`. ⚠️ **As linhas abaixo dizem "mais recente" de releases anteriores** — entre
> a v3.6.0 e esta houve v3.7.0 a v3.8.0, registradas só em `versionamento.md`.
>
> 🟢 **Deploy de 2026-09-24, release `v3.6.0`** (commit `0c81276`) — o módulo Financeiro
> (gerador CNAB 240/PIX): papel de acesso, lógica portada e a UI real (`/financeiro`). 2 migrations,
> nenhuma Edge Function nova, `src/pages/Financeiro.tsx` + `src/lib/financeiro-*.ts` novos. Ritual
> inteiro: `prod:push` das 2 migrations antes do `deploy.sh`. Conferido: hash no ar
> (`index-B_paDCJl.js`) idêntico ao buildado (sha256 comparado), **0** ocorrências de `127.0.0.1`,
> **4** da URL de produção, o texto "Geração de remessas de pagamento" presente 2× no bundle, HTTPS
> 200, logo 200. ⚠️ Sem backup novo, por decisão — o mais recente segue sendo o de 16/09.
> ⚠️ **Esta linha dizia "mais recente" a v3.1.0 (19/09)** — as releases v3.2.0/v3.4.0/v3.5.0
> também rodaram `deploy.sh` no meio tempo sem que ninguém atualizasse esta nota; o registro delas
> vive em `versionamento.md`, que é mantido à parte.
>
> 🟢 **Deploy de 2026-09-19, release `v3.1.0`** (commit `c9d1dff`) — o autosserviço de e-mail, os três becos sem saída da rota de acesso e as rodadas 13–14 do edital padrão. 3 migrations, 2 edge functions (`incluir-email-cadastro` **nasceu aqui**, v1) e 14 arquivos de `src/`. Conferido: hash no ar `index-Bsx_1KWY.js` idêntico ao buildado, **0** de `127.0.0.1`, `prod:diff` vazio, e as 2 funções novas respondendo **42501** ao `anon`. ⚠️ Sem backup novo, por decisão — o mais recente segue sendo o de 16/09.
>
> *(A release anterior, do mesmo dia.)* 🟢 **2026-09-19, `v3.0.0`** (commit `ebfa19a`) — o módulo Editais v3 (26 migrations) e o vínculo colaborador↔conta. Ritual inteiro na ordem: merge fast-forward, tag, `prod:push`, `functions deploy` das 3 que mudaram, `deploy.sh`, `prod:unlink`. Conferido depois: hash do bundle no ar **idêntico** ao buildado (`index-CfqKTUa4.js`), **0** ocorrências de `127.0.0.1` e 7 do projeto de produção, HTTPS 200, HTTP 301, logo 200. ⚠️ **Subiu SEM backup novo**, por decisão do usuário — o mais recente é o de 16/09.
>
> *(O bloco abaixo descreve a release anterior que estabeleceu o ritual.)* 🟢 **Deploy de 2026-09-10, release `v2.1.0`** (commit `f17a56f`) — e foi o primeiro feito pelo ritual inteiro no mesmo evento: merge, tag, `prod:push`, `deploy.sh`. **Como conferir que o deploy PEGOU**, além do "concluído" do script (que sempre sucede, porque o `rsync` sucede):
>
> ```bash
> curl -s https://fevre.online | grep -o 'assets/index-[A-Za-z0-9]*\.js'   # bate com o build?
> curl -s https://fevre.online/assets/index-<hash>.js | grep -c '127.0.0.1'  # tem de ser 0
> ```
>
> Em 10/09: hash idêntico ao buildado, **0** ocorrências de `127.0.0.1` e 4 do projeto de produção.
>
> 🔴 **BANCO ANTES DO SITE.** O bundle da v2.1.0 chama a RPC `totais_da_prova` e a coluna computada `colab_nome_busca`. Publicar o site primeiro quebraria `/provas` e a busca de `/colaboradores` na cara do usuário; na ordem certa, o banco ganha dois objetos que o bundle antigo não usa. A ordem foi verificada por medição, não por memória — ver [`versionamento.md`](./versionamento.md).
>
> *(Este bloco dizia, até 2026-08-13: "nada está no ar… o servidor ainda não foi provisionado e o DNS de `fevre.online` ainda não aponta para lugar nenhum".)*

---

## O modelo

**Servidor Ubuntu 24.04 próprio, nginx servindo o build estático, público, com TLS do Let's Encrypt.**

```
navegador  ──HTTPS/443──►  nginx  ──►  APP_DIR/dist   (servidor Ubuntu)
    │                                   ▲
    └──────────────────────────────►  Supabase (nuvem)
                                        │ rsync do build
                                   sua máquina (faz o build)
```

Três consequências que definem tudo o mais:

1. **O servidor não tem Node, npm nem código-fonte.** O build acontece na sua máquina; só a pasta `dist/` viaja. O "backend" é o Supabase — não há processo de aplicação rodando lá.
2. **O site é público.** Não dá para escondê-lo atrás de VPN ou túnel: `/cadastro-publico` existe para quem ainda não tem conta, e o link de recuperação de senha chega por e-mail e precisa abrir no navegador de quem recebeu.
3. **Publicar o frontend é UM dos nove passos** de subida da v2. Os outros oito são de banco e estão em [`banco-producao.md`](./banco-producao.md).

### Alternativas descartadas

**Vercel/Netlify** (o que o backlog supunha até 2026-08-08): funcionariam, mas o projeto já tem servidor próprio no horizonte e a conta de um PaaS a mais não se justificou.

**Acesso só por túnel SSH**, sem exposição pública: é o modelo padrão do ferramental de origem, e foi **rejeitado com motivo** — cada fiscal precisaria de conta no servidor e chave SSH cadastrada só para abrir a tela de login.

---

## Onde vive o ferramental

🔴 **Fora deste repositório**, em `configura_server_gestaoconcurso` (decisão de 2026-08-08). Ele é um fork dedicado de `configura_server_agnostico`, e contém **cinco** scripts (`01-hardening.sh`, `02-app.sh`, `04-tls.sh`, `05-keep-alive.sh`, `deploy.sh`), os dois templates de nginx e o `config.env`.

> ⚠️ **Esta linha dizia "os quatro scripts" e omitia o `05-keep-alive.sh`** — corrigido em 2026-09-10. Ele nasceu em 08/09, junto com a mitigação da pausa por inatividade, e é o que instala o cron diário no servidor. Quem recriar o servidor seguindo a lista antiga sobe tudo menos o keep-alive, e a falha é **silenciosa**: só aparece 7 dias depois, com o projeto pausado. Ver [`banco-producao.md`](./banco-producao.md).

**Este repositório não versiona infraestrutura.** A fronteira é deliberada: aplicação de um lado, servidor do outro. O preço é que publicar exige os dois repositórios **lado a lado na mesma máquina** — o `deploy.sh` acha o projeto pelo `PROJETO_DIR` do `config.env`, que hoje vale `"../gestaoconcurso"`, resolvido a partir da raiz do ferramental.

> ⚠️ **Esta linha mandava copiar a pasta `server_setup/` para dentro deste repo no dia do deploy** — corrigido em 2026-09-10, conferindo o script. O `deploy.sh` diz no próprio cabeçalho que roda *"na SUA máquina, de qualquer diretório"*, e o comentário dele explica por que NÃO faz `cd $SCRIPT_DIR/..`: o ferramental é bash puro, sem `package.json`, então subir um nível cairia num diretório onde o `npm` não tem o que rodar. **Seguir a instrução antiga duplicaria o ferramental dentro do repo da aplicação — exatamente o que a decisão de 08/08 removeu.**

⚠️ Até 2026-08-08 havia um `server_setup/config.env` solto neste repo, com os valores de **exemplo** do ferramental genérico (`BIND_APP`, `/var/www/configura-server`). Foi removido: config obsoleta de infraestrutura, dentro do repo da aplicação, é a pior combinação — parece pronta e não é.

---

## O procedimento

O detalhe de cada etapa está no guia de setup do repositório do ferramental (my_docs/setup-seguro.md, lá — **não** aqui; por isso sem link). Resumo do que acontece:

| Etapa | Onde | O que faz |
|---|---|---|
| 1 | servidor, como root | usuário + chave, sshd endurecido, UFW (22/80/443), fail2ban |
| 2 | servidor | nginx; o site sobe **em HTTP** |
| 3 | servidor | certbot (webroot): confere DNS, emite o certificado, troca para HTTPS |
| 4 | **sua máquina** | build + gate do bundle + rsync do `dist/` |

A etapa 4 é a única que se repete: é ela o "deploy" do dia a dia.

**Pré-requisito que não é do ferramental:** o DNS de `fevre.online` precisa apontar para o IP do servidor **antes** da etapa 3. O Let's Encrypt valida na hora, e tem rate limit semanal por domínio — erro de DNS queima tentativa.

---

## 🔴 O erro que este deploy mais pode causar

**O build embute as variáveis `VITE_*` em tempo de compilação.** Se o Vite ler o `.env` errado, o bundle sai apontando para o Supabase **local**: a página carrega, mostra a tela de login e falha em toda requisição. O deploy não acusa nada.

Medido em 2026-08-08, com o repositório no estado em que estava: o build saiu com `http://127.0.0.1:54321` **7 vezes** e com a chave anon local **11 vezes**.

Duas coisas protegem contra isso:

1. **O `.env.production`**, na raiz deste repositório, com os valores de produção:

   ```
   VITE_SUPABASE_URL="https://<ref>.supabase.co"
   VITE_SUPABASE_PUBLISHABLE_KEY="sb_publishable_..."
   ```

   ⚠️ **`.env.production` vence o `.env.local`** — medido, e é o contrário do que a intuição sugere. E **não** precisa de `--mode production`: o `vite build` já roda em modo production. O `.gitignore` cobre `.env.*`; não versione.

   🔵 **O `.env` da raiz foi REMOVIDO em 2026-09-12.** Ele apontava para o Docker **local** e o nome sugeria ser o principal — a armadilha nº 1 do §8 do `CLAUDE.md`. `.env.local` já cobria o desenvolvimento, então ele só existia para enganar. **Quem documenta os três arquivos agora é o [`.env.example`](../.env.example)**, que é o único `.env*` versionado da raiz e não tem segredo.

   🔵 **Medido depois de remover**, porque "não quebrou" não se presume: `npm run build` sai com **0** ocorrências de `127.0.0.1` e 7 do projeto de produção; `vite build --mode development` sai com 4 e **0**. Cada modo aponta para onde deve.

   🔴 **Saíram junto quatro variáveis `SMTP_*` do `.env.local`, com a senha real do e-mail da FEVRE.** Ninguém as lia: o Vite só embute o prefixo `VITE_`, e as Edge Functions leem `supabase/functions/.env`. Era credencial viva guardada onde não servia — e o bundle nunca a carregou (conferido: 0 ocorrências). ⚠️ **A senha ficou exposta no histórico da sessão em que isso foi achado, então a rotação na Hostinger é pendência aberta**; depois de trocar, atualizar o secret no dashboard do Supabase e o `supabase/functions/.env` local.

2. **O gate do `deploy.sh`**, que confere o **bundle** (não o `.env`) e recusa enviar se achar a URL ou a chave locais. Só o bundle diz o que foi realmente embutido — a precedência entre arquivos `.env` é justamente o que engana.

---

## 🔴 O domínio está hardcoded no aplicativo

`fevre.online` não é só configuração de servidor. Está no código:

- [`supabase/functions/_shared/enviar-link-acesso.ts`](../supabase/functions/_shared/enviar-link-acesso.ts) — `https://fevre.online/fevre-logo.png` no cabeçalho do e-mail;
- `_shared/transactional-email-templates/atualizacao-dados.tsx` — `siteUrl: 'https://fevre.online/auth'` e o mesmo logo.

Disso decorrem duas obrigações:

- **`/fevre-logo.png` tem de responder por HTTPS no domínio.** Ele vem de `public/` no build. Se o caminho quebrar, o logo some em **todo** e-mail transacional e nada no sistema denuncia.
- **Trocar de domínio mexe em quatro lugares:** os dois arquivos acima, o `config.env` do ferramental, e o secret `SITE_URL` + as redirect URLs do Auth (passos 6 e 7 de [`banco-producao.md`](./banco-producao.md)).

---

## ⚠️ Tudo que está em `public/` vira URL pública

O Vite copia `public/` inteiro para o `dist/`, e o nginx serve o `dist/`. Antes de publicar, olhe o que há ali.

Em 2026-08-08, `public/auth_users_export.csv` continha **uma linha de dado real** — UUID de conta do Auth, e-mail, nome e data do último login — e ficaria acessível em `https://fevre.online/auth_users_export.csv`. Ver [`estrutura/transversais/arquitetura-geral.md`](./estrutura/transversais/arquitetura-geral.md) §8.

---

## A ordem entre site e banco

⚠️ **Código novo e migration nova sobem juntos, na mesma release.** Nunca rode o deploy do frontend de uma versão cujo schema ainda não subiu: o frontend novo bate num banco velho e quebra em produção. É o corolário da regra "produção só é atualizada em versões estáveis" de [`banco-producao.md`](./banco-producao.md).

Na prática, no dia da release: **o `prod:push` do schema acontece antes** do deploy do frontend, e as edge functions junto. Não cito os números dos passos de lá de propósito — eles mudam, e referência por número envelhece calada.

---

## Verificar depois de publicar

⚠️ **Deploy sem erro não é deploy que funciona.** O rsync sempre sucede. O que falha depois é o app falando com o Supabase errado, o logo em 404, o HTML velho em cache.

```bash
curl -sI https://fevre.online | head -3                     # 200
curl -sI http://fevre.online | head -3                      # 301 para https
curl -sI https://fevre.online/fevre-logo.png | head -3      # 200 — o logo dos e-mails
```

E então **abra a aplicação e faça um login de verdade**. Depois, dispare uma recuperação de senha e confira que o link do e-mail aponta para `https://fevre.online/redefinir-senha`, e não para `localhost` — é a falha silenciosa descrita no passo 7 de [`banco-producao.md`](./banco-producao.md).
