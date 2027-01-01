# Versionamento — Regras de Git

Regras de trabalho com git neste repositório, adotadas em 2026-07-12, quando o projeto passou a ser versionado e o desenvolvimento da **versão 2** começou.

Contexto importante: o código da v1 rodou em produção por meses **sem nenhum versionamento** — o repositório foi criado só agora. O primeiro commit congela esse estado.

---

## Branches base — `main` e `dev`

Duas branches de vida longa, com papéis diferentes. Combinado em 2026-07-13.

**`main` é o estado publicado.** Ela recebe `dev` de uma vez no dia de uma subida, junto com o push do banco e a tag. Nenhuma branch de tema é mesclada em `main` no meio do caminho.

> 🔵 **O congelamento ACABOU em 2026-09-09.** Esta linha dizia que `main` ficava *"congelada em `v1.0.0`, e só volta a se mover no dia da subida da v2"*. `main` está em **`v2.0.0`**.
>
> ⚠️ **Mas leia como aconteceu, porque não foi como esta página descrevia** — e é isso que explica por que ela envelheceu: **o site subiu antes, a partir da `dev`.** `fevre.online` está no ar desde **13/08**, publicado de um build da `dev`, com a `main` intocada no commit inicial e 205 commits atrás. O ritual "merge + push do banco + tag, no mesmo evento" **não ocorreu naquele dia**. A `main` só alcançou a `dev` em **09/09**, quando as duas migrations do keep-alive foram para produção — e a tag `v2.0.0` nasceu aí, retroativamente, marcando o primeiro momento em que código e schema de produção coincidiram.
>
> **A lição, que vale mais que a correção:** a regra descrevia um evento único e a prática o partiu em três, com quase um mês entre as pontas. Se voltar a acontecer, **a doc é que está errada** — não force o ritual só para honrá-la.

**`dev` é a branch de integração** e a base do dia a dia. É de `dev` que saem as branches de tema e é para `dev` que elas voltam. Ela deve estar sempre em estado consistente (buildando, sem migration pela metade) — é ela que faz o papel que `main` normalmente faria.

```
                         site no ar (13/08)   main alcanca dev   1a release
                         a partir da DEV           (09/09)       incremental
                                                      │           (10/09)
main   ──●(v1.0.0)────────────────────────────────────●──────────●(v2.1.0)
           \                                         /(v2.0.0)  /
dev         ●──●──●──●──●──●──●──●──●──●──●──●──●──●──●──●──●──●●
             \    /       \  /       \  /                        │
feat/*        ●──●         ●●          ●●                  main == dev == prod
```

🔵 **Em 2026-09-10 as três coincidem pela primeira vez em repouso** — `main`, `dev` e o
schema de produção, todos em `f17a56f` / `v2.1.0`. A v2.0.0 levou um mês para alcançar
esse estado; a v2.1.0 nasceu já nele, porque foi a **primeira release incremental** —
merge, tag, `prod:push` e `deploy.sh` no mesmo evento, que é o ritual que esta página
descreve e que até então nunca tinha acontecido como descrito.

**Por que a `main` ficou congelada tanto tempo:** a v2 subiria como um bloco — banco novo, frontend novo, hospedagem nova (ver [`banco-producao.md`](./banco-producao.md)). Não existia subida incremental enquanto essa fundação não estivesse no ar, então `main` avançar a cada merge não significaria nada, e apagaria a única coisa que ela então significava: o retrato do que rodou (a v1).

**O que cada uma responde agora:** `main` volta a responder *"o que está publicado"* e `dev`, *"onde o trabalho está"*. É normal e esperado que `dev` fique à frente — o que **não** pode é `dev` ter migration ou mudança de frontend que produção não tenha, sem que isso vire uma subida consciente.

> 🔵 **Corrigido em 2026-09-09.** Aqui havia um ⚠️ afirmando: *"Hoje nenhuma das duas é a fonte do que está no ar — o site da v1 saiu do ar em 2026-07-12 e não há deploy ativo em lugar nenhum."* **Deixou de valer em 13/08**, quando `fevre.online` entrou no ar. Era exatamente o caso que o `CLAUDE.md` descreve: **aviso envelhecido é pior que aviso nenhum**, porque tem autoridade — este mandava tratar como "sem deploy" um sistema que já servia gente de verdade.

## Tags e versões

Versionamento semântico, com prefixo `v`:

- **`v1.0.0`** — o commit inicial, feito em 2026-07-12. É o ponto de retorno nomeado para "o começo do histórico", mas leia a ressalva abaixo antes de tratá-lo como "o que estava no ar".

  ⚠️ **`v1.0.0` não é um retrato fiel da produção da v1**, e nenhum commit pode ser. O git só foi adotado depois de duas limpezas irreversíveis já terem acontecido no disco: a remoção do Lovable (11/07) e a remoção do n8n (11/07, que levou junto o fluxo de recuperação de senha do admin). Esses arquivos não existem mais e não são recuperáveis. Além disso, o commit inicial já carrega a **fundação da v2** (as regras em `my_rules/`, os guardrails `prod:*`, as migrations de GRANT e dos cargos básicos, o `config.toml` de local). Ou seja: `v1.0.0` é *"a v1 já limpa, com a v2 engatilhada"* — não o binário que rodou em produção.
- **`v2.x.y`** — a v2 em diante. `MAJOR` para quebra de compatibilidade (schema/contrato), `MINOR` para funcionalidade nova, `PATCH` para correção.

  **`v2.0.0` nasceu em 2026-09-09**, no commit `e36fd87`, quando `main` alcançou `dev` e as duas migrations do keep-alive foram para produção. Não existe tag em `dev`.

  ⚠️ **A tag NÃO marca o dia em que o sistema foi ao ar.** O site subiu em 13/08, da `dev`, quase um mês antes. `v2.0.0` marca o primeiro momento em que **código, schema de produção e `main` coincidiram** — que é o que a tag precisa significar para servir de ponto de retorno. Quem procurar "o commit que foi ao ar em agosto" não vai achar tag nenhuma, e isso é fato, não descuido.

  **`v2.1.0` nasceu em 2026-09-10**, no commit `f17a56f`. É a **primeira release feita pelo ritual inteiro, na ordem certa e no mesmo evento**: merge `dev`→`main` (fast-forward, como na v2.0.0), tag, `prod:push` das 2 migrations, `deploy.sh`. Entregou a busca sob demanda de `/colaboradores` (com acento resolvido) e os totalizadores de `/provas` no modal.

  🔴 **A ordem foi BANCO ANTES DO SITE, e não é detalhe.** O bundle da v2.1.0 chama a RPC `totais_da_prova` e a coluna computada `colab_nome_busca`; publicar o site primeiro quebraria as duas telas na cara do usuário. Na ordem certa, o banco ganha dois objetos que o bundle antigo simplesmente não usa — inofensivo. **Medido antes de começar**, com duas requisições de leitura e sem linkar: `PGRST202` para a RPC e `42703` para a coluna, os dois virando `42501 permission denied` depois do push. Um `200` ali teria sido notícia ruim: significaria que o `REVOKE` de `anon` não pegou.

⚠️ **Entre a v2.1.0 e a v3.0.0 houve cinco releases que este arquivo não registrou** — `v2.1.1`, `v2.2.0`, `v2.3.0`, `v2.4.0` e `v2.5.0`. Elas existem como tag e estão no ar; o que falta é a nota aqui. **Não deduza o histórico desta lista** — `git tag --sort=-creatordate` é a fonte.

- 🔵 **A v4 começou em 2027-01-01**, por decisão do usuário: é o ciclo do sistema de inscrições online ([roadmap](./analises/roadmap-inscricoes-online.md)). Parte da `v3.23.2`, a última no ar, que é o ponto de retorno. **A tag `v4.0.0` ainda não existe:** nasce na primeira subida do ciclo. Correção urgente do que está no ar, antes disso, continua saindo como `v3.23.x`.

- **`v3.0.0` nasceu em 2026-09-19**, no commit `ebfa19a`, sobre o `checkpoint/pre-v3` (`8acc748`, a v2.5.0). Entregou o **módulo Editais v3** — 26 migrations, capítulos e artigos como registros próprios, o edital padrão clonável — e o **vínculo colaborador↔conta no login**. MAJOR pela escala e pela nomenclatura que o próprio checkpoint já usava, não por quebra de compatibilidade: as migrations são aditivas.

  🔴 **Banco antes do site, de novo, e por margem maior:** o bundle fala com 13 tabelas e várias RPCs que produção não tinha. Medido antes e depois, sem adivinhar: `edital_capitulos` respondia **PGRST205** (não existe) e passou a **42501** (existe, `anon` barrado) — um **200** ali teria sido notícia ruim, significaria `anon` lendo dado. E o `prod:diff` depois do push saiu **vazio**, exceto `pg_net`, que é extensão da plataforma e não se toca.

  ⚠️ **Subiu sem backup novo**, por decisão do usuário; o mais recente era o de 16/09. Fica registrado porque o Free não tem backup automático nenhum.

