# Cargos — o cargo do candidato como entidade

> **Doc de feature do módulo Candidatos** — o cargo **do candidato**: por que ele virou referência, o que a importação faz com ele e como a listagem o exibe. 🔵 **O catálogo em si (tabelas, permissões, hooks, a tela de gestão) é o módulo Cargos desde 2026-12-17:** [`../cargos/00-modulo.md`](../cargos/00-modulo.md). Contrato do módulo: [`00-modulo.md`](./00-modulo.md). Roadmap da implementação, **arquivado** porque o tema fechou: [`../../../analises/concluidos/roadmap-cargos.yaml`](../../../analises/concluidos/roadmap-cargos.yaml) — histórico do raciocínio, **não é plano**.

## O que vale hoje

🔴 **Cargo com INSCRITO em algum edital é IMUTÁVEL** — não se altera nem se exclui (migration `20260801103940`, SQLSTATE `CG001`). **Apelido NÃO tranca**: cargo com textos memorizados e nenhum inscrito é renomeável e excluível.

⭐ **`candidatos.cargo_id` entra por REFERÊNCIA, não por texto** — e é isso que impede a lista de duplicar: renomear é um `UPDATE` numa linha de `cargos`, onde antes a mesma correção criava **481 registros**. A lista e a ficha leem `cargos.nome`, então o nome corrigido aparece na tela.

> ⚠️ **`cargo_id` NÃO é mais identidade desde 2026-08-01.** Esta linha dizia *"é identidade — a chave natural é `(edital_id, cpf, cargo_id, n_inscricao)`"*. A chave passou a ser `(edital_id, n_inscricao)` (migration `20260801193530`): o cargo virou **atributo**. O ganho da referência continua inteiro — ele nunca dependeu de o cargo estar na chave, e sim de o **texto** não estar.

**A janela para corrigir um nome vai até a primeira importação que o use** — na prática, o passo 3 do assistente. Enquanto o cargo não tiver inscrito, renomear é livre e inofensivo.

> ⚠️ **Entre 31/07 e 01/08 vigorou uma regra mais larga** (`20260731100000`): qualquer menção trancava, inclusive apelido. Como o assistente grava os apelidos no **fim do passo 3**, o cargo ficava imutável **antes de existir um único inscrito** — a janela fechava dentro do passo que deveria abri-la. Foi estreitada por decisão do usuário. **Qualquer frase deste doc que diga "menção é menção" é dessa janela e não vale mais.**

> 📁 As **6 etapas**, seus estados e o raciocínio de cada uma estão em [`roadmap-cargos.yaml`](../../../analises/concluidos/roadmap-cargos.yaml) (`etapas:`), arquivado. Este doc descreve o que os cargos **são**; o roadmap, como chegaram aqui. ⚠️ A "etapa 7" de lá foi **parcialmente executada** — o CRUD existe, hoje no módulo Cargos ([`../cargos/00-modulo.md`](../cargos/00-modulo.md), "A página de gestão").

## O problema

O cargo chega da origem com o texto quebrado. **Medido no arquivo real (7.416 linhas): 9 cargos distintos, 7 deles sujos.**

```
 3.756  DOCENTE II
   730  DOCENTE I ¿ EDUCAÇÃO FÍSICA     ← o ¿ é um travessão (em dash)
   650  DOCENTE I ¿ MATEMÁTICA             escrito em cp1252 e lido como latin-1
   639  DOCENTE I ¿ LÍNGUA PORTUGUESA
   481  DOCENTE I ¿ HISTÓRIA
   386  DOCENTE I ¿ CIÊNCIAS
   331  DOCENTE I ¿ GEOGRAFIA
   248  DOCENTE I ¿ LÍNGUA INGLESA
   195  ARTE                            ← foge do padrão dos outros sete
```

Enquanto o **texto** do cargo compunha a identidade do candidato, corrigir esse texto e reimportar **criava um segundo registro** em vez de atualizar o antigo — 481 registros novos, no caso de `DOCENTE I ¿ HISTÓRIA`. É o problema que abriu a revisão da chave natural, e que somar o CPF a ela **não** resolveu. (Resolveu trocar o texto pela referência em 28/07; desde 01/08 o cargo saiu de vez da chave.)

### Por que a limpeza não pode ser automática

Três medições, e cada uma fecha uma saída fácil:

1. **Normalizar por caixa e espaço deixa 9 distintos — não colapsa nenhum.** Não existe normalização que resolva; a sujeira está no meio da palavra, não nas bordas.
2. **Trocar `¿` por `—` acertaria nestes 7 casos, mas é um palpite** sobre o que a origem quis dizer. Nada garante que o próximo arquivo quebre o mesmo caractere do mesmo jeito.
3. **`ARTE` prova a necessidade de julgamento humano.** É `DOCENTE I — ARTE` escrito de outro jeito? É um cargo diferente? Nenhuma regra sabe; o usuário sabe.

⚠️ **É a mesma classe de armadilha do `TIPOPROVA`** (ver [`00-modulo.md`](./00-modulo.md)): palpite que erra em silêncio é pior que palpite nenhum. Por isso a sanitização é um passo **manual** do assistente, e não um algoritmo.

## O catálogo — mudou para o módulo Cargos

🔵 **Desde 2026-12-17 as seções "Modelo de dados", "`cargos` NÃO é `funcoes_colaboradores`", "Permissões", "Verificação", "Os hooks" e "A página de gestão" vivem em [`../cargos/00-modulo.md`](../cargos/00-modulo.md)** — o catálogo virou módulo próprio, com card no hub e rota `/cargos` (era `/candidatos/cargos`). O texto foi movido, não reescrito. Aqui fica só o que é do **candidato**: a lib da importação, o passo "Cargos" do assistente e a exibição na listagem.

## A lib — `src/lib/candidatos-import.ts`

Três funções puras, sem React e sem Supabase, com bateria própria em `candidatos-import.test.ts` (**83 testes no arquivo**, 22 deles de cargos). É o que separa este fluxo do `CadastroLote`, onde a mesma classe de lógica vive dentro de um componente de 1.100 linhas e não tem como ser exercitada.

### `cargosDaPlanilha(linhas: LinhaConvertida[]): ResumoCargo[]`

Agrupa os cargos distintos, devolvendo `{ textoOrigem, textoChave, linhas, exemplos }` **ordenado por contagem decrescente** — o usuário resolve o que pesa antes, e se parar no meio já cobriu a maior parte do arquivo.

**Opera sobre as linhas já convertidas, não sobre a planilha crua**, e isso dá dois invariantes que os testes checam: linha descartada por erro não conta para cargo nenhum, e **a soma das contagens bate com o total de linhas importáveis**. Contar sobre o arquivo cru mostraria ao usuário um número que a importação não vai entregar.

- `textoChave` é `lower(btrim(...))` — a **mesma** normalização de `cargo_apelidos.texto_chave`. Se as duas divergirem, o pré-preenchimento da importação seguinte erra o alvo.
- `textoOrigem` é o texto da **primeira ocorrência**, não o normalizado: o usuário precisa reconhecer o que está na planilha dele, e `docente ii` minúsculo não é o que ele vê no Excel.
- `exemplos` traz até 3 nomes de inscritos, sem repetir. Existe por causa do `ARTE`: o rótulo sozinho não diz se é o mesmo cargo escrito diferente, e ver três inscritos é a informação barata que ajuda a decidir.

⚠️ **Cargo vazio NÃO vira grupo.** Campo não pareado → lista vazia, em vez de um grupo `(em branco)` com milhares de linhas. A diferença importa: aquele grupo convidaria o usuário a apontar um cargo para linhas que ele não viu — decisão em massa às cegas. Célula vazia é problema da **linha** (decisão D9, subetapa 4c), não um cargo a resolver.

### `pareceSujo(texto): boolean`

Detecta `¿` (em dash de cp1252 lido como latin-1) e `�` (U+FFFD), para a tela **destacar**.

⚠️ **Ela sinaliza e devolve a decisão a quem pode tomá-la — nunca corrige.** Um teste guarda isso explicitamente: se alguém a transformar num sanitizador, a assinatura muda e o teste cai. E **acento legítimo não é sujeira** — `CIÊNCIAS` e `EDUCAÇÃO FÍSICA` são limpos. Marcar todos os acentuados faria o usuário parar de olhar para o aviso, que é o modo de uma marca visual morrer.

### `aplicarResolucoes(candidatos, resolucoes): CandidatoResolvido[]`

Carimba o `cargo_id` decidido, casando pelo `textoChave`. Resolução faltante **marca a linha com `cargo_id: null`** — não lança (perderia o lote inteiro) e não silencia (gravaria milhares de linhas com a chave incompleta). Quem decide o que fazer com a marca é a tela, e por D4 ela **bloqueia** a importação.

