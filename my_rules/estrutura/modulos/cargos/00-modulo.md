# Módulo: Cargos

> **Contrato do módulo.** Este arquivo deve bastar para implementar ou refatorar o módulo Cargos sem reler o codebase. Se faltou algo, o defeito é deste doc — corrija-o junto com o código. Ver [`../../00-indice.md`](../../00-indice.md).

## Identidade

| | |
|---|---|
| **`id`** em `src/lib/modulos.ts` | `cargos` |
| **Nome na UI** | Cargos |
| **Papéis com acesso** | `superadmin`, `admin` — **não** coordenador |
| **Rota de entrada** | `/cargos` (fixa, sem variação por papel) |
| **`prefixosRota`** | `['/cargos']` |
| **`navLinks`** | Cargos → `/cargos` · Conselhos → `/cargos/conselhos` (os dois `showFor: ['admin','superadmin']`) |
| **Ícone** | `Briefcase` (lucide) |
| **Posição no hub** | 1º card — ver "Ordem dos cards no hub" |

🔵 **Módulo desde 2026-12-17** (pedido do usuário). De 2026-07-30 até essa data a mesma página era um link do header de **Candidatos**, em `/candidatos/cargos`, e a doc dela vivia em [`../candidatos/cargos.md`](../candidatos/cargos.md). **Nada mudou no banco** com a promoção: tabelas, RLS e regras são as mesmas; mudaram a rota, o registro e o lugar desta doc.

## O que o módulo é

O **catálogo global de cargos** — a lista canônica de nomes (`DOCENTE II`, `ARTE`…) e a memória de "texto sujo da planilha → cargo" (`cargo_apelidos`). Global quer dizer **sem `edital_id`**: o mesmo cargo vale para qualquer concurso.

**Por que é módulo à parte, e não mais tela de Candidatos:** o catálogo deixou de ter um consumidor só. Hoje dois módulos leem dele:

| Quem lê | Para quê | Doc |
|---|---|---|
| **Candidatos** | O passo "Cargos" do assistente associa cada texto da planilha a um cargo (e pode **criar** cargo); a listagem exibe `cargos.nome` | [`../candidatos/cargos.md`](../candidatos/cargos.md) |
| **Editais** | O Quadro de Cargos do edital (`edital_cargos`) referencia o catálogo, e vários editores do edital (matriz, conteúdo programático, investidura, territorialidade, taxas) leem dele. **Escolaridade mínima e conselho de classe** são campos do **cargo**, editados no `CargoDialog` deste módulo. 🔵 **Desde 2026-12-22 a carga horária também** — e o edital a **herda** na inclusão do cargo, como cópia editável no Quadro I (ver "Código, grupo e carga horária"). ⚠️ Habilitação, vencimento e o **código de inscrição** (`codigo_inscricao`, "MT 22") continuam de `edital_cargos`, por edital. O **código do cargo** deste cadastro é outra coisa e não vai para o edital. Até 2026-12-22 esta célula dizia que carga horária e código "**não** são do cargo" | [`../editais/00-modulo.md`](../editais/00-modulo.md) |

⚠️ **A dependência é de mão única:** este módulo não sabe de edital nem de importação — ele só **informa** quantos inscritos usam cada cargo, porque é isso que tranca a edição (`CG001`).

### O que vale hoje

🔴 **Cargo com INSCRITO em algum edital não se RENOMEIA nem se exclui** (migration `20260801103940`, SQLSTATE `CG001`). ⚠️ Até 2026-12-22 esta frase dizia *"é IMUTÁVEL — não se altera"*: desde 2026-09-16 (`20260916184254`) o trigger só olha o **nome**, e as demais colunas se alteram livremente. 🔵 **Desde 2026-12-17, cargo associado a EDITAL também não se exclui, e excluir pede SENHA** — ver "Excluir pede SENHA". **Apelido NÃO tranca**: cargo com textos memorizados e nenhum inscrito é renomeável e excluível. A janela para corrigir um nome vai até a primeira importação que o use.

🔴 **Desde 2026-12-18, editar um cargo NÃO muda edital nenhum.** O edital guarda uma cópia do nome, da escolaridade e do conselho feita quando o cargo entra no Quadro I (`edital_cargos`, migration `20261218101146`); a mudança aqui vale para os editais em que o cargo entrar **daqui em diante**. Para levá-la a um edital existente, usa-se **"Puxar do cadastro"** no Quadro I dele. O diálogo de editar avisa isso, com a contagem de editais. Até então o edital lia o catálogo ao vivo e esta tela alterava editais já publicados — ver o doc do módulo Editais, "O edital guarda a PRÓPRIA cópia do cargo".

O **porquê** do catálogo existir (o texto quebrado da origem, os 481 registros duplicados, por que a limpeza não pode ser automática) está em [`../candidatos/cargos.md`](../candidatos/cargos.md) — é a história do cargo **do candidato**, e continua lá.

## Rotas

| Rota | Página | Guard |
|---|---|---|
| `/cargos` | `Cargos.tsx` | `["admin"]` |
| `/cargos/conselhos` | `ConselhosClasse.tsx` | `["admin"]` |