- **`v3.10.1` nasceu em 2026-11-19**, no commit `80e6c1f`. PATCH, **só site**. As duas telas de
  "Link enviado" da porta única passaram a avisar do cooldown de 2 min por conta — para TODOS,
  não só no cooldown, senão a tela reabriria a enumeração (ver `auth-e-permissoes.md`).
  ⚠️ **Primeira release por CHERRY-PICK, não por `git fetch . dev:main`:** `dev` carregava a
  fatia 12 do Editais (exportação em Markdown), nunca vista no navegador e com os consertos
  E1–E8 abertos — não era para ir ao ar de carona numa frase. O `216d778` de `dev` virou
  `80e6c1f` em `main`, e **`main` foi mesclada de volta em `dev` (`d099024`)** logo depois: sem
  isso, a próxima `git fetch . dev:main` deixaria de ser fast-forward. Ritual: checkout main →
  cherry-pick → tag → push (main + tag) → `deploy.sh` → checkout dev → merge main.
  **Verificado ao vivo:** bundle servido `index-Cchy0CUA.js` idêntico ao buildado, HTTPS 200,
  HTTP 301, logo 200, **0** de `127.0.0.1`, 8 do projeto de produção, e a frase nova presente.
  ⚠️ **Não verificado num navegador.**

- **`v3.15.0` nasceu em 2026-12-17**, no commit `1a0b4b6`. MINOR — **banco + site, sem Edge
  Function**. **Conselhos de classe viram cadastro próprio** em `/cargos/conselhos` (módulo
  Cargos): tabela `conselhos_classe` com 18 conselhos (as 14 siglas antigas + CAU, CRBio, CRBM,
  CREFITO), endereço da unidade que atende Volta Redonda; as CHECKs de lista fechada de `cargos`
  e `documentos_investidura` viraram FK RESTRICT (a de `cargos` por coluna gerada que tira o
  `'NENHUM'`). Banco: **1 migration** — `20261218000002_conselhos_classe` (traz as 18 linhas: a
  FK só nasce com elas presentes, e `cargos` de produção não está vazia). Ritual: commit →
  `git fetch . dev:main` → tag → `link` (desta vez rodado por mim, a pedido, e o CLI já estava na
  conta certa) → `prod:push:dry` (só a 1) → `prod:push` → dry de novo (*"up to date"*) →
  `prod:unlink` → `deploy.sh` → push (`main` + tag). **Verificado ao vivo:** bundle
  `index-Cvu-VvIv.js` idêntico ao buildado (sha256), **0** de `127.0.0.1`, 8 do projeto de
  produção, HTTPS 200, HTTP 301, logo 200, `/cargos/conselhos` no bundle; no banco,
  `conselhos_classe` responde **42501** ao `anon` (controle: tabela inexistente → `PGRST205`) e
  `cargos.conselho_classe_sigla` **42501** (controle: coluna inexistente → `42703`). ⚠️ **Não
  verificado:** nada num navegador, nenhum login, e as 18 linhas não foram contadas em produção
  (o `anon` não lê a tabela). **Subiu sem backup novo** (o mais recente é de 16/09).

- **`v3.23.2` nasceu em 2026-12-27**, no commit `64b2d01`. PATCH — **só site**
  (`git diff v3.23.1 -- supabase` vazio). Um commit: o portão da exportação, o painel do capítulo de
  atribuições e a listagem de Cargos deixam de cobrar a descrição sumária (decisão do usuário); cargo
  sem atribuição continua erro. Ritual, a pedido ("git + produção"): commit → `git fetch . dev:main` →
  tag → `deploy.sh` → conferência → push (`main` + tag). **Verificado ao vivo:** bundle
  `index-CSGHg46T.js` igual ao buildado (sha256). Antes: 2.873 testes. ⚠️ **Não verificado:** nada
  num navegador, nenhum login.

- **`v3.23.1` nasceu em 2026-12-23**, no commit `81e82c1`. PATCH — **banco + site, sem Edge
  Function**. Um commit: pendências, dicas, avisos e a recusa `IN001` deixam de citar editais
  anteriores (decisão do usuário). Banco: **1 migration**, `20261223102656`, que só troca o texto da
  recusa. Ritual inteiro, na ordem, a pedido ("git + deploy"); push de `main` + `dev` + tag.
  **Site:** bundle `index-BRvBDkC_.js` igual ao buildado (sha256). Antes: 2.873 testes e
  `bateria-edital-investidura.sql` sem falha no banco local. ⚠️ **Não verificado:** nada num
  navegador, nenhum login. **Subiu sem backup novo** (o mais recente é de 16/09).

- **`v3.23.0` nasceu em 2026-12-23**, no commit `0f2f7e1`. MINOR — **banco + site, sem Edge
  Function** (`git diff v3.22.0 -- supabase/functions` vazio). Um commit: a chave "Exibir data" por
  etapa do cronograma. Banco: **2 migrations**, `20261223093726` (a coluna `exibir_data`, NOT NULL
  DEFAULT true: as etapas que já existiam continuam saindo na tabela) e `20261223094626` (só o
  COMMENT). Ritual inteiro, na ordem: commit → `git fetch . dev:main` → tag → `link` (a pedido:
  "resolva git e deploy") → `prod:push:dry` (só as 2) → `prod:push` → dry de novo (*"up to date"*) →
  `prod:unlink` → `deploy.sh` → push (`main` + `dev` + tag). **Site:** bundle `index-ChGb9Pp5.js`
  igual ao buildado (sha256), **0** de `127.0.0.1`. Antes: 2.873 testes e
  `bateria-edital-cronograma.sql` sem falha no banco local. ⚠️ **Não verificado:** nada num
  navegador, nenhum login. **Subiu sem backup novo** (o mais recente é de 16/09).

- **`v3.22.0` nasceu em 2026-12-22**, no commit `19351f2`. MINOR — **banco + site, sem Edge
  Function** (`git diff v3.21.0 -- supabase/functions` vazio). Um commit: dois cargos não têm o
  mesmo código (decisão do usuário), índice único `cargos_codigo_sem_caixa_key` sobre
  `lower(btrim(codigo))`, e `mensagemErroCargo` traduz a recusa. Banco: **1 migration**,
  `20261222234756`. Ritual inteiro, na ordem: commit → `git fetch . dev:main` → tag → `link` (a
  pedido: "resolva o git e tudo do deploy") → `prod:push:dry` (só a 1) → `prod:push` → dry de novo
  (*"up to date"*) → `prod:unlink` → `deploy.sh` → push (`main` + tag + `dev`). **A premissa do
  índice:** em produção só havia os 16 códigos da carga das descrições de cargo da PMVR (feita na
  mesma noite pelo SQL Editor), todos distintos; o `CREATE UNIQUE INDEX` entrar sem erro é a
  própria prova de que não havia repetição. **Site:** bundle `index-BmD5jcuU.js` igual ao
  buildado, **0** de `127.0.0.1`, a tradução nova presente, HTTPS 200, HTTP 301, logo 200. Antes:
  2.861 testes, bateria `bateria-cargo-carga-horaria.sql` 41/41 `OK` no banco local, falsificada
  2×. ⚠️ **Não verificado:** nada num navegador em produção, nenhum login. **Subiu sem backup
  novo** (o mais recente é de 16/09).

- **`v3.21.0` nasceu em 2026-12-22**, no commit `ec69388`. MINOR — **banco + site, sem Edge
  Function** (`git diff v3.20.0 -- supabase/functions` vazio). Dois commits: `e0a8f47` (voltar
  para a aba não desmonta mais a página: o `useAuth` só reabre a janela do `rolesLoaded` para
  usuário diferente) e `ec69388` (cargo com código, grupo e carga horária; o edital herda a carga
  na inclusão por um trigger AFTER INSERT; a unidade do edital vai de 3 para 6 valores). Banco:
  **1 migration**, `20261222225813`. Ritual inteiro, na ordem: commit → `git fetch . dev:main` →
  tag → `link` (a pedido: "resolver tudo de git e fazer deploy") → `prod:push:dry` (só a 1) →
  `prod:push` → dry de novo (*"up to date"*) → `prod:unlink` → `deploy.sh` → push (`main` + tag).
  **Medido antes e depois, sem linkar:** as 5 colunas novas de `cargos` respondiam **42703** ao
  `anon` e passaram a **42501** (existem, `anon` barrado); controle: coluna inexistente segue
  **42703**. **Site:** bundle `index-TbUVi25H.js` idêntico ao buildado (sha256), **0** de
  `127.0.0.1`, 8 do projeto de produção, rótulos novos presentes, HTTPS 200, HTTP 301, logo 200.
  Antes: 2.859 testes, bateria `bateria-cargo-carga-horaria.sql` 35/35 `OK` no banco local.
  ⚠️ **Não verificado:** nada num navegador em produção, nenhum login, e o trigger de herança não
  foi exercitado em produção. **Subiu sem backup novo** (o mais recente é de 16/09).