⭐ **`CandidatoResolvido` é um tipo separado, não um campo opcional em `CandidatoImportado`.** A separação faz o TypeScript recusar um lote não-resolvido onde se espera um resolvido — higidez por assinatura, em vez de disciplina de quem escreve a chamada. **Verificado**: `resolvido → importado` compila, `importado → resolvido` dá `TS2322`.

### ⚠️ A ordem do pipeline é contrato — e desde a etapa 5 quem a garante é o TYPE CHECKER

```
converterLinha → resolverLinhas → deduplicar → blocos de 1.000
```

Até a etapa 4 a página deduplicava **antes** de resolver, e isso estava **correto** enquanto a chave natural era o texto. Com `cargo_id` na chave virou defeito: dois textos sujos apontando para o mesmo cargo são a **mesma** chave no banco, e um dedup sobre o texto os deixaria passar como distintos.

> 🔵 **Desde 2026-08-01 a ordem já não é o que protege isso** — o cargo saiu da chave, então deduplicar antes ou depois de resolver dá o mesmo resultado. O dedup continua rodando depois por outro motivo: o que sai dele é o que vai ser gravado, e a gravação precisa do `cargo_id`. Quem impede a inversão continua sendo o **tipo** (`LinhaResolvida` só sai de `resolverLinhas`).
>
> ⚠️ A recusa citada aqui (*"o Postgres recusaria o bloco de 1.000 com cannot affect row a second time"*) descreve o **upsert**, que não existe desde a troca total de 30/07. Hoje os blocos de 1.000 vão para `candidatos_importacao`, que não tem índice único, e a recusa vem depois — no `INSERT` da RPC, derrubando a troca inteira.

⭐ **A ordem não depende mais de disciplina.** `deduplicar()` só aceita `LinhaResolvida[]`, que só sai de `resolverLinhas()`. **Verificado em 28/07, não presumido:** trocar a chamada de volta para `deduplicar(convertidas)` dá `TS2345` — é erro de compilação, não defeito silencioso.

⚠️ **Duas consequências que a mudança de ordem trouxe para a tela:**

- **O passo 2 não pode mais anunciar o número final.** Sem cargo resolvido todos os `cargo_id` são `null`, e as inscrições da mesma pessoa em cargos diferentes colapsariam — o passo 2 prometeria 396 inscritos a menos do que vai importar. Por isso ele mostra **"N linha(s) lida(s)"** (`linhasValidas`, um fato do arquivo) e o número de verdade só é afirmado no passo 3, já resolvido.
- **`repetidas` mudou de significado.** Agora inclui duas *grafias* do mesmo cargo unificadas pela associação, e não só repetição literal na planilha. O aviso vive no passo 3 e **diz isso explicitamente** — sem a frase, a pessoa procura na planilha uma repetição que não está escrita lá.

## O passo "Cargos" — `CandidatosImportar.tsx`

O assistente passou de **4 para 5 passos**: Arquivo → Pareamento → **Cargos** → Importação → Relatório.

⚠️ A renumeração toca **três** lugares — a trilha, os blocos `{passo === n}` e as transições. Errar um deixa um passo inalcançável sem erro nenhum na tela; há teste cobrindo os cinco.

### A tela

Uma tabela de uma linha por cargo distinto (**9 no arquivo real**, então sem paginação nem busca):

| Texto na planilha | Linhas | Exemplos | Cargo do sistema |
|---|---|---|---|
| DOCENTE II | 3.756 | AGATHA, SARAH, … | `[Select]` |
| DOCENTE I <mark>¿</mark> HISTÓRIA | 481 | … | `[— selecione —]` ⚠ |

