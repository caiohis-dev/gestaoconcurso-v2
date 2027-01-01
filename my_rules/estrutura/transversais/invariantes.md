# Onde mora cada regra de negócio

> **Documento transversal.** Nasceu da auditoria de 2026-07-26, feita para atacar um padrão em vez de mais um item: **a maior parte dos defeitos achados nos últimos dias tinha a mesma forma — a regra existia só na camada que o usuário vê.**
>
> Leia isto **antes de implementar qualquer regra nova**, e antes de mexer numa existente. A última seção é uma lista de verificação curta; ela é o ponto do documento.

## O padrão, enunciado

Uma regra de negócio implementada só no cliente **não é uma regra, é uma sugestão**. Ela vale para quem passa pela tela e não vale para mais ninguém:

- o **PostgREST** aceita `DELETE`/`PATCH` direto de qualquer admin autenticado, sem passar pelo seu `if`;
- uma **Edge Function** com `service_role` roda **fora da RLS** — e este repo já teve duas fabricando dado que a UI jamais criaria;
- um **script** de manutenção, um `psql`, um seed;
- e a própria tela, quando o estado que ela usa para decidir **ainda não carregou** (o `false` enquanto carrega, que já apareceu três vezes aqui).

O sintoma característico é a **perda silenciosa**: não dá erro, some dado. Foi assim na cascata de funções, na meta órfã e na fabricação de alocação.

### Por que este repo produz esse padrão com frequência

Três razões estruturais, e conhecê-las ajuda a prever onde procurar:

1. **O schema veio do dashboard do Lovable**, onde `ON DELETE CASCADE` é o default confortável. As FKs nasceram **destrutivas por omissão**, não por decisão.
2. **Quase toda escrita é PostgREST direto** — poucos RPCs. Sem função no meio, não há lugar natural para pôr regra, e ela acaba no hook.
3. **A RLS responde "quem pode", não "o que é coerente".** Ela autoriza a operação; não impede que a operação deixe o banco num estado inválido.

## O que o banco JÁ garante (auditado em 2026-07-26)