⚠️ O guard `["admin"]` alcança o superadmin pela hierarquia do `RequireAcesso`. É o mesmo papel que a RLS de `cargos` exige para **escrever**; a leitura das tabelas é aberta também ao coordenador (ver "Permissões"), mas a **tela** não é.

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/pages/Cargos.tsx` | A tela de gestão — ver "A página de gestão" |
| `src/components/CargoDialog.tsx` + `CargoDialog.test.ts` | Criar e editar: nome, escolaridade mínima e conselho de classe |
| `src/hooks/useCargos.tsx` + `useCargos.test.tsx` | Os hooks do catálogo — usados também pelo assistente de Candidatos e pelo Editais |
| `src/pages/Cargos.ui.test.tsx` | O CRUD da tela |
| `supabase/migrations/20260727210000_create_cargos.sql` | `cargos`, `cargo_apelidos` e `candidatos.cargo_id` |
| `docs/bateria-cargos.sql` | A verificação das regras de banco — ver "Verificação" |
| `src/pages/ConselhosClasse.tsx` + `ConselhosClasse.ui.test.tsx` | O cadastro de conselhos de classe — ver "Conselhos de classe" |
| `src/components/ConselhoDialog.tsx` | Criar e editar um conselho (sigla somente leitura na edição) |
| `src/hooks/useConselhos.tsx` + `useConselhos.test.tsx` | `useConselhos`, `useSalvarConselho`, `useExcluirConselho`, `mensagemErroConselho` |
| `supabase/migrations/20261218000002_conselhos_classe.sql` | `conselhos_classe`, a coluna gerada de `cargos` e as duas FKs |
| `docs/bateria-conselhos-classe.sql` | 16 casos das regras de banco do cadastro, com controle positivo |
| `src/components/AtribuicoesDialog.tsx` + `AtribuicoesDialog.ui.test.tsx` | As atribuições de um cargo — ver "Atribuições do cargo". 🔵 Desde 2026-12-18 a tela em si é `EditorDeAtribuicoes.tsx`, **compartilhada com o edital** (capítulo "Das Atribuições dos Cargos"): mudar um muda o outro |
| `src/hooks/useCargoAtribuicoes.tsx` + `useCargoAtribuicoes.test.tsx` | `useCargoAtribuicoes`, `mensagemErroAtribuicao`, `idsComTroca` |
| `supabase/migrations/20261218012129_cargo_atribuicoes_e_exclusao_com_senha.sql` | `cargo_atribuicoes` + 2 RPCs dela, e a exclusão de cargo pela RPC `excluir_cargo` (com senha) |
| `docs/bateria-cargo-atribuicoes.sql` | 28 casos: atribuições (CHECK, UNIQUE, fim da lista, reordenação, RLS), exclusão com senha e, na parte 3, a descrição sumária |
| `supabase/migrations/20261218154653_cargo_descricao_sumaria.sql` | `cargos.descricao_sumaria` + `chk_cargo_descricao_sumaria` — ver "A descrição sumária" |
| `supabase/migrations/20261222225813_cargo_codigo_grupo_carga_horaria.sql` | 🔵 **2026-12-22** — código, grupo e carga horária do cargo, as 6 unidades no edital e a herança da carga (trigger `edital_cargo_copia_a_carga_horaria`) — ver "Código, grupo e carga horária" |
| `supabase/migrations/20261222234756_cargo_codigo_unico.sql` | 🔵 **2026-12-22** — índice único `cargos_codigo_sem_caixa_key` (código sem caixa e sem espaços nas pontas; NULL livre) |
| `docs/bateria-cargo-carga-horaria.sql` | 41 vereditos, todos `OK` em 2026-12-22: as CHECKs (cada recusa nomeia a sua), a CG001 com os campos novos, a RLS, o código único (CASOS U1–U6, com controle positivo) e a herança pelo edital |

## Ordem dos cards no hub

🔵 **Decisão do usuário em 2026-12-17:** a ordem de `MODULOS` (que é a ordem dos cards) segue o fluxo do trabalho — **Cargos · Editais · Candidatos · Alocação de Candidatos · Aplicação de Provas · Financeiro**. Até essa data Aplicação de Provas vinha primeiro. `modulos.test.ts` crava a ordem. ⚠️ O número de cada card é a posição na lista **já filtrada por papel** (ver [`../../transversais/arquitetura-geral.md`](../../transversais/arquitetura-geral.md) §6): o coordenador continua vendo um card só, o "1".

## Atribuições do cargo (2026-12-17)

**Pedido do usuário:** *"Cada cargo precisa ter um CRUD para Atribuições. Cada atribuição é uma linha no banco e um cargo pode ter várias. O usuário pode alterar a ordem."*

```sql
cargo_atribuicoes                                    -- migration 20261218012129
  id         uuid PK
  cargo_id   uuid NOT NULL → cargos(id) ON DELETE CASCADE   -- ESCOLHA do usuário, como os apelidos
  texto      text NOT NULL  CHECK chk_cargo_atribuicao_texto (btrim(texto) <> '')
  ordem      integer NOT NULL CHECK chk_cargo_atribuicao_ordem (>= 0)
  UNIQUE cargo_atribuicoes_cargo_ordem_key (cargo_id, ordem)   -- também é o índice de apoio à FK
  created_by uuid DEFAULT auth.uid()  → auth.users ON DELETE SET NULL
```

- **Acrescentar põe no FIM, calculado no banco:** trigger BEFORE INSERT `cargo_atribuicao_ordem_no_fim` troca `ordem` NULL por máximo + 1, sob `pg_advisory_xact_lock` do cargo (duas abas não leem o mesmo máximo). O app acrescenta pela RPC **`acrescentar_atribuicao(p_cargo_id, p_texto)`** — `SECURITY INVOKER`, um INSERT sem `ordem`. ⚠️ Ela existe porque, com `ordem` NOT NULL sem default, o tipo gerado do INSERT exige `ordem`; um `DEFAULT NULL` explícito **não resolve** (o Postgres o descarta). Não use cast para contornar.
- **Reordenar é a RPC `reordenar_atribuicoes(p_cargo_id, p_ids)`**, no molde de `reordenar_itens_do_capitulo`: lista INTEIRA, em transação, sob a mesma trava; recusa id de outro cargo ou repetido (`CA001`), lista incompleta (`CA002`) e não-admin (`42501` — sem isso a RLS zeraria as linhas e a função terminaria "com sucesso" sem fazer nada). Grava em dois passos (faixa livre, depois final) para não esbarrar na UNIQUE no meio da troca.
- **Tela:** ação **"Descrição e atribuições"** (🔵 "Atribuições" até 2026-12-18) em toda linha da listagem — inclusive cargo com inscritos, porque a `CG001` só tranca o nome — e coluna com a contagem. O `AtribuicoesDialog` mostra a lista numerada; o texto grava ao sair do campo e só se mudou (E13: só `texto`); esvaziar **não apaga** (o texto volta, com aviso de usar Excluir); subir/descer mandam a lista à RPC e **a tela não troca as linhas antes do banco**; excluir pede confirmação **na linha**, não um AlertDialog por cima do Dialog; falha de carga não é lista vazia.
- **Nasce vazia:** sem seed e sem cirurgia no dump. As atribuições que existem hoje são texto dentro de editais (capítulo `atribuicoes_dos_cargos`), e **o edital ainda não lê desta tabela** — ligar os dois é outro tema.
- 🔵 **O edital IMPORTA daqui (2026-12-18; no ar na v3.17.0).** Ao incluir o cargo num edital, a descrição sumária e as atribuições são copiadas para o edital e **perdem a ligação** com o cadastro: mudar uma atribuição aqui não alcança edital nenhum, e o autor edita a cópia lá. Por isso o cargo vai ganhar o campo **descrição sumária** (etapa 2). O contrato inteiro, com as decisões do usuário, está em [`../editais/00-modulo.md`](../editais/00-modulo.md), seção "As atribuições do cargo entram no edital".

### A descrição sumária (2026-12-18)

O bloco de cada cargo no capítulo de atribuições do edital abre com um parágrafo de descrição, e o edital vai **copiá-lo** do cadastro na inclusão do cargo (decisão do usuário). Etapa 2 de 6 do tema; o contrato inteiro está em [`../editais/00-modulo.md`](../editais/00-modulo.md), "As atribuições do cargo entram no edital".

```sql
cargos.descricao_sumaria  text NULL                  -- migration 20261218154653
  CHECK chk_cargo_descricao_sumaria (descricao_sumaria IS NULL OR btrim(descricao_sumaria) <> '')