- **O caractere quebrado aparece destacado** (`TextoDoCargo` + `pareceSujo`). O `¿` some no meio de uma frase em caixa alta, e é justamente ele que explica por que a pergunta está sendo feita. Destacar é o oposto de corrigir.
- **Exemplos de inscritos** por cargo — é o que ajuda a decidir o caso `ARTE`.
- **"Criar novo…"** abre um input **já preenchido com o texto da planilha**, para o usuário editar. Campo em branco obrigaria a redigitar tudo; partir do texto sujo transforma a tarefa em "conserte o que está errado". Enter confirma, Esc cancela.
- **Pré-preenchimento, nesta ordem:** (1) apelido guardado → selo **"lembrado"**; (2) casamento exato por nome contra o catálogo; (3) nada casou → **vazio, nunca um palpite**. O selo importa: sem ele, discordar da sugestão exige confiar que ela veio de algum lugar sensato.
- **Aviso de unificação** quando duas grafias apontam para o mesmo cargo — é o efeito pretendido, mas precisa ser visto **antes** de importar, porque na etapa 5 essas inscrições passam a compartilhar a chave.
- **O botão desabilitado diz por quê** ("Resolva N cargo(s) para importar"), em vez de ficar cinza e mudo.
- **Voltar ao pareamento preserva as associações**; trocar o **arquivo** zera tudo.

### As regras que o passo Cargos impõe FORA dele

**D4 — o cargo virou obrigatório.** `CAMPOS_CANDIDATO` marca `cargo` como `obrigatorio: true`, então `mapeamentoCompleto()` passa a exigi-lo e o passo 2 não avança sem ele. ⚠️ **Obrigatório não é adivinhado:** `'tipoprova'` continua fora dos sinônimos, e o auto-pareamento continua deixando o cargo em branco de propósito.

> ⭐ **A proteção mudou de natureza, e isso reescreveu o teste mais importante do módulo.** Antes, cargo sem parear era um *alerta vermelho ignorável*, e ignorá-lo fazia 396 inscritos sumirem com a importação terminando em verde. Agora é *impedimento*: a perda deixou de ser improvável e passou a ser impossível. O teste ⭐⭐ mede o impedimento — mas continua exigindo que a tela **explique** e diga onde o cargo costuma estar. Barrar sem orientar só troca um problema por outro.

**D9 — célula de cargo vazia descarta a linha**, como inscrição e nome. 0 das 7.416 linhas reais caem aqui; a regra é preventiva.

⚠️ **Efeito colateral de D4 que valeu remoção de código:** com o cargo obrigatório, a prévia do passo 2 só aparece *depois* de ele estar pareado — então o antigo aviso "cargo não foi pareado" que morava **dentro** da prévia virou código morto. Ele subiu para o nível do passo 2. Pela mesma razão, o ramo "nenhum cargo lido" do passo 3 foi **removido**: desde D9, candidato sem cargo não existe, logo `cargosLidos` só é vazio quando `candidatos` também é — e o passo 2 já barra esse caso. Guarda que não pode disparar é armadilha, não segurança.

**O relatório** ganhou o resumo de cargos ("N cargos: X lembrados, Y definidos agora") e uma **aba `Cargos`** no xlsx com o de-para completo — o registro auditável de que texto virou que cargo naquela importação.

## A guarda do reapontamento — REMOVIDA

O trigger `candidatos_recusa_reapontar_cargo` (`RC001`) **não existe desde 2026-07-30** (migration `20260730140000`). A importação virou **troca total**: o `DELETE` roda antes do `INSERT`, então ele não tinha mais o que encontrar — e o gesto que ele barrava deixou de ser perigoso, porque reapontar cargo agora converge para uma linha só (caso 7.4 de `docs/bateria-cargos.sql`).

⚠️ **O acoplamento é o que precisa sobreviver: se a importação voltar ao upsert, este trigger tem de voltar JUNTO** — senão o defeito de 28/07 reaparece sem guarda nenhuma.

> 📁 O que ele era, por que não ficava em `cargo_apelidos` e o buraco que a condição estreita abria estão no [apêndice do histórico](../../../analises/concluidos/candidatos-chave-natural-e-a-coluna-0.md).

## A exibição — `Candidatos.tsx` e `useCandidatos.tsx`

O que a etapa fez, em uma frase: **quem responde "qual é o cargo deste inscrito" passou a ser o catálogo, e não a planilha.** Concluída em 2026-07-29.

| Onde | Antes | Agora |
|---|---|---|
| Coluna *Cargo* da lista | `candidatos.cargo` (texto cru, com `¿`) | `cargos.nome` (canônico); sem `cargo_id`, um `—` |
| Ficha | só o texto cru, rotulado "Cargo" | *Cargo* = canônico **+** *Cargo como veio na planilha*, e a segunda linha só aparece quando os dois textos diferem |
| Cabeçalho | busca por nome/inscrição/CPF | ganhou um **filtro por cargo**, recortado no servidor |