- **`v3.20.0` nasceu em 2026-12-20**, no commit `ac2d276`. MINOR — **só site**, sem migration
  nem Edge Function (`git diff v3.19.0 -- supabase/` vazio; sem `link`, sem `prod:push`). Editais:
  exportar em .docx (roadmap do .docx, etapas 1 a 5: pacote `docx` 9.17.0 carregado só no clique,
  cabeçalho com logo, quadros em tabela, assinatura; dois botões no Studio sobre o MESMO portão),
  "Marcar todas" no diálogo de exportar (revertendo, a pedido, a parte da D-P1 que o proibia) e o
  arrasto da Prova Objetiva com a peça no destino na hora e o X dentro do chip. Três commits
  (`6c93be7`, `1b6b672`, `ac2d276`). ⚠️ **Ordem fora do ritual:** a pedido ("empurre a dev e
  rode o script de deploy"), o `deploy.sh` publicou a `dev` antes de haver tag; depois, também a
  pedido, `git fetch . dev:main` → tag → push (`main` + tag), sobre o MESMO commit que já estava
  no ar. Sem banco envolvido, a ordem não quebrou nada, mas o site ficou alguns minutos rodando
  código sem tag. **Verificado ao vivo:** bundle `index-CKWuIdjk.js` idêntico ao buildado (sha256),
  **0** de `127.0.0.1`, 8 do projeto de produção, "Exportar .docx" e "Marcar todas" presentes,
  chunk do docx servido, HTTPS 200, HTTP 301, logo 200. Antes: 2.840 testes; o .docx conferido
  no LibreOffice (PDF de 22 páginas) e gerado no Chrome headless. ⚠️ **Não verificado:** nada no
  navegador em produção, nenhum login, e o .docx não foi aberto no Word (é a etapa 6).

- **`v3.19.0` nasceu em 2026-12-19**, no commit `7d35e8d`. MINOR — **só site**, sem migration
  nem Edge Function (`git diff v3.18.0 -- supabase/` vazio; sem `link`, sem `prod:push`). Editais:
  o campo do artigo abre do tamanho do texto e cresce ao digitar; o alternador "Mostrar o texto
  com: Marcadores · Valores" mostra o artigo como sai no documento (somente leitura, os seis
  marcadores resolvidos em itálico com fundo azul, o que não resolve em vermelho) e, em
  Marcadores, uma camada pinta cada `{{…}}`. Ritual, a pedido ("Resolva todo o git e deploy"):
  commit → `git fetch . dev:main` → tag → `deploy.sh` → conferência → push (`main` + tag).
  **Verificado ao vivo:** bundle `index-DX3XfI70.js` idêntico ao buildado (sha256), **0** de
  `127.0.0.1`, 8 do projeto de produção, "Mostrar o texto com" presente, HTTPS 200, HTTP 301, logo
  200. Antes: testado pelo usuário no navegador LOCAL; alinhamento da camada conferido no
  Chromium. ⚠️ **Não verificado em produção:** nada num navegador, nenhum login. Firefox e Safari
  não conferidos.

- **`v3.18.0` nasceu em 2026-12-18**, no commit `0e43ccf`. MINOR, **com banco**: 4 migrations
  (`20261218215319` provas por área; `20261218224813` modelo 1.6; `20261218232939` ementa e
  desempate pela área, que APAGA ementas/critérios por disciplina e DROPA `provas_disciplinas` e
  `provas_objetivas_config`; `20261218232942` modelo 1.7), nenhuma Edge Function. Ritual inteiro, a
  pedido ("Faça tudo"): `git fetch . dev:main` → tag → `link` → dry (as 4) → **contagem, só leitura,
  do que a migration apagaria** → `prod:push` → dry "up to date" → `prod:unlink` → `deploy.sh` → push
  de `main` + tag. Conferido:
  - antes do push: **0** ementas, **0** critérios de desempate, e **3** linhas da matriz antiga (2
    disciplinas + 1 configuração), todas do edital de teste "RPA Superior". 🔴 O usuário autorizou
    apagar ("Editais de lá são teste. Se precisar apague"); o `NOTICE` da migration contou as mesmas
    0/0/3;
  - depois: modelo **1.7, 388 artigos** (a 1.6 é a única que muda a contagem, 387→388, então o número
    também prova a troca da 1.6), `area_id` nas duas tabelas, as duas tabelas velhas ausentes;
  - ao `anon`, as 6 tabelas (`edital_areas_prova`, `edital_provas`, `edital_prova_cargos`,
    `edital_prova_areas`, `edital_regra_prova_objetiva`, `conteudo_programatico`) e a RPC
    `acrescentar_prova_do_edital` dão **42501**; `provas_disciplinas` dá **PGRST205**, igual ao
    controle de uma tabela que nunca existiu;
  - bundle `index-BVfiHQcz.js` = build (sha256), 0 de `127.0.0.1`, 4 da URL de produção, o texto
    "Áreas de prova" presente, HTTPS 200, HTTP 301.

  Antes: `db reset` local completo e todas as `bateria-edital-*.sql` sem falha; as etapas 3 a 6
  conferidas no navegador LOCAL. ⚠️ **Não verificado em produção:** nada no navegador, nenhum login.
  **Subiu sem backup novo** (o mais recente é de 16/09; a parte destrutiva só tocou dado de teste).

- **`v3.17.0` nasceu em 2026-12-18**, no commit `71ad25f` (cargos em `693eba6`). MINOR, **com banco**:
  4 migrations (`20261218154653` descrição sumária do cargo; `20261218155620` a cópia da descrição e
  das atribuições no edital; `20261218160843` o artigo `gerado`; `20261218160953` modelo 1.5),
  nenhuma Edge Function. Ritual inteiro, a pedido ("git + deploy"): `git fetch . dev:main` → tag →
  `link` → dry (as 4) → **impressão do capítulo no modelo de produção, só leitura, ANTES do push**
  → `prod:push` → dry "up to date" → `prod:unlink` → `deploy.sh` → push de `main` + tag. Conferido:
  - antes do push, o capítulo `atribuicoes_dos_cargos` do modelo de produção tinha **4 artigos e a
    impressão `56206915…`**, a mesma que a migration exige para trocar. 🔴 A conferência existe
    porque, se não batesse, a migration NÃO trocaria o capítulo e mesmo assim gravaria a versão
    1.5 (defeito da migration, que só pesa nesse caso);
  - depois: modelo **1.5, 387 artigos, 1 artigo gerado**; 0 cópias de atribuição e 0 cargos com
    descrição (esperado: decisão C, sem preenchimento retroativo);
  - ao `anon`, tabela `edital_cargo_atribuicoes`, as RPCs `acrescentar_atribuicao_do_edital` e
    `reordenar_atribuicoes_do_edital` e a coluna `cargos.descricao_sumaria` dão **42501**
    (controles: PGRST205, PGRST202, 42703);
  - bundle `index-Dk-V6ZmK.js` = build (sha256), 0 de `127.0.0.1`, 8 da URL de produção, HTTPS 200,
    HTTP 301, logo 200.

  Antes: `db reset` local completo e 6 baterias (modelo, itens, regras, cópia, atribuições do edital
  e do cargo) sem falha; o fluxo da etapa 5 conferido no navegador LOCAL. ⚠️ **Não verificado em
  produção:** nada no navegador, nenhum login. **Subiu sem backup novo** (o mais recente é de 16/09).