```

- **`NULL` = não escrita**, e é a única forma do vazio: a CHECK recusa o texto só de espaços, para o portão do edital (etapa 4) perguntar "tem descrição?" sem confundir `''` com resposta.
- **Sem policy nova e sem mexer na CG001:** a policy de UPDATE de admin cobre, e a CG001 só tranca o nome — cargo com inscritos ganha descrição (bateria, CASO 26, com o 26b provando que renomear continua recusado).
- **Tela: no topo do diálogo de atribuições** (decisão do usuário), que passou a se chamar **"Descrição e atribuições — <cargo>"** e mostra o bloco como o edital o mostrará. Grava ao sair do campo e só se mudou (E13: só `descricao_sumaria`). **Esvaziar APAGA** (grava `null`) — o contrário da atribuição, de propósito: a descrição não tem botão de excluir. Falha ao gravar mantém o texto digitado no campo; falha de carga não é descrição vazia (não há campo para reescrever).
- **`useDescricaoDoCargo(cargoId)`** (em `useCargos.tsx`) lê a descrição **pelo id**, e não do objeto que a tela passou ao abrir o diálogo: aquele é uma foto da listagem e, depois de gravar, mostraria o texto antigo. A gravação faz `.select("id")` para que um UPDATE barrado pela RLS (0 linhas, sem erro) vire erro, e não "gravou".
- **É OPCIONAL** (decisão do usuário, 2026-12-27): cargo sem descrição sai no edital sem o parágrafo, e nada o acusa — nem a listagem, nem o painel do edital, nem o portão da exportação. O campo diz "(opcional)". 🔵 Até ali a coluna de atribuições mostrava "· sem descrição".

## Código, grupo e carga horária (2026-12-22)

**Pedido do usuário:** *"Cada cargo deve ter código alfanumérico, grupo alfanumérico, carga horária numérica e carga horária (minutos ou horas), carga horária (semana ou mês)."*

```sql
cargos (alterada)                                   -- migration 20261222225813
  codigo                 text NULL  CHECK chk_cargo_codigo (NULL ou btrim <> '')
  grupo                  text NULL  CHECK chk_cargo_grupo  (idem)
  carga_horaria_valor    numeric(8,2) NULL  CHECK chk_cargo_carga_horaria_valor (> 0)
  carga_horaria_medida   text NULL  CHECK chk_cargo_carga_horaria_medida ('MINUTOS','HORAS','HORAS_AULA')
  carga_horaria_periodo  text NULL  CHECK chk_cargo_carga_horaria_periodo ('SEMANA','MES')
  CHECK chk_cargo_carga_horaria_completa  -- os três de carga: todos ou nenhum
```

**As decisões do usuário (2026-12-22):**

- 🔴 **O código do cargo NÃO é o código de inscrição.** `edital_cargos.codigo_inscricao` ("MT 22", "EF 4") é o código da inscrição para o cargo naquele edital, varia por edital e fica onde está. O código deste cadastro é do cargo e **não vai para o edital**. **Código único** desde a migration `20261222234756` (decisão do usuário, no mesmo dia): índice `cargos_codigo_sem_caixa_key` sobre `lower(btrim(codigo))` — a mesma normalização do nome, só caixa e espaços nas pontas; `"002.175"` e `"002175"` seguem **diferentes** (o formato não é padronizado, decisão do usuário). Cargo sem código não colide com outro sem código. Medido antes: em produção só havia os 16 códigos da carga da PMVR, 16 distintos. A tela não pré-confere (corrida); `mensagemErroCargo` traduz a recusa. ⚠️ Até esta migration esta linha dizia *"Sem unicidade: o usuário não a pediu"*.
- **O grupo é só do cadastro.**
- **A carga horária é do cargo, e o edital a HERDA** na inclusão, como **cópia editável** (o molde da descrição sumária, e não o da cópia travada pela `EC001`). Motivo: o catálogo é global, e o mesmo cargo pode ter carga diferente em outro concurso. Mudar a carga aqui **não** altera edital nenhum, e o **"Puxar do cadastro" não a traz**: trazê-la apagaria a que o autor ajustou no edital. Editais existentes não recebem a carga de forma retroativa.
- **Hora-aula entra na medida**, ao lado de minutos e horas.
- **Tudo opcional.** Cargo existente fica vazio até alguém editá-lo.

**A herança, e por que ela é `AFTER INSERT`.** O edital guarda a unidade numa coluna só (`carga_horaria_unidade`), e o domínio dela foi de 3 para **6** valores (`HORAS_AULA_MENSAIS`, `MINUTOS_SEMANAIS` e `MINUTOS_MENSAIS` se juntaram aos 3 antigos), um para cada combinação medida × período. O trigger `edital_cargo_copia_a_carga_horaria` faz a tradução.

- ⚠️ **Não pode morar no `BEFORE INSERT`** que copia nome, escolaridade e descrição. O Quadro I grava cada campo por **upsert**, e no conflito o valor gravado é o `EXCLUDED`, que já passou pelo BEFORE INSERT. Com a cópia ali, **digitar a carga no Quadro I gravaria a do cadastro por cima, sem aviso**. O AFTER INSERT não dispara no ramo de conflito. A bateria (CASO 13) prova isso, e foi falsificada movendo a cópia para o BEFORE.
- ⚠️ **Só copia se a linha chegar SEM carga.** O dump carrega `edital_cargos` com a carga digitada; copiar sempre a trocaria pela do cadastro (vazia) a cada `db reset` e no bootstrap de produção (CASO 12, também falsificado).

**Tela:** no `CargoDialog`, código e grupo lado a lado e a linha "Carga horária" (número · medida · período). O número aceita vírgula ("37,5"). O Zod espelha **fielmente** as duas CHECKs de carga e aponta o campo que falta. O aviso de edição diz que a carga só chega aos editais novos. A listagem **não** mostra os campos novos: o usuário não pediu coluna.

**Hooks:** os cinco campos estão em `COLUNAS_CARGO` (toda leitura do catálogo) e no tipo `DadosDoCargo`, que criar e editar compartilham. `useAtualizarCargo` mantém a regra: `undefined` não mexe, `null` apaga. 🔴 A fixture de `Cargos.ui.test.tsx` traz os campos novos desde o primeiro dia, e o teste "renomear NÃO apaga a declaração" cobra que eles voltem intactos. Ao falsificar o `form.reset` sem eles, o teste cai, que é a lição do defeito de 2026-12-17.

## Conselhos de classe (2026-12-17) — `/cargos/conselhos`

🔵 **Pedido do usuário:** o conselho de classe ganhou cadastro próprio, com endereço, telefone e e-mail. Até então era uma lista fechada de 14 siglas escrita em **quatro** lugares — `chk_cargo_conselho_classe`, `chk_doc_inv_conselho`, a constante `CONSELHOS` de `edital-investidura.ts` e outra `CONSELHOS` (morta) em `QuadroDeCargos.tsx`. As quatro saíram; a fonte única é a tabela.

```
conselhos_classe
  sigla       text PK          -- CHECK chk_conselho_sigla: só letras, 2 a 10
                               -- CHECK chk_conselho_sigla_nao_sentinela: upper(sigla) <> 'NENHUM'
                               -- UNIQUE INDEX conselhos_classe_sigla_sem_caixa_key (upper(sigla))
  nome        text NOT NULL    -- CHECK chk_conselho_nome; também procurado no texto livre
  regional, unidade, endereco, telefone, email, site, observacao   -- texto livre, sem CHECK de formato
  created_at / updated_at / created_by