> 🔵 **A v3 do módulo Editais acrescentou uma camada inteira em 2026-09-16/17** — 11 tabelas, 2 triggers com código nomeado, 1 RPC e ~60 CHECKs. Ela está numa tabela própria [mais abaixo](#-o-que-a-v3-do-módulo-editais-acrescentou-2026-0916-e-17), porque o volume afogaria esta. O que vale para as duas é o mesmo critério: só entra aqui o que o **banco** garante.

Não repita esforço: isto está coberto e não precisa de barreira no cliente para existir.

| Garantia | Onde |
|---|---|
| Formatos e faixas: CPF numérico, e-mail, telefone, conta/agência, capacidade, andar, nº de candidatos, ordem de horário | **28 CHECKs**, a maioria do tema de constraints de 25/07 |
| Valor de pagamento e meta **não negativos** | `chk_valor_pagamento_nao_negativo`, `chk_quantidade_meta_nao_negativa` |
| Unicidade: e-mail e chave PIX de colaborador, nome de edital, nome de função, meta por (unidade, função), valor por (prova, função), papel por usuário | índices únicos — vários **funcionais** (`lower(btrim(...))`), de propósito |
| Colaborador só numa unidade por prova | trigger `check_colaborador_prova_unique_trigger` |
| **E-mail autoinformado só entra em cadastro SEM e-mail e NÃO vinculado — e nunca num e-mail que já tem conta** (19/09) | RPC `registrar_email_do_proprio_cadastro`: guardas no `WHERE` do UPDATE + `SELECT … FOR UPDATE` + `EXISTS` em `auth.users`, tudo numa transação. `EXECUTE` só para `service_role`. 🧪 `docs/bateria-email-autoinformado.sql` (18 checagens). ⚠️ A porta **não prova identidade** — `analises/dividas-auth-colaborador.md` §5 |
| **Conta e cadastro de mesmo e-mail se vinculam — e o papel `colaborador` vai junto** (19/09) | função `vincular_colaborador_a_conta`, chamada por **dois** triggers: `on_auth_user_created` (nascimento) e `on_auth_user_signin` (login/confirmação). ⚠️ O `EXECUTE` é **revogado de `anon`/`authenticated`**: ela é `SECURITY DEFINER` e escreve `user_roles`. 🧪 `docs/bateria-vinculo-colaborador.sql` (10 casos) |
| Função do sistema não se exclui, não se renomeia, não vira editável | trigger `check_system_funcao_changes` |
| Função em uso não se exclui | **`ON DELETE RESTRICT`** nas 3 FKs (26/07) |
| **Fiscal de sala só de função MARCADA, numa sala só da prova, e da própria prova** (08/10) | trigger `check_fiscais_de_sala` (`AFTER … FOR EACH STATEMENT`), SQLSTATE `FS001`/`FS002`/`FS003`; só o posto que **mudou** é conferido. ⚠️ AFTER de propósito: BEFORE ROW recusaria a troca de fiscais num lote. 🧪 [`../../../docs/bateria-fiscal-de-sala.sql`](../../../docs/bateria-fiscal-de-sala.sql) — ver `modulos/aplicacao-provas/alocacao-e-funcoes.md` |
| 🔵 **CEP do colaborador novo ou ALTERADO tem 8 dígitos** (28/11) | trigger `check_colab_cep_oito_digitos`, SQLSTATE `CE001`, `BEFORE INSERT OR UPDATE OF colab_cep`; a coluna virou `text` (era `bigint`, que apagaria o zero à esquerda). ⚠️ **Trigger, não CHECK, de propósito:** os 25 CEPs tortos que existem (todos `27…`, digitação) ficam até o colaborador corrigir — uma CHECK quebraria o `db reset` (vale mesmo com `replica`) e, `NOT VALID`, travaria todo UPDATE dessas linhas, inclusive o carimbo do login. Só o CEP **que muda** é conferido. Espelho fiel na tela: `src/lib/cep.ts`. 🧪 [`../../../docs/bateria-cep-colaborador.sql`](../../../docs/bateria-cep-colaborador.sql) (27 checagens, 10 de controle positivo) |
| Valor não se remove com meta > 0 pendente | trigger `check_valor_sem_meta` (26/07) |
| Revogação de coordenador é atômica | RPC `revogar_coordenador` |
| 🔴 **Prova ou unidade FINALIZADA congela as salas distribuídas** | trigger `check_sala_de_prova_finalizada` (03/08), SQLSTATE `PF001`, em INSERT/UPDATE/DELETE. Congela nos **dois** níveis (`provas.prova_finalizada` e `prova_unidades.unidade_finalizada`) — e o segundo o **coordenador** aciona. ⚠️ Sem exceção por role: quem sustenta o `db reset` é o `SET session_replication_role = replica` do próprio dump. ⚠️ Desvincular unidade de prova finalizada passa a ser recusado (a RPC apaga estas salas). Bateria: [`../../../docs/bateria-salas-renumeracao.sql`](../../../docs/bateria-salas-renumeracao.sql) §4 |
| 🔴 **Prova FINALIZADA congela o valor das funções** (27/11) | trigger `check_valor_de_prova_finalizada`, SQLSTATE `PF001`, em INSERT/UPDATE/DELETE de `valores_funcao_prova` (UPDATE dos dois lados). **Só o nível da prova** — o valor é por (prova, função). Existe porque o valor é lido **AO VIVO** pela Exportação DAF (entrada do Financeiro) e pelo recibo: `colaboradores_prova.valor_pagamento` nunca foi preenchido (977/977 NULL), e a doc afirmava o contrário. ⚠️ Precede a `check_valor_sem_meta` no DELETE (ordem alfabética). Bateria: [`../../../docs/bateria-valores-prova-finalizada.sql`](../../../docs/bateria-valores-prova-finalizada.sql) · ver [`../modulos/aplicacao-provas/alocacao-e-funcoes.md`](../modulos/aplicacao-provas/alocacao-e-funcoes.md) |
| Número de sala único por (prova, unidade) — **inclusive ao renumerar** | índice `salas_prova_distribuidas_prova_unidade_numero_key` (26/07) + RPC `salvar_salas_distribuidas` (03/08), que grava o lote em transação e renumera em **dois passos**. ⚠️ **Deixar a chave `DEFERRABLE` quebra o `db reset`** — o dump usa `ON CONFLICT DO NOTHING` sem alvo e o Postgres recusa árbitro deferrable (`55000`). Bateria: [`../../../docs/bateria-salas-renumeracao.sql`](../../../docs/bateria-salas-renumeracao.sql) · ver [`../modulos/aplicacao-provas/provas-e-unidades.md`](../modulos/aplicacao-provas/provas-e-unidades.md) |
| Hierarquia de papéis (`superadmin ⇒ admin`) | dentro do `has_role` |
| Inscrição de candidato única por (**edital**, **nº de inscrição**) | `candidatos_edital_inscricao_key` (01/08, migration `20260801193530`) — ver [`../modulos/candidatos/00-modulo.md`](../modulos/candidatos/00-modulo.md). ⚠️ Era `(edital, CPF, cargo_id, nº)` com `NULLS NOT DISTINCT` até 31/07; CPF e cargo **saíram da identidade**. Bateria: [`../../../docs/bateria-chave-natural-candidatos.sql`](../../../docs/bateria-chave-natural-candidatos.sql) |
| 🔴 **O edital de uma prova é IMUTÁVEL depois de definido** | trigger `check_prova_edital_imutavel` (02/08), SQLSTATE `PE001`. ⚠️ A condição é *"`edital_id` **já tinha valor** e mudou"*, **não** *"mudou"*: o backfill do `seed.pos.sql` faz `NULL → valor` **depois** das migrations, e travá-lo quebraria todo `db reset`. `valor → NULL` também é recusado. Bateria: [`../../../docs/bateria-prova-edital-imutavel.sql`](../../../docs/bateria-prova-edital-imutavel.sql) · ver [`../modulos/aplicacao-provas/provas-e-unidades.md`](../modulos/aplicacao-provas/provas-e-unidades.md) |
| 🔴 **Cargo com INSCRITO em algum edital não se RENOMEIA nem se exclui** | trigger `check_cargo_nao_alteravel_com_inscritos` (01/08), SQLSTATE `CG001` + `candidatos_cargo_id_fkey` RESTRICT. ⚠️ **Desde 2026-09-16 (`20260916184254`) o trigger só olha o NOME**; as outras colunas (escolaridade, conselho, descrição, código, grupo, carga horária, `ativo`) se alteram em cargo com inscrito. Até 2026-12-22 esta linha dizia "IMUTÁVEL (não altera nem exclui)". ⚠️ **Entre 31/07 e 01/08 a regra era mais larga** (migration `20260731100000`: qualquer menção trancava) e travava o cargo já no **passo 3 do assistente**, que grava o apelido antes de qualquer inscrito existir — apelido **não** tranca mais. A janela para limpar um nome vai até a primeira importação que o use. Ver [`../modulos/cargos/00-modulo.md`](../modulos/cargos/00-modulo.md) |
| ~~Reapontar para outro cargo uma linha JÁ importada é recusado~~ | ❌ **REMOVIDO em 2026-07-30** (migration `20260730140000`). O trigger `candidatos_recusa_reapontar_cargo` / `RC001` existia porque o UPSERT casava linha pela chave; com a **troca total** o DELETE roda antes do INSERT e ele não tinha mais o que encontrar — guarda que não pode disparar. ⚠️ Reapontar cargo deixou de ser perigoso: a linha antiga é apagada pela própria troca |
| Nome de cargo único (caixa/espaço normalizados); um texto de planilha aponta para um cargo só | `cargos_nome_chave_key`, `cargo_apelidos_texto_chave_key` + 2 CHECKs de não-branco (27/07) |
| 🔵 **Quem é retirado da alocação automática não entra no plano** (05/08): a marcação é por `(prova, candidato)` — o Edital 001 tem DUAS provas, e uma coluna em `candidatos` afetaria as duas em silêncio. Prova finalizada congela a marcação (`PF001`); marcar quem já está em sala À MÃO é recusado (`AL011`), e colocar à mão **apaga** a marcação — as duas dizem "o plano não mexe nesta pessoa", e manter as duas seria estado redundante | migrations `20260805205719` e `20260806011211` — tabela `candidatos_fora_do_automatico`, triggers `check_candidato_fora_do_automatico` e `alocacao_manual_limpa_marcacao`. ⚠️ FK de candidato em **CASCADE** (exceção ao padrão RESTRICT): a marcação é anotação sem valor próprio, mas o preço é perda silenciosa na reimportação — mitigada por AVISO, não por barreira. Bateria: [`../../../docs/bateria-alocacao-candidatos.sql`](../../../docs/bateria-alocacao-candidatos.sql) casos 16a–16i |
| 🔵 **A alocação de candidato em sala é coerente e finita** (04/08): um candidato tem UMA sala por prova; a sala pertence à prova; o candidato é do edital da prova; sala não passa da capacidade; capacidade não desce abaixo da ocupação; prova/unidade finalizada congela | migration `20260804225156` — `candidatos_alocacao_prova_candidato_key`, FK composta `candidatos_alocacao_sala_prova_fkey`, trigger `check_candidato_alocacao` (PF001/AL005/AL006), trigger `check_sala_reducao_capacidade` (AL007). ⚠️ **A RPC de distribuição mudou em 05/08**: `distribuir_candidatos_da_prova` foi DROPADA e substituída por `aplicar_plano_de_alocacao(prova, plano jsonb)` — o admin passou a escolher a unidade de cada bloco, arrastando (`AL008`/`AL009`/`AL010` novos). Bateria: [`../../../docs/bateria-alocacao-candidatos.sql`](../../../docs/bateria-alocacao-candidatos.sql) · ver [`../modulos/alocacao-candidatos/00-modulo.md`](../modulos/alocacao-candidatos/00-modulo.md) |
| 🔵 **Candidato ALOCADO não se apaga** (04/08): a troca total, excluir um e "limpar edital" são recusados enquanto houver alocação — decisão do usuário: reimportar vira ação em dois passos | FK `candidatos_alocacao_candidato_id_fkey` **RESTRICT**. ⚠️ É o RESTRICT indireto clássico: os tradutores das telas pai (`mensagemErroImportacao` e `mensagemErroDesvinculoUnidade`) ganharam o ramo no mesmo passe |
| Cargo com **inscrito** não se exclui; cargo só com apelido, sim | `candidatos.cargo_id` **RESTRICT** e `cargo_apelidos.cargo_id` **CASCADE** (conferido no banco em 01/08) — opostas de propósito: *"apelido é atalho de digitação, candidato é gente"*. ⚠️ **As duas foram RESTRICT entre 31/07 e 01/08.** O CASCADE é **perda silenciosa** — some a memória de "texto sujo → cargo" —, e quem a torna visível é o aviso no diálogo de `Cargos.tsx`, com teste próprio. Ver [`../modulos/cargos/00-modulo.md`](../modulos/cargos/00-modulo.md) |

## ✅ As três lacunas da auditoria foram fechadas no mesmo dia

Ficam aqui em resumo porque a **forma** de cada conserto é reutilizável; o detalhe está no [`../../backlog.md`](../../backlog.md).

| Lacuna | Conserto | Forma |
|---|---|---|
| Excluir colaborador apagava alocação e ocorrências em cascata — e a **própria UI** permitia, porque checava alocação e não ocorrência | `RESTRICT` nas 3 FKs de participação (`20260726210000`) | FK, quando a dependência é direta |
| Numeração de sala calculada no cliente, sem unicidade | índice único em `(unidade, numero)` e `(prova, unidade, numero)` (`20260726220000`) | UNIQUE **não conserta a corrida — torna-a visível** |
| Vincular/desvincular unidade eram 3 passos soltos | RPCs `vincular_unidade_a_prova` / `desvincular_unidade_da_prova` (`20260726230000`) | RPC, quando são vários passos |

Três lições que valem além dos itens:

1. **A regra do cliente costuma proteger menos do que aparenta.** O pré-check de colaborador cobria alocação e ignorava ocorrência — 18 das 19 ocorrências do banco estavam a um clique de sumir *pela tela*, não por um caminho exótico. Ao auditar uma regra client-side, pergunte **o que ela NÃO cobre**, não só se ela existe.
2. **Pré-check é para ser removido, não estendido.** "Leio e então decido" é uma corrida — o vínculo pode nascer entre o `SELECT` e o `DELETE`. Com a barreira no banco, o pré-check vira código a mais que dá a impressão de garantia.
3. **Ao virar RPC, tire do cliente o que ele não precisa saber.** `desvincular_unidade_da_prova` deriva o `prova_id` da própria linha em vez de recebê-lo: um parâmetro a mais é uma chance de o cliente mandar um valor incoerente e apagar dado de outra prova.

## 🔁 Segunda rodada da auditoria (mesmo dia) — o que a primeira deixou passar

A primeira varredura olhou as FKs **das tabelas que já estavam sob investigação**. A correta é varrer o schema inteiro de uma vez (a segunda consulta em "Como auditar isto de novo"). Refeita assim, apareceram **22 FKs destrutivas**, e três lacunas que a primeira não viu:

| Achado | Decisão (usuário, 26/07) | Como ficou |
|---|---|---|
| **Excluir prova** cascateava para 7 tabelas — 531 alocações, as 19 ocorrências, 17 valores, 172 metas, 42 salas, 10 coordenadores | **Não pode. Nem com senha.** | policy de DELETE removida **+ trigger** `check_prova_nao_excluivel`; sumiu do hook, da página e do card |
| **Excluir unidade do catálogo** cascateava para alocações, metas e ocorrências (as 11 estão em uso; a "ICT" levaria 110 alocações e 10 ocorrências) | **Só se não tiver nenhum uso** | `RESTRICT` em `prova_unidades` e `salas_prova_distribuidas` |
| **Desalocar colaborador**: a guarda de acesso de coordenador é client-side, e a FK é CASCADE | **Bloquear no banco também** | `RESTRICT` em `coordenadores_prova.colaborador_prova_id` (`20260726250000`) |

**Por que o trigger além da policy, no caso da prova:** remover a policy faz a RLS negar por padrão, o que cobre PostgREST e cliente. Não cobre `service_role`, que é como rodam as Edge Functions e passa **por cima** da RLS. Verificado: o `DELETE` como superusuário é recusado pelo trigger.

**O que continua CASCADE de propósito:** `sala_prova → unidades_prova`. As salas cadastradas são parte da unidade, não uso dela; sem isso, nenhuma unidade com sala poderia sair do catálogo. Controle positivo confirmou: unidade nova com uma sala é excluível.

### ⚠️ Dois testes afirmavam cenários impossíveis

Ao trocar as FKs, dois testes existentes caíram e a leitura deles foi instrutiva:

- `useProvas`: *"avisa quando a exclusão esbarra em vínculo"*, com o comentário "caso real: prova com unidades/alocações vinculadas". Aquele `23503` **nunca podia acontecer** — as FKs eram CASCADE, o vínculo não barrava nada.
- `useUnidadesProva`: *"a FK das salas/provas é quem barra"*. Mesma premissa falsa.

Os dois passavam porque **o mock devolvia o erro que o próprio teste mandou devolver**. É um modo de falha específico de suíte com mock: o teste prova o *tratamento* de um erro, não que o erro seja alcançável. Quando o comentário de um teste afirma um comportamento do banco, esse comportamento precisa ser conferido no banco — e é a mesma disciplina do controle positivo, vista do outro lado.

### ⚠️ Um RESTRICT pode criar obstáculo INDIRETO — o caso da desalocação

Ao bloquear a desalocação de quem tem acesso de coordenador, apareceu um efeito que vale como regra geral: **`colaboradores_prova` cascateia de `prova_unidades`**, então o novo RESTRICT também faz **desvincular uma unidade** falhar quando há coordenador alocado nela.

É o comportamento certo — desvincular não deve revogar coordenação em silêncio —, mas o erro chega numa tela em que a pessoa **não estava mexendo com coordenação**, falando de uma tabela que ela não citou. Por isso `useProvaUnidades` ganhou tradutor próprio (`mensagemErroDesvinculoUnidade`), separado do de desalocação.

**A regra que fica:** ao pôr `RESTRICT` numa FK, verifique **quem cascateia para a tabela pai**. Cada cascata que chega ali passa a poder falhar por causa do seu RESTRICT, numa operação que parece não ter relação. Sem tradução nessas telas, o usuário leva um erro incompreensível.

**Corolário, aprendido em 2026-07-27 com o módulo Candidatos:** quando uma tabela passa a ter **mais de um** dependente com `RESTRICT`, a mensagem traduzida **precisa saber qual deles barrou**. `editais` tinha só `provas`, e o tradutor de `useEditais` dizia sempre *"Há provas vinculadas"*. Com `candidatos.edital_id` (o segundo, e o que mais barra — um edital tem milhares de inscritos e poucas provas), aquela frase mandaria o usuário procurar prova onde o problema é inscrito. O conserto é barato e a omissão é fácil: ramificar pelo **nome da constraint** que vem na mensagem do Postgres (`candidatos_edital_id_fkey`). **Ao criar FK nova com RESTRICT, procure o tradutor de erro da tabela pai no mesmo passe.**

### O que segue morando só no cliente, e é aceito

- **`salas_prova_distribuidas.sala_fiscal_1/2` continua `SET NULL`** — e agora por decisão fechada (26/07), com **aviso na confirmação** em vez de bloqueio. Ver abaixo.
- **A numeração sequencial de salas** continua sendo calculada no cliente. Movê-la para o banco (uma sequence por unidade+andar) foi considerado desproporcional; o UNIQUE já converte o pior caso em erro visível.

  > 🔵 **Meio-termo em 2026-08-03:** *qual* número a próxima sala recebe segue sendo conta do cliente (`numerosDoLote`, em `lib/salas.ts`), mas a **coerência** do número virou barreira de banco — `chk_sala_numero_casa_com_andar` exige `sala_numero = sala_andar × 100 + (1..99)` em `sala_prova`. Foi o suficiente para fechar o caso que a UNIQUE não pegava: a edição trocando **só** o andar, ou **só** o número, deixando os dois divergentes sem erro nenhum. ⚠️ A CHECK **não** vai para `salas_prova_distribuidas`: a RPC de renumeração escreve um valor transitório fora da faixa, e nenhum transitório satisfaria a regra.
- **`email_atualizacao_log` continua CASCADE** ao excluir colaborador — exceção consciente, documentada na migration `20260726210000`: é log de entrega, não histórico de participação, e bloquear ali criaria beco sem saída.

### ✅ Nem toda regra vira barreira — às vezes o defeito é o silêncio, não a ação

Remover um colaborador da unidade esvazia o campo de fiscal da sala em que ele estava (`SET NULL`). Isso está **certo**: quem saiu da unidade não pode ser fiscal nela. O problema era outro — acontecia **em silêncio e em outra tela**, porque a atribuição de fiscal se faz em `/gerenciar-salas-distribuidas` e a remoção em `/gerenciar-colaboradores-prova`. Quem remove tipicamente não sabe que a pessoa era fiscal.

Bloquear resolveria o silêncio, mas obrigaria a passar por duas telas numa operação que costuma ser urgente no dia da prova. A decisão do usuário foi **avisar**: a confirmação passa a dizer *"Fulana está como fiscal da sala 201. Removê-lo desta unidade vai retirá-lo dessa sala automaticamente."*

**A regra que fica:** antes de transformar um achado em barreira, separe **o que a ação faz** do **fato de ela ser invisível**. Quando a ação está correta e só falta transparência, a resposta é informar no ponto da decisão — barrar aí só adiciona atrito sem corrigir nada.

Dois detalhes de implementação que precisam sobreviver:

1. **O botão de confirmar fica desabilitado enquanto a consulta das salas carrega.** Sem isso, a lista chega vazia, o aviso não aparece e a pessoa confirma antes de saber — é a armadilha do **"vazio enquanto carrega"**, que já apareceu três vezes neste repo.
2. **O aviso trata plural.** O banco não impede a mesma pessoa de ser fiscal de duas salas; só a UI de distribuição evita. Confiar nessa UI aqui repetiria exatamente o erro que o aviso existe para corrigir.

## 🔎 RLS: recorte de leitura também é regra — e estava só na UI

Auditoria de 2026-07-26, disparada por uma pergunta: *o coordenador vê só as metas da unidade que coordena?* Na tela, sim. No banco, não.

Quatro tabelas operacionais tinham `SELECT ... USING (true)` — **qualquer autenticado lia tudo**:

| Tabela | Situação |
|---|---|
| `meta_colaboradores_unidade` | ✅ `20260726260000` — recorte por **unidade** |
| `valores_funcao_prova` | ✅ `20260726270000` — recorte por **prova** |
| `colaboradores_prova` | ✅ `20260726270000` — recorte por **prova** |
| `salas_prova_distribuidas` | ✅ `20260726270000` — recorte por **prova** |

Em todas: admin (e superadmin, pela hierarquia dentro do `has_role`) vê tudo; coordenador vê o seu escopo; **qualquer outro autenticado não vê nada**. Medido depois de aplicar: admin 24/554/58/186, coordenador 17/531/42/17, autenticado sem papel 0/0/0/0.

🔵 **As outras 38 que continuavam em `USING (true)` foram fechadas em 2027-01-01** (`20270101132229`), por papel e não por escopo: `tem_gestao()`. O coordenador segue vendo todas as provas e unidades nelas; o recorte por escopo é só das quatro acima. Ver [`auth-e-permissoes.md`](./auth-e-permissoes.md).

### Por que os níveis de recorte diferem — e por que isso NÃO é descuido

As metas são por **unidade**; as outras três, por **prova**. A razão é concreta: `OcorrenciasProva`, que o coordenador acessa, consulta `colaboradores_prova` filtrando pela **prova inteira**, para montar quem pode receber ocorrência e quem pode substituir. E a RLS de `ocorrencias_colaborador` já era por prova.

Recortar `colaboradores_prova` por unidade criaria um **desencontro**: o coordenador enxergaria a ocorrência de outra unidade e não a alocação por trás dela — a receita do "some o nome na tela". Já as metas não têm nenhum leitor cross-unidade, então lá o recorte mais apertado sai de graça.

**Regra que fica: o nível de recorte se deduz de quem lê, não da simetria.** Uniformizar por estética afrouxa uma tabela ou quebra uma tela.

⏭️ **Apertar as três para unidade é possível**, mas exige antes decidir se o coordenador deve registrar ocorrência de outra unidade da prova dele. É decisão de operação, não de schema.

### Custo: nenhum mensurável

`is_coordenador_prova` é `STABLE`, e o planejador transforma o `EXISTS` de `colaboradores_prova` num *hashed SubPlan* — avaliado uma vez, não por linha. `SELECT *` na tabela inteira como coordenador: **5 ms**, com 23 linhas removidas pelo filtro (as da outra prova).

`ocorrencias_colaborador` já estava correta, recortada por `is_coordenador_prova`.

**O ponto que generaliza:** a lista de verificação deste documento pergunta onde mora a regra de *escrita*. Recorte de **leitura** é regra do mesmo jeito, e some com a mesma facilidade — `GerenciarProva` filtra por `filteredProvaUnidades` e `Provas` passa `allowedProvaUnidadeIds`, mas os dois são conveniência. A pergunta a fazer é a mesma: *o que este usuário lê chamando o PostgREST direto?*

⚠️ **Dois níveis de recorte convivem, e a diferença é real:** metas por **unidade** (`get_coordenador_prova_unidade_ids`), ocorrências por **prova** (`is_coordenador_prova`). Quem for uniformizar precisa decidir o correto para cada tabela — copiar um para o outro afrouxa ou aperta demais.

⚠️ **`has_role(auth.uid(),'admin')` cobre o superadmin** — a hierarquia mora dentro da função (migration `20260725195530`). Nunca escrever `SELECT` literal em `user_roles` numa policy: é a falha que já bloqueou o superadmin três vezes aqui. Verificado nesta migration: superadmin lê as 186.

## 🔵 O que a v3 do módulo Editais acrescentou (2026-09/16 e 17)

Sete fatias em dois dias, e o padrão que elas seguem é sempre o mesmo: **o que cruza tabelas vira trigger, o que é formato vira CHECK, o que é soma fica no linter.** Detalhe e porquê em [`../modulos/editais/00-modulo.md`](../modulos/editais/00-modulo.md).

| Garantia | Onde | Bateria |
|---|---|---|
| 🎯 **O documento de conselho de classe só existe se algum CARGO do edital exigir aquele conselho** | trigger `check_documento_conselho`, **`IN001`**, em INSERT **e** UPDATE. ⚠️ `SECURITY INVOKER`: vale **para o admin também** | [`bateria-edital-investidura.sql`](../../../docs/bateria-edital-investidura.sql) CASOS 3, 3b, 8b |
| Reordenar artigos de um capítulo é atômico | RPC `reordenar_itens_do_capitulo`, **`EI001`** (id de outro capítulo) e **`EI002`** (lista incompleta, que deixaria buraco). `SECURITY INVOKER` — a autorização são as policies | [`bateria-edital-itens.sql`](../../../docs/bateria-edital-itens.sql) CASOS 8–12 |
| Importar o Anexo I de uma unidade é atômico — recusada a lista nova, a anterior fica | RPC `importar_abrangencia_da_unidade` (🔵 2026-12-16, E4), **`TA001`** (parâmetro que não é array) + trava por `(edital, unidade)`. `SECURITY INVOKER` — a autorização são as policies. 🔵 Até então eram DELETE + INSERT separados no hook, e o INSERT recusado deixava a unidade sem rua | [`bateria-edital-abrangencia-importar.sql`](../../../docs/bateria-edital-abrangencia-importar.sql) CASOS 4, 4b, 4c |
| Âncora de artigo única por edital | `edital_itens_ancora_key`, índice **PARCIAL** (`WHERE ancora IS NOT NULL`) — a maioria dos artigos não tem âncora, e um índice íntegro quebraria o uso normal | CASOS 2, 2c |
| Ementa e critério de desempate sem posição/nome duplicado | **dois** índices parciais em cada (`... WHERE cargo_id IS NULL` e `... IS NOT NULL`). 🔴 Em Postgres nulos são **DISTINTOS**: um índice comum deixaria passar justamente o caso que os três editais usam | [`bateria-edital-conteudo.sql`](../../../docs/bateria-edital-conteudo.sql) CASO 2 · [`bateria-edital-desempate.sql`](../../../docs/bateria-edital-desempate.sql) CASO 2 |
| "Vale para todos os cargos" ≠ "esqueci de escolher" | CHECK `(cargo_id IS NULL) = aplica_a_todos_os_cargos` em `documentos_investidura`, `conteudo_programatico` e `criterios_desempate`. Sem ela o linter não consegue acusar linha órfã | investidura CASOS 4/4b · conteúdo CASOS 3/3b · desempate CASO 7 |
| Pares que só fazem sentido juntos | CHECKs **bicondicionais**: `(tipo='quadro') = (quadro_fonte IS NOT NULL)` em `edital_itens`; `(criterio_tipo='PONTUACAO_DISCIPLINA') = (area_id IS NOT NULL)` em `criterios_desempate` (`chk_desempate_area`; 🔵 até 2026-12-18 era `disciplina_referencia`, `chk_desempate_disciplina`) | itens CASO 5 · desempate CASOS 4/4b |
| Critério de desempate de PCD não entra na lista geral (e vice-versa) | CHECK `chk_desempate_tipo_da_lista`. ⚠️ As duas listas saem em parágrafos diferentes do mesmo capítulo — a troca passaria despercebida | desempate CASOS 5, 5b |
| Domínios fechados | CHECKs de `IN (...)`: fonte de quadro, nível de título, tipo de canal, critério de isenção, tipo de artigo, lista de desempate. 🔵 **Conselho de classe saiu daqui em 2026-12-17:** virou o cadastro `conselhos_classe`, com FK RESTRICT de `cargos` (via a coluna gerada `conselho_classe_sigla`, que tira o sentinela `'NENHUM'`) e de `documentos_investidura` | todas as baterias; conselho em `bateria-conselhos-classe.sql` |
| Unicidade funcional (caixa e espaço normalizados) | `unidades_lotacao_nome_key`, `edital_areas_prova_nome_key` (🔵 `provas_disciplinas_cargo_nome_key` saiu com a tabela, e `conteudo_programatico_*_key` passou a ser por `area_id` na etapa 6). ⚠️ **NÃO normalizam acento** — mesmo limite de `cargos_nome_chave_key`, e aqui é identidade, não busca | territorialidade CASO 4a |
| Todas as FKs do módulo são **RESTRICT** | `editais` passou de 3 para **10** dependentes RESTRICT. ⚠️ Cada caso de FK da bateria usa um edital **criado na hora**: num edital existente quem barra é `provas_edital_id_fkey`, e o caso passaria verde sem exercitar nada | todas |

### 🔵 Cargos: atribuições e exclusão com senha (2026-12-17)

| Garantia | Onde | Bateria |
|---|---|---|
| Excluir cargo exige **senha recente** e é **o único caminho** | RPC `excluir_cargo` (`amr` do JWT ≤ 300 s, `CA012`) + policy de DELETE removida + `REVOKE DELETE` de `authenticated` | [`bateria-cargo-atribuicoes.sql`](../../../docs/bateria-cargo-atribuicoes.sql) CASOS 12–16 |
| Cargo **em edital** (4 tabelas) ou **com inscrito** não se exclui, e a recusa nomeia o obstáculo | RPC `excluir_cargo`, `CA013`/`CA014`; as 5 FKs RESTRICT ficam como rede | mesma, CASOS 17–18 |
| Atribuição: texto não vazio, uma por posição no cargo, acrescentar vai para o fim | `chk_cargo_atribuicao_texto`, `cargo_atribuicoes_cargo_ordem_key`, trigger `cargo_atribuicao_ordem_no_fim` (trava por cargo) | mesma, CASOS 1–5 |
| Reordenar atribuições é atômico e não aceita lista parcial nem alheia | RPC `reordenar_atribuicoes`, `CA001`/`CA002`/`42501` | mesma, CASOS 6–10 |
| Descrição sumária do cargo: nula ou com texto (nunca só espaços); cargo com inscrito pode ganhá-la | `chk_cargo_descricao_sumaria`; a CG001 só tranca o nome | mesma, CASOS 23–27 |

### 🔵 Cargos: código, grupo e carga horária (2026-12-22)

| Garantia | Onde | Bateria |
|---|---|---|
| Código e grupo: nulos ou com texto (nunca só espaços) | `chk_cargo_codigo`, `chk_cargo_grupo` | [`bateria-cargo-carga-horaria.sql`](../../../docs/bateria-cargo-carga-horaria.sql) CASOS 1–3 |
| 🔵 Código de cargo único (sem caixa e espaços nas pontas; o resto do texto conta; sem código, quantos forem). ⚠️ Até `20261222234756` esta tabela dizia "sem unicidade" | índice `cargos_codigo_sem_caixa_key` | mesma bateria, CASOS U1–U6 |
| Carga horária do cargo: **toda ou nada**, valor > 0, medida `MINUTOS`/`HORAS`/`HORAS_AULA`, período `SEMANA`/`MES` | `chk_cargo_carga_horaria_completa`, `_valor`, `_medida`, `_periodo` | mesma, CASOS 4–7c (cada recusa afirma a constraint) |
| O edital **herda** a carga na inclusão do cargo, como cópia **editável**; só se a linha chegar sem carga | trigger AFTER INSERT `edital_cargo_copia_a_carga_horaria` — ⚠️ AFTER e não BEFORE: no BEFORE o EXCLUDED do upsert do Quadro I traria a carga do cadastro por cima da digitada | mesma, CASOS 10–16 |
| A unidade do edital cabe nas 6 combinações | `chk_edital_cargo_carga_unidade` (3 valores → 6) | mesma, CASO 17 |

### 🔵 Editais: artigo que depende de resposta Sim/Não (2026-12-18, modelo 1.4)

`edital_itens.depende_da_regra` tem **só** a CHECK de formato `chk_edital_item_depende_da_regra`
(`^!?[a-z0-9_]+(,!?[a-z0-9_]+)*$`), como a `depende_do_capitulo` da E12. O catálogo de regras mora
no TS (`edital-regras.ts`), e quem aplica a regra é a **montagem do documento**. Não é barreira de
integridade: é decisão de texto, e regra desconhecida não tira artigo (o portão acusa). Bateria:
`docs/bateria-edital-regras.sql` (9 casos) + `bateria-edital-modelo.sql` CASO 2g (a cópia da marca).

### 🔴 Editais: o edital guarda a própria cópia do cargo (2026-12-18)

**Mudar um cargo fora do edital não muda o edital** (decisão do usuário). Até então o edital lia nome e escolaridade ao vivo do catálogo, e renomear um cargo alterava editais já publicados.

| Garantia | Onde | Bateria |
|---|---|---|
| Incluir cargo no edital **copia** nome, escolaridade e conselho do catálogo, ignorando o que o cliente mandar | trigger BEFORE INSERT `edital_cargo_copia_do_cargo` (SECURITY DEFINER) | [`bateria-edital-cargos-copia.sql`](../../../docs/bateria-edital-cargos-copia.sql) CASO 1 |
| Mudar o cargo no catálogo **não** muda o edital | as colunas de cópia em `edital_cargos`; ninguém do edital lê `cargos` (teste de estrutura `edital-nao-le-catalogo-de-cargos.test.ts`) | mesma, CASO 2 |
| A cópia **não se edita**, nem por upsert, e o cargo de uma linha não se troca | trigger BEFORE UPDATE `edital_cargo_recusa_mexer_na_copia`, `EC001`/`EC002` | mesma, CASOS 3–6, 9 |
| Atualizar a cópia só por "Puxar do cadastro", que preserva vagas, taxa e vencimento | RPC `puxar_cargo_do_cadastro`, `42501`/`P0002` | mesma, CASOS 7–8, 10–11 |
| Conselho citado só pela cópia do edital não se exclui do cadastro | coluna gerada `cargo_conselho_classe_sigla` + FK RESTRICT | mesma, CASO 12 |
| 🔵 Incluir cargo no edital **copia** a descrição e as atribuições, renumeradas, e depois **não há ligação** com o cadastro nos dois sentidos | BEFORE INSERT `edital_cargo_copia_do_cargo` (descrição) + AFTER INSERT `edital_cargo_copia_as_atribuicoes` (SECURITY DEFINER) | [`bateria-edital-cargo-atribuicoes.sql`](../../../docs/bateria-edital-cargo-atribuicoes.sql) CASOS 1–3, 5b, 15 |
| A cópia da descrição e das atribuições **se edita** no edital (fora da EC001), só por admin | `edital_cargos.descricao_sumaria` sem prefixo `cargo_`; RLS de `edital_cargo_atribuicoes`; RPCs `acrescentar_atribuicao_do_edital`/`reordenar_atribuicoes_do_edital` (`CA001`/`CA002`/`42501`) | mesma, CASOS 4–6, 9–13 |
| Salvar a vaga (upsert com conflito) e "Puxar do cadastro" **não** reescrevem a cópia editada | AFTER INSERT não dispara no conflito; a RPC só toca as 3 colunas travadas. ⚠️ A descrição no payload do upsert a SOBRESCREVERIA — quem garante é `useEditalCargos.salvar` (teste), não o banco | mesma, CASOS 7, 7b, 8 |
| Remover o cargo do edital leva a cópia junto | FK `edital_cargo_atribuicoes.edital_cargo_id` ON DELETE CASCADE (decisão F) | mesma, CASO 14 |
| 🔵 Artigo `gerado` tem fonte, e só ele; a fonte é de um domínio fechado; o modelo o leva ao edital | `chk_edital_item_gerado` (bicondicional) + `chk_edital_item_gerado_de`; `aplicar_edital_modelo` copia `gerado_de` | [`bateria-edital-modelo.sql`](../../../docs/bateria-edital-modelo.sql) CASOS 2h, 13–13e |

### 🔵 Editais: a Prova Objetiva nova — áreas e provas (2026-12-18, migration `20261218215319`)

Contrato em [`editais/00-modulo.md`](../modulos/editais/00-modulo.md), "A Prova Objetiva nova". Bateria: [`bateria-edital-provas.sql`](../../../docs/bateria-edital-provas.sql).

| Garantia | Onde | Bateria |
|---|---|---|
| Um cargo em **uma** prova só (decisão A); dois cargos na mesma prova seguem possíveis | UNIQUE `edital_prova_cargos_cargo_key` | CASOS 3, 3b |
| Cargo e área do **mesmo edital** da prova, inclusive se o pai mudar de edital depois | FKs compostas `edital_prova_cargos_*_fkey` e `edital_prova_areas_*_fkey` para `(id, edital_id)` | CASOS 4–4c, 5d, 9b |
| Área com nome único no edital (sem caixa e espaços; acento conta); o mesmo nome em outro edital passa | índice `edital_areas_prova_nome_key` | CASOS 1b, 1c |
| Questões > 0 (nula = a definir); a área uma vez por prova | `chk_edital_prova_area_questoes`, `edital_prova_areas_prova_area_key` | CASOS 5–5c |
| Acrescentar vai para o fim; reordenar é a lista inteira em transação | trigger `edital_prova_ou_area_ordem_no_fim`; RPC `reordenar_do_edital` (`PO004`/`PO005`/`42501`) | CASOS 1, 2, 7–7f |
| Área em uso não se exclui, e a recusa nomeia as provas | trigger `edital_area_prova_recusa_exclusao_em_uso` (`PO003`) + FK RESTRICT | CASOS 6–6b |
| 🔵 **Etapa 6:** ementa e critério de desempate apontam para uma área **do mesmo edital**; área com ementa ou critério não se exclui (a mensagem diz onde está em uso) | FKs compostas `conteudo_programatico_area_fkey` e `criterios_desempate_area_fkey` → `edital_areas_prova(id, edital_id)` **RESTRICT** (o PO003 fala antes se a área também estiver numa prova); `area_id` NOT NULL na ementa | [`bateria-edital-conteudo.sql`](../../../docs/bateria-edital-conteudo.sql) CASOS 4b, 5–5d · [`bateria-edital-desempate.sql`](../../../docs/bateria-edital-desempate.sql) CASOS 6, 6c |
| Excluir a prova leva só os vínculos dela (decisão I); remover o cargo do Quadro I o tira da prova (H) | FKs compostas em CASCADE | CASOS 8, 8b, 9 |
| Regra geral: uma por edital, tempos dentro da duração, corte em (0, 100] | PK `edital_id` + `chk_regra_prova_*` | CASOS 10–10e |
| Só admin escreve (superadmin incluído); anon não lê | RLS + checagem de admin na RPC de reordenar | CASOS 11–13 |
| Total da prova = soma das áreas | **não se persiste** (decisão C) | — |

### 🔴 E o que o banco deliberadamente NÃO garante

Isto é tão importante quanto a lista acima, e cada linha tem um caso de bateria que **prova a ausência** — para que ninguém acrescente a barreira sem saber o que quebra.

| Não barrado | Por quê | Quem acusa |
|---|---|---|
| Soma que não fecha (títulos × teto, unidades × vagas; 🔵 questões × total deixou de existir: desde a Prova Objetiva nova o total **é** a soma, decisão C) | Agregação de outra tabela não cabe em CHECK, e um trigger recusaria a digitação no meio do caminho — 5 pontos num teto de 12 é estado legítimo | `edital-titulos.ts`, `edital-territorialidade.ts` |
| 🔵 ~~Nome de disciplina divergente entre matriz, anexo e desempate~~ → desde a etapa 6 (2026-12-18): área **do edital** fora de toda prova, numa ementa ou num critério | A prova pode ser montada depois do anexo; recusar travaria a ordem de trabalho. (O nome divergente ficou impossível: a FK composta o barra.) | `edital-conteudo.ts` (`ementa-comum-sem-prova`, `ementa-fora-da-prova`), `edital-desempate.ts` (`area-sem-prova`) — bateria do desempate CASO 6b |
| Sigla de conselho escrita no **texto livre** do documento | `COREN`, `Coren-RJ` e `Conselho Regional de Enfermagem` não viram barreira sem recusar o legítimo | `edital-investidura.ts` |
| E-mail malformado, código de inscrição repetido, `numero_edital` sem formato | É a decisão de 01/08 — *"dado inválido entra cru; valide na leitura"* | `edital-inscricao.ts`, `edital-territorialidade.ts` |
| Artigo com texto vazio | "Adicionar artigo" cria a linha em branco; uma CHECK obrigaria a UI a inventar placeholder. ⚠️ **Ementa vazia, ao contrário, É recusada** — uma área no anexo sem programa deixa o candidato sem o que estudar | `edital-linter.ts` |
| Ordem de desempate com **buraco** (1º, 2º, 4º) | O índice impede duas na mesma posição; não impede o degrau | `edital-desempate.ts` |

### ⚠️ Duas dívidas conhecidas, aceitas com o custo escrito

1. **O e-mail de atendimento vive em dois lugares.** `regras_vista_prova.email_solicitacao` (fatia 5) e `edital_canais_atendimento` (fatia 9) guardam o mesmo endereço sem nada ligá-los. Não foi migrado — a coluna tem CHECK própria, e remodelar tabela entregue custa mais que a duplicação. 🔴 **Decisão do usuário em 2026-09-17: só aviso, não recusar.** A divergência é possível, o aviso só aparece na tela do capítulo de inscrição, e por `psql`/PostgREST nada acusa. 🔵 Desde 2026-11-16 a regra também chega ao **portão da exportação**. 🟢 **Reconfirmado em 2026-11-19:** a migração para canal referenciado foi oferecida e o usuário decidiu **manter** as duas colunas — é dívida aceita, não pendência.

2. **Não há reuso rastreável entre editais.** Copiar ementa ou checklist de um edital para outro é copia-e-cola manual — e foi exatamente assim que nasceram os **dois defeitos publicados** que o módulo detecta (a Certidão do COREN no Edital 004 e o `LESGISLAÇÃO DO SUS` no 003). O reuso que existe é de **catálogo global** (`cargos`, `unidades_lotacao`) e de **constantes em código**, que são revisadas.

## ✅ A lista de verificação — use ao criar ou mexer numa regra

Antes de considerar uma regra implementada, responda:

1. **Onde ela mora?** Se a resposta for "num `if` do hook", ela ainda não existe. Pergunte: *o que acontece se alguém fizer isso por `psql`, por PostgREST ou por uma EF com `service_role`?*
2. **Qual camada é a barreira e qual é a conveniência?** As duas são legítimas — o banco recusa, a UI evita que a pessoa chegue lá. **Mas só uma delas pode ser a garantia.** Desabilitar botão é conveniência, sempre.
3. **A regra é de FORMATO ou de INTEGRIDADE?** Formato → `CHECK`. Integridade referencial → FK com `RESTRICT` (nunca CASCADE por omissão). Integridade que **cruza tabelas ou níveis** → trigger, porque FK não expressa. Vários passos → **RPC**, que roda em transação.
4. **A mensagem do banco chega ao usuário?** Uma barreira que devolve erro cru — ou pior, que o cliente troca por um genérico — transfere o problema. Traduza nomeando **o que fazer**. Isto já foi dívida duas vezes aqui.
5. **Você mediu antes de apertar?** Constraint em dado existente falha na carga. Conte as violações primeiro; se houver, o saneamento vem antes e mora no **dump**, não no `seed.pos.sql`.
6. **Tem controle positivo no teste?** Provar que passou a recusar é metade. A outra metade é provar que **continua permitindo o caso legítimo** — foi o controle positivo que pegou a semântica errada (`existe linha` vs `> 0`) na meta órfã.

## Como auditar isto de novo

Duas varreduras, uma de cada lado. **A do banco** acha as tabelas sem rede nenhuma — as que aparecem com `0 | 0 | 0` são onde a regra provavelmente está no cliente:

```sql
select rel.relname as tabela,
       count(*) filter (where i.indisunique and not i.indisprimary) as uniq,
       (select count(*) from pg_constraint c where c.conrelid = rel.oid and c.contype = 'c') as checks,
       (select count(*) from pg_trigger t
         where t.tgrelid = rel.oid and not t.tgisinternal
           and t.tgname not like '%updated_at%') as trig
from pg_class rel
join pg_namespace n on n.oid = rel.relnamespace
left join pg_index i on i.indrelid = rel.oid
where n.nspname = 'public' and rel.relkind = 'r'
group by rel.oid, rel.relname
order by 2, 3, 4;
```

E o inverso, para saber se uma FK protege ou destrói (`c` = CASCADE, `n` = SET NULL, `r` = RESTRICT):

```sql
select cl.relname, con.conname, con.confdeltype
from pg_constraint con
join pg_class cl on cl.oid = con.conrelid
where con.contype = 'f' and con.confrelid = 'public.<tabela>'::regclass;
```

**A do cliente** procura o `if` que finge ser regra: `throw new Error` em hook, `SELECT`-antes-de-gravar (o padrão "checo e então insiro", que além de frágil é uma corrida), `.refine(` em schema, e botão desabilitado por resultado de query.