- **`v3.16.0` nasceu em 2026-12-18**, no commit `81d3fee`. MINOR, **com banco**: 4 migrations
  (`20261218012129` atribuições e exclusão de cargo com senha; `20261218101146` cópia do cargo em
  `edital_cargos`; `20261218104759` `edital_itens.depende_da_regra`; `20261218105216` modelo 1.4),
  nenhuma Edge Function. Ritual inteiro: `git fetch . dev:main` → tag → `link` (a pedido: "git e
  deploy") → dry (as 4) → `prod:push` → dry "up to date" → `prod:unlink` → `deploy.sh` → push de
  `main` + tag. Conferido em produção:
  - o modelo ficou **1.4, 390 artigos, 40 marcas em 6 capítulos**, consultado com `db query`
    somente leitura. Isso prova que a guarda por impressão digital **trocou** os 6 capítulos,
    nenhum pulado;
  - `edital_cargos`: **27 de 27** linhas com `cargo_nome` igual ao cadastro, 0 vazias;
  - ao `anon`, coluna `depende_da_regra`, RPC `puxar_cargo_do_cadastro` e tabela
    `cargo_atribuicoes` dão **42501** (controles: 42703, PGRST202, PGRST205);
  - bundle `index-BGc1Tdc2.js` = build (sha256).

  Antes: `db reset` local completo e as 17 baterias de edital e cargos sem falha.
  ⚠️ **Não verificado:** nada num navegador, nenhum login. **Subiu sem backup novo** (o mais
  recente é de 16/09).

- **`v3.15.1` nasceu em 2026-12-17**, no commit `a75c08b`. PATCH — **só site**, sem migration
  nem Edge Function (`git diff v3.15.0 -- supabase/` vazio). Editais: **formulário de datas**
  no capítulo Anexos (as 22 etapas com seletor de data + a data de publicação; só grava o que
  cabe na CHECK do cronograma); a tabela **"Valor do boleto, por cargo" deixou de se repetir**
  no capítulo de isenção (um painel e uma conferência por capítulo); a lista de pendências do
  **diálogo Exportar rola** (e o popover de achados do Studio). Junto, `ef9ab12`: teste do ciclo
  salvar→reabrir de Cargos e o `docs/associar-cargos-conselhos.sql` (não executado em produção).
  Ritual: commit → `git fetch . dev:main` → tag → `deploy.sh` → conferência → push (main + tag).
  **Verificado ao vivo:** bundle servido `index-DiHVK27a.js` idêntico ao buildado (sha256),
  HTTPS 200, HTTP 301, logo 200, **0** de `127.0.0.1`, 8 do projeto de produção, e os três
  trechos novos presentes. ⚠️ **Não verificado num navegador.**

- **`v3.14.1` nasceu em 2026-12-17**, no commit `9b2b643`. PATCH — **só site** (nenhuma
  migration desde a v3.14.0, conferido por `git diff c4b1987 -- supabase`; sem `link`, sem
  `prod:push`). Consertos do cadastro de cargos: criar dizia *"Cargo renomeado com sucesso"* e
  usava o upsert da importação (nome existente virava sucesso e tinha as declarações
  sobrescritas) — agora é um `INSERT` próprio e **nome repetido é recusado**; renomear abria
  escolaridade e conselho como "não declarado" e o salvar **apagava** o que estava gravado
  (`useCargosComUso` não selecionava as duas colunas). Ritual: commit → `git fetch . dev:main` →
  tag → `deploy.sh` → push (`main` + tag). **Verificado ao vivo:** bundle `index-O8QoOPrV.js`
  idêntico ao buildado (sha256), **0** de `127.0.0.1`, 8 do projeto de produção, HTTPS 200, HTTP
  301, logo 200, *"Cargo criado"* e *"Cargo atualizado"* presentes e *"renomeado com sucesso"*
  ausente. ⚠️ **Não verificado:** nada num navegador, nenhum login. ⚠️ **Não medido:** cargos de
  produção editados pela tela entre 17/09 e hoje podem ter perdido escolaridade e conselho —
  o conserto impede a perda daqui em diante, não devolve o que já se perdeu.

- **`v3.14.0` nasceu em 2026-12-17**, no commit `c4b1987`. MINOR — **banco + site, sem Edge
  Function**. Site: **Cargos vira módulo próprio** no hub, em `/cargos` (era `/candidatos/cargos`),
  e os cards passam à ordem Cargos · Editais · Candidatos · Alocação · Aplicação de Provas ·
  Financeiro; Editais com os consertos E3–E6, E9–E13 e as melhorias M5 e M13 (fatia 12 fechada).
  Banco: **6 migrations** — `importar_abrangencia_da_unidade` (RPC), 3 colunas em `editais` (M5),
  `edital_itens.depende_do_capitulo` (E12) e o modelo do edital 1.1/1.2/1.3 (UPDATEs só no
  modelo, guardados pelo texto antigo). ⚠️ **A tag foi refeita uma vez antes de sair**: nasceu
  local em `035b593`, a release parou no `link` (o CLI estava logado em outra conta do Supabase)
  e, como nunca tinha sido empurrada nem ido ao ar, foi recriada em `c4b1987` para levar o módulo
  Cargos junto. Ritual: commit → `git fetch . dev:main` → tag → `link` (usuário, depois de
  `logout`/`login` na conta da FEVRE) → `prod:push:dry` (as 6) → `prod:push` → dry de novo
  (*"up to date"*) → `prod:unlink` → `deploy.sh` → push (`main` + tag). **Verificado ao vivo:**
  bundle `index-rIfP5Qyj.js` idêntico ao buildado (sha256), **0** de `127.0.0.1`, 8 do projeto de
  produção, HTTPS 200, HTTP 301, logo 200, `/cargos` presente e `/candidatos/cargos` ausente; no
  banco, a RPC nova responde **42501** ao `anon` com os parâmetros certos (controle: RPC
  inexistente → `PGRST202`) e `editais.local_atendimento_candidato` **42501** (controle: coluna
  inexistente → `42703`). ⚠️ **Não verificado:** nada num navegador, nenhum login. **Subiu sem
  backup novo** (o mais recente é de 16/09).

- **`v3.13.0` nasceu em 2026-11-28**, no commit `eb2a89d`. MINOR — **banco + Edge Function +
  site**. Exportação DAF: botão só para superadmin (admin e coordenador o viam), data
  `DD-MM-AAAA`, arquivo `DAF_<edital>.xls` e falha que diz a etapa e o porquê. Colaboradores:
  `colab_cep` `bigint` → `text` e trigger `check_colab_cep_oito_digitos` (`CE001`), que só confere
  o CEP novo ou alterado; `get_meu_colaborador`/`update_meu_colaborador` recriadas com o CEP em
  texto (`20261128233944`). 🔴 **Ordem: banco → EF → site**, porque a EF antiga recusava CEP em
  texto e o perfil antigo mandava `p_cep = 0` para CEP vazio (recusado pelo `CE001`). Ritual:
  2 commits em `dev` (o primeiro verificado isolado: índice extraído com `checkout-index`, tsc +
  suíte) → `git fetch . dev:main` → tag → `link` → `prod:push:dry` (1, a esperada) → `prod:push`
  → dry de novo (*"up to date"*) → `prod:unlink` → `functions deploy public-create-colaborador`
  (v11 → nova; o que herda de `_shared/` desde 20/09 não muda o comportamento dela) →
  `deploy.sh`. **Verificado ao vivo:** a EF recusa `colab_cep` numérico (`Expected string`) e
  aceita texto — prova por payload incompleto, que para no Zod antes de gravar, enviar e-mail
  ou contar no rate limit; bundle `index-C6YrINy4.js` idêntico ao buildado, HTTPS 200, HTTP 301,
  logo 200, **0** de `127.0.0.1`, 8 do projeto de produção, e as frases novas presentes
  (`DAF_`, `CEP inválido…`, as etapas da falha). ⚠️ **Não verificado:** nada num navegador,
  e o CEP gravado de fato em produção (nenhuma escrita foi feita para provar). **Subiu sem
  backup novo** (o mais recente é de 16/09); a migration converte tipo sem perda (`::text`).
- **`v3.12.1` nasceu em 2026-11-27**, no commit `5791bf3`. PATCH — **só site**: o botão de
  totais de `/provas` troca a lanterna (`Flashlight`) por um gráfico de colunas (`ChartColumn`).
  Fast-forward de `main` até `dev`, tag, `deploy.sh`. Conferido: bundle `index-DP58mKCK.js`
  idêntico ao buildado, HTTPS 200, HTTP 301, logo 200, 0 de `127.0.0.1`, 8 da URL de produção.
- **`v3.12.0` nasceu em 2026-11-27**, no commit `88f5e82`. MINOR — **banco + site, sem Edge
  Function**. Aplicação de Provas: valor da função lido **ao vivo** e congelado pela finalização
  da prova (`PF001`, `20261128000031`); remoção de valor com meta bloqueada antes da confirmação;
  Exportação DAF só com as ocorrências de toda unidade encerradas; e o encerramento por
  `auth.uid()`, só coordenador da unidade ou superadmin, com **senha recente conferida pelo
  banco** (`amr` do JWT, `20261128002649`). Editais: fatia 12 etapas 1–4, os sete campos e
  E1/E2+M11 (`20261120195428`). 🟢 **Voltou ao fast-forward**: com o Editais commitado, `main`
  foi avançada até `dev` com `git fetch . dev:main` (sem checkout), e `main` == `dev` de novo —
  fim das duas releases por cherry-pick. Os 2 commits cherry-pickados (`7c33888`, `216d778`)
  entraram em `main` como duplicatas sem efeito. ⚠️ **`--include-all` foi necessário:** a
  migration do Editais (20/11) tinha timestamp **anterior** à última aplicada em produção
  (`20261125161819`, da v3.11.0), e o `prod:push:dry` sem a flag recusou — efeito colateral de
  release por cherry-pick, que deixa migration antiga para trás. Ela só faz `ALTER TABLE
  editais` e não depende da de 25/11. Ritual: commits em `dev` (cada um verificado isolado num
  worktree) → `fetch . dev:main` → tag → `link` (usuário) → `prod:push:dry --include-all` (as
  3, exatas) → `prod:push --include-all` (usuário) → dry de novo (*"up to date"*) →
  `prod:unlink` → `deploy.sh`. **Verificado ao vivo:** bundle `index-Bqgt6Pp6.js` idêntico ao
  buildado, HTTPS 200, HTTP 301, logo 200, **0** de `127.0.0.1`, 8 do projeto de produção, as
  telas novas no bundle, e a chamada de encerramento já sem `p_user_id`; a RPC em produção
  recusa `anon` (`42501`) e a assinatura antiga não existe (`PGRST202`). ⚠️ **Não verificado:**
  o encerramento por um coordenador logado (é o que exercita o `amr` em produção) e nada num
  navegador. **Subiu sem backup novo** (o mais recente é de 16/09), por decisão do usuário —
  as 3 migrations são aditivas. O push de `main` + tag foi barrado pela permissão
  automática da sessão e **o usuário o rodou** (`a357dca..88f5e82`, tag nova).
- **`v3.11.0` nasceu em 2026-11-25**, no commit `a357dca`. MINOR — **banco + Edge Function +
  site**. O "Resetar senha" do superadmin em `/colaboradores`: senha provisória gerada no
  servidor, trilha `log_reset_senha` (migration `20261125161819`) e a EF nova
  `resetar-senha-colaborador` (ver `colaboradores.md` e `auth-e-permissoes.md`).
  **Segunda release por cherry-pick**, e a primeira com o trabalho pendente **fora de
  commit**: `dev` tinha o Editais E1/E2+M11 só na árvore (com uma migration nova, a
  `20261120195428`). Como o `deploy.sh` builda a ÁRVORE e o `prod:push` envia toda migration
  do diretório, o Editais foi para um `stash` (com cópia em arquivo) antes do checkout — sem
  isso, os dois levariam junto o que não estava pronto. Ritual: commit em `dev` (só os
  arquivos do tema; no `backlog.md` misto, só o hunk dele) → stash do resto → checkout main →
  cherry-pick (conflito no `backlog.md`, que em `main` é mais antigo) → `link` (usuário) →
  `prod:push:dry` (1 migration, a esperada) → `prod:push` (usuário) → dry de novo (*"up to
  date"*) → `functions deploy` (usuário) → `prod:unlink` → `deploy.sh` → tag → push (main +
  tag) → checkout dev → merge main (`8a0db53`) → `stash pop`. ⚠️ **Servidor antes do git**,
  a pedido do usuário — o commit local veio antes porque é ele que isola o build.
  **Verificado ao vivo:** bundle servido `index-BMHQFmQP.js` idêntico ao buildado, HTTPS 200,
  logo 200, **0** de `127.0.0.1`, 8 do projeto de produção, a EF e o diálogo novos no bundle;
  `functions list` com a EF `ACTIVE`; chamada sem login recusada pelo **código da EF**
  (`"Não autenticado"`, 401), não só pelo gateway. ⚠️ **Não verificado num navegador**, e
  **subiu sem backup novo** (o mais recente é de 16/09) — a migration só cria tabela.
  ⚠️ Em `main` não existe o script `lint:baseline` (entrou em `dev` em 04/11): o lint dos
  arquivos do tema foi conferido direto (0 problemas).

- **`v3.10.0` nasceu em 2026-11-03**, no commit `2821b3e`. MINOR (recurso novo), **só site**.
  **Logout por inatividade para todo usuário logado** (`ControleInatividade`): 30 min na gestão,
  5 min no colaborador sem gestão, aviso 1 min antes com "Continuar conectado"; a conta é por
  navegador (marca no `localStorage` lida por todas as abas), e a saída é só deste navegador
  (`scope: 'local'`), com o motivo em `/auth?sessao=inatividade`. Substituiu o timer do
  `PerfilColaborador`, que saía em todos os aparelhos e contava por aba. Ritual curto: `git fetch .
  dev:main` → tag → push (main + tag) → `deploy.sh`. **Verificado ao vivo:** bundle servido
  `index-C0spikr1.js` idêntico ao buildado, HTTPS 200, HTTP 301, logo 200, **0** de `127.0.0.1`, 8
  do projeto de produção, e as frases do aviso e da porta única presentes. ⚠️ **Não verificado num
  navegador logado** — o aviso e a saída só foram exercitados pela suíte (timers falsos).

- **`v3.9.2` nasceu em 2026-11-03**, no commit `91aeccf`. PATCH, **só site**. Financeiro: o
  **CPF do favorecido passa pelo validador oficial** (`src/lib/cpf.ts`) e a linha com CPF inválido
  é recusada com o motivo — antes ia ao arquivo do banco como viesse (2 de 423 com DV errado numa
  planilha real); e o módulo deixou a própria cópia do módulo 11. Com isso, da avaliação de
  2026-11-03 sobra só o item de CPF/chave como número (prioridade baixa). Ritual curto: commit →
  `git fetch . dev:main` → tag → push (main + tag) → `deploy.sh`. **Verificado ao vivo:** bundle
  servido `index-cttUdlQW.js` idêntico ao buildado, HTTPS 200, HTTP 301, logo 200, **0** de
  `127.0.0.1`, 8 do projeto de produção, e os textos de CPF inválido presentes.

- **`v3.9.1` nasceu em 2026-11-03**, no commit `087f491`. PATCH, **só site** — sem banco, sem Edge
  Function. Financeiro: **nenhuma linha some calada** — as recusadas aparecem listadas com nome e
  motivo; o valor ganhou formato estrito (antes `"R$ 1.500,00"` virava R$ 0,00 no Segmento A e
  `"1500abc"` pagava 1500); a chave PIX preenchida e não reconhecida recusa a linha, em vez de ser
  trocada calada pelo CPF (5 de 423 numa planilha real). Ritual curto: commit → `git fetch .
  dev:main` → tag → push (main + tag) → `deploy.sh`. **Verificado ao vivo:** bundle servido
  `index-9c1bmO3Y.js` idêntico ao buildado, HTTPS 200, HTTP 301, logo 200, **0** de `127.0.0.1`,
  8 do projeto de produção, e as frases dos avisos novos presentes.

- **`v3.9.0` nasceu em 2026-11-03**, no commit `65d2459`. MINOR, **banco + site**, sem Edge
  Function. Entregou o **fiscal de sala marcado na função** (`funcoes_colaboradores.fiscal_de_sala`
  + trigger FS001/2/3 — o seletor estava vazio desde sempre) com o **posto devolvido ao excluir a
  ocorrência**, e no Financeiro o **pagamento em reais inteiros** (centavos ignorados, com aviso)
  junto com o fim da regressão em que célula numérica `1500.5` virava 15005 (desde a v3.6.0; o
  usuário confirmou que nenhum envio saiu quebrado). Ritual inteiro: `git fetch . dev:main` → tag
  → push (main + tag) → `link` (usuário) → `prod:push:dry` (as 2 migrations esperadas, nada mais)
  → `prod:push` (usuário) → dry de novo ("up to date") → `prod:unlink` → `deploy.sh`.
  **Verificado ao vivo:** bundle servido `index-vnDLp_0j.js` idêntico ao buildado, HTTPS 200,
  HTTP 301, logo 200, **0** de `127.0.0.1` e 8 do projeto de produção, a frase do aviso de
  centavos presente; sonda sem login em `fiscal_de_sala` responde **42501** (existe, `anon`
  barrado) contra **42703** de uma coluna inventada. ⚠️ **Subiu sem backup novo** — o mais
  recente segue sendo o de 16/09. Nenhuma sala tinha fiscal antes (o seletor não deixava), então
  a trigger nova não tinha dado antigo a recusar.

- **`v3.8.2` nasceu em 2026-09-28**, no commit `c4abcb3`. PATCH de segurança, **só Edge
  Function** — sem banco, sem site, sem `deploy.sh`. O e-mail digitado entrava cru no `.ilike()`
  e o `_` era curinga: na `recuperar-senha`, `maria_souza@…` casava o cadastro de
  `maria.souza@…` em estado A e o convite criava conta para o endereço digitado, com o signup
  desligado. Conserto: `_shared/ilike.ts` (`padraoLiteral`) nas duas buscas da
  `recuperar-senha` e na checagem de duplicidade da `corrigir-email-acesso`. Roadmap:
  `analises/roadmap-ilike-curinga-email.yaml`. Antes do conserto, a consulta de assinatura rodou
  em **produção** (pelo usuário, somente leitura): **0 contas** — o furo nunca foi usado.
  ⚠️ **A ordem saiu invertida:** o usuário rodou o `functions deploy` antes do commit, a partir
  da árvore já verificada; o commit, o `git fetch . dev:main`, a tag e o push vieram depois.
  Sem efeito prático — o código publicado é o mesmo do commit —, mas o ritual é commit primeiro.
  **Verificado ao vivo:** `functions list` com `recuperar-senha` v13 e `corrigir-email-acesso` v9
  (eram v12/v8). A EF de produção não foi exercitada (enviaria e-mail real); a prova por
  PostgREST e por HTTP foi no ambiente local.

- **`v3.8.1` nasceu em 2026-09-28**, no commit `3fc06a2`. PATCH: a porta "Estou sem minha
  senha" pelo CPF passou a mandar o link a quem **já tem conta** (ao e-mail da conta; o
  divergente segue com a coordenação), com o **cooldown de 2 min por conta** agora em
  `_shared/cooldown-link.ts` (compartilhado com a `recuperar-senha`), e o envio que falha chega
  à tela em vez de "link enviado". Roadmap: `analises/roadmap-cpf-link-para-conta-existente.yaml`.
  🟡 **Sem banco, com Edge Function** — o mesmo formato da v3.7.3. Ritual: commit →
  `git fetch . dev:main` → tag → push (main + tag) → `functions deploy reivindicar-acesso
  recuperar-senha --project-ref …` (pelo usuário, com `!`; sem `link`) → `deploy.sh`.
  ⚠️ **Só essas duas subiram, de propósito:** `_shared/enviar-link-acesso.ts` também é importado
  por `public-create-colaborador`, `corrigir-email-acesso`, `incluir-email-cadastro` e
  `conceder-papel-sistema`, mas a mudança nele só **acrescentou** um export — o que elas usam
  não mudou, e elas seguem com o bundle anterior. **Verificado ao vivo:** `functions list` com
  `reivindicar-acesso` v13 e `recuperar-senha` v12 (eram v12/v11), HTTPS 200, logo 200, bundle
  servido `index-BVEag_VV.js` idêntico ao buildado, a frase "Não conseguimos enviar o link
  agora" presente, **0** de `127.0.0.1` e 8 do projeto de produção. ⚠️ A EF de produção **não**
  foi exercitada — chamá-la envia e-mail real; a prova com e-mail foi feita no ambiente local.