cargos (alterada)
  conselho_classe_obrigatorio  text            -- inalterada: NULL · 'NENHUM' · sigla
  + conselho_classe_sigla      text GENERATED  -- NULLIF(conselho_classe_obrigatorio,'NENHUM')
                                               -- FK cargos_conselho_classe_sigla_fkey RESTRICT

documentos_investidura (alterada)
  conselho_exigido  text  -- FK documentos_investidura_conselho_exigido_fkey RESTRICT (era CHECK)
```

- 🔴 **Por que coluna GERADA e não FK direta:** `'NENHUM'` é **afirmação** ("declarado, não exige"), não conselho. FK direta obrigaria a cadastrar um conselho "NENHUM", que apareceria na tela, seria editável e excluível. A gerada tira o sentinela do caminho e a FK vale para todo o resto. Ninguém escreve nela, e quem lê os três estados continua lendo `conselho_classe_obrigatorio`.
- 🔴 **As duas FKs são RESTRICT nos dois sentidos** (DELETE e UPDATE da sigla). Por isso a sigla é **somente leitura** no `ConselhoDialog`: para corrigir uma sigla sem uso, exclui-se e cadastra-se de novo. Editar o **contato** de um conselho em uso é livre (CASO 9 da bateria).
- **A sigla só tem letras, e não é capricho:** ela vira expressão regular em `conselhoNoTexto` (palavra inteira no texto livre do documento). ⚠️ Se `chk_conselho_sigla` afrouxar, aquela função precisa escapar a sigla. A regional (`COREN-RJ`, `CRP-05`) tem campo próprio.
- **A tela não pré-confere uso** — sem contagem e sem botão desabilitado. "Leio e decido" é corrida; a recusa da FK chega traduzida por `mensagemErroConselho`, que diz **onde** trocar (em Cargos, ou no checklist do edital). Zero linhas apagadas sem erro é tratado como **recusa** (a RLS esconde a linha de quem não é admin), nunca como "excluído".
- **Quem lê o cadastro:** o seletor do `CargoDialog` (desabilitado enquanto carrega — opções ausentes fariam o conselho gravado parecer "não declarado"), o `ChecklistDeInvestidura` e o portão de exportação do edital (`useDadosDasConferencias`, que inclui o cadastro na espera). `conselhoNoTexto(texto, conselhos)` e `conferirInvestidura({…, conselhos})` recebem a lista — **não há mais lista embutida na lib**, e um teste prova isso (sem o CAU no cadastro, "CAU" no texto não é reconhecido).
- **RLS e GRANTs iguais aos de `cargos`:** SELECT para `authenticated`; INSERT/UPDATE/DELETE com `has_role(admin)`; `anon` sem GRANT nenhum; `authenticated` sem TRUNCATE/REFERENCES/TRIGGER.

### As 18 linhas iniciais — e por que estão na migration

São as 14 siglas que as CHECKs aceitavam (nenhum valor existente pode ficar órfão quando a FK nasce — em produção `cargos` **não** está vazia no `db push`) mais as 4 que os cargos atuais pediam: **CAU** (Arquiteto), **CRBio** (Biólogo), **CRBM** (Biomédico) e **CREFITO** (Fisioterapeuta e Terapeuta Ocupacional). É exceção consciente ao §3 do CLAUDE.md: não é correção de dado, é o domínio que já estava escrito nas CHECKs.

O endereço é o da **unidade que atende Volta Redonda** (decisão do usuário): a própria quando existe (COREN, CREMERJ, OAB 5ª Subseção, CRO, CRP, CREA, CRESS, CREFITO); senão a mais próxima (CRF → Barra Mansa) ou a sede no Rio (CREF1, CRN-4, CRC, CRMV, CRB-7, CRFa, CAU, CRBio-02, CRBM-7). ⚠️ **Os dados vieram de pesquisa na internet em 2026-12-17 e envelhecem** — os duvidosos (fonte antiga, unidade fora de VR, CEP não conferido) estão marcados em `observacao`, que a tela mostra em destaque.

⚠️ **Profissões dos cargos atuais SEM conselho** (o cargo deve declarar "Não exige conselho"): Arteterapeuta e Psicopedagogo (não regulamentadas por conselho), Sanitarista (Lei 14.725/2023: registro no Ministério da Saúde, **sem** conselho) e Sociólogo (Lei 6.888/1980; não há conselho em funcionamento — não confirmado em fonte oficial).

⚠️ **O cadastro não preenche a declaração dos cargos.** Qual conselho cada cargo exige continua sendo escolha no `CargoDialog`.

## Modelo de dados

```
cargos                                    -- o catálogo canônico
  id          uuid PK
  nome        text NOT NULL               -- o nome LIMPO, digitado pelo usuário
  nome_chave  text GENERATED STORED       -- lower(btrim(nome)); UNIQUE
  ativo       boolean NOT NULL DEFAULT true
  escolaridade_minima / conselho_classe_obrigatorio   -- ver "Conselhos de classe"
  descricao_sumaria  text NULL            -- 2026-12-18; ver "A descrição sumária"
  codigo / grupo     text NULL            -- 2026-12-22; ver "Código, grupo e carga horária"
  carga_horaria_valor numeric(8,2) / carga_horaria_medida text / carga_horaria_periodo text   -- idem
  created_at / updated_at / created_by
  CHECK btrim(nome) <> ''

cargo_apelidos                            -- "este texto sujo significa aquele cargo"
  id            uuid PK
  texto_origem  text NOT NULL             -- o texto CRU, com o ¿ e tudo
  texto_chave   text GENERATED STORED     -- lower(btrim(texto_origem)); UNIQUE
  cargo_id      uuid NOT NULL → cargos(id) ON DELETE CASCADE   -- RESTRICT só de 31/07 a 01/08
  created_at / created_by
  CHECK btrim(texto_origem) <> ''

candidatos (alterada)
  + cargo_id  uuid → cargos(id) ON DELETE RESTRICT      -- NULLABLE, e continua