### ⭐ O join tem de ser à ESQUERDA — medido, não presumido

O `select` da listagem é `"*, cargos ( id, nome )"`, uma constante em `useCandidatos.tsx`. Uma requisição, sem N+1, e o `count: "exact"` continua sendo o do servidor.

⚠️ **Trocar por `cargos!inner` faz inscrito desaparecer da lista.** Medido pelo PostgREST em 2026-07-29 com 3 inscritos, um deles com `cargo_id` nulo: o embed padrão devolve **3 linhas** (a terceira com `"cargos": null`) e `Content-Range: 0-2/3`; com `!inner` devolve **2** e `0-1/2`. O count cai junto, então a tela mentiria *e* esconderia gente. `cargo_id` é NULLABLE no banco de propósito — o `!inner` parece uma otimização e é uma perda silenciosa.

### O filtro por cargo vai ao SERVIDOR

`.eq("cargo_id", …)` na consulta, `cargoId` na `queryKey`, catálogo vindo do `useCargos()`. Verificado pelo PostgREST: `cargo_id=eq.<id>` devolve 1 de 3 linhas e `Content-Range: 0-0/1` — **o count é o do recorte**, que é a razão de o filtro não poder ser feito no cliente. Filtrando as 50 linhas da página, o contador continuaria descrevendo o edital inteiro e a paginação passaria a mentir; é o mesmo modo de falha que o teste do `count` já guardava.

Cinco decisões da tela que não são óbvias:

- **O catálogo é GLOBAL (D1), então o filtro oferece cargo que talvez não exista no edital.** Aceito: são 9 cargos, e o vazio filtrado **nomeia o cargo** ("Nenhum inscrito deste edital está no cargo X"). São quatro vazios diferentes e cada um manda fazer outra coisa — daí `mensagemDoVazio()` ser função própria. ⚠️ Dizer "Nenhum inscrito neste edital" com filtro ligado faria o usuário concluir que a importação falhou e reimportar 7.416 linhas à toa.
- **Trocar de edital SOLTA o filtro de cargo.** Filtro herdado num edital onde aquele cargo não existe produz lista vazia que se parece com importação falhada.
- **O contador vira "X de Y" com filtro ligado.** Um número solto menor que o do card do edital se lê como inscrito perdido na importação.
- **O nome do cargo NÃO entrou na busca textual.** Filtrar coluna de tabela embutida tem sintaxe própria no PostgREST e não cabe no mesmo `.or()`; e o filtro exato já responde a pergunta. **Não improvisar isso no cliente** — quebraria o `count`.
- **O `isLoading` do `useCargos` é lido**, e o Select fica `disabled` enquanto o catálogo não chega: array vazio é indistinguível de "ainda não sei", e o filtro apareceria com uma opção só como se não existisse cargo nenhum. ⚠️ **Sem `placeholder` no `SelectValue`**, porque `value` nunca é vazio (o sentinela `"todos"` sempre vale) — o Radix nunca o exibiria. Era adorno morto, e adorno morto é primo da guarda que não pode disparar. Não há teste de página cobrindo esse instante (o mock resolve imediato); quem cobre a distinção é `useCargos.test.tsx`, no nível do hook.

### 🔴 "Limpar edital" apaga o edital INTEIRO — o contador não pode ser o filtrado

`excluirDoEdital` apaga por `edital_id` — o edital **inteiro**. Mas a confirmação (a que pede senha) anunciava `total`, que é o count da consulta **filtrada**. Com uma busca ligada ela prometia remover 12 inscritos e removia 7.416.

**Já era defeito com a busca**, desde o nascimento da tela; o filtro por cargo só o tornaria fácil de encontrar. Corrigido: o número vem de `totalDoEdital` (a RPC de contagem, que ignora filtros), e com filtro ligado o texto diz "inclusive os que os filtros atuais escondem". O mesmo vale para a **visibilidade** do botão, que passou a olhar o total do edital — antes, uma busca sem resultado escondia o "limpar edital" de um edital com milhares de linhas. Há regressão guardando os dois em `Candidatos.ui.test.tsx`.

> **A lição, que vale além desta tela:** ao acrescentar um filtro, procure toda ação da tela que age sobre o conjunto **inteiro**. Um contador filtrado ao lado de um botão não filtrado é uma promessa errada, e aqui a promessa errada estava justamente atrás da barreira de senha.