- **`v3.8.0` nasceu em 2026-09-24**, no commit `0e6d411`. MINOR: fecha o teto de 1000 do
  PostgREST em três pontos, achados numa varredura de todo `select`/`rpc` do `src/`. O
  `/dashboard` passou a agregar no banco pela RPC nova `totais_do_dashboard` (migration
  `20260925005346`, `SECURITY INVOKER`, bateria `docs/bateria-totais-do-dashboard.sql`) —
  `colaboradores_prova` estava com 977 linhas, a 23 do corte; `useEspeciaisDaProva` e
  `/gerenciar-usuarios` passaram a ler em fatias. 🔴 **Banco antes do site**: o bundle chama a
  RPC nova. Ritual completo: commit → `git fetch . dev:main` → tag → push → `link` →
  `prod:push:dry` (1 migration, a esperada) → `prod:push` (os três pelo usuário, com `!`) →
  `prod:push:dry` de conferência → `prod:unlink` → `deploy.sh`. **Medido antes e depois, sem
  login:** `totais_do_dashboard` respondia **PGRST202** (não existe) e passou a **42501** (existe,
  `anon` barrado). Bundle servido idêntico ao buildado (`index-Bnh9Z7R2.js`), com a RPC nova
  dentro e **0** `127.0.0.1`.