```

### As decisões que não devem ser revertidas

**Catálogo GLOBAL, sem `edital_id`** (decisão do usuário). `DOCENTE II` é o mesmo cargo em qualquer concurso, e um catálogo por edital obrigaria a recriar os 9 cargos a cada vez — matando o ganho do `cargo_apelidos`, que só compensa se atravessar importações. Risco aceito: dois editais que usem o mesmo nome para cargos diferentes ficariam fundidos. Se vier a ocorrer, acrescentar `edital_id` é aditivo e não perde dado.

**`candidatos.cargo` (texto cru) PERMANECE** ao lado de `cargo_id`. É procedência, o mesmo papel de `concurso_id_origem`: permite refazer o mapeamento depois, auditar de onde veio cada linha e reconstruir os apelidos a partir do dado.

**CASCADE nos apelidos, RESTRICT nos candidatos — opostos de propósito.** Apelido é atalho de digitação: apagar o cargo deve levá-lo junto, porque um apelido apontando para nada não serve a ninguém. Candidato é gente: apagar um cargo não pode sumir com inscrito.

> ⚠️ **Esta assimetria caiu em 31/07 e voltou em 01/08.** A regra larga fez as duas FKs virarem RESTRICT; o estreitamento devolveu o CASCADE. 🔴 **O CASCADE é escolha, não omissão** — `cargo_apelidos.cargo_id` é `NOT NULL`, então permitir o DELETE de cargo só-com-apelido obriga o apelido a ir junto. Não "conserte" para RESTRICT ao ver a palavra CASCADE numa auditoria; o aviso está no cabeçalho da migration `20260801103940`.

**`cargo_id` é NULLABLE no banco, obrigatório no app** — o mesmo desenho de `provas.edital_id`. A ordem `migrations → dado` impede um NOT NULL honesto (a coluna nasce vazia e é a UI que a preenche). A obrigatoriedade real virá de dois outros lugares: o passo 3 do assistente (etapa 4) e a colisão do índice único (etapa 5).

⚠️ **Por que as colunas geradas existem.** `nome_chave` e `texto_chave` seguem o padrão de `candidatos.cargo_chave`: a normalização precisa morar em **coluna**, não em índice funcional como `editais_nome_key`, porque o upsert do PostgREST (`?on_conflict=a,b`) só sabe nomear colunas. Sendo `GENERATED`, o banco as mantém sozinho — não há como o app esquecer de atualizá-las ao renomear. **Não trocar por coluna comum preenchida no app.**

### ⭐ Os dois índices de apoio a FK, que são fáceis de esquecer

`idx_candidatos_cargo` e `idx_cargo_apelidos_cargo` existem porque **o Postgres não cria índice no lado que referencia** — só no referenciado. Sem eles, todo `DELETE` em `cargos` faria seq scan em `candidatos` (milhares de linhas) para resolver o RESTRICT.

⚠️ **O índice único da chave natural NÃO serve para isso:** ele começa por `edital_id`, e a pergunta aqui é *"quem usa ESTE cargo?"*, sem edital. Verificado com `EXPLAIN`: os dois viram Index Scan.

## ⚠️ `cargos` NÃO é `funcoes_colaboradores`

O vocabulário colide — `funcoes_colaboradores` tem uma coluna chamada **`cargo_editavel`** — e as entidades são opostas:

| | `funcoes_colaboradores` | `cargos` |
|---|---|---|
| De quem | **Colaborador** — quem **aplica** a prova | **Candidato** — quem **faz** a prova |
| Exemplos | fiscal, coordenador | DOCENTE II, ARTE |
| Tem pagamento? | sim (`valores_funcao_prova`) | não |
| Tem meta por unidade? | sim | não |
| Tem alocação? | sim (`colaboradores_prova`) | não |

**Nunca unificar. Nunca reaproveitar `funcoes_colaboradores` "porque já existe uma tabela de cargos".** O aviso está também no `COMMENT ON TABLE`, que é onde quem abre o schema vai ler.

## Permissões

| | `anon` | `authenticated` (não-admin) | admin / superadmin |
|---|---|---|---|
| Ler | ❌ (sem GRANT) | ✅ | ✅ |
| Escrever | ❌ | ❌ (RLS) | ✅ |
| **Excluir cargo** | ❌ | ❌ | ✅ **só pela RPC `excluir_cargo`, com senha digitada há no máximo 5 min** |

🔵 **Desde 2026-12-17 o DELETE em `cargos` não é mais da RLS**: a policy `"Admins can delete cargos"` caiu e o GRANT de DELETE saiu de `authenticated` (migration `20261218012129`). Com a policy de pé, a senha seria contornável por PostgREST direto. `service_role` e `postgres` (scripts, baterias) seguem apagando direto. As **atribuições** seguem o padrão de `cargos` nas 4 operações (SELECT para autenticado, escrita com `has_role(admin)`).

🔵 **Desde 2027-01-01 a leitura exige gestão** (`tem_gestao()`, migration `20270101132229`); o parágrafo abaixo explica a escolha anterior, que caiu com o cadastro aberto de candidatos no mesmo banco.

**Leitura aberta a autenticado, e isto é escolha.** Nome de cargo não é dado de ninguém — é como `editais`, não como `candidatos` (fechada em admin nas 4 operações porque cada linha ali é CPF, endereço e telefone de um cidadão). O join da listagem roda com o papel de quem já pode ler candidatos, então não há vazamento por transitividade.

`has_role(auth.uid(), 'admin')` cobre o superadmin: a hierarquia mora **dentro** da função. ⚠️ **Nunca trocar por `SELECT` literal em `user_roles`** — é a falha que já bloqueou o superadmin três vezes neste repo.

### ⭐ Estas são as primeiras tabelas do repo com GRANTS enxutos

A migration `20260712010000` deixou um `ALTER DEFAULT PRIVILEGES ... GRANT ALL ON TABLES TO anon, authenticated, service_role`. **Toda tabela nova de `public` nasce com o pacote completo para `anon` — inclusive TRUNCATE, que NÃO passa por RLS.** Foi assim que `candidatos` nasceu podendo ser esvaziada por `anon` (verificado: funciona; o que segura é o PostgREST não expor TRUNCATE).

A migration destas duas tabelas revoga na hora:

```sql
REVOKE ALL ON public.cargos, public.cargo_apelidos FROM anon;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON ... FROM authenticated;
```

Sobra para `authenticated` só o DML — o mínimo para o PostgREST **chegar** a avaliar a RLS, que é quem barra de verdade. `service_role` fica intacto.

Isso **conversa** com a `20260712010000` em vez de brigar: aquela registrou o estado herdado, esta revoga pontualmente no que é novo. O enxugamento sistêmico das outras 23 tabelas segue no [`backlog`](../../../backlog.md).

## Verificação

⚠️ **Nada disto tem teste automatizado, e é decisão registrada:** a suíte mocka o Supabase e não exercita RLS, CHECK, índice único, coluna gerada, FK nem trigger — um teste lá afirmaria o mock.

A verificação real é [`../../../../docs/bateria-cargos.sql`](../../../../docs/bateria-cargos.sql) — o próprio arquivo diz o que cobre, e é ele que se mantém atualizado. ⚠️ **Ao mexer no schema destas tabelas, refaça a bateria à mão.** Os UUIDs de papel embutidos nela são do banco local e podem mudar num `db reset` com dump novo — confira com a consulta 5.1, que existe para isso.

### ⭐ O que `psql` NÃO consegue verificar

O **embed** de `cargos` na listagem e o **recorte por cargo** são coisas que o *PostgREST* faz. Uma bateria SQL passaria mesmo com o app quebrado, e a suíte só prova que o hook **manda** a string — nenhuma das duas prova que o dado volta certo.

🔴 **O caso que dá autoridade ao aviso do código:** trocar o join por `cargos!inner` faz **o inscrito sem cargo sumir em silêncio**, e o contador concorda com o erro. É por isso que o join tem de ser à **esquerda**, e por isso a verificação desta parte é por requisição HTTP com JWT forjado, não por SQL.

## Os hooks — `src/hooks/useCargos.tsx`

Os hooks do catálogo usados pela importação, com bateria em `useCargos.test.tsx` (**49 testes** no arquivo). Os da tela de gestão estão em "A página de gestão".

| | O que faz |
|---|---|
| `useCargos()` | O catálogo, ordenado por nome. Lista **tudo**, inclusive `ativo = false` |
| `useCargoApelidos()` | O mapa `texto_chave → cargo_id`, pronto para o pré-preenchimento |
| `useCriarCargo()` | Cria — ou devolve o que já existe com aquele nome. ⚠️ **Só para a importação**: a tela de gestão usa `useCadastrarCargo()`, que recusa nome repetido (ver "Nome repetido é recusado") |
| `useSalvarApelidos()` | Grava a memória ao fim do passo, em lote |
| `useDescricaoDoCargo(cargoId)` | Lê e grava a descrição sumária de um cargo (2026-12-18) — ver "A descrição sumária" |

Mais `mensagemErroCargo()`, que traduz `candidatos_cargo_id_fkey` ("em uso por candidatos", nomeando o obstáculo como `mensagemErroExclusaoFuncao` faz) e o bloqueio de RLS.

### ⭐ A assimetria dos dois upserts — medida, não estilo

`useCriarCargo` usa `ignoreDuplicates: true`; `useSalvarApelidos` usa o padrão (`merge-duplicates`). Parece inconsistência e **não é**:

> **Medido contra o banco real em 2026-07-27, via PostgREST:** com `merge-duplicates` em `cargos`, criar `"docente ii"` quando existe `"DOCENTE II"` faz o `ON CONFLICT DO UPDATE` **renomear a linha existente** — a resposta volta com `nome: "docente ii"` e o catálogo inteiro passa a exibir a grafia nova. O usuário quis *criar* e acabou *renomeando* o cargo de milhares de inscritos, sem nada na tela indicando isso.
>
> Com `ignore-duplicates`, o nome existente é **preservado** e a resposta volta `[]`.

⚠️ **Isto corrige o que o roadmap propunha.** A decisão D10 dizia `ignoreDuplicates: false`; a medição mostrou o efeito colateral e a implementação inverteu. Em `cargo_apelidos` o `merge` continua certo, porque ali sobrescrever é justamente o desejado — reassociar uma grafia a outro cargo é a decisão nova vencendo a antiga.

**Daí os dois passos de `criarCargo`:** o upsert com `DO NOTHING` devolve `[]` quando já existia, e então se busca o dono do nome por `nome_chave`. Os dois passos também resolvem a corrida de dois admins importando ao mesmo tempo (D10): quem perde recebe `[]` e passa a usar a linha de quem ganhou. Duplicata é impossível — o índice único não deixa.

### Armadilhas que os testes guardam

- **`isLoading` distinguível de lista vazia**, nas duas queries. O padrão de defeito mais repetido deste repo (3 ocorrências em 26/07). Aqui a consequência seria a tela do passo 3 mostrar o catálogo como vazio enquanto carrega, todo cargo aparecer como não-associado, e o usuário criar duplicata do que já existe.
- **Mensagem do banco passa adiante**; texto próprio é fallback, nunca substituto.
- **Violação de `cargos_nome_chave_key` não é traduzida de propósito** — `criarCargo` a transforma em sucesso. Um teste guarda isso: se aquela mensagem chegar ao usuário, é sinal de que o caminho de D10 quebrou.

⭐ **As três asserções centrais foram falsificadas antes de aceitas.** Sabotando o hook (`ignoreDuplicates` → `false`; `onConflict` dos apelidos → `texto_origem`; remoção do fallback de busca), caem exatamente os testes esperados — 1, 1 e 2 respectivamente. Sem isso, um teste sobre mock só afirma o mock.

## A página de gestão (2026-07-30) — `/cargos`

**A rota é `/cargos`, com prefixo próprio no registro** (`prefixosRota: ['/cargos']`). O invariante de `modulos.test.ts` ("todo navLink resolve para o próprio módulo") cobre o módulo novo sem ajuste, e há caso próprio afirmando que Cargos saiu do header de Candidatos.

> 🔵 **Até 2026-12-17 a rota era `/candidatos/cargos`**, e este parágrafo defendia a URL: caber no prefixo `/candidatos` evitava criar um prefixo novo. Valia enquanto a página era um link de Candidatos. Como módulo próprio, o argumento se inverte: ⚠️ **a página NÃO pode voltar para baixo de `/candidatos/`** — o prefixo de Candidatos a capturaria em `moduloDaRota`, e o header mostraria os links de Candidatos dentro do módulo Cargos.

| Arquivo | Papel |
|---|---|
| `src/pages/Cargos.tsx` | A tela: tabela com **nome · inscritos · editais · textos memorizados · atribuições · ações**. 🔵 Desde 2026-12-18 as ações são **só ícones** (descrição e atribuições, editar, excluir), com o nome no `aria-label` e na dica ao passar o mouse — o padrão do módulo Aplicação de Provas, a pedido do usuário. Ação indisponível vira **cadeado com o motivo** na dica e em texto para leitor de tela (`Bloqueio`) |
| `src/components/CargoDialog.tsx` | Um diálogo só, para criar E editar — `isEditing = !!cargo` governa tudo. 🔵 Até 2026-12-18 o botão e o título diziam **"Renomear"**, impreciso: o diálogo grava nome, escolaridade e conselho. Ao editar, mostra o aviso de que editais existentes não mudam (`editaisDoCargo` dá a contagem) |
| `src/components/CargoDialog.test.ts` | O contrato do schema Zod |
| `src/pages/Cargos.ui.test.tsx` | 34 testes do CRUD |

**Hooks da tela em `useCargos.tsx`:** `useCargosComUso`, `useCadastrarCargo` (🔵 desde 2026-12-17), `useAtualizarCargo`, `useExcluirCargo`.

### ⭐ A contagem de uso vem numa requisição só

`cargos?select=...,candidatos(count),cargo_apelidos(count)` — o embed de agregação do PostgREST resolve no servidor. **Foi medido em 30/07 ANTES de o código existir**, porque o fallback seria uma RPC e mudaria o escopo. O índice `idx_candidatos_cargo` (etapa 1) é o que torna isso barato.

⚠️ Cargo sem uso volta `[{ count: 0 }]`, **não** array vazio. O `?.[0]?.count ?? 0` cobre os dois, para o hook não depender dessa observação continuar valendo.

⚠️ A queryKey é `["cargos", "com-uso"]` e **não precisa de invalidação própria**: `invalidateQueries({ queryKey: ["cargos"] })` casa por PREFIXO e alcança as duas. Não acrescente uma segunda achando que falta.

### 🔴 Renomear invalida DUAS queries

`useAtualizarCargo` invalida `["cargos"]` **e** `["candidatos"]`. Desde a etapa 6 a listagem e a ficha exibem `cargos.nome` por join embutido — sem a segunda, o usuário renomeia, volta para a lista, vê o nome **antigo** e conclui que não funcionou. Mesmo motivo pelo qual `useEditais` invalida `provas`. **Há teste guardando, e ele foi falsificado.**

### 🔴 Renomear APAGAVA escolaridade e conselho — corrigido em 2026-12-17

**O defeito:** `useCargosComUso`, a query que alimenta esta tela, tinha a sua própria lista de colunas e **não trazia** `escolaridade_minima` nem `conselho_classe_obrigatorio`. O diálogo de editar abria com "Não declarada" / "Não declarado" para todo cargo e, ao salvar, mandava `null` nos dois — **o UPDATE apagava a declaração**, sem erro na tela. Valia desde a fatia 8 (2026-09-17), quando os dois campos entraram no diálogo.

**As três camadas que o esconderam** (o mesmo padrão do lock de edição, §8 do `CLAUDE.md`):
1. **Um cast:** o retorno era `as CargoComUso[]`, então o objeto sem os dois campos compilava. Hoje o tipo vai **anotado no `map`** (`(c): CargoComUso => …`) — falsificado: tirar um campo dá `TS2741`.
2. **Uma lista de colunas duplicada:** as outras três leituras do catálogo traziam os campos; a quarta, escrita à parte, não. Hoje todas usam a constante `COLUNAS_CARGO`.
3. **Um teste verde guardando o defeito** (armadilha 8): a fixture de `Cargos.ui.test.tsx` omitia os dois campos como o hook, e o teste de renomear afirmava `null` contra `null` com um comentário dizendo que *"o diálogo manda o que estava carregado"*. Hoje a fixture os traz, e dois testes cobrem o caso (abre com os valores salvos; renomear devolve os valores salvos). O cargo sem declaração continua como controle positivo.

⚠️ **Em produção, cargo que tenha sido editado por esta tela entre 2026-09-17 e a release com o conserto pode ter perdido a declaração.** Não foi medido. Quem perdeu aparece no linter do edital como `cargo-sem-conselho-declarado`, e a correção é declarar de novo.

### Quem dá a mensagem de sucesso é a TELA (2026-12-17)

`useAtualizarCargo` dizia **"Cargo renomeado"** em todo sucesso — mas a criação com escolaridade ou conselho **era** feita em **dois passos** (até a recusa de nome repetido, logo abaixo, que a tornou uma gravação só) (`criarCargo` com o nome, depois `atualizarCargo` com os campos), e o usuário que acabava de criar lia que tinha renomeado. Sem 2º passo, não havia mensagem nenhuma: `criarCargo` é silencioso no sucesso **de propósito**, porque a importação o chama em lote.

Hoje o hook só invalida as queries, e o erro tem título neutro (**"Erro ao salvar cargo"** — o diálogo grava mais que o nome). `Cargos.tsx`, que sabe o que aconteceu, diz **"Cargo criado"** ou **"Cargo atualizado"** — "atualizado" e não "renomeado", porque dá para salvar mexendo só na escolaridade. Há teste para os três casos, inclusive o de que "renomeado" não aparece na criação.

### 🔴 Nome repetido é RECUSADO na tela (2026-12-17)

**O defeito:** a tela criava pelo `criarCargo` da importação — `upsert` com `ignoreDuplicates`, que **devolve o cargo existente como sucesso** (D10). Certo na importação, onde "criar DOCENTE II" com ele já cadastrado quer dizer "use esse"; errado aqui, onde é engano do usuário. "Novo cargo" com um nome existente dizia "Cargo criado", e o 2º passo gravava a escolaridade e o conselho do formulário **por cima** dos do cargo existente (ou batia na `CG001`, se ele tivesse inscritos, com um erro que não dizia que o cargo já existia).

**O conserto:** `useCadastrarCargo()`, um **`INSERT` simples com os três campos numa gravação só**. Quem recusa a duplicata é o índice único `cargos_nome_chave_key` — o banco, não um `if` —, e `mensagemErroCargo` já o traduzia ("Já existe um cargo com esse nome (a comparação ignora maiúsculas e espaços nas pontas)"). **Sem pré-checagem no cliente**, pelo mesmo motivo da exclusão: "leio e então decido" é uma corrida.

- **Provado no banco local**, em transação com `ROLLBACK`: `'  enfermeiro teste dup '` depois de `'ENFERMEIRO TESTE DUP'` → recusado por `cargos_nome_chave_key`; **controle positivo**: nome inédito com `SUPERIOR`/`COREN` entra numa gravação só.
- **Na tela**, a falha deixa o diálogo **aberto, com o que foi digitado**, para corrigir o nome; e não há UPDATE nem upsert. Há teste, e ele cai (com mais dois) se a tela voltar ao `criarCargo`.
- **De brinde, a criação deixou de ter dois passos.** Antes, se o 2º falhasse, ficava um cargo criado sem a declaração que o usuário tinha preenchido.

⚠️ **`useCriarCargo` NÃO mudou** e não deve mudar: a importação depende de "nome existente = use o existente". São dois hooks porque são dois gestos.

### Excluir leva apelidos e atribuições junto, e o diálogo TEM de dizer isso

`candidatos.cargo_id` é **RESTRICT** (inscrito barra), e `cargo_apelidos.cargo_id` e `cargo_atribuicoes.cargo_id` são **CASCADE** (vão junto). O diálogo de exclusão só abre para cargo **sem inscrito e fora de edital** — mas ele pode ter apelidos e atribuições, e é aí que mora o risco. Os dois avisos aparecem só quando a contagem é maior que zero.

🔴 **O aviso no diálogo de exclusão não pode sumir.** (Até 2026-12-17 o diálogo era um `AlertDialog`; hoje é o `PasswordConfirmDialog`, e o aviso foi junto.) Excluir apaga em silêncio a memória de "texto sujo → cargo" que pré-preenche as próximas importações: nada dá erro, e o usuário reassocia tudo de novo sem saber por quê. **Há teste próprio para o aviso**, e ele foi falsificado — matar o bloco derruba exatamente 1 teste.

⚠️ **Não existe ramo "N inscritos vão barrar"** neste diálogo, e não deve voltar: o botão Excluir não aparece para cargo com inscrito, então seria guarda que não pode disparar.

> ⚠️ **Esta seção afirmou o oposto entre 31/07 e 01/08**, quando as duas FKs eram RESTRICT: ela se chamava *"Excluir cargo com QUALQUER menção é recusado"* e o aviso tinha sido removido do código por ser inalcançável. Com o estreitamento da `CG001`, o aviso e dois testes voltaram.

### 🔴 Excluir pede SENHA, e cargo em edital não se exclui (2026-12-17)

**Decisão do usuário:** *"exija senha para excluir. Se estiver associado a edital ou a candidato, não exclui."*

- **Quem barra é a RPC `excluir_cargo(p_cargo_id)`**, `SECURITY DEFINER`, nesta ordem: sem sessão (`CA010`) · não é admin (`CA011`) · cargo inexistente (`P0002`) · **em edital** (`CA013`, nomeando os editais) · **com inscritos** (`CA014`, com a contagem) · **senha não recente** (`CA012`). Só então o `DELETE`.
- **"Em edital" são quatro tabelas**, as que têm FK RESTRICT para `cargos`: `edital_cargos`, `conteudo_programatico`, `criterios_desempate`, `documentos_investidura`. As FKs recusariam sozinhas, mas com 23503 cru; a RPC confere antes para a mensagem dizer **quais editais**. As FKs ficam como rede.
- **A senha é conferida pelo banco**, como em `encerrar_ocorrencias_unidade` (`20261128002649`): o JWT de login por senha traz `amr: [{"method":"password","timestamp":…}]`, e a RPC exige timestamp de no máximo 300 s. O `PasswordConfirmDialog` faz o `signInWithPassword` (é ele que renova o `amr`) e então chama a RPC. A senha nunca vai ao Postgres. ⚠️ Consequência aceita, a mesma de lá: quem entrou com senha há menos de 5 minutos exclui sem o diálogo, por chamada direta.
- **A tela antecipa a `CA013` com fidelidade:** `CargoComUso.editais` conta editais **distintos** nas **mesmas quatro tabelas** (embed de `edital_id` na listagem). Cargo em edital mostra *"Em edital — não excluível"* no lugar do botão; renomear segue livre (a `CG001` só olha inscritos). Há teste com o caso que a contagem ingênua erraria (cargo só no desempate), e ele foi falsificado.
- A recusa da RPC (corrida, senha errada) aparece **dentro** do diálogo, que fica aberto — `useExcluirCargo` não dá toast de erro para não repetir a mensagem.

> ⚠️ **Até 2026-12-17 esta seção dizia o oposto**, e o texto era: *"A confirmação NÃO pede senha, ao contrário de 'limpar edital'. Lá não há rede nenhuma; aqui o banco é a rede."* E também: *"Não há pré-check de uso no cliente, de propósito"*. A decisão do usuário trocou as duas coisas: a senha virou barreira (no banco), e a tela passou a esconder o Excluir de cargo em edital — antecipando a regra fielmente, não por conta simplificada.

⚠️ **`mensagemErroCargo` NÃO traduz `cargo_apelidos_cargo_id_fkey`**, e a ausência é deliberada: com CASCADE aquela FK nunca recusa nada. Havia um ramo entre 31/07 e 01/08. Há teste guardando a ausência, para ninguém "restaurar" o que parece faltando.

### `mensagemErroCargo` ganhou o ramo de nome duplicado

`cargos_nome_chave_key` ficou **fora** dela até 30/07, com bom motivo: só o `criarCargo` escrevia, e ele transforma duplicata em sucesso (D10). **O renomear mudou a premissa** — renomear para um nome existente viola o mesmo índice e não tem para onde escapar. ⚠️ Havia um teste afirmando *"NÃO traduz a violação de nome único"*; ele foi **reescrito**, não removido.

### 🔴 Cargo com INSCRITO é IMUTÁVEL (2026-08-01)

**Decisão do usuário:** *"A regra de bloqueio deve corresponder somente a condições de haver candidatos associados a esse cargo em algum edital."*

| Barreira | O quê |
|---|---|
| Trigger `check_cargo_nao_alteravel_com_inscritos` (`CG001`) | Recusa **renomear** cargo com inscritos. ⚠️ Até 2026-12-22 esta célula dizia *"Recusa qualquer UPDATE… trocar `ativo` também é recusado"* — valia até 2026-09-16, quando a migration `20260916184254` a estreitou para o **nome** (escolaridade e conselho precisavam se editar em cargo com inscrito) |
| `candidatos_cargo_id_fkey` RESTRICT | Inscrito barra a exclusão. ⚠️ Até 2026-12-17 era a **única** barreira; hoje a RPC `excluir_cargo` barra antes (CA014), e cargo em edital também não se exclui (CA013) |
| `cargo_apelidos_cargo_id_fkey` CASCADE | **Não barra**: o apelido é apagado junto. A tela avisa antes |

**Apelido não é menção para efeito de bloqueio.** Cargo com 5 textos memorizados e nenhum inscrito é renomeável e excluível.

#### 🔴 O que isso destrava — o defeito da regra larga era de MOMENTO

`salvarApelidos` grava a memória no **fim do passo 3** (`CandidatosImportar.tsx`), e só o **passo 4** escreve os inscritos. Sob a regra larga, o apelido recém-gravado **já tornava o cargo imutável** — antes de existir um único inscrito. A janela que este doc promete ("vai até o passo 3") fechava **dentro** do passo 3, pela mão do próprio assistente, e os 7 nomes com `¿` congelavam sem ninguém ter importado nada.

⚠️ **Observado no banco local em 01/08**, no estado deixado por uma execução do passo 3: 9 cargos, 9 apelidos, **0 candidatos** — os 9 imutáveis. **Esse estado não sobrevive a `db reset`:** o dump não traz cargo, apelido nem candidato, e as três tabelas voltam vazias. Para reproduzir, rode o passo 3.

**Agora a janela é a prometida: vai até a primeira importação que USE o cargo.** Depois disso o nome congela, e aí por um motivo real — há inscritos apontando para ele.

#### O que voltou de código

- **O aviso de CASCADE no diálogo de exclusão**, com 2 testes. Tinha saído em 31/07 por ser inalcançável; com a FK de volta a CASCADE, a perda voltou a ser possível.
- **`cargoTemMencao` virou `cargoTemInscritos`.** O nome importa: uma função chamada "menção" que ignora apelidos é a próxima leitura errada — é a armadilha nº 1 deste repo.
- A tela mostra **"Em uso por inscritos — não editável"** com cadeado (🔵 desde 2026-12-18, só o cadeado à vista; o texto, *"…não editável nem excluível"*, fica na dica e para o leitor de tela). O rótulo genérico ficaria ambíguo agora que uma linha pode exibir "Textos memorizados: 5" **e** os dois botões.

⚠️ **O ramo "N inscritos vão barrar" continua fora**, e deve continuar: o botão Excluir não aparece para cargo com inscrito.

### O que a página deliberadamente NÃO faz

- **Desativar (`cargos.ativo`)** — a coluna existe desde a etapa 1 e segue **sem consumidor**. Para "inativo" significar algo, o passo Cargos do assistente teria de parar de oferecer os inativos, e isso é mudança no fluxo de importação.
- **Fundir cargos duplicados** — reapontar candidatos e apelidos e só então apagar é operação em três tabelas e exige **RPC transacional**. Três chamadas soltas do cliente deixariam estado pela metade. Segue desenhada na etapa 7 do roadmap.
- **Botão "Voltar para Candidatos"** — 🔵 existia até 2026-12-17 e saiu com a promoção a módulo: num módulo próprio, voltar é o hub. Há teste afirmando a ausência, para ninguém o "restaurar" achando que falta.