- **`v3.7.5` nasceu em 2026-09-24**, no commit `d98315f`. PATCH de **banco**: a RPC
  `update_meu_colaborador` (migration `20260925002742`) deixou de completar o CPF com zeros antes de
  conferir o tamanho — aceitava `123` como `00000000123`, cortava 12 dígitos nos 11 primeiros e
  aceitava `11111111111` —, ganhou dígito verificador exigido **só quando o CPF muda**, e a
  duplicidade passou a nomear o campo (antes, sempre "e-mail ou chave PIX"). Bateria nova,
  `docs/bateria-update-meu-colaborador.sql` (18 casos; 8 falham contra a versão antiga). Ritual:
  commit → `git fetch . dev:main` → tag → push → `link` → `prod:push:dry` (1 migration, a esperada)
  → `prod:push` (esses três pelo usuário, com `!`) → `prod:push:dry` de novo (*"Remote database is up
  to date"*) → `prod:unlink`. **Sem `deploy.sh`**: o site só mudou num comentário e num teste.
  **Verificado ao vivo:** `anon` chamando a RPC recebe **42501** — a função existe e o `REVOKE` segue
  valendo. ⚠️ O corpo novo **não** foi exercitado em produção (exigiria login real de colaborador).

- **`v3.7.4` nasceu em 2026-09-24**, no commit `5ea3d29`. PATCH: as recusas do banco passaram
  a chegar à pessoa. No `ColaboradorDialog`, as **12** CHECKs de `colaboradores` ganharam frase
  que nomeia o campo (`mensagemRecusaCheck`); até ali só a duplicidade era traduzida. No
  `PerfilColaborador`, a frase `P0001` das RPCs — que a tela **descartava** — passou a aparecer, e
  a CHECK bancária deixou de ir crua. 🟢 **Só frontend** — `git diff v3.7.3..dev -- supabase/`
  vazio. Ritual curto: `git fetch . dev:main` → tag → push → `deploy.sh`. **Verificado ao vivo:**
  hash servido idêntico ao buildado (`index-C9d7YD-m.js`) e as frases novas presentes no bundle.

- **`v3.7.3` nasceu em 2026-09-24**, no commit `ae67258`. PATCH: o rate limit do escopo `acesso`
  (`reivindicar-acesso` + `recuperar-senha`) passou de **5/15 para 5/10 min**, e o 429 dele ganhou
  frase fixa — *"Sistema com excesso de acessos. Tente novamente após 10 minutos."* —, na EF e no
  `ReivindicarAcessoCard`, que escreve a própria. Decisão do usuário: o teto conta **toda**
  requisição, e folgar a janela foi preferido a um botão de "reenviar convite", que daria mais
  trabalho ao coordenador. Junto, um texto novo do usuário no link de correção de e-mail do
  `ColaboradorDialog`. 🟡 **Sem banco, mas COM Edge Function** — o helper é `_shared/`, então as
  duas EFs que o importam precisaram de `functions deploy`; só o `deploy.sh` teria deixado produção
  em 15 min com a tela prometendo 10. Ritual: `git fetch . dev:main` → tag → push → `functions
  deploy` das 2 (rodado pelo usuário com `!`) → `deploy.sh`. **Verificado ao vivo:** `functions list`
  com `reivindicar-acesso` v12 e `recuperar-senha` v11 recém-publicadas, hash servido idêntico ao
  buildado (`index-CdmljvKi.js`) e a frase nova presente no bundle publicado.

- **`v3.7.2` nasceu em 2026-09-24**, no commit `1a8a43a`. PATCH: o `ColaboradorDialog` (Novo/Editar
  Colaborador de `/colaboradores`) deixou de fechar por clique fora, em modo nenhum — antes só o
  `publicMode` barrava, e fechar descartava o preenchimento calado. 🟢 **Só frontend.** Ritual curto:
  `git fetch . dev:main` → tag → push → `deploy.sh`. Verificado: hash servido idêntico ao buildado
  (`index-sThWJBSr.js`).

- **`v3.7.1` nasceu em 2026-09-24**, no commit `91abf7e`. PATCH: `/gerenciar-usuarios` mostrava
  "Sem nome" para as contas nascidas pelo convite de colaborador (o `generateLink` não manda
  metadado, e `profiles.full_name` fica nulo — 40 de 58 no local); a tela passou a cair no nome do
  cadastro de colaborador. 🟢 **Só frontend** — conferido `git diff v3.7.0..dev -- supabase/`
  vazio antes de decidir. Ritual curto: `git fetch . dev:main` → tag → `deploy.sh`. **Verificado ao
  vivo:** hash idêntico ao buildado (`index-CudCxYiE.js`), **0** `127.0.0.1`, **8** de produção, e
  a consulta nova (`user_id, colab_nome_completo`) presente no bundle publicado.

- **`v3.7.0` nasceu em 2026-09-24**, no commit `92aa413`, horas depois da v3.6.0. Entregou a
  **conta de sistema nascendo de colaborador**: a EF `create-admin` (senha escolhida pelo admin, e
  que **sobrescrevia a senha** de quem já tinha conta) virou `conceder-papel-sistema`, e o
  colaborador promovido a financeiro passou a ver o hub. MINOR.

  🔴 **Banco antes do site, EF antes do site, e a EF velha apagada só DEPOIS do site** — o bundle
  anterior ainda chamava a `create-admin`. Ritual: commit → `git fetch . dev:main` → tag → `link` →
  `prod:push:dry` (1 migration, a esperada) → `prod:push` → `functions deploy
  conceder-papel-sistema` → prova ao vivo → `deploy.sh` → `functions delete create-admin` →
  `prod:unlink`. Sem `prod:diff` desta vez: a única migration só troca a CHECK de `origem` da
  trilha por um superconjunto — **nenhuma linha escrita**, e o re-ADD valida as existentes, que
  cabiam na regra mais estreita.

  ⚠️ **Subiu sem backup novo**; o mais recente é o de 16/09. Risco sobre dado: nulo pelo
  desenho da migration.

  **Verificado ao vivo:** a função nova responde **401** sem header e **401 "Não autenticado"**
  com a anon key (o caso que prova que `verify_jwt` não autoriza); hash do bundle publicado
  idêntico ao buildado (`index-DZL3IeA6.js`), **0** `127.0.0.1`, **8** do projeto de produção,
  `conceder-papel-sistema` presente e `create-admin` **ausente** no bundle; e a `create-admin`
  passou a responder **404** em produção. ⚠️ O ramo do convite (conta nascendo pela EF) **não** foi
  exercitado nem local nem em produção — ele envia e-mail real.

- **`v3.6.0` nasceu em 2026-09-24**, no commit `0c81276`. Entregou o **módulo Financeiro** (gerador
  de remessa CNAB 240/PIX, importado de um projeto separado — ver
  `estrutura/modulos/financeiro/00-modulo.md`): papel `financeiro` (só superadmin+financeiro, o
  único módulo a que `admin` comum não acessa), ~950 linhas de lógica portadas com 73 testes, e a
  UI real (upload → correspondência de colunas → validação/geração) — 78 testes novos nos arquivos
  `financeiro-*` (71 da lógica pura, 5 da tela, 2 de uma correção de parser no mesmo dia), além do
  que `guards.test.tsx` ganhou na Fase 1 para cobrir o papel. MINOR, seguindo a regra
  escrita (MAJOR é só para quebra de contrato/schema) — decisão explícita do usuário de não abrir
  exceção, mesmo sendo módulo novo (o único precedente de módulo virar MAJOR, a v3.0.0, foi por
  **escala**, não por ser módulo novo).

  🔴 **Banco antes do site:** 2 migrations (enum `app_role` + `has_role` estendida). Ritual
  completo: commit → push `dev` → `git fetch . dev:main` → tag → `link` → `prod:push:dry` (2
  migrations, as esperadas) → `prod:push` → `prod:diff` (só o drop conhecido do `pg_net`) →
  `prod:unlink` → `deploy.sh`.

  ⚠️ **Subiu sem backup novo**, por decisão do usuário; o mais recente é o de 16/09. A migration é
  puramente aditiva (enum + função), risco baixo.

  **Verificado ao vivo:** hash do bundle publicado idêntico ao buildado (`index-B_paDCJl.js`), **0**
  ocorrências de `127.0.0.1`, **4** da URL de produção, e o texto "Geração de remessas de pagamento"
  (a descrição da tela `/financeiro`) presente 2× no bundle publicado.

- **`v3.5.0` nasceu em 2026-09-23**, no commit `2ec0634`, poucas horas depois da v3.4.0. Entregou a renomeação do rótulo "Resultado" (pouco claro — resultado de quê?) para **"Situação do colaborador"** em Nova Ocorrência, e **ordenação clicável (asc/desc)** nas seis colunas de "Registro de Ocorrências" — mesmo padrão visual de `/colaboradores`, via `SortableTableHead` (`src/components/SortableTableHead.tsx`), extraído para as duas telas compartilharem. MINOR: funcionalidade nova, sem quebra.

  🟢 **Release SÓ DE FRONTEND — nenhuma migration.** Ritual mais curto: sem `link`/`prod:push:dry`/`prod:push`/`prod:diff`/`prod:unlink`, só commit → `git fetch . dev:main` → tag → push → `deploy.sh`. Vale checar `git status` das migrations antes de assumir que uma release precisa do banco — nem toda uma precisa.

  ⚠️ **Um bug meu foi pego pelo próprio checklist, antes de eu considerar a tarefa pronta.** A ordenação usava um `useMemo` colocado DEPOIS dos `return` condicionais do componente — violação de Rules of Hooks. Só apareceu porque medi o lint com `git stash` contra o baseline (CLAUDE.md §5) em vez de olhar só "subiu ou não subiu o total". Corrigido movendo a lógica pura para fora do componente e o hook para antes de qualquer `return`.

  **Verificado ao vivo:** hash do bundle publicado idêntico ao buildado (`index-BgcWsKGf.js`), **0** ocorrências de `127.0.0.1`, e o texto "Situação do colaborador" presente no bundle em produção.

- **`v3.4.0` nasceu em 2026-09-23**, no commit `20f7ba0`. Entregou **falta em Nova Ocorrência remove o colaborador da lista de trabalhadores da prova** (Aplicação de Provas) — terceiro estado ao lado de "substituído", e dois RPCs transacionais novos (`registrar_ocorrencia_colaborador` / `excluir_ocorrencia_colaborador`) que também corrigem um defeito latente na substituição (SELECT+INSERT+DELETE soltos, sem transação). MINOR: tudo aditivo.

  🔴 **Achado no caminho:** `GRANT EXECUTE ... TO authenticated` sozinho **não** impede `anon` de chamar uma função nova — o `ALTER DEFAULT PRIVILEGES` de `20260908231620` não segura isso, ao contrário do que aquela migration prometia. Os dois RPCs levam `REVOKE ALL ... FROM PUBLIC` explícito; achado e conserto documentados em [`estrutura/transversais/auth-e-permissoes.md`](./estrutura/transversais/auth-e-permissoes.md).

  Ritual: commit → `git fetch . dev:main` → tag → `link` → `prod:push:dry` (1 migration, a esperada) → `prod:push` → `prod:diff` (só o drift conhecido do `pg_net`) → `prod:unlink` → `deploy.sh`. ⚠️ **`prod:diff` precisou de `supabase stop`/`start` do ambiente local antes/depois** — ele sobe um banco "sombra" na mesma porta (`54320`) que o Supabase de dev já ocupa, e os dois colidem.

  **Verificado ao vivo:** hash do bundle publicado idêntico ao buildado (`index-Csm9DuJi.js`), **0** ocorrências de `127.0.0.1`, e `registrar_ocorrencia_colaborador` presente no bundle publicado — prova de que o RPC novo (não só a migration) chegou a produção.

- **`v3.3.0` nasceu em 2026-09-21**, no commit `47d1aa2`. Entregou a **trilha de envio do link** (`log_envio_link_acesso`) e o conserto do **`padStart` antes do `length`** — o defeito fixo em 02/08 só na `check-cpf-colaborador` sobrevivia idêntico em `reivindicar-acesso`, `incluir-email-cadastro` e `public-create-colaborador`. MINOR (uma feature + um fix, sem quebra de contrato).

  🔴 **Release de BANCO + EDGE FUNCTIONS, sem site** — e desta vez a checagem foi feita corretamente: nenhum `src/` mudou neste lote (diferença do que aconteceu na v3.2.0, quando eu errei essa mesma verificação). `deploy.sh` republicaria o mesmo bundle de sempre; quem entrega o conserto são as 6 Edge Functions.

  **Verificado ao vivo, sem efeito colateral:** a `check-cpf-colaborador` (a única das 6 sem escrita nem e-mail) foi chamada em produção com a entrada de 9 dígitos que colidiria com o CPF de outra pessoa — devolveu **400 "CPF inválido"** — e com um CPF de 11 dígitos normal, que continuou respondendo **200**. É o controle positivo e o negativo, na própria produção.

  Ritual: `git fetch . dev:main` (a árvore tinha 8 arquivos soltos de outras sessões, de novo) → tag → link → `prod:push:dry` (1 migration, a esperada) → `prod:push` → `prod:diff` (só o drift conhecido do `pg_net`) → `functions deploy` das 6 → prova ao vivo → `prod:unlink`.

- **`v3.2.0` nasceu em 2026-09-20**, no commit `f6136f4`. Entregou o **edital padrão COMPLETO** (rodadas 15 a 19 — 19 capítulos, 377 artigos) e o conserto do **"Último Acesso"**, que estava sem escritor desde 15/07 e descrevia errado **263 de 263** pessoas em produção. MINOR: tudo aditivo.

  🔴 **O site FOI publicado depois, no mesmo dia, pelo usuário** — corrigindo uma leitura errada
  minha logo após o `prod:push`: eu tinha concluído "release de banco apenas" olhando só a
  natureza das migrations, sem conferir o diff de `src/`. A rodada 15 do edital trazia código de
  app junto — `useInscricao` passou a ler `regras_vista_prova.email_solicitacao` + interstício, e
  `useCamposDoEdital` passou a resolver dois marcadores novos, `{{campo:email_vista_folha}}` e
  `{{campo:intersticio_vista_horas}}`. Sem o site, esses dois apareceriam como
  `[?campo:email_vista_folha]` nos capítulos 15 a 19 — visível, não silencioso, mas incompleto.

  **`deploy.sh` rodado pelo usuário, em `~/dev/configura_server_gestaoconcurso`. Conferido depois:**
  hash do bundle no ar **idêntico** ao buildado localmente (`index-Db8QuKdJ.js`), `last-modified`
  batendo com o horário do build, HTTPS 200, gzip ligado, HTTP→HTTPS 301, **0** ocorrências de
  `127.0.0.1` no bundle e 4 do projeto de produção, logo 200, e o marcador `email_vista_folha`
  presente no bundle — a lacuna fechou.

  **A lição:** *"o site não precisa subir"* é conclusão que se **confere no diff de `src/`**, não se
  deduz da natureza da migration.

  ⚠️ **A árvore tinha 8 arquivos soltos de outras sessões** (notas, um symlink para `seguranca/`, um roadmap de monitoramento). A `main` foi avançada com `git fetch . dev:main`, **sem checkout** — o truque de 09/09, registrado mais abaixo. Nada foi commitado por engano.

  🔴 **O symlink `my_rules/seguranca` → `../seguranca` NÃO é pego pelo `.gitignore`** (a regra é `seguranca/`, e o symlink não tem barra). Um `git add .` comitaria notas de pentest. Adicione arquivo por arquivo, sempre.

- **`v3.1.0` nasceu em 2026-09-19**, no commit `c9d1dff`, poucas horas depois da v3.0.0. Entregou o **autosserviço de e-mail** (o colaborador sem `colab_email` informa o próprio — 🔴 **sem prova de posse, dívida assumida**, ver `analises/dividas-auth-colaborador.md` §5), o conserto de **três becos sem saída** da rota de acesso e as rodadas 13–14 do edital padrão. MINOR: tudo aditivo.

  🔴 **A ordem teve um degrau a mais que as anteriores: banco → EDGE FUNCTIONS → site.** O bundle novo posta em `incluir-email-cadastro`, que **nasceu nesta release**; publicar o site antes da EF daria 404 no formulário, e publicar a EF antes da migration a faria quebrar na RPC. Medido antes e depois: `log_email_autoinformado` ia de **PGRST205** para **42501**, e as duas funções novas respondem `permission denied` ao `anon` — o `REVOKE` pegou.

Crie a tag no commit que efetivamente entrega a versão, com mensagem: `git tag -a v2.1.0 -m "..."`.

**A tag é o gatilho do banco de produção.** Combinado em 2026-07-12: o banco de produção só é atualizado em **versões estáveis** — nunca a cada migration ou a cada merge. Entre releases, as migrations se acumulam em **`dev`** e o schema de produção fica deliberadamente atrás do local. Por isso **código e migration da mesma versão sobem juntos**: nunca publique o frontend de uma versão cujo schema ainda não subiu. O roteiro está em [`banco-producao.md`](./banco-producao.md).

> 🔴 **Corrigido em 2026-09-09: esta frase dizia que as migrations se acumulam em `main`.** Nunca foi verdade — elas se acumulam em **`dev`**, como o [`CLAUDE.md`](../CLAUDE.md) §6 e o [`banco-producao.md`](./banco-producao.md) sempre disseram, e como a prática confirma (`main` passou 205 commits parada enquanto as migrations entravam em `dev`). É o segundo tipo de erro que o `CLAUDE.md` manda distinguir: não é *"era verdade e mudou"*, é *"nunca chegou a ser verdade"* — e esse é o que faz alguém mesclar em `main` para "acumular migration lá".

## Mensagens de commit

**Conventional Commits, com a descrição em português.**

```
<tipo>(<escopo opcional>): <descrição no imperativo, minúscula, sem ponto final>

<corpo opcional: o porquê da mudança, não o que ela faz — isso o diff já mostra>
```

Tipos em uso:

| Tipo | Quando |
|---|---|
| `feat` | funcionalidade nova para o usuário |
| `fix` | correção de bug |
| `refactor` | mudança de código sem alterar comportamento |
| `docs` | só documentação (inclui `my_rules/`) |
| `chore` | build, dependências, configuração, tooling |
| `test` | testes automatizados (Vitest + React Testing Library) |
| `db` | migration nova (ver a seção de migrations abaixo) |

O escopo, quando existir, é o **módulo** ou o **domínio** — os mesmos nomes de [`estrutura/`](./estrutura/). Módulos: `editais`, e as áreas de Aplicação de Provas (`colaboradores`, `provas`, `alocacao`, `ocorrencias`, `documentos`). Transversais: `auth`, `arquitetura`, `local`.

Exemplos reais do que vem por aí:

```
feat(ocorrencias): refatora diálogo de nova ocorrência para wizard
fix(ocorrencias): remove vínculo em colaboradores_prova ao marcar falta
db: concede privilégios de tabela aos roles da API
chore: migra hospedagem do Lovable para build estático
```

## Branches de trabalho

Branches **curtas**, criadas a partir de **`dev`** e mescladas de volta **em `dev`** assim que a mudança estiver pronta e verificada — nunca em `main`. Nomeie com o mesmo tipo do commit: `feat/wizard-ocorrencias`, `fix/falta-colaborador`, `db/reconciliacao-prod`.

Trabalho de uma sessão que já nasce pronto pode ir direto em `dev` — o objetivo da branch é isolar mudança que fica dias em aberto ou que pode não dar certo, não criar cerimônia.

A regra prática, se houver dúvida: **`git checkout main` só acontece no dia de uma subida.** Em qualquer outro dia, sair de uma branch de tema significa voltar para `dev`.

💡 **E talvez nem no dia da subida.** Em 09/09 a `main` foi avançada **sem checkout**, com `git fetch . dev:main` — porque a árvore tinha 19 arquivos com alteração pendente, e trocar de branch com trabalho solto é onde se perde coisa. O `fetch` só atualiza a referência: **recusa** se não for fast-forward (ao contrário de `git branch -f`, que sobrescreveria calado) e não encosta na árvore de trabalho.

## Migrations — a regra inegociável

**Nunca edite uma migration já aplicada.** Mudança de schema é sempre um **arquivo novo** em `supabase/migrations/` (gere o nome com `npx supabase migration new <slug>`, que já cuida do timestamp).

Isso vale inclusive para desfazer algo: para remover uma tabela criada por uma migration antiga, escreva uma migration nova com `DROP` — não apague nem edite o `CREATE` original. Qualquer banco que já aplicou o arquivo antigo (produção, a máquina de outra pessoa) não vai reaplicar a versão editada, e o histórico deixa de reproduzir o schema.

Precedente no repo: `20260711230647_drop_colaboradores_backup_20260701.sql` removeu uma tabela sem tocar na migration que a criou.

🔵 **A ressalva do drift DEIXOU DE VALER para a produção da v2 (corrigido em 2026-09-09).** Aqui se lia: *"as migrations não reproduzem fielmente a produção — o schema de prod foi construído pelo dashboard do Lovable, então existe drift. 'Funciona em produção' é evidência fraca de que as migrations estão corretas."*

Isso descrevia o projeto da era Lovable (`dqslqfzqukcahogkieet`), que está congelado e fora do caminho. **A produção da v2 (`zugigdpuxbpogoepdawm`) nasceu de `db push` das 122 migrations** e teve o dado conferido por controle positivo de 12 contagens — não há drift a suspeitar nela. Confirmado de novo em 09/09: o `prod:push:dry` listou **exatamente** as 2 migrations pendentes, nem uma a mais, que é o que se espera de um banco reproduzido pelas migrations.

⚠️ **O que continua verdade** é a origem do *schema* — ele veio do dashboard, e é daí que vêm os `CASCADE` por omissão (ver `CLAUDE.md` §2). E segue valendo, por outro motivo, que **"funciona em produção" não prova que a migration está correta**: a suíte mocka o Supabase e não exercita RLS, GRANT, constraint nem trigger. Quem prova isso é o `db reset` do zero mais bateria SQL.

## O que nunca é versionado

As regras estão no [`.gitignore`](../.gitignore); o motivo está aqui, porque o custo de errar é alto:

- **Segredos.** Qualquer `.env*` (exceto os templates `.env.example`). As chaves do Supabase de produção vivem nesses arquivos.
- **Dados reais.** `supabase/seed.local.sql` e qualquer `seed_*.sql`, `*.dump`, `*.sql.gz` carregam o dump de produção — CPF, PIS, conta bancária, chave PIX de colaboradores reais e hashes de senha. **Um vazamento desses é incidente de dados pessoais, não um deslize de repositório.** O banco local, por conter esses dados, merece o mesmo cuidado que produção.
- **Estado local.** `node_modules`, `dist`, `supabase/.temp`, `supabase/.branches`, `.claude/settings.local.json`.

Antes de um commit grande, vale um `git status --short` de conferência — e desconfie de qualquer arquivo que você não reconheça.

## Documentação anda junto com o código

Mudança que toca um domínio atualiza o `estrutura/*.md` correspondente **no mesmo commit** — não em um commit `docs:` posterior, que na prática nunca vem. A documentação em [`estrutura/`](./estrutura/) é a fonte canônica da arquitetura; se ela mente, ela vira dívida.

Trabalho concluído sai do [`backlog.md`](./backlog.md) (que é uma lista *futura*; o histórico do que foi feito vive no git e nos docs de estrutura).
