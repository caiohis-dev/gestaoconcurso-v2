# Módulo: Editais

> **Contrato do módulo.** Este arquivo deve bastar para implementar ou refatorar o módulo Editais sem reler o codebase. Se faltou algo, o defeito é deste doc — corrija-o junto com o código. Ver [`../../00-indice.md`](../../00-indice.md).

## Identidade

| | |
|---|---|
| **`id`** em `src/lib/modulos.ts` | `editais` |
| **Nome na UI** | Editais |
| **Papéis com acesso** | `superadmin`, `admin` — **não** coordenador |
| **Rota de entrada** | `/editais` (fixa, sem variação por papel) |
| **`prefixosRota`** | `['/editais']` |
| **`navLinks`** | um só: Editais → `/editais` (`showFor: ['admin','superadmin']`) |
| **Ícone** | `ScrollText` (lucide) |

Módulo criado em 2026-07-24 pelo tema "Editais como entidade" ([`../../../analises/concluidos/roadmap-editais.yaml`](../../../analises/concluidos/roadmap-editais.yaml)). Nasceu como link no header de *Aplicação de Provas* e **virou módulo próprio no mesmo tema**, por ajuste pedido no smoke — o card fica no hub, ao lado de Aplicação de Provas.

## O que o módulo é

O **edital** é o concurso: o documento sob o qual uma ou mais provas são aplicadas. Antes de 2026-07-24 ele não era entidade — era `provas.prova_edital`, um `CHAR(30)` de texto livre digitado a cada prova.

O **edital** é o **documento normativo do certame**, montado por capítulos dentro do sistema — e é também o registro sob o qual as provas são criadas.

> 🔵 **MUDOU em 2026-09-16, com a fatia 1 da v3.** Este parágrafo dizia: *"o edital é um MODELO, não uma fonte de verdade operacional. Ele carrega os valores que sugerem como uma prova nasce."* Era verdade enquanto o edital tinha 5 campos e servia só para sugerir o cabeçalho de uma prova. **Deixou de ser a descrição completa:** ele agora carrega metadados do certame e a estrutura do documento (`edital_capitulos`), e o alvo da v3 é gerar o edital publicável. Ver [`../../../analises/roadmap-editais-espinha-do-documento.yaml`](../../../analises/roadmap-editais-espinha-do-documento.yaml) e o índice das 12 fatias em [`../../../modulo_editais/00-Plano-v3.md`](../../../modulo_editais/00-Plano-v3.md).
>
> 🔴 **O que NÃO mudou, e não pode mudar:** a relação edital → prova continua sendo **sugestão, não fonte ao vivo**. Depois de criada, a prova é dona dos seus valores e o edital não a alcança mais. Quem "melhorar" isso fazendo a prova ler o edital ao vivo vai reescrever cabeçalhos de PDF de provas passadas retroativamente — ver a fronteira no fim deste arquivo, que segue valendo inteira.

## 📍 Onde o módulo está (2026-12-17)

> Foto datada; confira contra o git antes de agir. O que **falta** mora em dois roadmaps,
> não aqui: [`roadmap-editais-consertos.yaml`](../../../analises/roadmap-editais-consertos.yaml)
> (E1–E13) e [`roadmap-editais-melhorias.yaml`](../../../analises/roadmap-editais-melhorias.yaml)
> (M1–M15). O da exportação (fatia 12) está fechado, em
> [`concluidos/`](../../../analises/concluidos/roadmap-editais-exportacao.yaml).
> 🔵 Até 2026-12-17 este cabeçalho era de 16/11 e citava E1–E9 e M1–M11.

| | estado |
|---|---|
| **v3 (12 fatias)** | fatias 1 a 11 entregues e **no ar** desde a v3.0.0. Fatia 12 (exportação): etapas 1 a 4 (`b5b507d`, `97427e0`) e o cabeçalho/número da E2+M11 (`14e2641`) **no ar desde a v3.12.0**. 🔵 Até 2026-12-16 esta linha dizia *"fora de `main` e de produção"* — conferido por `git tag --contains`. 🟢 **Fatia 12 FECHADA em 2026-12-17**: a etapa 5 foi a E3. **A v3 está completa, 12 de 12.** ⚠️ Os consertos E4–E13 e a M5 estão em `dev`, não em produção, até a próxima release |
| **Edital modelo** | completo: 19 capítulos, 388 artigos, versão `1.7` (🔵 2026-12-18: a 1.7 troca os capítulos `anexos` e `desempate_e_resultado` — "disciplina" virou "área de prova", ver "Etapa 6"; 🔵 2026-12-18: a 1.6 troca o capítulo `prova_objetiva` — Quadro II por prova e área, tempos como campo, aprovação com variante "pode zerar", ver "Etapa 5 — o documento"; 🔵 2026-12-18: a 1.5 troca o molde de 4 artigos de `atribuicoes_dos_cargos` por UM artigo gerado, ver "As atribuições do cargo entram no edital"; a 1.4 marca 40 artigos com regra Sim/Não e acrescenta 13 variantes, ver "Artigo que só sai com uma resposta Sim/Não"; 🔵 2026-12-17: a 1.3 é a M13, 3 artigos da prova objetiva, ver "O Quadro II"; 🔵 2026-12-16: a 1.1 é a M5, 4 artigos dos capítulos 15 e 16, ver "O local de atendimento"; a 1.2 é a E12, 4 artigos territoriais marcados, ver "Artigo que só sai com outro capítulo") |
| **Exportação** | só Markdown, atrás do portão de confirmação nomeada. JSON e PDF adiados por decisão |
| **Verificado** | `npm test` 2468/130 (2026-12-17) · `tsc` · `lint:baseline` 51/51 · `build` · `docs:conferir`. 🟢 fatia 12 **conferida no navegador em 2026-11-20** (E1); 🟢 as **13** baterias SQL `edital-*` **rodadas em 2026-12-16** (E6): 142 vereditos `OK`, nenhum `ERROR`, nenhum vermelho, contra o banco local com as 183 migrations; 🟢 as **14** de novo em **2026-12-17** (M13), nenhum `FALHOU` nem `ERROR`, com as 189 |

**O próximo passo, nesta ordem** (consertos E1 → E2+M11 → E3):
1. ~~**E1:** conferir a fatia 12 no navegador.~~ 🟢 **Feita em 2026-11-20** (Playwright
   headless, banco local): tudo da lista passou; confirmou a E5 e abriu a **E9** (peso
   `2.5` com ponto no Quadro II). Detalhe em `feita_em_2026_11_20` da E1.
2. ~~**E2 + M11 juntas:**~~ 🟢 **Feitas em 2026-11-20** (detalhe em `feita_em_2026_11_20` das
   duas, nos roadmaps; seção "🔵 O cabeçalho e o número publicado" abaixo). Era: o cabeçalho do
   preâmbulo, que **não saía** na exportação, e o marcador do número imprimindo `NÚMERO/ANO`. As duas dependem da mesma convenção de
   `numero_edital`. 🟢 **Sufixo decidido em 2026-11-19:** vira **campo próprio**, e o número
   publicado se compõe de três partes — `004` + `2026` + `SMA` → `004/2026-SMA`, a forma
   medida nos publicados (*"Edital Nº. 002/2026-SMA"*). Coluna nova em `editais`; detalhe em
   `decidido_em_2026_11_19` da M11.
3. **E3:** montar o Edital 002 inteiro e comparar com o publicado. É o controle positivo que
   fecha a v3.

~~Depois disso, M1 a M3 (as três fontes de quadro que faltam) formam a próxima fatia.~~
🔴 **Congeladas por decisão do usuário em 2026-11-19** ("não toque agora"): M1, M2, M3, M4 e
M6 mudam o texto do modelo e não se executam — nem em parte — até ele reabrir. Fora da E1–E3,
o que segue livre são E4, E5 e E6 (independentes). A E7 foi **fechada** no mesmo dia: manter as
duas colunas do e-mail da vista.

🟢 **2026-12-16: E6, E4 e E5 feitas.** E6 — as baterias SQL do módulo rodadas, todas verdes. E4 — a
importação da abrangência virou a RPC `importar_abrangencia_da_unidade` (seção da territorialidade,
abaixo); ⚠️ tem **migration nova em `dev`**, fora de `main` e de produção até a próxima release.
E5 — a prévia mostra a faixa de falha no lugar do documento quando alguma consulta está em erro
(seção "Consulta que FALHA", abaixo). Livre agora: **E3 + E9** (as duas juntas, numa sessão dedicada).

🟡 **2026-12-16: E3 MONTADA E COMPARADA no banco local** — o 002 inteiro, exportado pela tela: dos 312
artigos pareados com o publicado, nenhum com número diferente. Oito achados aguardam triagem (dois
prováveis defeitos: o Quadro I sem código e carga horária, e o linter acusando "Todo"/"preencher");
estão em `montada_em_2026_12_16` da E3. 🔵 Triados no mesmo dia: o Quadro I virou o conserto
**E10**; título por edital, colunas do Quadro II (**necessária**), total do quadro de títulos e aviso
de capítulo desligado com dado viraram **M12–M15**; alínea minúscula é decisão. O lembrete de
redação que acusava "Todo"/"preencher" foi **consertado (E11)**, e os artigos territoriais vão
**sumir sozinhos** com o capítulo desligado (**E12**, decisão do usuário: a restrição é rara). A
fatia 12 fecha depois de E10 e E12.

🟢 **2026-12-17: M13 feita** (melhorias) — o Quadro II passou a trazer **total de questões e
mínimo para aprovação** por cargo, no formato longo e **sem a coluna de peso**; o mínimo arredonda
**para cima**; e o texto do modelo foi para a **versão 1.3**. Ver "🔴 O Quadro II: total e mínimo
para aprovação", na seção da matriz da prova.

🟢 **2026-12-17: fatia 12 FECHADA — a v3 do módulo está completa.** A condição acima se cumpriu
(E10, E11 e E12 feitas em 16/12), e a última exportação do 002 saiu com uma pendência só, e
verdadeira: o 002 não compensa o tempo de amamentação. O roadmap foi para
[`concluidos/`](../../../analises/concluidos/roadmap-editais-exportacao.yaml). A exportação é
**só Markdown**, por decisão — PDF e JSON não são pendência. O que a E3 achou e não é defeito
segue como melhoria: **M13** (Quadro II com total e mínimo, *necessária*), M12, M14, M15.

🟢 **2026-12-16: E12 feita.** Os 4 artigos territoriais do modelo saem sozinhos do documento com
`distribuicao_geografica` desligado, e não ocupam número. A marca é a coluna
`edital_itens.depende_do_capitulo`; o modelo foi para a **versão 1.2**. Ver "🔵 Artigo que só sai
com outro capítulo" abaixo. Controle no caso real: um edital novo absorvido da 1.2 e exportado
pela tela sai com **4 pendências a menos**, as quatro territoriais. O vencimento vira 2.2. O 002
exportado de novo sai idêntico byte a byte.

🟢 **2026-12-16: E10 e E9 feitas.** O Quadro I imprime **código e carga horária** (seção do Quadro I,
abaixo) e o peso por questão sai em pt-BR ("2,5"). 🔵 Desde a M13 (2026-12-17) o Quadro II não
imprime peso nenhum — a E9 vale para os outros números do documento. No mesmo passe apareceram duas coisas que a E3
não podia ver, porque montou o 002 por SQL: **habilitação e carga horária não tinham campo em tela
nenhuma**, e o editor do Quadro I **desfazia calado o campo recém-digitado**. As duas foram
consertadas no Quadro I. O mesmo padrão de gravação continua em outras 8 telas do módulo: é a
**E13**.

🟢 **2026-12-17: E13 feita — nenhum editor do módulo grava mais a linha inteira.** Medido no
navegador antes de mexer, com o resultado lido do banco: mudar um campo e sair dele direto para
outro controle da mesma linha (Tab+Tab, clique num interruptor, escolha num seletor) **perdia o
campo recém-digitado em 9 telas** — as 8 da lista e as **Ações afirmativas** (PcD, cotas,
lactantes), que a contagem original não pegou porque espalhavam `{ ...pcd, ...campos }`. No
**desempate** o estrago era outro: o seletor de disciplina devolvia a `ordem_prioridade` antiga no
meio dos três passos do "subir", e a troca de posição era recusada pelo índice único. Ver
"🔴 Edição grava só a coluna que mudou", logo abaixo.

### 🔴 Edição grava só a coluna que mudou (E13, 2026-12-17)

**A regra, para toda tela que salva campo a campo:** a edição manda `{ id, coluna }` (ou, nos
`upsert`, a chave do conflito e a coluna), **nunca** `{ ...linha, coluna }`. A linha em memória é
a da última leitura; a segunda gravação disparada antes da releitura carregava o valor ANTIGO do
primeiro campo e o desfazia. O PostgREST só escreve as colunas presentes no corpo — `update` e
`upsert` igualmente —, então o corpo parcial basta.

- **O tipo:** `Edicao<T>` e `ehEdicao` em `src/lib/gravacao-parcial.ts`. Os `salvar` dos hooks
  (`useInscricao`, `useTitulos`, `useConteudoProgramatico` (🔵 o `useProvaObjetiva` saiu na etapa 6),
  `useTerritorialidade`, `useInvestidura`, `useCronograma`, `useDesempate`) recebem
  `Edicao<Linha> | Criação`: com `id` é edição e aceita parcial; sem `id` é criação e exige as
  colunas que o banco pede. Os `upsert` de config (`titulos_config`, `inscricao_config`,
  `regras_pcd`/`_cotas_raciais`/`_lactantes`, `edital_cargos`; `provas_objetivas_config` até a etapa 6) já
  aceitavam parcial — ali o conserto foi só na tela.
- **A taxa de inscrição** grava em `edital_cargos`: mandava a linha inteira do cargo, que
  regravaria vagas e carga horária com o que o cache tivesse. Hoje manda `{ cargo_id, taxa_inscricao }`.
- 🔵 **`cronograma_etapas.created_by` deixou de ser regravado na edição.** Até 17/12 o `salvar`
  do cronograma carimbava quem editou por último num campo que é de criação.
- **O teste:** `src/components/editores-do-edital.gravacao.ui.test.tsx`, um caso por tela,
  com o corpo EXATO (`toEqual`) da gravação do segundo controle. O mock devolve sempre a linha
  antiga, como uma releitura que ainda não chegou. Falsificado voltando cada tela ao
  espalhamento: os 10 casos caem; a taxa e o `created_by` foram falsificados à parte, porque
  ficam atrás de outra asserção.
- ⚠️ **O que continua igual:** a gravação do capítulo (`gravarCapitulo`, um interruptor só por
  linha) e o `created_by` de `edital_capitulos`, que o `upsert` também regrava a cada mudança.
  Nenhum dos dois perde o que o usuário digitou.

🟢 **2026-12-16: M5 feita** (melhorias) — três campos novos e o modelo na versão 1.1, corrigindo um
defeito do texto: ver "🔴 O local de atendimento NÃO é o órgão demandante", abaixo.

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/pages/Editais.tsx` (~150 l.) | A página. **Não guarda a si mesma** desde 2026-07-26 — o papel é declarado na rota (`RequireAcesso papeis={["admin"]}`). Grid de `Card`s, um por edital, com ações editar/excluir e `AlertDialog` de confirmação de exclusão |
| `src/components/EditalDialog.tsx` (~180 l.) | Form de criação/edição (react-hook-form + Zod). Serve aos dois modos, distinguidos por `edital` ser passado ou não |
| `src/hooks/useEditais.tsx` (144 l.) | React Query: `editais`, `create`, `update`, `delete` + os `isXxx` de pending. Interfaces `Edital`, `EditalInsert`, `EditalUpdate` |
| `supabase/migrations/20260724170000_create_editais_and_prova_edital_fk.sql` | O schema original — tabela, índice único, RLS, trigger, e a FK em `provas` |
| `supabase/migrations/20260916173801_editais_metadados_e_capitulos.sql` | 🔵 **v3 fatia 1** — os metadados do certame em `editais` e a tabela `edital_capitulos` |
| `src/pages/EditalStudio.tsx` | 🔵 **v3** — a tela de autoria, rota `/editais/:editalId`, três painéis |
| `src/hooks/useEdital.tsx` | 🔵 **v3** — um edital + seus capítulos; grava capítulo por **upsert** |
| `src/lib/edital-capitulos.ts` | 🔵 **v3** — o catálogo canônico: 19 elementos, dos quais **17 numerados** |
| `src/lib/edital-numeracao.ts` | 🔵 **v3** — função pura: numeração de CAPÍTULO e referência por `chave` |
| `src/lib/edital-itens.ts` | 🔵 **v3** — função pura: numeração de ITEM e referência por âncora |
| `src/lib/edital-cotas.ts` | 🔵 **v3 fatia 2** — função pura: a reserva de PCD e cotas raciais |
| `src/lib/edital-cronograma.ts` | 🔵 **v3 fatia 3** — função pura: etapas, precedência e fim de semana |
| `src/lib/edital-acoes-afirmativas.ts` | 🔵 **v3 fatia 4** — função pura: a data de corte DERIVADA |
| `src/components/ProvaObjetiva.tsx` · `src/hooks/useProvasDoEdital.tsx` · `src/lib/edital-provas.ts` + testes | 🔵 **2026-12-18 (Prova Objetiva nova, etapa 3)** — o painel do capítulo `prova_objetiva`: áreas, provas e regra geral. Ver "Etapa 3 — a tela, sem arrasto" |
| `src/components/QuadroDasProvas.tsx` · `src/components/CamposDaProvaObjetiva.tsx` | 🔵 **2026-12-18 (etapa 4)** — o quadro de arrasto (peças × cartões "Prova N") e os dois controles compartilhados. Ver "Etapa 4 — o arrasto" |
| `supabase/migrations/20260916194709_editais_prova_objetiva.sql` | 🔵 **v3 fatia 5** — matriz, disciplinas e vista. 🔵 `provas_objetivas_config` e `provas_disciplinas` **saíram** na etapa 6 (`20261218232939`); `regras_vista_prova` fica (bateria `docs/bateria-edital-vista-prova.sql`) |
| `src/hooks/useAcoesAfirmativas.tsx` · `src/components/AcoesAfirmativas.tsx` | 🔵 **v3 fatia 4** |
| `supabase/migrations/20260916193309_editais_acoes_afirmativas.sql` | 🔵 **v3 fatia 4** — PCD, cotas e lactantes |
| `src/hooks/useCronograma.tsx` · `src/components/CronogramaEtapas.tsx` | 🔵 **v3 fatia 3** |
| `src/lib/edital-cronograma-formulario.ts` | 🔵 2026-12-17 — o formulário de datas: as 22 etapas em linhas, e o rascunho que só grava o que cabe na CHECK |
| `src/lib/gravacao-parcial.ts` · `src/components/editores-do-edital.gravacao.ui.test.tsx` | 🔴 **E13** — `Edicao<T>`/`ehEdicao`: a edição grava só a coluna que mudou; o teste prova tela a tela |
| `supabase/migrations/20260916191028_editais_cronograma_etapas.sql` | 🔵 **v3 fatia 3** — `cronograma_etapas` |
| `src/hooks/useEditalCargos.tsx` | 🔵 **v3 fatia 2** — o Quadro I; escreve em `edital_cargos`. 🔴 Desde 2026-12-18 lê a **cópia** do cargo (`cargo_nome`, `cargo_escolaridade_minima`, `cargo_conselho_classe_obrigatorio`, `descricao_sumaria`), nunca a manda no upsert, e tem `puxarDoCadastro`. 🔵 Devolve o Quadro I em **ordem alfabética** pelo nome (`cargosEmOrdem`) |
| `src/hooks/useAtribuicoesDoEdital.tsx` + teste | 🔵 **2026-12-18** — `useAtribuicoesDoEdital` (a cópia das atribuições de todos os cargos do edital, numa consulta), `useDadosDasAtribuicoes` (cargos na ordem do Quadro I + atribuições; `undefined` enquanto carrega) e, desde a etapa 5, `useEdicaoDasAtribuicoesDoEdital` (as escritas na cópia) |
| `src/components/AtribuicoesDosCargos.tsx` + teste | 🔵 **2026-12-18 (etapa 5)** — o painel do capítulo `atribuicoes_dos_cargos`: um cartão por cargo, editor compartilhado com o cadastro (`EditorDeAtribuicoes.tsx`). Ver "Etapa 5 — a tela" |
| `src/lib/edital-atribuicoes.ts` + teste | 🔵 **2026-12-18 (modelo 1.5)** — `expandirArtigosGerados` (o artigo gerado vira um bloco por cargo, antes da numeração), `cargosEmOrdem` e `pendenciasDasAtribuicoes` (as 3 regras do portão) |
| `src/components/QuadroDeCargos.tsx` | 🔵 **v3 fatia 2** — o primeiro capítulo com parâmetro estruturado. 🔴 Desde 2026-12-18 é o **único** arquivo do edital que lê o catálogo: para o seletor de acrescentar e para comparar com a cópia (aviso + "Puxar do cadastro"). 🔵 Remover pede **confirmação** dizendo quantas atribuições vão junto (etapa 5) |
| `src/lib/cargo-no-edital.ts` | 🔴 2026-12-18 — `divergenciaDoCadastro` (o que mudou no cadastro desde a inclusão) e os rótulos de escolaridade/conselho |
| `supabase/migrations/20261218101146_edital_cargos_copia_do_cargo.sql` | 🔴 **2026-12-18** — a cópia do cargo no edital: as três colunas, o trigger que copia na inclusão, a recusa de editá-la (`EC001`/`EC002`) e a RPC `puxar_cargo_do_cadastro`. Bateria: `docs/bateria-edital-cargos-copia.sql` (14 casos) |
| `supabase/migrations/20261218155620_edital_cargo_descricao_e_atribuicoes.sql` | **2026-12-18** — a cópia EDITÁVEL da descrição (`edital_cargos.descricao_sumaria`) e das atribuições (`edital_cargo_atribuicoes`), importadas na inclusão. Bateria: `docs/bateria-edital-cargo-atribuicoes.sql` (26 casos). Ver "As atribuições do cargo entram no edital" |
| `supabase/migrations/20261218160843_edital_itens_artigo_gerado.sql` | **2026-12-18** — `tipo = 'gerado'` + `edital_itens.gerado_de` (CHECKs `chk_edital_item_gerado`, bicondicional, e `chk_edital_item_gerado_de`, domínio fechado), e `aplicar_edital_modelo` copiando a coluna. Bateria: `bateria-edital-modelo.sql` CASOS 2h, 13–13e |
| `supabase/migrations/20261218160953_modelo_edital_versao_1_5_atribuicoes_geradas.sql` | **2026-12-18** — modelo 1.5: troca o capítulo `atribuicoes_dos_cargos` (guardada pelo md5 da 1.4, `56206915…`) |
| `supabase/migrations/20261218224813_modelo_edital_versao_1_6_prova_por_area.sql` | **2026-12-18 (Prova Objetiva nova, etapa 5)** — modelo 1.6: troca o capítulo `prova_objetiva` (guardada pelo md5 da 1.5, `abaabb16…`), 43 artigos. Bateria: `bateria-edital-modelo.sql` CASOS 12b e 15, `bateria-edital-regras.sql` CASO 8 |
| `supabase/migrations/20261218232939_editais_conteudo_e_desempate_por_area.sql` | **2026-12-18 (Prova Objetiva nova, etapa 6)** — ementa e critério de desempate apontam para a ÁREA (`area_id`, FK composta RESTRICT); apaga as ementas e os critérios por disciplina existentes (decisão U); dropa `provas_disciplinas` e `provas_objetivas_config`. Baterias: `bateria-edital-conteudo.sql`, `bateria-edital-desempate.sql`, `bateria-edital-vista-prova.sql` |
| `supabase/migrations/20261218232942_modelo_edital_versao_1_7_area_de_prova.sql` | **2026-12-18 (etapa 6)** — modelo 1.7: troca `anexos` (md5 `1b5eef36…`, 6 artigos) e `desempate_e_resultado` (md5 `8ca3da80…`, 19 artigos); a versão só sobe se as **duas** trocas acontecerem. Bateria: `bateria-edital-modelo.sql` CASO 16 |
| `supabase/migrations/20261222225813_cargo_codigo_grupo_carga_horaria.sql` | 🔵 **2026-12-22** — a carga horária vem do cadastro do cargo na inclusão (trigger AFTER INSERT `edital_cargo_copia_a_carga_horaria`, cópia editável) e `chk_edital_cargo_carga_unidade` vai a 6 valores. Bateria: `docs/bateria-cargo-carga-horaria.sql`. Ver "Habilitação e carga horária" no Quadro I |
| `src/components/ConteudoProgramatico.tsx` · `src/hooks/useConteudoProgramatico.tsx` · `src/lib/edital-conteudo.ts` + testes | 🔵 **v3 fatia 10; reescritos na etapa 6** — a ementa por área. Ver "Etapa 6" |
| `src/components/CriteriosDeDesempate.tsx` · `src/hooks/useDesempate.tsx` · `src/lib/edital-desempate.ts` + teste | 🔵 **v3 fatia 11; a área desde a etapa 6** |
| `src/hooks/edital-nao-le-catalogo-de-cargos.test.ts` | 🔴 2026-12-18 — teste de estrutura: quem usa `useEditalCargos` não chama `useCargos` (exceção: `QuadroDeCargos`) |
| `supabase/migrations/20260916184254_editais_cargos_vagas_e_cg001_por_nome.sql` | 🔵 **v3 fatia 2** — `edital_cargos`, as colunas de `cargos`, e a CG001 estreitada |
| `src/lib/edital-linter.ts` | 🔵 **v3** — função pura: as regras determinísticas, sem LLM |
| `src/lib/edital-documento.ts` | 🔵 **fatia 12, 2026-11-16** — função pura: o **documento montado** (capítulos incluídos, artigos numerados, os 4 marcadores resolvidos, quadros como linhas). A prévia e a exportação desenham ISTO; ver a seção própria abaixo |
| `src/hooks/useDocumentoDoEdital.tsx` | 🔵 **fatia 12** — junta todas as consultas (quadros **e anexos**) e devolve o documento montado; `undefined` até TUDO chegar |
| `src/lib/edital-anexos.ts` | 🔵 **fatia 12, etapa 2** — função pura: numeração de ANEXO e de QUADRO, e os marcadores `{{anexo:}}`/`{{quadro:}}` |
| `src/components/AnexoDoEdital.tsx` | 🔵 **fatia 12, etapa 2** — desenha um anexo (conteúdo programático ou abrangência) na prévia |
| `src/lib/edital-markdown.ts` | 🔵 **fatia 12, etapa 3** — função pura: o documento montado em Markdown, com a numeração como TEXTO escapado. 🔵 Desde a etapa 5 da Prova Objetiva nova, quadro com `quebraNaCelula` sai em **tabela em grade** (`tabelaEmGrade`) |
| `src/lib/edital-docx.ts` + `edital-docx.test.ts` | 🟢 **2026-12-20 (roadmap do .docx, concluído; v3.20.0)** — o documento montado em .docx, a quarta projeção, baixado pelo botão "Exportar .docx" do Studio (`ExportarEdital`). Ver "O .docx" logo abaixo de "O Markdown" |
| `src/lib/edital-exportacao.ts` | 🔵 **fatia 12, etapa 4** — função pura: o PORTÃO (`pendenciasDaExportacao`, `avaliarExportacao`) e o nome do arquivo |
| `src/lib/edital-conferencias.ts` | 🔵 **fatia 12, etapa 4** — função pura: as DEZ conferências de painel juntas (`conferenciasDoEdital`), e as entradas que os painéis montavam no JSX (`cargosComTaxa`, `entradaDasAcoes`…), que hoje os painéis e o portão chamam |
| `src/hooks/useConferenciasDoEdital.tsx` | 🔵 **fatia 12, etapa 4** — o dado dos dez painéis; `undefined` até tudo chegar |
| `src/components/CamposDoEdital.tsx` | 🔵 **2026-11-16** — o botão "Campos do edital" no alto de cada capítulo: todo `{{campo:}}`, com rótulo, marcador copiável, onde se preenche e o valor atual |
| `src/components/VistaDaFolha.tsx` · `src/hooks/useVistaDeProva.tsx` | 🔵 **2026-11-16** — o editor de `recursos_prova_objetiva`: e-mail e interstício da vista. Até então NENHUMA tela escrevia `regras_vista_prova` |
| `src/hooks/useConsultasComErro.tsx` | 🔵 **fatia 12, etapa 4** — as consultas ATIVAS da tela em erro, lidas do cache do React Query. Usado pelo portão da exportação e, desde 2026-12-16 (E5), pela prévia |
| `src/components/ExportarEdital.tsx` | 🔵 **fatia 12, etapa 4** — o botão "Exportar" do Studio e o diálogo de confirmação nomeada |
| `src/components/QuadroDoArtigo.tsx` | 🔵 **v3** — desenha um `QuadroMontado`. 🔵 Até 2026-11-16 eram cinco componentes, cada um buscando o próprio dado e montando as linhas no JSX |
| `src/hooks/useQuadrosDoEdital.tsx` | 🔵 **v3** — `useDadosDosQuadros` (o dado dos cinco quadros, `undefined` enquanto carrega) e `useLinhasPorFonte` (a contagem para a regra `quadro-sem-dado`). 🔵 Faltava nesta tabela até 2026-11-16 |
| `src/lib/edital-campos.ts` | 🔵 **2026-09-18** — o TERCEIRO marcador: `{{campo:chave}}`, o dado variável no texto |
| `src/hooks/useCamposDoEdital.tsx` | 🔵 **2026-09-18** — a única peça do mecanismo que fala com o banco; agrega hooks que já existem |
| `src/components/DadosDoEdital.tsx` | 🔵 **2026-09-18** — o editor do `preambulo`; **fecha o buraco da fatia 1**, em que `salvarMetadados` não era chamado por tela nenhuma |
| `supabase/migrations/20260918103305_editais_campos_escalares_do_documento.sql` | 🔵 **2026-09-18** — as 5 colunas que faltavam |
| `src/hooks/useAvisarAoSair.tsx` | 🔵 **2026-09-18** — o aviso do navegador ao fechar a aba com rascunho |
| `src/hooks/useModeloPadrao.tsx` | 🔵 **2026-09-18** — o edital modelo e a absorção dele |
| `src/hooks/useTerritorialidade.tsx` · `src/components/TerritorialidadeELotacao.tsx` | 🔵 **v3 fatia 7** — unidades de lotação, a distribuição do Quadro II e a abrangência do Anexo I (leitura em fatias). 🔵 Faltava nesta tabela até 2026-12-16 |
| `supabase/migrations/20261216231345_importar_abrangencia_da_unidade.sql` | 🔵 **E4, 2026-12-16** — a RPC que importa o Anexo I de uma unidade numa transação. Bateria: `docs/bateria-edital-abrangencia-importar.sql` |
| `src/components/FaixaDoModeloPadrao.tsx` | 🔵 **2026-09-18** — os três estados da faixa do modelo |
| `supabase/migrations/20260918183433_editais_modelo_padrao_e_clonagem.sql` | 🔵 **2026-09-18** — o modelo, os 2 triggers e a RPC de clonagem |
| `src/lib/edital-modelo/tipos.ts` · `index.ts` | 🔵 **rodada 2** — a espinha do texto do modelo: tipos, índice, `sqlDoCapitulo` |
| `src/lib/edital-modelo/<chave>.ts` | 🟢 **19 arquivos, um por capítulo** — o texto do modelo, autorado em TS. Completo em 2026-09-19 |
| `supabase/migrations/…_modelo_edital_<chave>.sql` | 🟢 **uma por rodada, 18 no total** — GERADAS dos arquivos acima; a última traz `prova_de_titulos` e `anexos` juntos |

Não há Edge Function nem view neste módulo: é CRUD direto via PostgREST, contido pela RLS. 🔵 **Nem RPC** — e isso foi decidido na implementação, contra o que o roadmap previa: ver "A linha de capítulo é um override" abaixo.

## 🔴 O documento: capítulos e numeração calculada (v3, 2026-09-16)

**O número de um capítulo NUNCA é guardado.** Capítulo condicional que não entra não ocupa número, e todos abaixo sobem. Medido nos três editais reais da FEVRE:

| | capítulos | territorialidade | títulos | PCD cai em |
|---|---|---|---|---|
| Edital 002/2026 | 16 | não | sim | **7** |
| Edital 003/2026 | 15 | não | não | **7** |
| Edital 004/2026 | 16 | **sim** | não | **8** |

O mesmo capítulo em três posições. O catálogo tem **19 elementos — 17 numerados** mais o preâmbulo e os anexos, que entram no documento e não recebem número (⚠️ contá-los daria 19, e ignorá-los daria 18: os dois erros já foram cometidos no planejamento).

O Edital 002 publicado carrega o resíduo de numerar à mão: uma linha solta **`"10. e seus subitens"`** dentro do capítulo 7. Por isso **referência cruzada aponta para a `chave`** (`{{cap:vagas_pcd}}`), e o número é resolvido na renderização. Referência que não resolve vira marcador visível `[?chave]` — nunca some, nunca inventa número.

**O catálogo vive em CÓDIGO**, não no banco: versionado, revisável em diff, testável como dado puro.

### 🔴 O ITEM também é numerado pelo sistema — e é ele que as referências usam

**Medido nos três editais reais em 2026-09-16, e o resultado inverteu a prioridade:**

| | referências a item/subitem | referências a capítulo |
|---|---|---|
| Edital 002/2026 | 32 | **0** |
| Edital 003/2026 | 29 | **0** |
| Edital 004/2026 | 34 | **0** |

**95 referências cruzadas, nenhuma para capítulo.** Todas para item (*"nos termos do subitem 10.13"*). E o resíduo que originou o módulo — `"10. e seus subitens"` no Edital 002 — é uma referência **de item**. Numerar só o capítulo resolveria o caso que não acontece.

Volume: ~270 a 330 itens por edital, em até 3 níveis, mais alíneas em letra.

🔵 **MUDOU em 2026-09-16 (migration `20260916225307`).** Este trecho dizia: *"o capítulo continua sendo **um campo de texto**, escrito como lista… sem tabela nova, sem editor de árvore"*. **Cada artigo virou um registro em `edital_itens`**, com input próprio na tela. A medição acima **continua valendo** — é ela que justifica numerar item — e a numeração continua calculada. Mudou só **onde o artigo mora**, e com isso três coisas que o texto corrido não permitia:

| | |
|---|---|
| **O banco garante** | âncora única por edital (`edital_itens_ancora_key`), em vez de uma regra de linter que valia só para quem passasse pela tela |
| **O linter aponta o ARTIGO** | *"o item 12.4 tem data não preenchida"*, e não *"o capítulo Do Cronograma tem…"* — que é exatamente onde o defeito do Edital 004 está |
| **A tabela cabe no documento** | um artigo `tipo = 'quadro'` aponta para o dado estruturado que renderiza ali (ver a seção própria abaixo) |

**Como se escreve.** Um input por artigo; quem redige **não digita número**. Os botões `↑ ↓ → ←` movem e aninham. Num capítulo 7 a lista vira `7.1`, `7.2`, `7.2.1`, alínea `a)`, `7.3`. **Inserir artigo no meio renumera tudo abaixo sozinho** — e a referência `{{item:laudo}}` acompanha, porque aponta para a âncora, não para o número.

Três tipos de artigo, e os três existem nos editais reais:

| `tipo` | | numerado? |
|---|---|---|
| `item` | o artigo comum | ✅ |
| `prosa` | parágrafo sem número — o Edital 002 tem um entre o 6.6 e o 6.7 | ❌ |
| `quadro` | a tabela gerada; `texto` é só a legenda | ✅ (o Quadro I é o item **2.1** no Edital 002) |

⚠️ **Só `**negrito**` é formatação.** Medido: 265 marcadores no Edital 004 e **nenhum outro recurso** nos três. `src/lib/edital-texto.ts` devolve **segmentos**, não HTML — assim o React escapa tudo e não há sanitização para alguém esquecer.

⚠️ **Colar vários artigos de uma vez** existe porque um edital real tem de 270 a 330 artigos. O parser de sempre (`parsearCapitulo`) deixou de numerar e virou só essa porta de entrada — a numeração passou a ter um dono só, `numerarItens`.

⚠️ **A indentação da colagem é tolerante** (3 espaços contam como 1 nível), de propósito: perder um artigo por um espaço a mais seria pior que o nível errado, que a lista mostra na hora.

**As duas resoluções de referência convivem:** `{{cap:chave}}` para capítulo e `{{item:ancora}}` para artigo. As duas viram marcador visível (`[?…]`) quando não resolvem — nunca somem, nunca inventam número. Ver `src/lib/edital-itens.ts`.

### 🔵 O campo do artigo: altura do texto, "Marcadores ↔ Valores" e destaque (2026-12-19)

Pedido do usuário: o campo abrir **do tamanho do texto**, um botão que troque **marcador por
valor e vice-versa**, e o que é variável **destacado**. Tudo em `ArtigosDoCapitulo.tsx`
(`CorpoDoArtigo`), então vale para todos os capítulos. Nada mudou no banco.

| peça | o que faz |
|---|---|
| `useAlturaDoTexto` | a altura do `<textarea>` é a do conteúdo, a cada tecla e quando a **largura** muda (`ResizeObserver`). ⚠️ Não é `field-sizing: content`: o Firefox não o suporta. A legenda do quadro (um `Input`) ficou como estava |
| o alternador | **um por capítulo**, no alto da lista ("Mostrar o texto com: Marcadores · Valores"). Trocar de capítulo volta a Marcadores. Com o contexto `undefined` (carregando), "Valores" fica desabilitado e diz "carregando…" |
| modo **Valores** | o artigo vira bloco **somente leitura** (`role="textbox"`, `aria-readonly`), com os **seis** marcadores resolvidos — capítulo, item, anexo, quadro, campo e redigir — e o negrito aplicado. Clicar (ou Enter) volta a Marcadores com o foco naquele artigo |
| modo **Marcadores** | o campo de sempre, com uma camada atrás (`aria-hidden`) que pinta cada `{{…}}` |
| as cores | azul claro = veio de marcador; vermelho claro = não resolve (`[?…]`) ou falta redigir. No modo Valores o trecho também vai em **itálico** (decisão do usuário: itálico com fundo azul — o negrito se confundiria com o `**negrito**` do documento) |

🔴 **O modo Valores é somente leitura de propósito.** Editar o texto resolvido apagaria o
marcador e gravaria o valor fixo — exatamente o defeito que o `{{campo:}}` existe para impedir.

🔴 **A tela mostra o que a PRÉVIA mostra — não uma segunda resolução.** Três peças garantem isso:

- **O contexto é o da montagem.** `contextoDeResolucao` (`edital-documento.ts`) foi extraída de
  `montarEditalCompleto`, que passou a chamá-la; `useDocumentoDoEdital` devolve o `contexto`
  (`undefined` junto com o documento) e o `PainelDoCapitulo` o repassa. Mesmo cache da prévia.
- **Os trechos não resolvem nada por conta própria.** `segmentarResolucao` entrega cada marcador,
  sozinho, ao resolvedor real do seu passo, na mesma ordem da cadeia, e só embrulha a saída num
  par de caracteres de uso privado (U+E000/U+E001) para saber de onde veio cada pedaço. No fim
  compara o texto e o negrito com `resolverMarcadores` + `segmentarNegrito`; se divergir, a tela
  mostra o texto da cadeia **sem destaque**. Diverge só com marcador montado por concatenação
  (`{{item:{{cap:x}}}}`): a cadeia resolve o capítulo e depois acha `{{item:2}}`.
- **O teste do modelo inteiro** (`edital-documento-trechos.test.ts`): nos 388 artigos, com todos
  os valores e com os valores carregando, a tela escreve letra por letra e negrito por negrito o
  que a prévia escreve. E a marcação **nunca desiste** no modelo, senão o destaque sumiria calado.

⚠️ **O contexto vem do que está GRAVADO, e o texto do artigo é rascunho.** O modo Valores resolve
o rascunho (o que está digitado). A âncora em rascunho entra por cima com
`sobreporAncorasDoRascunho`: só os artigos cuja âncora mudou são tocados (a gravada sai, a nova
entra com o número que a tela calcula), a nova **não toma** a de outro artigo, e com o capítulo
desligado ela não entra, porque o documento não a tem. Sem isso, `{{item:nova}}` sairia
`[?item:nova]` até o "Salvar capítulo".

🔴 **A camada do modo Marcadores tem de quebrar as linhas EXATAMENTE como o campo**, senão o fundo
cai na palavra errada — e destaque deslocado é pior que nenhum. Por isso ela copia borda (só que
transparente), padding, fonte (`text-sm`), `pre-wrap` + `break-words`, o campo não tem barra de
rolagem (a altura automática a dispensa), e **só cor de fundo**: itálico, negrito ou padding
horizontal num `<span>` mudam a largura e desalinham o resto. `marcadoresDoTexto` devolve o texto
**cru**, letra por letra (`**` incluído). O teste de UI afirma que o texto da camada é igual ao do
campo, mas **o jsdom não calcula layout**: o alinhamento em si foi conferido no Chromium em
2026-12-19, sobrepondo a camada em vermelho ao texto do campo (artigo longo, quebra de linha,
palavra sem espaço forçando quebra e `\n` no fim). **Firefox e Safari não foram conferidos.**
Sem contexto, todo marcador sai na cor neutra (azul), nunca no vermelho de "não resolve".

### 🔵 O documento MONTADO — uma montagem, várias projeções (fatia 12, 2026-11-16)

Até 16/11 o documento só existia **desenhado**: a prévia numerava, resolvia os marcadores e
montava os quadros dentro de componentes React, cada quadro buscando o próprio dado. Nada disso
era alcançável por um exportador, e fazê-lo remontar o documento criaria uma **segunda
montagem** — que diverge da prévia no dia em que uma das duas for corrigida.

Desde então a montagem mora em `src/lib/edital-documento.ts`, pura, e a prévia é **uma
projeção** dela, e o Markdown (`edital-markdown.ts`, etapa 3) é outra:

| peça | o que faz |
|---|---|
| `resolverMarcadores` | a cadeia dos marcadores. Saiu do `EditalStudio` sem mudar de comportamento. ⚠️ Esta linha dizia "4 marcadores, capítulo → item → campo → redigir" até 2026-12-19: desde a etapa 2 são **seis**, com anexo e quadro depois de item (ver abaixo) |
| `contextoDeResolucao` | 🔵 2026-12-19 — o contexto com que a montagem resolve (números de capítulo, âncoras, anexos, quadros e valores), extraído de `montarEditalCompleto` para a tela de artigos usar o mesmo. Ver "O campo do artigo" |
| `segmentarResolucao` · `marcadoresDoTexto` · `sobreporAncorasDoRascunho` | 🔵 2026-12-19 — o texto resolvido em trechos (modo Valores), o texto cru em trechos (a camada do campo) e as âncoras em rascunho por cima do contexto. Ver "O campo do artigo" |
| `quadroDeCargos` · `matrizDaProva` · `quadroDeTitulos` · `vagasPorArea` · `quadroDoCronograma` | uma função por fonte: dado cru → `{ colunas, linhas }`, ou `pendencia` nomeada quando não há linha |
| `montarEditalCompleto` | capítulos **incluídos**, artigos que saem (`itensQueSaem`, E12) numerados por `numerarItens`, texto resolvido, quadros montados |
| `useDocumentoDoEdital` | o hook: `undefined` até capítulos, artigos, valores dos campos e quadros chegarem. 🔵 Desde 2026-12-19 devolve também o `contexto`, com a mesma regra |

🔴 **Não reimplemente nada disso num formato de saída.** Uma célula de quadro é texto com
`**negrito**` — a mesma marcação dos artigos —, e cada formato só decide como desenhá-la.

🔴 **`undefined` enquanto carrega, nunca listas vazias** — vale para `useDadosDosQuadros` e
para o documento. Lista vazia quer dizer "este edital não tem linha" e faz o quadro sair como
pendência. ⚠️ **Isto corrigiu um defeito:** `useLinhasPorFonte` devolvia zeros durante a carga,
contra a doutrina do próprio linter (*"ausente = não carregado, a regra não roda"*), e o painel
acusava `quadro-sem-dado` em todos os quadros no primeiro frame.

🔵 **Os dois anexos entraram na etapa 2 (mesmo dia).** Este parágrafo dizia que o conteúdo
programático e as áreas de abrangência *"existem só como editores"* e não apareciam na prévia.
Hoje saem no documento montado, depois do último capítulo — ver a seção seguinte.

### 🔵 ANEXOS e QUADROS numerados pelo sistema (fatia 12, etapa 2, 2026-11-16)

É a numeração de capítulo um nível abaixo, e foi medida: o conteúdo programático é Anexo I no
002 e no 003 e **Anexo II no 004**, porque lá a abrangência entra antes; e o 004 publicou **dois
"Quadro II"**. Os dois números são calculados em `src/lib/edital-anexos.ts`:

| | regra |
|---|---|
| **anexos** | catálogo fixo, nesta ordem: abrangência (só com `distribuicao_geografica` incluído) e conteúdo programático. 🔴 **Os dois dependem do capítulo `anexos` incluído** — desligá-lo não pode deixar um Anexo I depois de um corpo que não o anuncia |
| **quadros** | `Quadro I, II…` pela ordem de aparição no documento inteiro, só em capítulos incluídos (senão a sequência teria buraco) |
| **o cronograma** | NÃO é anexo numerado em nenhum dos três publicados: é um quadro dentro do capítulo `anexos` |

**Dois marcadores novos**, com a mesma forma de `{{item:}}` — devolvem **só o número**, e o
texto escreve a palavra: `Anexo {{anexo:conteudo_programatico}}`, `Quadro {{quadro:ancora}}`. O
de quadro aponta pela **âncora do artigo de quadro**; âncora de artigo comum não serve. O que não
resolve vira `[?anexo:…]`/`[?quadro:…]`, e o linter acusa (`referencia-de-anexo-quebrada`, que
distingue typo de anexo desligado, e `referencia-de-quadro-quebrada`). A cadeia passou a ter
**seis** passos: capítulo → item → anexo → quadro → campo → redigir.

⚠️ **O texto do modelo NÃO foi alterado, por decisão do usuário (16/11):** continua *"como anexo
deste Edital"*, sem número. O mecanismo está pronto; quem quiser citar edita pela tela. Mudar o
modelo exigiria migration sobre o texto dele, e a guarda `NOT EXISTS` por capítulo faria uma
migration nova ser no-op onde o capítulo já existe.

**A forma dos anexos segue os publicados:** ementas comuns primeiro, marcadas *"(comum a todos os
cargos)"* (Edital 002), depois cada cargo na ordem do Quadro I sob *"Cargo: …"* (004); ruas
numeradas por unidade, agrupadas por bairro, unidades na ordem da distribuição de vagas. Ementa
de cargo fora do Quadro I e unidade com rua sem vaga **vão para o fim, não somem**. Anexo sem
nenhuma linha vira **pendência nomeada**.

⚠️ **Consulta que FALHA ainda é lida como vazia pelos hooks.** Eles devolvem `data ?? []` e não
expõem o erro, então o documento montado sai com o quadro "sem linha". **As duas telas que o
desenham se protegem pelo mesmo `useConsultasComErro`:** a exportação recusa antes de montar
(etapa 4, ver "O PORTÃO da exportação"), e 🔵 **desde 2026-12-16 (E5) a prévia também** — com
consulta ativa em erro, `ConteudoDaPrevia` (em `EditalStudio.tsx`) mostra uma faixa nomeando a
consulta **no lugar** do documento, nunca junto: não há como saber quais pendências a falha
inventou. A faixa vem antes do spinner, porque se a falha é a do próprio edital o documento nunca
chega. Herda a regra do portão: uma consulta ativa da tela que não alimenta o documento também
esconde a prévia — o erro sobra para o lado seguro. Teste: `EditalStudio.previa.ui.test.tsx`.
🔵 Até 16/12 este parágrafo dizia *"Para a prévia é tolerável… A prévia continua sem essa
distinção"*.

### 🔵 O Markdown — a numeração sai como TEXTO (fatia 12, etapa 3, 2026-11-16)

`documentoEmMarkdown(documento, { titulo? })` em `src/lib/edital-markdown.ts`. Não numera nem
resolve nada: projeta o `DocumentoMontado`, o mesmo da prévia.

🔴 **O risco que ela guarda:** a diagramação final é no Word, a partir deste arquivo (decisão
D-PDF). Linha que o conversor leia como **lista ordenada se renumera sozinha**, e o número
publicado deixa de ser o calculado. Por isso todo começo de linha que um conversor leia como bloco
leva barra invertida: `1\.`, `a\)`, `IV\.`, `\(a)`, `\-`, `\#`, `\>`, `\:`. Isso vale também para as
linhas do **meio** do parágrafo, porque um `- ` ali interrompe o parágrafo. O alvo é o
CommonMark **e o pandoc**, que vai além e lê `a)`, `(a)` e romano como lista (`fancy_lists`).
⚠️ Só UMA letra ou um romano é marcador de lista: `SUS.` e `Av. Brasil` ficam sem barra, e
`7.1.` também (não é lista).

| decisão | por quê |
|---|---|
| **sem recuo por nível** | quatro espaços à esquerda é bloco de código. A hierarquia está no número, como nos publicados |
| **quebra simples → `\` no fim da linha** (quebra dura) | em Markdown a quebra simples some, e as linhas da ementa sairiam coladas. Dois espaços no fim também funcionam, mas são invisíveis e somem no primeiro editor que apara a linha, num arquivo feito para versionar. ⚠️ O Python-Markdown (não CommonMark) mostra a `\` literal; CommonMark e pandoc a aceitam |
| **negrito: o espaço da borda vai para fora do `**`** | `** x**` não é negrito em CommonMark, e o asterisco sairia cru no Word |
| **`$` só escapado colado** | `R$ 100,00` com espaço não abre fórmula no pandoc, e escapar todo "R$" encheria de barras um arquivo que existe para ser lido |
| **quadro: tabela de pipe (GFM)** | `\|` na célula; quebra de linha dentro da célula vira espaço (a tabela de pipe não aceita); coluna numérica `---:` |
| **pendência → `> **PENDÊNCIA:** motivo`** | quadro com pendência, quadro sem dado carregado e anexo vazio ou sem dado. Nunca buraco no arquivo |
| **títulos em caixa alta** | a prévia faz isso por CSS; no Markdown não há CSS |

**Verificado contra o modelo inteiro** (19 capítulos, 377 artigos, todos ligados): nenhuma linha
abre bloco, e todo número do arquivo é o do documento montado, na ordem. Fora da suíte, o mesmo
arquivo passou pelo Python-Markdown: 0 `<ol>`, 0 `<ul>`, 0 `<pre>`, 196 `<strong>`, 7
citações (as 7 pendências da fixture sem dado). O controle sem as barras volta a gerar `<ol>`
para `1. Rua A`. ⚠️ Ele não reconhece lista por letra, então as 68 alíneas do modelo se provam
só pelo teste, não por ele.

🔵 **O botão entrou com o portão (etapa 4)** — ver a seção seguinte. Na etapa 3 o Markdown
existia sem botão, de propósito: um caminho de exportar sem portão violaria a D-P1.

### 🟢 O .docx — a quarta projeção (concluído em 2026-12-20, no ar na v3.20.0)

`montarDocx(d, documento, { titulo? })` e `documentoEmDocx(documento, opcoes)` → `Blob`, em
`src/lib/edital-docx.ts`. Como o Markdown, **projeta o `DocumentoMontado` e não numera nem
resolve nada**. Roadmap: [`concluidos/roadmap-editais-exportar-docx.yaml`](../../../analises/concluidos/roadmap-editais-exportar-docx.yaml)
(🟢 as 6 etapas feitas; o usuário abriu no Word um arquivo baixado de produção. Ficaram "pequenos
ajustes de formatação", à espera de ele dizer quais: item no backlog). 🔵 **Desde a etapa 5 o Studio tem o botão "Exportar .docx"**, ao lado do "Exportar .md", atrás do mesmo portão — ver a seção seguinte. ⚠️ Até então esta linha dizia *"Não há botão ainda"*.

| decisão | como sai |
|---|---|
| **número como TEXTO, nenhum `w:numPr`** | o rótulo (`7.1. `, `a) `) é o primeiro trecho do parágrafo. Lista automática do Word se renumeraria ao inserir um parágrafo — o mesmo risco que o .md guarda com `1\.` |
| **título do capítulo (D2)** | `7 – DAS INSCRIÇÕES`, negrito, à esquerda, no fluxo (D3). ⚠️ **A única diferença deliberada** para a prévia e o .md, que escrevem `7. DAS INSCRIÇÕES` |
| **recuo por nível (D1)** | 0, 10 e 20 mm para item, subitem e alínea (`RECUO_POR_NIVEL_MM`). Valor escolhido por nós: o usuário vetou a referência como modelo de recuo |
| **página (B2, B3, B4)** | A4, Arial 10, justificado, espaço simples, 6 pt depois do parágrafo. Margens em twips **copiadas** do `w:pgMar` da referência (851/851/851/1134, cabeçalho 425, rodapé 431) — converter 1,5 cm dá 850. ⚠️ O `convertMillimetersToTwip` do pacote arredonda para BAIXO (20 mm → 1133); o recuo usa `twips()`, que arredonda |
| **negrito** | `segmentarNegrito`, o mesmo das outras projeções; `**` solto sai literal |
| **quebra** | linha em branco = parágrafo novo; quebra simples = `w:br` |
| **quadros (D6)** | tabela nativa, 100% da largura, Arial 10, cabeçalho repetido por página, número à direita, `Quadro N` em negrito acima. Com `quebraNaCelula`, cada linha da célula é um parágrafo dela; sem a marca, a quebra vira espaço |
| **anexos (D4, D5)** | cada um em página nova, título centralizado. Abrangência em tabela `Unidade · Bairro · Nº · Logradouro` com larguras fixas, unidade e bairro repetidos em toda linha (a tabela passa de página), numeração por unidade |
| **pendência (E1)** | `PENDÊNCIA:` em negrito, fundo amarelo e caixa. Quadro e anexo com pendência ou sem dado nunca saem em branco |
| **cabeçalho de página (C1, C2)** | as linhas do `CabecalhoMontado` em negrito, centralizadas, ao lado do logo da FEVRE, numa tabela sem borda, em **toda** página. As **pendências** do cabeçalho ficam no topo do **corpo** (no cabeçalho de página ninguém as leria como pendência). 🔵 Até a etapa 2, as linhas saíam provisoriamente no corpo |
| **logo** | `src/assets/fevre-logo.png`, buscado por `fetch` como o timbre do PDF faz; tamanho lido do `IHDR` do PNG (`logoDoPng`), 60 px de altura. 🔴 **Falha alto:** logo que não carrega recusa o .docx, nunca sai sem ele calado |
| **rodapé (C3)** | só o número da página (campo `PAGE`), centralizado |
| **assinatura (E2)** | o artigo com `assinatura: true` sai centralizado, com a linha acima (borda superior de um parágrafo com 50 mm de recuo de cada lado) e espaço antes. A marca vem da **montagem** (`ehAssinatura`, sobre o texto CRU): só o artigo cujo texto é **apenas** os campos `signatario_nome`/`signatario_cargo`. ⚠️ A primeira regra ("usa um campo do signatário") desenhou o **Preâmbulo** como assinatura — ele cita "através do {{campo:signatario_cargo}}" — e só o PDF mostrou. No modelo, exatamente 1 artigo é assinatura (testado). A data ("Volta Redonda, …") segue texto comum |

🔴 **O pacote entra só por `await import("docx")`** (`documentoEmDocx`); o módulo tem só
`import type`. Medido na etapa 1: o pacote pesa 306 kB e vira chunk à parte. Um `import`
estático em qualquer módulo o puxaria para o chunk principal.

⚠️ **Testar lendo o XML, não o objeto do pacote.** `edital-docx.test.ts` abre o zip com o
`fflate` e lê o `word/document.xml` com o `DOMParser`. Duas lições: o `Blob` do jsdom **não
tem `arrayBuffer()`** (lê-se com `FileReader`); e **contar o elemento não basta** — com
`tableHeader: false` o pacote grava `<w:tblHeader w:val="off"/>`, e o teste que só contava
passou com o cabeçalho desligado. Conferido também no LibreOffice (o modelo inteiro em PDF, 22
páginas, com logo e fecho) — e foi o PDF, não os testes, que pegou a assinatura no Preâmbulo e o
fecho empurrado para uma página sozinho por um `keepNext`.

**Os controles positivos (etapa 4):** o **modelo inteiro** (todo artigo numerado abre parágrafo
com o número e a primeira linha do documento montado, na ordem; todo negrito sai negrito; um
título por capítulo; uma assinatura) e o **capítulo 6 do Edital 002 publicado** (a sequência de
rótulos e recuos contra uma lista escrita à mão, com alíneas sob o 6.1 e o 6.6 e o parágrafo sem
número). O esperado sai sempre do documento montado ou do publicado, nunca do exportador. ⚠️ O LibreOffice mostra a largura automática dos quadros como colunas iguais; o Word
ajusta ao conteúdo, e a etapa 6 confere no Word.

### 🔵 O PORTÃO da exportação (fatia 12, etapa 4, 2026-11-16)

🔵 **Dois botões desde 2026-12-20, "Exportar .md" e "Exportar .docx"** (decisão F1: dois botões,
não um diálogo com escolha), no cabeçalho do Studio, ao lado da prévia. ⚠️ Até essa data era um
botão só, **"Exportar"**. Os dois abrem **o mesmo diálogo**: é um componente só
(`ExportarEdital`), que guarda o formato do botão clicado. O portão é um código só, e o documento
e as pendências se calculam uma vez. O formato muda só o título do diálogo, o rótulo de baixar
("Baixar Markdown" / "Baixar Word") e o que sai no clique. O estado do diálogo sai de
`avaliarExportacao` (`src/lib/edital-exportacao.ts`), nesta ordem:

| estado | quando | saída |
|---|---|---|
| **falha** | alguma consulta ATIVA da tela terminou em erro | ❌ recusa, nomeando a consulta. Não se confirma |
| **carregando** | o documento ainda não está montado | spinner, sem botão |
| **rascunho** | há artigo não salvo no capítulo aberto | ❌ recusa. Não se confirma. **Decisão de 16/11:** recusar, não avisar |
| **pendente** | há pendência sem confirmação | lista com UMA caixa por pendência, numa caixa que rola sozinha (teto de 50vh); botão desabilitado. ⚠️ Até 2026-12-17 a lista ficava num `<ScrollArea className="max-h-…">`, que **corta sem barra** — com muitas pendências, as últimas não apareciam e não se confirmavam. Ver a armadilha em `testes.md` |
| **livre** | sem pendência, ou todas confirmadas | baixa `edital-<número>.md` ou `.docx` — o MESMO nome (`nomeDoArquivo(edital, extensao)`) |

**O .docx no clique (etapa 5):** `documentoEmDocx` carrega o pacote e o logo **na hora**
(nunca no carregamento do site); o botão vira "Gerando o arquivo…" e trava, e o diálogo não
fecha enquanto isso. Se falhar (o logo não carregou, por exemplo), um aviso nomeia o erro, nada é
baixado, e o diálogo fica aberto **com as confirmações**. Abrir pelo outro botão zera as
confirmações: uma confirmação dada para um arquivo não vale para o outro. ⚠️ Duas barreiras
guardam isso (fechar zera, abrir zera) e o diálogo é modal. Tirar só uma não derruba o teste
(medido); tirar as duas, derruba. **Conferido no Chrome headless** (página de teste servida pelo
Vite, sem login): o pacote carregou sob demanda, o logo veio pelo `fetch` e o arquivo saiu com o
número no cabeçalho, acento e nenhum `w:numPr`. Build: o pacote segue num chunk à parte (306 kB,
o mesmo hash da etapa 1); o principal cresceu 7,6 kB (o exportador e o botão).

🔴 **D-P1: confirmação por pendência, por id.** Cada pendência tem a sua caixa, com o texto dela.
A confirmação é por **id**, e o id inclui o texto. Por isso, quando um renumerar muda "o item 7.3"
para "o item 7.4", a confirmação antiga deixa de valer. Ela foi falsificada: conferir **por
contagem** passava na suíte até existir o caso da confirmação velha. Fechar o diálogo zera as
confirmações.

🔵 **"Marcar todas" existe desde 2026-12-20, a pedido do usuário**, que reverteu a parte da
própria D-P1 que o proibia. ⚠️ Até essa data este parágrafo dizia *"não existe 'marcar
todas'"*, e um teste o garantia. É uma caixa acima da lista, **fora da rolagem**, com
*"Marcar todas (N de M)"*: vazia, cheia ou **indeterminada** quando parcial; clicar na vazia ou
na indeterminada confirma todas, clicar na cheia desmarca todas. O que a decisão original
guardava e **continua valendo**:
- a lista segue à vista, e as caixas individuais também (desmarcar uma depois de "todas" trava);
- o seletor marca os **ids listados agora**: uma pendência que aparecer depois (ou cujo texto
  mudar) chega desmarcada, o seletor volta a indeterminado e o botão trava. A contagem do rótulo
  é pelos ids da lista, nunca pelo tamanho do conjunto de confirmadas (falsificado);
- as pendências saem visíveis no arquivo (citação no .md, fundo amarelo no .docx).

🔴 **Mensagem, dica e aviso de tela NÃO citam edital anterior** (decisão do usuário, 2026-12-23): dizem
o que está errado e o que fazer. Até essa data umas 20 diziam *"foi assim que… chegou ao Edital
004/2026"*, inclusive a recusa `IN001` do banco (migration `20261223102656`). O caso real continua
nos comentários do código e nesta doc, que é onde o porquê mora.

**As pendências** (`pendenciasDaExportacao`) são quatro fontes somadas:
- os achados do linter, **erros e avisos**;
- 🔵 **as dez conferências de painel** (`edital-conferencias.ts`), cada uma com o título do
  capítulo na frente;
- os quadros com pendência no documento montado;
- os anexos com pendência no documento montado.

⚠️ O linter roda aqui **sem `linhasPorFonte`**, então a regra `quadro-sem-dado` não roda: a
pendência do quadro já vem do documento, com o número, e rodar as duas listaria o mesmo quadro
duas vezes. ⚠️ **Anexo vazio** só existe no documento montado; o linter não recebe o dado dos
anexos.

🔴 **Falha ≠ vazio, pelo CACHE.** Os hooks do módulo leem falha como `[]`.
`useConsultasComErro` olha o cache do React Query e lista toda consulta **com observador**
em `status === "error"`. A alternativa, um `isError` por hook, foi preterida: são uns dez,
aninhados, e o próximo hook que o documento passar a usar reabriria o buraco calado. Consulta em
erro de outra tela (sem observador) não bloqueia. Uma consulta ativa da tela que não alimenta o
documento **também bloqueia** — o erro sobra para o lado seguro. Durante as 3 tentativas
automáticas a consulta segue `pending`, e o diálogo mostra "carregando".

🔴 **As conferências de painel entraram no mesmo dia, por decisão do usuário.** A primeira
versão do portão via só o linter e o documento. As dez conferências de painel (inscrição,
cotas, matriz, títulos, distribuição, investidura, desempate, cronograma, conteúdo, ações
afirmativas) apareciam só dentro de cada painel, e o portão dizia "nenhuma pendência" para um
edital com canal sem endereço (erro). A dívida do **e-mail da vista fora dos canais** era uma
delas.

| regra | por quê |
|---|---|
| **as entradas saíram dos painéis** | o que cada painel montava no JSX antes de chamar a conferência (cargos com taxa, disciplinas do conteúdo, data da prova…) mora em `edital-conferencias.ts`, e os seis painéis chamam a mesma função. Uma cópia no portão divergiria do painel no dia em que um dos dois fosse corrigido |
| **só capítulo incluído** | o painel só aparece no capítulo dele |
| **inscrição e isenção: cada uma no seu capítulo** | 🔵 desde 2026-12-17: `inscricao_e_pagamento` confere taxas, canais e o e-mail da vista (`conferirInscricaoEPagamento`); `isencao_taxa` confere os critérios (`conferirIsencao`); cada um só se estiver ligado. ⚠️ Até essa data um painel só servia aos dois e conferia tudo "no primeiro ligado" — com só a isenção ligada, canal sem endereço acusava na isenção |
| **ações afirmativas: por regra** | o laudo é de `vagas_pcd`, a lactante é de `condicoes_especiais_prova`; a parte do capítulo desligado vai como `null` |
| **cotas e matriz ganham o nome do cargo** | no painel a mensagem fica dentro do cartão do cargo; no portão ela chega sozinha |
| **ordem do documento** | o laço é por cargo, e sem ordenar a lista sairia intercalada |

🔵 **Achado e corrigido no mesmo dia:** a mensagem de `conferirCotas` escrevia *"10% de"* e
*"20% de"* fixos, enquanto a conta usava o percentual declarado — num edital de 15%, *"10% de 200
vagas dá 30"*. Hoje conta e texto leem o mesmo `percentuaisEmVigor` (`edital-cotas.ts`), e o
percentual sai como o edital escreve (`12,5%`). O teste que existia conferia o número sugerido e
não o texto, e por isso o defeito passava verde.

**Por que rascunho e falha não se confirmam:** a pendência confirmada sai **visível** no arquivo
(`[?…]`, `> PENDÊNCIA`). Com falha, o arquivo sairia com uma tabela FALTANDO, sob a pendência
"sem linha", que é falsa. Com rascunho, o arquivo sairia diferente do texto na tela. Confirmar não
torna nenhum dos dois verdadeiro.

### 🔵 Rascunho de artigo: sair do capítulo PERGUNTA (2026-09-18)

O texto do artigo é rascunho local (`rascunhos`) e só vai ao banco pelo **"Salvar capítulo"**
— diferente dos painéis estruturados, que gravam no `blur`. A assimetria é deliberada:
gravar artigo no `blur` desfaria a escolha de 16/09 (um save por capítulo, pensado para ~300
artigos) e tiraria o "descartar sem salvar".

⚠️ **Até 18/09 isso perdia texto em silêncio.** Trocar de capítulo fazia `setRascunhos({})`
direto, com o comentário *"guardá-los entre capítulos daria a impressão de trabalho salvo que
não está"* — o raciocínio estava certo e a conclusão, errada: quem digitava, clicava noutro
capítulo e voltava, perdia tudo. O contador "N não salvo(s)" anunciava o **estado**, nunca a
**consequência**.

🔴 **São TRÊS as saídas do capítulo, e a primeira versão da guarda cobriu só duas.** A
terceira perdia o texto do mesmo jeito:

| saída | por onde |
|---|---|
| outro capítulo | a trilha da esquerda |
| outro capítulo | o "ir para" do painel de pendências |
| a tela inteira | o "Voltar para Editais" do cabeçalho |
| a aba inteira | fechar ou recarregar — `src/hooks/useAvisarAoSair.tsx` |

As três passam por `useRascunhosDoCapitulo`. O diálogo tem **três botões, e o destrutivo não
é o padrão**: Cancelar (não navega), Descartar e continuar, Salvar e continuar. E `salvar` tem
**uma implementação com dois chamadores** — o botão e o diálogo.

⚠️ O "Voltar para Editais" **continua sendo um `Link`**, não virou `<button>`: o clique do
meio, o "abrir em nova aba" e o foco de teclado seguem funcionando, e a guarda só intercepta
o clique comum, e só quando há rascunho sujo.

🔵 **A quarta saída fechou em 2026-09-18**, com `useAvisarAoSair` — hook próprio, e não
código solto na página, exatamente para poder ser testado: 4 casos, cada comportamento
falsificado em separado. Ele é o **primeiro `useEffect` do Studio**, e cabe: é assinatura de
evento do navegador, que é para o que `useEffect` serve — não busca de dado nem escrita na
renderização, que são os padrões que este repo evita.

⚠️ **O listener só existe enquanto há rascunho sujo.** Permanente, o navegador pediria
confirmação em todo recarregamento, inclusive com a tela limpa — o jeito mais rápido de
ensinar alguém a clicar "sair" sem ler. O caso de controle da suíte é justamente esse.

⚠️ **Uma cobertura que a suíte NÃO dá, e está dita no próprio teste:** o hook chama
`preventDefault()` **e** atribui `returnValue` (a segunda é para Chrome e Safari antigos). No
jsdom as duas são **o mesmo bit**, então **remover a linha do `returnValue` deixa a suíte
verde**. Só a do `preventDefault` está guardada. O texto do diálogo é do navegador e não se
customiza desde ~2017 — por isso quem precisa explicar o que está em risco faz isso na tela,
antes, com o contador "N artigo(s) não salvo(s)".

### 🔵 O texto do modelo: autorado em TS, nascido por migration (rodada 2)

O modelo mora no banco e é lá que a FEVRE o edita. Mas 300+ artigos escritos direto num
`INSERT` não passam por `npm test`, e a transcrição é justamente onde se erra. O fluxo tem
**uma direção só**:

```
src/lib/edital-modelo/<chave>.ts  →  migration gerada  →  banco  →  a UI edita
   autoria, diff, Vitest              nascimento          dono em runtime
```

Depois do nascimento **o banco é o dono**; editar pela tela faz o banco divergir do TS, e isso
é consequência aceita — a migration é o nascimento, não o espelho. Um teste confere que a
migration commitada é a que `sqlDoCapitulo()` gera: editar um lado só faria o modelo nascer
diferente do que a suíte afirma.

🔴 **A guarda da migration é `NOT EXISTS` por CAPÍTULO, não por edital.** Guardando pelo
edital, a rodada 2 semearia e as rodadas 3 a 20 seriam no-op em qualquer banco que já tivesse
o modelo. Por capítulo, cada rodada entra uma vez e **nenhuma sobrescreve capítulo que alguém
já editou pela tela**. O CASO 10b da bateria prova a idempotência.

**Cada capítulo declara o que o teste confere** (`CapituloDoModelo`): `artigosEsperados`,
`camposUsados`, `ancorasPublicadas`, `ancorasConsumidas`. 🔴 O `artigosEsperados` é o **único**
teste que pega artigo **omitido** na transcrição — o linter fica contente, a numeração segue
coerente, e o capítulo sai com um artigo a menos do que o edital real tem.

🟢 **`ANCORAS_PENDENTES` está VAZIA desde a rodada 19**, e o teste passou a exigir isso
(`toHaveLength(0)`). Ela era burn-down, não lista de exceções: âncora consumida cujo capítulo dono
ainda não fora transcrito entrava ali. ⚠️ **Ela continua existindo e continua valendo** — se
alguém acrescentar capítulo ao catálogo, é lá que uma âncora sem dono espera, e o teste volta a
ser o portão.

### 🔵 O QUARTO marcador: `{{redigir:}}` (rodada 3)

Nasceu no primeiro capítulo com prosa específica do certame, e o problema é concreto. O item
1.1 do Edital 004 funda o processo em *"Art. 198 §4º da CF, Lei Federal 11.350/2006 e Leis
Municipais 6.787/26 e 6.836/26"* e descreve o objeto como *"prevenção de doenças e promoção da
saúde pública no âmbito da Estratégia Saúde da Família"*. Isso é fundamento e objeto de um
concurso de **Agente Comunitário de Saúde**.

**Medido:** cada uma dessas leis aparece **uma vez** no documento inteiro. Pela regra do
catálogo (varia entre editais **E** repete-se **ou** é data/valor) elas **não** viram campo. As
três saídas que existiam eram todas piores:

| saída | por que não |
|---|---|
| texto do 004 literal | o modelo publica fundamento legal errado, e a frase é **plausível** |
| tirar a frase | o artigo fica quebrado e o autor não sabe que falta algo |
| `[ ]` vazio | o linter pega, mas **não diz o que** escrever |

Então: `{{redigir:a instrução}}`. Ele **nunca resolve para valor** — rende `[a redigir: …]`,
visível no documento — e o linter o trata como **erro** (`texto-a-redigir`), **citando a
instrução**. É o `[ ]` com a única coisa que lhe faltava.

⚠️ **Não confundir com `{{campo:}}`:** campo é dado que o sistema tem e injeta; `redigir` é
prosa que só uma pessoa escreve, e que o modelo não tem como adivinhar. A resolução do Studio
passou a ter **quatro** passos: capítulo → item → campo → redigir. 🔵 **Desde 2026-11-16 são
seis** (anexo e quadro entram depois de item) e moram em `resolverMarcadores`
(`edital-documento.ts`), não mais no Studio.

### 🟢 Rodadas 17 a 19 — o MODELO ESTÁ COMPLETO (2026-09-19)

**19 capítulos, 377 artigos, versão `1.0`.** O catálogo inteiro tem texto, os dois condicionais
incluídos — `distribuicao_geografica` e `prova_de_titulos` nascem desligados e **ligáveis**, com
texto dormente esperando.

| rodada | capítulo | artigos |
|---|---|---|
| 17 | `investidura_e_posse` | **10** contra 21 na fonte |
| 18 | `disposicoes_gerais` | 17 |
| 19 | `prova_de_titulos` (do Edital **002**) + `anexos` | 28 + 6 |

#### 🔴 A divergência da rodada 17 é a mais importante do tema

As 12 alíneas do item 15.8 são a lista de `documentos_investidura` — que tem dono estruturado
desde a fatia 8, com trigger `IN001`. **Transcrevê-las criaria a segunda fonte que produziu o
defeito de abertura deste módulo:** a alínea `L` do Edital 004 exige *"Certidão Nada Consta do
COREN"* de Agente Comunitário de Saúde, e o medido é que o Edital 003 (Enfermagem) tem **dois**
documentos de COREN — o 004 herdou só o segundo, com o mesmo texto entre parênteses. Uma linha
copiada à mão entre documentos.

O modelo leva **um** artigo de instrução, nomeando a tabela. É a mesma decisão da ordem de
desempate (rodada 16) e da lista de taxas (rodada 8), e as três viraram **uma pendência só** no
backlog: tabela com dono que o documento ainda não sabe renderizar.

#### 🔴 O décimo terceiro defeito: o documento não sabe o que ele é

O Edital 004 é um **Processo Seletivo Público**. No capítulo 16 ele se chama *"Concurso Público"*
em quatro itens, *"Processo Seletivo"* em três, e **os dois na mesma frase** no 16.3:

> *"O **Concurso Público** contará com um Cadastro de Reserva … dentro da validade deste
> **Processo**."*

Somando o capítulo 15, são **dez ocorrências e duas naturezas no mesmo documento**.
`{{campo:natureza_juridica}}` faz a escolha desaparecer: o valor vem da coluna que a tela usa para
tudo, e não há como o documento discordar de si mesmo.

#### ⭐ E o segundo caso que prova a regra de reapontar

O 15.4 diz *"conforme subitem 14.1 e estipulado no subitem **14.3**"*. Somar um capítulo daria
15.3 — que é *"a escolha de vagas obedecerá à ordem de classificação"* e **não estipula prazo
nenhum**. Quem estipula o prazo de apresentação é o **15.5**. Com o 14.5 da rodada anterior, são
dois pontos em que a tradução literal produziria uma referência plausível e errada.

#### `anexos` — o fecho, e a quinta fonte de quadro

Não é numerado, como o preâmbulo: **nenhum artigo é `item`**, só `prosa` e `quadro`. O cronograma
entra por `quadro_fonte: 'cronograma'` — a **última das cinco fontes** a ser usada, e com ela o
modelo exercita todas. Nenhum artigo cita número de anexo.

⚠️ **O fecho do 004 publicado traz *"Volta Redonda, ___ de ___________ de 2026"*** — a **terceira**
ocorrência de formulário em branco no mesmo documento, depois do 12.4 e do 14.9. Aqui a data vem de
`editais.data_publicacao`, e os três campos que a rodada 0 criou (`data_publicacao`,
`signatario_nome`, `signatario_cargo`) finalmente têm casa.

#### 🔴 Os dois portões de fechamento, e o que a bateria pegou

O teste de `ANCORAS_PENDENTES` virou `toHaveLength(0)`, como prometido desde a rodada 2, e entrou
o caso que confere que **os 19 capítulos do catálogo têm texto** — `artigosEsperados` pega artigo
omitido dentro de um capítulo; só este pega o capítulo inteiro que ninguém transcreveu.

⚠️ **E o CASO 2e da bateria reprovou uma clonagem CORRETA.** Ele comparava com `= 1`, o único
artigo que a *fixture* insere em `prova_de_titulos`; transcrito o capítulo, passou a achar 29.
Virou contagem contra o modelo, que é a regra que a própria bateria já enunciava para o CASO 2 —
**"contado, nunca cravado"**. É o aviso do §5 do `CLAUDE.md` em ato: bateria é código que só
existe quando alguém a executa.

### 🔵 Rodadas 15 e 16 — a numeração erra o CAPÍTULO, e uma referência que não se desloca

**Rodada 15 — `recursos_prova_objetiva`:** 35 artigos. **Rodada 16 — `desempate_e_resultado`:**
19. Nenhuma das duas diverge da fonte.

#### 🔴 O décimo primeiro defeito: um subitem numerado com o CAPÍTULO ERRADO

Dentro do capítulo 14, entre o 14.5 e o 14.6, há um subitem escrito **`13.5.1`**. Não é
referência a outro capítulo — é o **número do próprio subitem**, que pertence ao 14.5. O capítulo
11 já numerava `11.8.1` um subitem do 11.10; aqui o erro subiu um nível e trocou o capítulo.

⭐ **E o 14.6 aponta para ele pelo mesmo número errado** (*"o 4º quesito do subitem 13.5.1"*).
Referência e alvo ficam **consistentes entre si e ambos errados** — um documento que se
contradiz é detectável; este é coerente e aponta para fora do capítulo.

#### 🔴 O décimo segundo: o 14.9 publica o formulário em branco, como o 12.4

*"O Resultado Final será divulgado no dia **xx**…"*, com o negrito abrindo no meio da data. É a
**segunda** ocorrência da mesma falha no mesmo documento — a primeira é o 12.4, da rodada 14. Nas
duas, a data passa a vir do cronograma.

#### ⭐ E o caso que prova por que referência se RELÊ, nunca se traduz

As referências deslocadas das duas rodadas seguem o padrão de somar um capítulo — 13.7 → 13.6,
13.8 → 13.2 a 13.6, 13.20 → 13.17 a 13.19, 14.3.1 → 14.3, 14.4 → 14.2, 14.6 → 14.5.1 —, **menos
uma**:

> 14.5: *"Após aferido o critério de desempate previsto nos subitens **13.2 e 13.4**"*

O deslocamento literal daria 14.2 e **14.4**. Mas o 14.4 não é critério: é a regra do empate
**entre** idosos. Os critérios aferidos são a idade (14.2) e o jurado (14.3) — e é para lá que o
modelo aponta. **Traduzir número a número teria produzido uma referência plausível e errada**, que
é exatamente o defeito que o tema existe para não reproduzir.

🔴 **O 13.8 é o mais grave dos deslocados:** manda *"indeferir os recursos dos candidatos que não
cumprirem os itens 12.2 a 12.6"* — e, pelo número publicado, esses itens não falam de recurso
nenhum (são o local da prova e o documento digital).

#### O e-mail da vista é o único valor que o teste PROÍBE como literal

A regra *"nenhum LITERAL que devia ser marcador"* casa endereço de e-mail, e aqui ela tem motivo
de banco: `regras_vista_prova.email_solicitacao` já guarda esse endereço, e o linter o cruza com
os canais de inscrição (`email-da-vista-fora-dos-canais`). Literal no texto, **o documento
publicaria um endereço e o sistema conferiria outro**. O interstício de 72 horas veio junto, de
`intersticio_minimo_horas`.

⚠️ **E isso mexeu no `isLoading` de `useInscricao`:** a consulta de `regras_vista_prova` estava
fora dele, porque só servia ao linter. Virando campo, ficar fora significaria montar o mapa antes
de a consulta voltar — o capítulo 13 sairia com `[?campo:email_vista_folha]` no primeiro frame, que
é a armadilha "vazio enquanto carrega".

⏳ **A ordem de desempate por disciplina ficou como `{{redigir:}}`**, nomeando `criterios_desempate`:
a lista existe no banco e difere de verdade entre os três editais, mas **não há `quadro_fonte` para
ela**, e fonte nova exige fatia nova. É a quinta pendência do backlog. ⚠️ Já a **hora de nascimento
de 23h59min59s fica literal por decisão registrada** — o dado o sistema não tem, e o parâmetro é
idêntico nos três editais.

### 🔵 Rodadas 13 e 14 — o NONO e o DÉCIMO defeitos, e o limite do `{{campo:}}`

**Rodada 13 — `condicoes_especiais_prova`:** 27 artigos, sem divergência.
**Rodada 14 — `prova_objetiva`:** 42 contra 43 na fonte, e é o maior capítulo do documento.

#### 🔴 O nono defeito é de um tipo NOVO: número repetido, e número que contradiz a posição

O capítulo 11 tem **dois subitens `11.4.1`**, um atrás do outro — *"DA DIFERENÇA DE CRITÉRIOS DE
AVALIAÇÃO"* e *"DA ENTREGA SEPARADA DA DOCUMENTAÇÃO"* —, e o seguinte é `11.4.2`: **um dos dois
não tem endereço**. Não é referência deslocada nem cópia de outro edital; é o mesmo número para
duas coisas na mesma página.

E logo abaixo do item `11.10` (uso de prótese auditiva) vem um subitem numerado **`11.8.1`**, que
trata justamente da prótese do 11.10 — o 11.8 é a prova ampliada. **Posição e número se
contradizem**, e quem seguir o número para no item errado.

🔵 Os dois somem por construção: no modelo o subitem é `nivel: 1` na posição certa, e
`numerarItens` calcula o número a partir do pai. **Nenhum dos dois é escolha de quem escreve.**

#### 🔴 O décimo defeito: o item 12.4 publica um CAMPO DE FORMULÁRIO em branco

> *"As Provas Objetivas … estão previstas para o **dia XX/xx/2026\* em local e horário a ser
> informado no comprovante de Local de Prova."*

A data **não foi preenchida** no edital publicado, e o asterisco do negrito nem fecha. É o defeito
que o `{{campo:}}` torna impossível: a data vem da etapa `prova_objetiva` do cronograma, e o linter
acusa `campo-sem-valor` enquanto ela faltar — em vez de o documento sair com `XX/xx` no Diário.

#### 🔴 E o capítulo 12 mostrou o LIMITE do `{{campo:}}`

Duração da prova, tempo mínimo de permanência, tempo para levar o caderno e nota de corte moram em
`provas_objetivas_config`, cuja PK é **`edital_cargo_id`** — são valores **por cargo**. E
`{{campo:}}` é escalar e por edital: o qualificador por cargo foi **medido e rejeitado** na rodada
0, porque valor que varia por cargo nunca aparece em frase nos três editais reais.

O quadro gerado (`disciplinas`) rendia só cargo × disciplina × questões × peso. Então:

| valor | no modelo |
|---|---|
| composição por disciplina | **o quadro**, e os itens 12.1/12.2 viram **um** (é a divergência) |
| nota de corte | *"a pontuação mínima indicada para o seu cargo"* — sem número. 🔵 **Desde a 1.3 (M13, 2026-12-17)** o quadro traz o mínimo, e o texto é *"o mínimo de questões indicado para o seu cargo no quadro deste capítulo"*; 🔵 **desde a 1.6** *"…para a prova do seu cargo…"* |
| duração · permanência · caderno | `{{redigir:}}`, **nomeando a tabela** de onde o número sai. 🔵 **Desde a 1.6 (2026-12-18) são `{{campo:}}`**: a Prova Objetiva nova tem UMA regra geral por edital, e o limite abaixo deixou de valer para eles |

⚠️ **E sem exemplo numérico dentro da instrução** — um *"ex.: 3 horas"* ali é o número de um cargo
convidando a ser copiado para todos. O primeiro caso de teste da rodada reprovou exatamente por
isso, e estava certo. ⏳ Quando a matriz render essas colunas, o texto aponta para ela; está no
backlog.

#### Os três valores da lactante viraram campo — e um deles NÃO tem coluna

`idade_maxima_lactente` e `tempo_compensacao_lactante` já tinham coluna em `regras_lactantes`.

⭐ **`data_corte_lactante` é o único campo do catálogo sem coluna, e é de propósito:** ele sai da
data da prova menos a idade máxima, na renderização. O Edital 003/2026 escreveu essa data à mão —
*"a partir do dia 16 de março"* — derivando-a de um "16 de setembro" que, no cronograma do próprio
edital, é o **comprovante de local de prova**; a prova é em 20/09. **O corte publicado está 4 dias
errado** e recusaria por engano uma candidata cujo bebê nasceu em 18/03. Ver
`src/lib/edital-acoes-afirmativas.ts`, que já calculava isso desde a fatia 4 — a rodada 13 só o
ligou ao texto.

⚠️ O item do 004 escreve o tempo de compensação **duas vezes na mesma frase** (*"até 30 minutos"* e
*"em exatamente 30 minutos"*). Os dois são o mesmo marcador; se só um fosse campo, o documento se
contradiria sozinho no dia em que alguém mudasse o número.

**As referências deslocadas das duas rodadas**, todas de um capítulo inteiro:

| item | diz | alvo real |
|---|---|---|
| 11.21 | *"o prazo no subitem **10.18**"* e *"o mesmo endereço descrito no subitem **10.18**"* | **11.20**, a linha acima |
| 12.18 | *"subitens de **11.10 a 11.15**"* | **12.10 a 12.15** — no cap. 11 essa faixa é a lactante |

⚠️ **O que ficou LITERAL, e por quê:** *"Arial tamanho 20 em papel A3"*, os 60 minutos de tempo
adicional, as 72 horas do pedido tardio e a antecedência de uma hora **não têm coluna em lugar
nenhum** — inventar campo sem fonte só criaria marcador que nunca resolve. O texto é editável.

⚠️ **Duas correções de redação que valem registro:** o 11.1 manda marcar a opção *"Outro"* e o
11.13, *"Outra"* — o mesmo campo da ficha, com gênero trocado a doze linhas de distância; e o
**12.27 repete o 12.19 palavra por palavra** na primeira oração, de modo que o modelo deixa a
eliminação com um e a falta com o outro.

### 🔵 Rodada 12 — `comprovante_inscricao`, e o deslocamento provado DENTRO da página

19 artigos, sem divergência da fonte — 11 itens, 2 subitens e 6 alíneas (4 em maiúscula, 2 em
minúscula, no mesmo capítulo outra vez).

**São só duas referências cruzadas, e as duas estão deslocadas um capítulo inteiro:**

| item | diz | alvo real |
|---|---|---|
| 10.7 | "conforme subitem **9.3**" | **10.3** — a divulgação da listagem de confirmação |
| 10.8 | "conforme subitem **9.7**" | **10.7** — a entrega do envelope de recurso |

🔴 **Aqui o deslocamento se prova sem sair da página**, e é o caso mais limpo do tema: o próprio
10.7 descreve o prazo como *"subsequente à data de divulgação da listagem de confirmação das
inscrições"* — e manda ver o 9.3, que no Edital 004 é a lista de documentos da cota racial. Quem
divulga a listagem é o 10.3, **três linhas acima**. O texto do artigo nomeia o alvo certo e o
número aponta para outro lugar.

🔵 **É o capítulo mais denso em DATA de todo o documento** — quatro, e as quatro etapas já
existiam em `ETAPAS_SUGERIDAS`: `pagamento_boleto`, `confirmacao_inscricao`, `recurso_inscricao` e
`decisao_recurso_inscricao`. ⚠️ **E o 004 publica o dia do recurso DUAS vezes**, como data
(`06/08/2026`) e como regra (*"primeiro dia útil subsequente"*). No modelo a data sai do
cronograma e a expressão fica como **a regra que a explica**, não como segunda fonte — é o mesmo
padrão "duas fontes para o mesmo número" que os percentuais das rodadas 10 e 11 desarmaram.

Nada de novo no mecanismo: `natureza_juridica` + `orgao_demandante` no envelope (o 004 manda
escrever *"Concurso Público"* num Processo Seletivo pela quarta vez), `limite_envelopes` no lugar
de *"dois envelopes"*, horário de atendimento em `{{redigir:}}`, e o termo da LBI no lugar de
*"Pessoa com Deficiência"*.

### 🔵 Rodadas 10 e 11 — as ações afirmativas, e a MEDIÇÃO DO TEMA CORRIGIDA

**Rodada 10 — `vagas_pcd`:** 43 artigos, o **maior capítulo transcrito sem divergência** — cada
elemento do publicado tem um artigo. **Rodada 11 — `vagas_cotas_raciais`:** 26, também sem
divergência.

🔴 **A rodada 10 corrigiu a medição do tema inteiro.** Minha contagem original dava **27**
elementos ao capítulo 8; são **43**. Faltavam os 5 subitens (`8.4.1`, `8.4.2`, `8.5.1`, `8.6.1`,
`8.10.1` — a fonte os escreve **sem indentação**, e a regex que eu usava exigia espaço à
esquerda), as 10 alíneas em maiúscula e a linha do envelope.

**Remedido o documento inteiro, com a tabela autoritativa:**

| cap | N.N | N.N.N | `A)` | `a)` | rom | total | | cap | N.N | N.N.N | `A)` | `a)` | rom | total |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 6 | 0 | 0 | 0 | 0 | **6** | | 9 | 19 | 1 | 4 | 2 | 0 | **26** |
| 2 | 4 | 0 | 0 | 0 | 0 | **4** | | 10 | 11 | 2 | 4 | 2 | 0 | **19** |
| 3 | 2 | 2 | 0 | 0 | 24 | **28** | | 11 | 21 | 4 | 0 | 2 | 0 | **27** |
| 4 | 1 | 14 | 0 | 0 | 0 | **15** | | 12 | 27 | 0 | 0 | 16 | 0 | **43** |
| 5 | 2 | 9 | 0 | 0 | 0 | **11** | | 13 | 25 | 0 | 0 | 10 | 0 | **35** |
| 6 | 35 | 0 | 0 | 4 | 0 | **39** | | 14 | 10 | 6 | 0 | 3 | 0 | **19** |
| 7 | 17 | 5 | 7 | 0 | 0 | **29** | | 15 | 9 | 0 | 12 | 0 | 0 | **21** |
| 8 | 27 | 5 | 10 | 0 | 0 | **42** | | 16 | 13 | 4 | 0 | 0 | 0 | **17** |

**Total: 381 elementos**, não os ~334 que o roadmap registrava. 🔵 **Nenhuma rodada anterior
ficou errada** — as diferenças começam no capítulo 7, e ali a contagem já havia sido refeita à
mão.

🔴 **Seis valores viraram campo, e o percentual é o que mais importa:** `edital-cotas.ts`
**calcula** a reserva do Quadro I a partir de `regras_pcd.percentual_reserva` e
`regras_cotas_raciais.percentual_reserva`. Literais no texto, o documento diria 10% e 20%
enquanto o quadro distribuiria por outro valor — **em silêncio**, que é o formato de defeito que
este repo mais teme.

**Onze referências deslocadas nos dois capítulos**, e duas merecem nota:

- o item 8.11 cita *"do subitem 7.9. **acima**"* — a palavra "acima" prova, sozinha, que é
  auto-referência a 8.9;
- ⚠️ **as outras seis referências do capítulo 8 estão CORRETAS.** É a melhor taxa de acerto
  medida, e mostra que o deslocamento atinge **o que foi copiado**, não o que foi escrito ali.

🔴 **E o capítulo 9 traz uma referência de ANEXO que aponta para o anexo errado.** O item 9.2
manda retirar *"o formulário de autodeclaração constante do **Anexo II**"* — mas o Anexo II do
004 é o conteúdo programático, e **o formulário não é anexo de edital nenhum**. O Edital 003 traz
a mesma frase, com o mesmo número, e também não tem esse anexo.

⚠️ **O capítulo 9 mostra a inconsistência de alínea dentro de si mesmo:** o item 9.3 usa `a)` e
`b)`; o 9.7, quatro linhas abaixo, usa `A)` a `D)`.

### 🔵 Rodada 9 — `isencao_taxa`, o capítulo que MELHOR prova o defeito do tema

28 artigos contra 30 elementos na fonte. Contei as referências cruzadas: **12, e 11 estão
erradas.**

| item | diz | alvo real |
|---|---|---|
| 7.2 | "Letra A do subitem **6.1**" | 7.1 |
| 7.2.2 | "letra A do subitem **7.1**" | ✅ **a única correta** |
| 7.3 · 7.3.2 · 7.4 | "subitem **6.1**" | 7.1 |
| 7.5 | "subitens **6.2 a 6.4**" | 7.2 a 7.4 |
| 7.6 · 7.16 | "subitem **6.6**" | 7.5 |
| 7.7 | "subitens **6.2 a 6.6**" | 7.2 a 7.5 |
| 7.11 | "item **6.10**" | 7.10 |
| 7.12 | "subitens de **6.1 a 6.6**" | 7.1 a 7.5 |
| 7.13 | "subitens de **5.3 até 5.32**" | 🔴 **faixa que NÃO EXISTE** — o cap. 5 termina em 5.2.2 |

🔴 **O documento contradiz a si mesmo:** o 7.2 diz *"subitem 6.1"* e o 7.2.2 diz *"subitem 7.1"*
para o **mesmo alvo**, a duas linhas de distância. E o 7.13 manda o candidato a um intervalo que
não existe em edital nenhum.

### ⚠️ Uma CORREÇÃO nas minhas próprias medições

A tabela de contagem por capítulo que eu usei nas rodadas 2 a 8 **não contava alíneas em letra
MAIÚSCULA**. Medido agora:

| cap | `a)` | `A)` | | cap | `a)` | `A)` |
|---|---|---|---|---|---|---|
| 6 | 4 | 0 | | 11 | 2 | 0 |
| 7 | 0 | **7** | | 12 | 16 | 0 |
| 8 | 0 | **10** | | 13 | 10 | 0 |
| 9 | 2 | **4** | | 14 | 3 | 0 |
| 10 | 0 | **4** | | 15 | 0 | **12** |

🔵 **Nenhuma rodada concluída fica errada** — dos capítulos já feitos, só o 6 tem alíneas, e são
minúsculas. Mas as rodadas 10, 11, 12 e 17 dependem desses números.

E o próprio dado é o **oitavo achado** da família: o documento usa `a)` em cinco capítulos, `A)`
em quatro, e **as duas formas** no capítulo 9. O modelo não escolhe — `numerarItens` rende letra
**minúscula, calculada**, e a inconsistência desaparece por construção.

🔵 **Dois números viraram campo** porque já tinham coluna: o "mínimo de 03 doações" é
`regras_isencao.minimo_doacoes_sangue_12m` e "dois envelopes" é
`inscricao_config.limite_envelopes_por_candidato`. Literais, criariam duas fontes para o mesmo
número — o painel diria 3 e o documento, 5.

⚠️ **As três leis dos requisitos ficam literais**, e é decisão: `CRITERIOS_DE_ISENCAO`, em
`src/lib/edital-inscricao.ts`, já as carrega como `leiPadrao` no catálogo em código.

### 🔵 Rodadas 7 e 8 — e o defeito provado no nível de CAPÍTULO

**Rodada 7 — `distribuicao_geografica`** (condicional, 9 artigos contra 11 na fonte). É o
capítulo para onde apontam as referências que as rodadas 4 e 6 deixaram: com ele desligado,
aquelas referências acusavam `referencia-a-capitulo-excluido` e os artigos territoriais se
autodenunciavam. 🔵 Desde a E12 (2026-12-16) eles **saem sozinhos**: ver "Artigo que só sai com
outro capítulo". Molde por cargo, como o capítulo 3.

🔴 **O SEXTO defeito medido, e é o mais eloquente de todos.** O item 5.1.1 do Edital 004 diz:

> *"…foram destinadas 80 vagas … conforme subitem **5.1.2. - Quadro I**"*

E o subitem 5.1.2, na linha seguinte, se intitula **"Quadro II"**. A mesma frase erra o número
do quadro que ela própria acabou de citar corretamente pelo subitem. Referência cruzada se
contradizendo dentro de uma linha.

⚠️ **E os totais de vagas saíram da prosa.** O 004 escreve "80 vagas" e "143 vagas" — valores por
cargo cuja soma o quadro de `vagas_por_area` já rende. Repetir o total em prosa cria duas fontes
para o mesmo número, e é assim que um edital publica 80 num lugar e 82 no quadro.

⚠️ Correções: `USBF/USB` → **UBSF/UBS** (letras trocadas, duas vezes na mesma frase) e o fecho
agramatical do 5.1.5 (*"aqueles que compreende local de divisas não seja prejudicado…"*).

**Rodada 8 — `inscricao_e_pagamento`**, o maior capítulo (38 artigos contra 39).

🔴 **O SÉTIMO achado, e o primeiro no nível de CAPÍTULO** — até aqui o deslocamento só havia
sido medido em referências de item:

| publicado | manda ver | o assunto está no capítulo |
|---|---|---|
| 6.31 | "Item 10 deste Edital" | **11** (condições especiais) |
| 6.32 a) | "Item 7. deste Edital" | **8** (vagas PCD) |
| 6.32 b) | "Item 10 deste Edital" | **11** (condições especiais) |

Mais duas de item: o 6.1 manda ver *"subitens 6.8 a 6.13"* (que tratam de ficha e boleto, não de
isenção) e o 6.35 manda ver *"subitens 13.3"* (jurado, que está no capítulo 14). É o mesmo
deslocamento do Edital 002 — onde isenção é 6, PCD é 7 e condições especiais é 10. **As cinco
foram reapontadas para o alvo real, não traduzidas.**

🔵 **E uma decisão do plano foi SUBSTITUÍDA aqui.** A lista de taxas por cargo (item 6.23) ia
levar `[ ]` vazio, apanhado pela regra `placeholder-nao-preenchido`. Com `{{redigir:}}`
existindo, ele faz o mesmo trabalho e **diz o que escrever** — era a única coisa que faltava ao
`[ ]`. ⏳ `edital_cargos.taxa_inscricao` já existe, então a lista é candidata a
`quadro_fonte: 'taxas'`; mas **tabela nova exige fatia nova**.

⚠️ **O posto presencial virou `{{redigir:}}`**, não campo: ele mora em
`edital_canais_atendimento`, que é **coleção**, e não há marcador escalar para coleção.

### 🔵 Rodadas 5 e 6 — e a regra que o contraste entre elas revelou

As duas rodadas caíram uma ao lado da outra e, juntas, fixaram **a pergunta que decide se um
capítulo é transcrito ou virado molde**:

| capítulo | fonte | modelo | por quê |
|---|---|---|---|
| `atribuicoes_dos_cargos` | **28 artigos** | **4** (molde) | tudo é conteúdo **do cargo** |
| `requisitos_investidura` | **15 artigos** | **15** (íntegra) | tudo é condição **jurídica genérica** |

**Conteúdo genérico o modelo entrega pronto; conteúdo do certame vira `{{redigir:}}`.** É a
mesma pergunta que o catálogo de campos faz sobre dado — *"varia entre editais?"* — aplicada a
prosa.

🔴 **O tipo ganhou um contrato para a divergência.** `artigosNaFonte` + `porQueDiverge`, e um
teste **exige o par**: sem ele, *"divergi de propósito"* e *"esqueci 24 artigos"* seriam
indistinguíveis — e pegar o segundo é a razão de `artigosEsperados` existir.

**Rodada 5 — `atribuicoes_dos_cargos`.** Os 28 artigos do 004 são as atribuições de Agente
Comunitário de Saúde, em 24 incisos. Transcritos, todo edital novo nasceria com elas, e um de
magistério publicaria *"atuar com adscrição de famílias em base territorial definida"* — o
defeito do COREN na escala do capítulo. O modelo leva um molde de 4 artigos que o autor duplica
por cargo.

⚠️ **Medido: os dois cargos do MESMO documento têm formas diferentes** — `3.1 AGENTE
COMUNITÁRIO DE SAÚDE` com "Atribuições:", contra `3.2 ATRIBUIÇÕES DO AGENTE DE COMBATE…` com
"DESCRIÇÃO SINTÉTICA:". Quinto achado de copia-e-cola do tema, e o argumento para o molde ser
**um só**: o modelo não reproduz a inconsistência, remove.

🔵 **E o caso especial dos NUMERAIS ROMANOS se dissolveu.** O plano previa transcrever os 24
incisos como `prosa` com o romano literal, porque `nivel 2` rende **letra**. Com a lista virando
`{{redigir:}}` não há romano a transcrever, e a pergunta virou **em que nível o autor escreve a
dele**: `nivel 2`, alínea em letra, porque letra é **calculada** e romano teria de ser digitado
— o que o módulo existe para matar. ⏳ A dívida fica com gatilho: **se um segundo capítulo
precisar de romano, abrir a fatia de estilo de numeração.**

**Rodada 6 — `requisitos_investidura`.** 15 artigos, o primeiro capítulo transcrito por inteiro,
**sem um único `{{redigir:}}`**. Três correções silenciosas registradas — *"portador de
deficiência"* → **"pessoa com deficiência"** (o termo da LBI, que o resto do documento já usa) e
dois pontos finais ausentes.

⚠️ **E uma coisa que NÃO mexi, de propósito:** o requisito 4.1.8 recusa quem tenha *"deficiência
incompatível com o exercício do cargo"*, o que convive mal com o capítulo de reserva de vagas
para PCD, que prevê perícia de compatibilidade. É decisão de mérito jurídico, não de
transcrição.

🔴 **Nos dois capítulos a territorialidade referencia o capítulo** `{{cap:distribuicao_geografica}}`,
e nenhum cita "Quadro II", como o publicado faz. 🔵 Até a E12 (2026-12-16) essa referência era o
que fazia o artigo "se autodenunciar". Hoje o artigo leva a marca `soComCapitulo` e sai sozinho com
o capítulo desligado (rodada 4).

### 🔵 Rodada 4 — `quadro_de_cargos`, e o QUARTO defeito da mesma família

4 artigos, e o **primeiro capítulo do modelo com artigo `tipo = 'quadro'`** (fonte `cargos`): o
texto é só a legenda, e a tabela nasce de `edital_cargos` na renderização.

🔴 **Medi a numeração dos quadros, e ela é tão instável quanto a dos anexos:**

| | Quadro I | Quadro II | Quadro III |
|---|---|---|---|
| 002 | cargos | provas | títulos |
| 003 | cargos | provas | — |
| 004 | cargos | **vagas por UBSF** | vagas do 2º cargo |

E o 004 vai além: chama de **"Quadro II" tanto as vagas de ACS (item 5.1.2) quanto a tabela de
composição da prova** — dois quadros com o mesmo número no mesmo documento publicado.

É o quarto defeito medido desta família, depois das ~35 referências deslocadas, do `V0LTA` e do
número do anexo. Por isso **nenhum artigo do modelo cita número de quadro**; quem aponta para
ele referencia o **capítulo**, cujo número é calculado.

⚠️ **E isso me obrigou a corrigir a rodada 3 no mesmo passe:** o item 1.1 dizia *"conforme
indicado no Quadro I abaixo"* — número literal que passou. Agora é `{{cap:quadro_de_cargos}}`.
Foi possível **regerar** aquela migration porque ela ainda não estava commitada.

🔴 **O vencimento não entra em prosa.** O item 2.4 do 004 escreve "O vencimento é de
R$ 3.036,00" — e só funciona porque os **dois** cargos daquele edital têm o mesmo valor. O
artigo do modelo aponta para o quadro, e a lista de vantagens (insalubridade na saúde, FUNDEB no
magistério) virou `{{redigir:}}`. ⚠️ A alternativa — uma coluna por vantagem — foi preterida:
são valores que aparecem uma vez cada, e virar formulário de cinco campos para reproduzir uma
frase é o contrário do que a regra do catálogo pede.

🔴 **A territorialidade se AUTODENUNCIA, e o modelo não precisou de "artigo condicional".** Os
artigos 2.2 e 2.3 só fazem sentido com restrição territorial; eles referenciam
`{{cap:distribuicao_geografica}}`, e com aquele capítulo desligado o linter acusa
`referencia-a-capitulo-excluido` como **erro**. O artigo diz sozinho que está fora de lugar.

⚠️ **MUDOU em 2026-12-16 (E12) — o parágrafo acima descreve o desenho ANTERIOR.** A autodenúncia
fazia o caso COMUM pagar: restrição territorial é rara, e em quase todo edital o operador apagava à
mão os 4 artigos (2.2, 2.3, 4.1.3 e um parágrafo dos pós-textuais) que o portão acusava. Agora eles
levam `depende_do_capitulo = 'distribuicao_geografica'` e saem sozinhos com o capítulo desligado.
Ver "🔵 Artigo que só sai com outro capítulo".

⚠️ O texto foi **generalizado**: o 004 diz "Para o cargo de Agente Comunitário de Saúde (ACS)".
A regra vale para qualquer cargo com restrição territorial, e transcrever literal levaria o
cargo adiante — o mesmo defeito do COREN.

### ⚠️ Uma restrição durável do fluxo TS → migration

Enquanto a migration de um capítulo está **sem commit**, corrigir o texto é regerar o arquivo.
Depois de commitada isso **deixa de ser permitido** — *"nunca edite uma migration já aplicada"*
é absoluto no CLAUDE.md —, e a correção passa a ser uma **migration nova com `UPDATE`**.

Por isso o teste de sincronia confere **o texto e a âncora de cada artigo**, não o bloco
`DO $$` inteiro: um teste que exigisse o bloco gerado reprovaria justamente o caminho certo.
Um caso irmão guarda o **gerador** (a guarda `NOT EXISTS` e a contagem de linhas), que é o que o
primeiro deixou de cobrir.

### 🔵 Rodada 3 — `disposicoes_preliminares`

6 artigos, todos de nível 0, do capítulo 1 do Edital 004. Sem referência velha a auditar — é o
primeiro capítulo e ninguém aponta para trás dele. Dois `{{redigir:}}` no item 1.1 (acima), e
uma lacuna que esta rodada descobriu:

🔴 **O número do ANEXO é referência calculada, e não há mecanismo.** Medido: o item 1.6 aponta
o conteúdo programático para o **Anexo I** no 002 e no 003, e para o **Anexo II** no 004 —
porque lá o Anexo I é a abrangência territorial. É o problema da numeração de capítulo um nível
abaixo: elemento pós-textual condicional que entra desloca os seguintes. E `{{cap:anexos}}` não
serve, porque `anexos` é `numerado: false` e resolveria para `[?anexos]`.

**Por ora o artigo não cita número** — *"como anexo deste Edital"* é impreciso e **nunca
falso**, contra um número que estaria errado em 2 dos 3 editais reais. 🔵 **O mecanismo existe
desde 2026-11-16** (`{{anexo:}}`, fatia 12 etapa 2); o texto do modelo ficou sem número por
decisão do usuário — ver a seção dos anexos numerados.
⚠️ E o apontamento acontece **duas vezes por edital** (item 1.6 e o capítulo da prova), então a
âncora `conteudo_programatico_anexo` existe para o segundo apontar para o primeiro.

⚠️ **A LGPD fica literal**, ao contrário das leis do certame: ela é a mesma em todo edital, e a
regra exige que o dado varie. Campo para constante é formulário a mais sem verdade a mais.

### 🔵 Rodada 2 — `preambulo`

**Medido: o elemento pré-textual tem DUAS partes, não uma.**

| | 002 | 003 | 004 |
|---|---|---|---|
| cabeçalho empilhado (município · secretaria · natureza · nº) | sim | sim | não transcrito |
| parágrafo de abertura ("torna público que…") | sim | sim | sim |

🔴 **Só o parágrafo entrou; o cabeçalho NÃO.** Ele é identificação pura, inteiramente derivável
dos metadados, e sem nada a redigir. Virar quatro artigos de
texto seria convidar alguém a digitar à mão o que os campos já sabem, e a divergir deles.
🔵 Ele chegou em 2026-11-20 (E2), montado do dado por `montarCabecalho` — ver "🔵 O cabeçalho e
o número publicado". ⚠️ Até então esta frase dizia *"vem da exportação (fatia 12)"*: a fatia 12
veio e ele não veio com ela.

🎯 **E este capítulo sozinho mata um defeito medido:** `MUNICÍPIO DE V0LTA REDONDA`, com **zero
no lugar do O** — 3 ocorrências no Edital 002, 1 no 003, nenhuma no 004. Presente em dois
documentos e ausente no terceiro é a assinatura de copia-e-cola: o erro viajou de um edital
para o outro e ninguém viu. No modelo o nome é escrito **uma vez**, e um caso de teste o
guarda.

⚠️ Duas correções silenciosas em relação ao 004, registradas para não parecerem descuido: ele
escreve *"nos termos NO presente Edital"* (o 002 escreve "do") e repete o "para" em *"para o
PROCESSO SELETIVO PÚBLICO PARA"*.

**Três campos novos**, e a regra de admissão em ação:

| campo | por quê |
|---|---|
| `natureza_juridica` | formato `natureza`: o domínio vira língua (`PROCESSO_SELETIVO` → "Processo Seletivo Público") |
| `regime_trabalho` | texto, já existia em `editais` e não tinha marcador |
| `{{campo:cargos_do_edital}}` | formato `lista_e`: **escalar DERIVADO de coleção** — `A, B e C` |

🔴 **`{{campo:cargos_do_edital}}` não é exceção à regra do módulo.** A regra medida é que valor que
**varia** por cargo (taxa, vencimento) não entra em prosa. Aqui não há valor variando: é uma
frase que nomeia todos os cargos, igual para o edital inteiro, e os três editais reais a
escrevem assim na abertura.

⚠️ **O que NÃO virou campo:** "MUNICÍPIO DE VOLTA REDONDA" e "Administração Pública Municipal
de Volta Redonda" ficam literais — a regra exige que o dado **varie** entre editais, e o
município é o mesmo em todo certame desta banca. ~~E a secretaria que **publica** não ganhou
campo próprio: ela já está em `signatario_cargo`, e duas fontes para o mesmo fato divergem.~~
🔵 **Deixou de valer em 2026-11-20** (E2 + M11): por decisão do usuário a secretaria que publica
ganhou **dois** campos próprios, `secretaria_publicadora` + `secretaria_sigla`, porque o número
publicado (`002/2026-SMA`) e a 2ª linha do cabeçalho os pedem e `signatario_cargo` não os dá
("Secretário…", não "Secretaria…", e sem sigla). ⚠️ O risco que a frase antiga apontava
**continua**: `signatario_cargo` e `secretaria_publicadora` podem divergir, e nada os cruza.

⚠️ **Divergência deliberada do publicado:** `natureza_juridica` rende a forma de título, não a
caixa alta que o parágrafo de abertura usa. Reproduzir a caixa alta exigiria um segundo campo
para o mesmo fato — e o próprio item 1.1 do Edital 004 escreve "O Processo Seletivo Público".
A ênfase fica com o `**negrito**`, que é a única formatação do módulo.

🔴 **Um defeito real encontrado ao ligar o campo derivado:** `useCamposDoEdital` não incluía o
`isLoading` de `useCargos` na conta. ⚠️ **Desde 2026-12-18 `useCamposDoEdital` não usa mais
`useCargos`:** o nome vem da cópia em `edital_cargos`, na mesma consulta, e a corrida abaixo
deixou de existir. Como o marcador dos cargos cruza `edital_cargos` com o
catálogo de nomes, o catálogo atrasado fazia a frase sair com **menos cargos, ou nenhum** —
valor **errado**, não ausente: o marcador resolve, o linter cala, e o edital publicaria
"inscrições para Agente Comunitário de Saúde" onde há dois cargos.

### 🔵 O cabeçalho e o número publicado (E2 + M11, 2026-11-20)

**Uma função compõe o número, e todo mundo a chama.** `comporNumeroDoEdital` (`edital-campos.ts`)
junta `numero_edital` + `ano` + `secretaria_sigla` → `002/2026-SMA` (forma medida no publicado:
barra antes do ano, hífen **colado** antes da sigla). Chamadores: o marcador
`{{campo:numero_edital}}` (`useCamposDoEdital`), o cabeçalho do documento, o subtítulo do Studio
(`NumeroDoEdital`), a linha "Sai no edital como" do Preâmbulo e o nome do arquivo exportado
(`nomeDoArquivo` recebe o número **já composto** → edital-002-2026-sma, extensão .md).

| entrada | sai |
|---|---|
| `002` + 2026 + `SMA` | `002/2026-SMA` |
| sem sigla | `002/2026` — a sigla é opcional (decisão do usuário) |
| sem número ou sem ano | `null` → `[?campo:numero_edital]` e pendência no cabeçalho |
| número na forma ANTIGA (`002/2026-SMA` no campo) | `null`, e `problemaDoNumero` diz por quê — embaixo do input e no portão |

⚠️ **A forma antiga é real:** até 2026-11-20 a dica do input mandava digitar `004/2026-SMA`.
Compor por cima daria `004/2026-SMA/2026`, plausível o bastante para ninguém ver. Nada reescreve o
dado: o aviso é o que o torna visível. **Produção não foi medida** (local: nenhum edital na forma
antiga).

**O cabeçalho** (`montarCabecalho`, `edital-documento.ts`) é DERIVADO, e entra em
`DocumentoMontado.cabecalho` — `montarEditalCompleto` o exige, sem padrão. Desenhado na prévia
(`CabecalhoDaPrevia`) e no Markdown (linhas em negrito empilhadas por quebra dura):

| linha | origem | se faltar |
|---|---|---|
| `MUNICÍPIO DE VOLTA REDONDA` | literal (`MUNICIPIO_DO_CABECALHO`) | — |
| `SECRETARIA MUNICIPAL DE ADMINISTRAÇÃO` | `secretaria_publicadora`, caixa alta | **some, sem pendência** — o 003 publicou sem ela |
| `CONCURSO PÚBLICO PARA SECRETARIA …` | natureza + `PARA` + `orgao_demandante`, caixa alta | some + pendência nomeando o que falta |
| `Edital Nº. 002/2026-SMA` | `comporNumeroDoEdital` | some + pendência (com o motivo da forma antiga, se for o caso) |

⚠️ **Divergência deliberada: `PARA`, sem o artigo `A` do publicado** (decisão do usuário,
2026-11-20). O artigo depende do gênero do órgão, e o próprio modelo já se contradiz nisso
("para a {órgão}" no comprovante, "a critério do {órgão}" e "ao {órgão}" nas disposições
gerais — achado registrado, texto **não** mexido: o modelo está congelado).

As pendências do cabeçalho entram no portão com origem `cabecalho`, severidade erro, levando ao
capítulo `preambulo`. Conferido no navegador em 2026-11-20 (Playwright headless, banco local):
forma antiga → aviso + 2 pendências no portão; forma nova → as 4 linhas na prévia e portão sem
pendência de cabeçalho.

### 🔵 O EDITAL MODELO, e a clonagem (2026-09-18)

Um edital novo nascia com 19 capítulos em branco, e quem redigia recomeçava do zero ou colava
de um Word — que é de onde vêm os defeitos que este módulo existe para matar.

🔴 **O modelo é um edital de VERDADE:** uma linha em `editais` com `eh_modelo = true`, UUID
fixo `00000000-0000-4000-8000-000000000001`, nascida da migration `20260918183433`. **Decisão
do usuário**, contra a alternativa de guardá-lo em código: assim a FEVRE ajusta o texto padrão
pela própria tela. O caminho é o botão "Edital padrão" em `/editais` — a rota é a mesma dos
outros, já sob guard de admin.

**Por que migration e não `seed.pos.sql`:** o precedente é
`20260712134220_seed_funcoes_basicas_sistema.sql` — *"seeds só rodam em `db reset`; `db push`
aplica apenas migrations. Enquanto estas linhas viviam só no seed.sql, um banco de produção
novo nasceria sem elas — sem erro visível em lugar nenhum."* Aqui o sintoma seria pior que
invisível: o botão apareceria e não teria o que copiar.

⚠️ **Consequência aceita:** editar o modelo pela tela faz o banco divergir da migration. Ela é
o **nascimento**, não o espelho — igual às 7 funções básicas.

**A absorção é UM CLIQUE** (decisão do usuário), pela `FaixaDoModeloPadrao`, que tem três
estados: "este é o modelo", "este edital ainda não tem texto — aplicar?" e "montado a partir do
padrão em DD/MM, versão X". ⚠️ E um quarto: **se não existe modelo, a faixa DIZ isso** em vez de
oferecer um botão que não funciona.

🔴 **O convite depende de `modelo_aplicado_em`, não de "está vazio?".** Três razões: quem apaga
os artigos de propósito seria re-oferecido para sempre; "vazio" é lido antes de escrever, e duas
abas perdem a corrida; e `modelo_versao` deixa consultável *"quais editais nasceram antes de o
capítulo 12 existir?"*.

**A RPC `aplicar_edital_modelo(p_destino, p_capitulos_alvo)`** é `SECURITY INVOKER` (a
autorização são as policies) e copia `INSERT … SELECT` **dentro do banco**:

🔵 **É aqui que a escolha do usuário se paga.** O roadmap previa o texto atravessando o
PostgREST como `jsonb` (~110 KB medidos) e discutia teto do Kong, tabela de preparo e chunking.
Com o modelo no banco, **nenhum byte de texto sai do servidor** e a conversa inteira desaparece.
A **versão** também é lida da linha do modelo, nunca recebida por parâmetro — §8: *"parâmetro que
o chamador envia não é identidade"*.

| sigla | recusa |
|---|---|
| `EM001` | o destino não existe — **ou o autor não é admin**, ver abaixo |
| `EM002` | o destino já absorveu o modelo (aplicação total) |
| `EM003` | o capítulo alvo já tem texto; a mensagem **nomeia as chaves** |
| `EM004` | o destino é o próprio modelo |
| `EM005` | não existe modelo neste banco |
| `EM010` | prova ou inscrito apontando para o modelo (trigger) |
| `EM011` | promover a modelo um edital que já tem prova ou inscrito (trigger) |

🔴 **O `FOR UPDATE` da primeira leitura é o que separa isto de um teste de "está vazio?"** — sem
ele, duas abas leem "ainda não aplicado" e as duas escrevem.

⚠️ **MEDIDO na bateria, e é fato do Postgres que vale saber:** um não-admin para em **EM001**,
não em `42501`. `SELECT … FOR UPDATE` é filtrado pela policy de **UPDATE**, então a linha
simplesmente não aparece. A proteção é dupla — se passasse, o INSERT cairia na RLS.

🔴 **A colisão de âncora aborta a cópia INTEIRA**, pelo índice parcial `edital_itens_ancora_key`.
⚠️ **E a bateria corrigiu o desenho do teste aqui:** numa aplicação **total** a colisão é
inalcançável, porque o EM003 recusa antes; ela só existe na aplicação **por capítulo**, quando o
autor escreveu em OUTRO capítulo um artigo com a âncora que o capítulo do modelo publica.

🔴 **O modelo NÃO copia linha de `edital_capitulos`.** Se copiasse, ligaria
`distribuicao_geografica` em todo edital novo — porque o Edital 004, base do texto, tem
territorialidade. É o mapa carreira→funcionalidade recusado em 2026-09-16. O modelo entrega
**texto** para todos os capítulos, inclusive os que nascem desligados, onde ele fica dormente e
invisível (`analisarCapitulo` não analisa capítulo excluído).

**O modelo não vaza para o resto do sistema.** `useEditais` o exclui — quatro telas o consomem
(`/editais`, `/candidatos`, a importação e o seletor do `ProvaDialog`) e sem o filtro ele
apareceria como certame. ⚠️ Isso é **conveniência**; a barreira são `EM010`/`EM011` (§2).

**Verificação:** `docs/bateria-edital-modelo.sql`, **21 casos**, todos verdes — ela cobre
também as 5 colunas da rodada 0, que ficaram sem bateria quando nasceram. ⚠️ Rodá-la é passo
manual: nem `npm test` nem `docs:conferir` a alcançam.

⏳ **O modelo entra VAZIO.** O texto vem uma rodada por capítulo (19 delas), e cada uma
acrescenta os artigos daquele capítulo a esta linha, subindo `modelo_versao`. Modelo vazio é
estado **correto**, não meio-estado.

### 🔵 O terceiro marcador: `{{campo:chave}}` (2026-09-18)

Até 18/09 havia **duas** sintaxes, e as duas resolviam **número**, não valor: `{{cap:}}` e
`{{item:}}`. Data, prazo, endereço e valor eram literais em `edital_itens.texto`, e a única
proteção era `placeholder-nao-preenchido` — que pega marcador **não preenchido** (`XX`),
nunca valor **errado**.

O caso que prova a diferença está publicado e já estava documentado neste arquivo: o item
10.10 do Edital 003 deriva o corte da lactante de uma data que **não é** a da prova. Nenhum
`XX` aparece ali — o valor está preenchido, formatado e errado.

**A resolução agora tem três passos**, em ordem, em `EditalStudio`: capítulo → item →
campo. (🔵 Hoje seis, em `edital-documento.ts` — ver a seção do documento montado.) ⚠️ **`{{campo:}}` vem por último de propósito:** o valor é a única das três coisas
que vem de dado digitado por alguém, e um valor que contivesse `{{` viraria referência se
fosse resolvido antes.

🔴 **`{{campo:}}` é ESCALAR e POR EDITAL — não existe qualificador por cargo.** Medido nos
três editais: valor que varia por cargo **nunca** aparece como escalar numa frase; sai como
lista de alíneas, uma por cargo (`A) Docente I – R$ 100,00 / B) Docente II – R$ 80,00`). O
item 2.4 do Edital 004 escreve `R$ 3.036,00` em prosa **só porque os dois cargos têm o mesmo
vencimento** — com valores diferentes, a frase estaria errada.

**As duas regras novas do linter, e elas têm DONOS diferentes:**

| regra | quem errou |
|---|---|
| `campo-desconhecido` | **quem escreveu o texto** — chave fora do catálogo, é typo |
| `campo-sem-valor` | **o autor deste edital** — a mensagem nomeia o capítulo onde preencher |

🔴 **"O capítulo onde preencher" estava ERRADO para sete campos até 2026-11-16** — medido
contra a tela, a pedido do usuário ("como vejo o nome de um input na tela?"):

| campo | o catálogo dizia | a verdade |
|---|---|---|
| `signatario_nome` · `signatario_cargo` · `data_publicacao` | Anexos (onde SAEM) | o input mora no **Preâmbulo** |
| `prazo_validade_anos` | Disposições Gerais | o input mora no **Preâmbulo** |
| `email_vista_folha` · `intersticio_vista_horas` | Recursos da prova objetiva | o capítulo **não tinha editor**; nenhuma tela escrevia `regras_vista_prova` (0 linhas no banco) |
| `leis_pcd` | Vagas PCD | o cartão de PCD editava todas as colunas de `regras_pcd` **menos** `leis_base` — e o modelo cita o campo 5 vezes |

Os quatro primeiros mudaram no catálogo; os três últimos ganharam input (`VistaDaFolha`, o campo
"Leis que fundamentam a reserva" no cartão de PCD). O teste que existia só conferia que
`ondeSePreenche` **não estava vazio**. O novo, em `edital-campos.test.ts`, lê o despacho
`EditorDoCapitulo` do Studio e exige que o componente do capítulo **escreva** a coluna de origem
(`coluna:` como chave de objeto — a primeira versão aceitava só *mencionar*, e passava com o input
das leis removido, porque a coluna seguia no `defaultValue`). Rodado sobre o estado anterior, ele
lista exatamente os sete.

🔵 **E o marcador agora é visível na tela:** o botão **"Campos do edital"**, no alto de cada
capítulo, lista todo `{{campo:}}` por capítulo onde se preenche, com o rótulo (o texto do input),
o marcador para copiar e o valor atual — ou *"vazio — sairia como `[?campo:x]`"*. Carregando, diz
"carregando", nunca "vazio".

⚠️ **Ausente e vazio são a MESMA coisa**, de propósito: o mapa é `Map<string,string>` e
string vazia nunca entra nele. Um `""` resolveria o marcador para nada — buraco invisível no
meio da frase. E `useCamposDoEdital` devolve **`undefined` enquanto carrega**, não um mapa
vazio, senão o painel piscaria dezenas de erros no primeiro frame.

⚠️ **O linter continua olhando o texto CRU, não o resolvido.** No texto cru,
`{{campo:executora_endereco}}` não é placeholder nenhum. Se olhasse o resolvido, um endereço
legítimo cairia em `/x{2,}/i` — e o caso não é hipotético: o Anexo I do Edital 004 tem um
logradouro chamado **"Rua: Antonio XX"**.

🔴 **Os campos do cronograma saem de `ETAPAS_SUGERIDAS`, não são escritos à mão** — e é isso
que torna impossível o erro que mais preocupa aqui. Escritos à mão, alguém criaria
`entrega_titulos_inicio`/`_fim`, e a entrega de títulos é **ALTERNATIVAS**: o documento
passaria a dizer "de 22 a 23 de julho" onde o edital oferece "22 **ou** 23". Gerados, só
existe um campo por etapa, de formato `periodo`, e a forma sai do `tipo` em tempo de
renderização. Um teste assere que **nenhuma chave termina em `_inicio` ou `_fim`**.

🔵 **E `formatarDatasDaEtapa` passou a ter UMA implementação só** (`edital-cronograma.ts`),
servindo o quadro do cronograma e o marcador. No mesmo passe caiu um defeito de exibição: o
quadro interpolava `diaDaSemana`, que devolve o **índice** — a tabela saía como
`20/09/2026 (0)` em vez de `(domingo)`, e é essa tabela que vai impressa no edital.

### 🔴 O local de atendimento NÃO é o órgão demandante (M5, 2026-12-16 — modelo 1.1)

Três campos novos em `editais`, todos no Preâmbulo (`DadosDoEdital`, cartão "Quem realiza"),
migration `20261216235212`:

| campo | onde o texto usa | medido nos publicados |
|---|---|---|
| `local_atendimento_candidato` | cap. 15 (o convocado se apresenta) e cap. 16 (pedido de alteração de dados da ficha) | *"Departamento de Gestão de Pessoas da Secretaria Municipal de Administração (SMA), Rua 1º de Maio, 106 – Aterrado"* nos três |
| `email_impugnacao` | cap. 16, protocolo da impugnação | `gabinete.fevre@smevr.com.br` no 003 e no 004; **o 002 não tem cláusula de impugnação** |
| `orgao_oficial_publicacao` | cap. 16, onde a homologação é divulgada | *"Órgão Oficial do Município – Jornal Volta Redonda em Destaque"* nos três |

⚠️ **Nenhum dos três varia** entre os três editais. A regra da M5 dizia que valor que não varia
fica literal; viraram campo **por decisão do usuário** (2026-12-16), não por variação medida.

🔴 **E a medição achou um DEFEITO no modelo 1.0.** Os dois artigos do local diziam *"apresentar-se
ao **{{campo:orgao_demandante}}**"* e *"entregar ao **{{campo:orgao_demandante}}**"*, com o endereço
do demandante por `{{redigir:}}`. O demandante é a **Educação** (002) ou a **Saúde** (003, 004); os
três publicados mandam o candidato à **Administração**. Gerado, o 004 mandaria o convocado à
Secretaria de Saúde. A premissa vinha da quinta pendência do edital padrão (*"o endereço do órgão
demandante"*), que estava errada. ⚠️ Também NÃO é `executora_endereco` (a sede da FEVRE): são três
lugares diferentes no mesmo edital.

**Como o texto mudou depois de nascer:** migration NOVA (`20261216235214_modelo_edital_versao_1_1_…`)
com `UPDATE` **guardado por conteúdo** — cada artigo só é trocado se o texto ainda for exatamente o
da 1.0; um artigo que a FEVRE tenha editado pela tela **não é sobrescrito**, e sai um `NOTICE`
nomeando-o. Provado em transação: artigo na 1.0 → atualizado; artigo editado → intocado, com
aviso; reaplicar sobre a 1.1 → nada muda. O texto vem do TS (`sqlDoCapitulo` não serve para
UPDATE; a migration foi gerada dos textos antigo e novo lidos do próprio TS), e
`edital-modelo.test.ts` confere que todo texto do TS existe numa migration `modelo_edital_*`.

⚠️ **Só o MODELO muda.** Editais que já absorveram a 1.0 são documentos próprios e seguem com o
texto antigo (o `{{redigir:}}` e o `orgao_demandante`) — `modelo_versao` diz quais são.

### 🔵 Artigo que só sai com outro capítulo (E12, 2026-12-16 — modelo 1.2)

A marca é `edital_itens.depende_do_capitulo`, uma chave de capítulo. Com esse capítulo desligado,
o artigo **sai do documento e não ocupa número**. No modelo, a marca vem de `soComCapitulo` no TS.
São os 4 artigos territoriais: `quadro_de_cargos` 1 e 2, `requisitos_investidura` 3 e `anexos` 3.

| peça | o que faz |
|---|---|
| `foraDoDocumento` / `itensQueSaem` (`edital-itens.ts`) | a **única** regra. A montagem, o linter e a tela a consultam |
| `montarEditalCompleto` · `analisarEdital` | filtram ANTES de numerar, de resolver âncora e de contar quadro |
| `ArtigosDoCapitulo` | o artigo fora **continua na tela**, sem número, apagado e com o motivo. A tela numera como o documento |
| `aplicar_edital_modelo` | copia a coluna (migration `20261217005203`) |
| migration `20261217005207` | marca os 4 no modelo, **guardada por conteúdo** como a 1.1 (artigo editado pela tela não é marcado, e o NOTICE o nomeia) |

Três regras, cada uma contra uma perda calada:
- **O filho vai junto.** Os artigos numerados abaixo de um artigo marcado, com nível maior, saem
  com ele. Se ficassem, seriam renumerados como filhos do artigo de cima. `prosa` sai sozinha.
- **Chave DESCONHECIDA não tira artigo nenhum.** O artigo fica e o linter acusa
  `depende-de-capitulo-desconhecido` como erro. Senão, um erro de digitação o tiraria para sempre,
  sem aviso. A CHECK do banco confere só o formato, porque o catálogo mora no TS.
- **Capítulo que só tinha artigos marcados sai VAZIO**, e `capitulo-vazio` acusa.

🔴 **Teste que impede o próximo artigo de nascer sem marca:** em `edital-modelo.test.ts`, todo
artigo que cita um capítulo condicional de fora dele, por `{{cap:}}` ou por `{{item:}}` com âncora
lá dentro, tem de levar `soComCapitulo` desse capítulo. Outro teste confere que cada marca do TS
tem o seu `UPDATE` (`sqlDaMarca`) numa migration `modelo_edital_*`.

⚠️ **Editais que absorveram a 1.0 ou a 1.1 NÃO recebem a marca.** Neles, os 4 seguem como antes:
o portão acusa, e o operador apaga o artigo ou liga o capítulo. `modelo_versao` diz quais são. A
tela não tem controle para pôr ou tirar a marca: hoje ela vem só do modelo.

🔵 **Teste novo, e ele fecha uma lacuna anterior à M5** (`useCamposDoEdital.test.ts`): todo campo
de texto do catálogo que sai de uma coluna de `editais` tem de sair de `paresDoEdital` **e** estar
no `CAMPOS_EDITAL` do `useEdital`. Tirar um par fazia o campo imprimir `[?campo:…]` para sempre,
com o input preenchido na tela, e nenhum teste caía — medido na M5.

### 🔵 Artigo que só sai com uma resposta Sim/Não (modelo 1.4, 2026-12-18)

🔴 **O defeito:** das 16 chaves das telas do edital, **15 não mudavam nada no documento**. O
texto do modelo era literal: quem respondia "Não" a *"Exige rubrica em todas as folhas"* via a
resposta na tela, e o edital publicado seguia exigindo a rubrica. Só "Incluir" capítulo agia.

**O mecanismo é o da E12, estendido.** A marca é `edital_itens.depende_da_regra` (migration
`20261218104759`; no TS, `soComRegra`): uma expressão de regras separadas por vírgula, cada uma
podendo vir negada por `!` (`prorrogavel`, `!prorrogavel`, `isencao_doador,!isencao_redome_ano_vigente`).
Quando a FRASE muda com a resposta, o modelo traz **dois artigos alternativos**, um para o "Sim"
e outro para o "Não", e só um sai.

| peça | o que faz |
|---|---|
| `edital-regras.ts` | o **catálogo** das 16 regras (rótulo + onde se responde), `avaliarRegra` e `paresDasRegras` (de onde vem cada resposta) |
| `useCamposDoEdital` | põe as respostas no mapa de `{{campo:}}` como `regra:<nome>` → `sim`/`nao`. Assim elas chegam à montagem, ao portão e à exportação pelo mesmo caminho dos campos. 🔴 `useTitulos` entrou no `isLoading` dele |
| `foraDoDocumento` (`edital-itens.ts`) | a **única** regra: termo falso tira o artigo e os filhos, sem ocupar número. O motivo devolvido é `regra:<expr>` |
| `analisarEdital` → `analisarRegras` | `regra-nao-declarada` e `depende-de-regra-desconhecida`, os dois **erro** |
| `ArtigosDoCapitulo` → `MarcasDoArtigo` | o artigo fora fica na tela, sem número, com *"Fora do documento: só sai com X = Sim"*; sem resposta, em vermelho *"falta responder"* |
| `aplicar_edital_modelo` | copia a coluna (mesma migration) |
| migration `20261218105216` | troca os 6 capítulos do modelo pelo texto do TS (`sqlDaTrocaDoCapitulo`) |

Três estados, cada um contra uma perda calada:
- **Todos os termos verdadeiros:** sai.
- **Algum termo falso:** sai do documento, e o filho vai junto.
- 🔴 **Algum termo SEM RESPOSTA:** o artigo **fica** e o portão acusa `regra-nao-declarada` como
  **erro** — decisão do usuário. Nos pares, os dois saem, e o erro impede publicar um edital que
  diz as duas coisas. Antes de os valores carregarem, nada se acusa.

As regras e os artigos que elas governam:

| regra | resposta na tela | o que muda no documento |
|---|---|---|
| `prorrogavel` | Dados do edital | par de subitens sob a validade: *"poderá ser prorrogado…"* / *"não será prorrogado"* |
| `pcd_laudo_indeterminado` | PcD | os laudos irreversíveis por prazo indeterminado + o reversível com prazo / *"qualquer que seja o caráter"*; o mesmo par na audiometria e no exame visual |
| `pcd_rubrica_todas_folhas` | PcD | o artigo da rubrica (e a invalidação, filha dele) |
| `cotas_autodeclaracao_datada` | Cotas | a alínea *"assinada e datada"* / sem; o artigo *"só assinar e não datar"* |
| `lactante_acompanhante` | Condições especiais | os 2 artigos do acompanhante; o *"No dia da prova…"* com / sem acompanhante |
| `lactante_compensacao` | Condições especiais | o período único com compensação / sem compensação |
| `isencao_cadunico` · `isencao_doador` · `isencao_eleitoral` | Isenção | o requisito e os subitens de documento de cada critério |
| `isencao_redome_ano_vigente` | Isenção | o subitem do REDOME com / sem *"emitida no ano vigente"* (só com o doador) |
| `isencao_documentacao_um_cargo` | Isenção | o artigo *"válida para apenas um cargo"* |
| `titulos_apenas_classificatorio` | Títulos | *"apenas classificatório"* / *"classificatório e eliminatório, {{redigir:}}"*: o modelo não inventa a regra de eliminação |
| `titulos_historico_escolar` | Títulos | os 2 artigos com / sem histórico escolar |
| `titulos_reconhecimento_mec` | Títulos | os 3 artigos MEC/CNE (saem juntos, então nenhuma referência fica sem número) |
| `titulos_traducao_juramentada` · `titulos_revalidacao_diploma` | Títulos | o artigo de cada |

Quatro decisões de redação, cada uma para que nenhuma referência fique sem número:
- **O laudo ganhou um caput sem regra.** A âncora `laudo_medico_pcd` é citada por 6 artigos; se
  morasse num alternativo, sumiria com a resposta "Não".
- **O artigo da entrega da PcD deixou de citar `{{item:rubrica_das_folhas}}`.** A rubrica é dita
  no artigo dela, que só sai quando exigida.
- **A prorrogação saiu da frase da validade** e virou um par de subitens. A âncora
  `validade_do_certame` ficou no artigo sem regra.
- ⚠️ **Os critérios de isenção são PRESENÇA de linha.** Com nenhum marcado, os três ficam **sem
  resposta** (e não "não"). Senão, um edital novo sairia com *"atenda a um dos requisitos
  abaixo:"* e nada abaixo.

🔴 **Testes que impedem o defeito de voltar** (`edital-regras.test.ts`):
- *"cada regra MUDA o documento"* roda o modelo de verdade com Sim e com Não e exige texto
  diferente, para **cada** regra do catálogo. Falsificado: tirar a marca da tradução o reprova.
- Toda `{{item:}}` citada tem a regra da âncora contida na de quem cita.
- Todo `!x` tem o seu `x`.
- Toda marca está numa migration `modelo_edital_*` com o texto.
- O formato do TS é o mesmo da CHECK.

⚠️ **A troca é guardada por impressão digital.** Um capítulo do modelo só é trocado se ainda for,
coluna por coluna, o da 1.3: o md5 foi medido no TS da 1.3 e no banco local, e os seis batiam.
Capítulo editado pela tela **não é trocado**, e o NOTICE o nomeia. Reaplicar é no-op.

⚠️ **Editais que absorveram 1.0–1.3 NÃO recebem as marcas.** Neles as respostas Sim/Não seguem
sem efeito no texto, como antes. `modelo_versao` diz quais são.

⚠️ **A lista de documentos da investidura e a chave "obrigatório" ainda NÃO entram no
documento.** Isso é o M1, congelado. A tela agora diz isso num aviso, em vez de deixar a chave
parecer que muda o edital.

### 🔵 As chaves das telas respondem ao clique (2026-12-18)

🔴 **O defeito:** a chave mostrava o valor do **servidor** e só virava depois da gravação e da
releitura. Nesse intervalo, um segundo clique gravava o **mesmo** valor de novo. "Ligar e
desligar" terminava ligado, sem erro nenhum: dois cliques, duas gravações de `true`. No critério
de isenção, o clique duplo tentava criar o critério duas vezes.

| peça | o que faz |
|---|---|
| `useValorOtimista` | o valor vira **na hora**, `gravando` bloqueia o controle, a recusa **desvira**, e o pedido só sai de cena quando o servidor confirma (sem piscar de volta) |
| `SimNao` (`ChavesDoEdital.tsx`) | para coluna que aceita **não respondido**: dois botões, nenhum marcado quando nulo, e *"não respondido"* ao lado. 🔴 Decisão do usuário: a chave antiga mostrava o nulo como "não" |
| `ChaveOtimista` | para o que é sempre sim ou não: os critérios de isenção (presença de linha), "obrigatório" da investidura e "Incluir" capítulo |
| `useEdital.alternarInclusao` | "Incluir" grava **só `incluido`**. Linha existente → UPDATE; sem linha → INSERT com a posição do catálogo; corrida → refaz o UPDATE. 🔴 Antes regravava a `ordem` lida antes e desfazia reordenação feita em outra aba |

Os hooks expõem as versões que devolvem promessa (`*Async`, de `mutateAsync`): sem elas o
controle não sabe que a gravação falhou. Testes: `ChavesDoEdital.ui.test.tsx` (os dois cliques e
a recusa, falsificados), `chaves-do-edital.telas.ui.test.tsx` e
`useEdital.alternarInclusao.test.tsx`.

### 🔴 Nenhuma tabela se digita — e isso foi medido

Levantadas **todas** as tabelas dos três editais de referência em 2026-09-16:

| Tabela | Onde | Dono estruturado |
|---|---|---|
| **Quadro I** — cargos, vagas, habilitação, CH, vencimento | 002, 003, 004 | `edital_cargos` (fatia 2) |
| **Quadro II** de provas — composição da prova | 002, 004 | `provas_disciplinas` (fatia 5); 🔵 desde a etapa 5 da Prova Objetiva nova, as provas e áreas (`edital_provas`, `edital_prova_areas`) |
| **Quadros III/IV** — títulos por cargo | 002 | `titulos_itens` (fatia 6) |
| **Quadro II** — vagas de ACS por UBSF | 004 | `edital_cargo_unidades` (fatia 7) |
| **Anexo I do 004** — 843 logradouros por unidade | 004 | `territorialidade_abrangencia` (fatia 7) |
| Cronograma | os três | `cronograma_etapas` (fatia 3) |
| Conteúdo programático (Anexo I no 002/003, **Anexo II no 004**) | os três | fatia 10 |

**Nenhuma é de forma livre.** Por isso o artigo `tipo = 'quadro'` só **aponta** (`quadro_fonte`), e a CHECK `chk_edital_item_quadro_fonte` fecha o domínio no banco. Uma grade digitável reintroduziria a classe de defeito que o módulo existe para matar: a *"Certidão Nada Consta do COREN"* exigida de Agente Comunitário de Saúde no Edital 004 é copia-e-cola de tabela.

🔵 **Desde 17/09 as CINCO fontes têm capítulo que as parametriza** — não há mais fonte pendente, e o campo `pronto` de `QUADRO_FONTES` saiu por ter virado constante `true`. ⚠️ **Tabela nova continua exigindo fatia nova:** acrescentar um valor ao domínio de `chk_edital_item_quadro_fonte` sem renderizá-lo faz o artigo cair no ramo "fonte desconhecida", que **diz isso na cara** em vez de devolver espaço em branco.

⚠️ **E eu tinha trocado os anexos nesta tabela, até 17/09.** Ela dizia *"Anexo II — 963 linhas de ruas"* e *"Anexo I — conteúdo programático"*. No Edital 004 é o **inverso** do 002 e do 003: Anexo I são as áreas de abrangência, Anexo II é o conteúdo programático. E são **843** logradouros, não 963. Foi essa inversão entre editais que produziu o engano — conferir o anexo pelo número, sem abrir, não vale.

### 🔵 O Quadro I, e a regra de cotas que foi MEDIDA (fatia 2, 2026-09-16)

O capítulo `quadro_de_cargos` é o **primeiro com parâmetro estruturado**: em vez de texto livre, um formulário — e é o padrão que as fatias seguintes repetem.

**A regra das cotas não foi estimada.** Contei as vagas declaradas nos Editais 002 e 003 — 11 cargos, 22 valores — e ela saiu do dado:

```
total = AC + PD + CN          (a base é o TOTAL, não o AC)
PD    = arredonda(total × 0,10)     arredondamento COMUM, meio para cima
CN    = arredonda(total × 0,20)     sem piso de 1 vaga
AC    = total − PD − CN
```

Cada grupo de dados descarta uma hipótese: **não é teto** (Arte tem 1 vaga e declara zero PCD), **não é piso** (Ed. Física tem 8 e declara 1), **é meio-para-cima e não meio-para-o-par** (Docente II: 0,5 → 1), e **a base é o total** (Matemática declara 2, que é 10% de 17 e não de 12).

🔴 **Na tela, quem preenche digita o TOTAL** e o sistema propõe as três colunas. Inverter daria 11 de PCD onde o Edital 003 publica 16.

🔵 **As colunas do quadro gerado (E10, 2026-12-16):** Código · Cargo · Vagas · AC · PcD · Negros · Habilitação · Carga horária · Vencimento — a ordem dos três publicados. Até essa data o código e a carga eram gravados e não saíam no documento. A carga sai com a unidade **na célula** (`18h-aula/semana`, `27h/semana`, `220h/mês`, por `cargaHoraria` e `UNIDADES_DE_CARGA_HORARIA` em `edital-documento.ts`). Os publicados põem a periodicidade no cabeçalho ("Carga Horária Semanal" no 002, "Mensal" no 003), mas aqui o cabeçalho é um só e cada linha pode ter unidade diferente. Carga sem unidade sai `40h`, para o número não sumir.

⚠️ **Habilitação e carga horária só ganharam campo no editor em 2026-12-16.** As colunas existiam desde esta fatia, e a habilitação já era impressa. Sem tela que as escrevesse, ela saía "—" em todo edital real.

🔵 **2026-12-22 — a carga horária vem do CADASTRO do cargo na inclusão** (migration `20261222225813`, decisão do usuário: *"a carga horária é do cargo, o Edital herda"*). Ao incluir um cargo no Quadro I, o trigger AFTER INSERT `edital_cargo_copia_a_carga_horaria` copia `cargos.carga_horaria_valor` e traduz medida × período para `carga_horaria_unidade`. A cópia é **editável** no Quadro I, como era. Pontos que não podem regredir:
- **AFTER, não BEFORE INSERT**, porque o Quadro I grava cada campo por upsert, e no BEFORE o `EXCLUDED` traria a carga do cadastro por cima da digitada. Não "unifique" esta cópia com a de nome, escolaridade e descrição.
- **Só copia se a linha chegar sem carga**, ou o dump perderia a carga digitada a cada `db reset`.
- **`puxar_cargo_do_cadastro` não traz a carga**, e editais existentes não a recebem de forma retroativa.
- O domínio da unidade foi para **6** valores (`HORAS_AULA_MENSAIS`, `MINUTOS_SEMANAIS`, `MINUTOS_MENSAIS`), com sufixos `h-aula/mês`, `min/semana` e `min/mês` em `UNIDADES_DE_CARGA_HORARIA` e rótulos no seletor do Quadro I.
- O **código de inscrição** (`codigo_inscricao`) **não** vem do cadastro: o código do cargo é outra coisa (decisão do usuário).

Bateria: `docs/bateria-cargo-carga-horaria.sql`, CASOS 10–17. Contrato no módulo Cargos, "Código, grupo e carga horária".

🔴 **Cada gravação do editor manda SÓ a coluna mexida** (mais `cargo_id`), nunca `{ ...linha }`. A linha em memória é a da última leitura. Quem digitava a carga e logo escolhia a unidade **regravava o número antigo por cima**, sem erro: provado no navegador, onde o 20 digitado voltava a 18. O teste `QuadroDeCargos.ui.test.tsx` afirma o payload exato. 🔵 Até 2026-12-17 esta frase terminava em *"as outras telas do módulo ainda espalham a linha"* — a **E13** levou a regra a todas; ver "🔴 Edição grava só a coluna que mudou".

🔵 **Os 10% e 20% são PADRÃO, não constante da regra (corrigido em 2026-09-16).** Até então `sugerirCotas` usava os dois fixos, enquanto o `percentual_reserva` declarado nos capítulos [8] e [9] era gravado, exibido e **nunca lido pelo cálculo**. Um edital podia declarar 15% no texto e publicar o Quadro I com números de 10% — divergência silenciosa dentro do mesmo documento, que é a classe de defeito deste módulo. Hoje o capítulo manda no cálculo, e os valores fixos só valem enquanto nada foi declarado.

⚠️ **E a direção importa: o percentual é a ENTRADA, o número absoluto é a SAÍDA.** Não dá para recuperar um do outro — com 10% declarado, os editais reais produzem 10,32% (Téc. Enfermagem), 12,50% (Ed. Física), 11,76% (Matemática) e 0% (Geografia), porque o arredondamento destrói a informação. Quem propuser derivar o percentual dos números vai publicar "reserva de 0% a 12,5%" onde a lei fixa um número só.

🔴 **CORRIGIDA em 2026-09-17, e a correção é o melhor exemplo de "medir muda o desenho" deste módulo.** A regra acima saiu de **22 valores** dos Editais 002 e 003 e estava certa para os 22 — mas **nenhum cargo daqueles dois editais tem 3 vagas**, então aqueles dados não podiam decidir esse caso. O **Quadro II do Edital 004** distribui as 80 vagas de ACS por 39 UBSF e trouxe 5 totais distintos, inclusive o 3:

| total | unidades | publicado (AC, PD, CN) | arredondamento comum |
|---|---|---|---|
| 1 | 20 | (1, 0, 0) | ✅ igual |
| 2 | 7 | (2, 0, 0) | ✅ igual |
| **3** | **4** | **(3, 0, 0)** | 🔴 dava (2, 0, 1) |
| 4 | 7 | (3, 0, 1) | ✅ igual |
| 6 | 1 | (4, 1, 1) | ✅ igual |

As 4 unidades de 3 vagas concordam **entre si**, então é regra da FEVRE, não erro de digitação. Daí `MINIMO_DE_VAGAS_PARA_COTA_RACIAL = 4`: **abaixo de 4 vagas não se reserva para cotas raciais.** O efeito prático era real — antes disso, um cargo de 3 vagas recebia a sugestão `(2, 0, 1)`, um split que a FEVRE nunca publicou. ⚠️ E nenhum dos 31 testes de cotas cobria o caso, que é o próprio sintoma: dado que não existe não vira teste.

⚠️ **É a prática da FEVRE medida, não o texto da lei** — a Lei 12.990/2014 manda reservar a partir de **3** vagas, e o município não o faz. Cargo pequeno não reserva vaga nenhuma. Se uma norma passar a valer, muda em `src/lib/edital-cotas.ts` e os **61** valores medidos acusam a diferença.

**As vagas são GRAVADAS, não recalculadas na leitura.** Um edital publica números; recalcular faria um edital antigo mudar sozinho se a regra mudasse. A `CHECK chk_edital_cargo_vagas_somam` garante que o total é a soma das partes — no banco, não só na tela.

### 🟢 A Prova Objetiva nova: áreas, provas e arrasto (2026-12-18 — as 7 etapas feitas; no ar na v3.18.0)

**Pedido do usuário:** *"A UI tem que ser totalmente diferente."* Na primeira parte, cadastrar as **Áreas de Prova** (ex.: Língua Portuguesa, Matemática, Específica). Abaixo, um quadro onde se criam **Prova 1, Prova 2…** — *"essa numeração aparecerá no Edital numa coluna com o número da linha da tabela de provas"*. Em cada prova se **arrastam** os cargos e as áreas, e para cada área se define a quantidade de questões.

**Decisões do usuário (18/12):**

| | Pergunta | Decisão |
|---|---|---|
| A | Um cargo pode estar em mais de uma prova? | *"Não!"* — um cargo, uma prova |
| B | Duração, tempos, nota de corte e "não zerar" são de quem? | *"Regra geral do concurso"*: **uma por edital**, valendo para todas as provas |
| C | O total de questões é a soma das áreas? | *"Sim"* — não há campo de total |
| D | Como sai no edital? | *"Uma linha por prova com cargos em célula única mas com quebra de linha a cada cargo"*; as colunas são **todas as áreas do edital, na ordem do cadastro**, e a prova que não usa uma área mostra **"—"** nela |
| E | Áreas por edital ou cadastro geral? | *"Por edital"* |
| F | O número da prova | *"Reordenar renumera"*: é a **posição** na lista, nunca digitado |
| G | As tabelas antigas | *"Concordo"*: saem **sem migrar dado** (os editais antigos vão ser apagados pelo usuário) |

**O Quadro II que sai no edital:**

```
Prova | Cargos                  | Língua Portuguesa | Matemática | Específica | Total | Mínimo para aprovação
  1   | Docente I – Matemática  |        10         |     —      |     25     |  35   | 18 (50%)
      | Docente I – Português   |                   |            |            |       |
  2   | Enfermeiro              |        10         |     10     |     50     |  70   | 35 (50%)
```

- **Prova** = posição da linha (decisão F). **Cargos** = os cargos da prova numa célula, um por linha (decisão D), na ordem do Quadro I (alfabética).
- **Uma coluna por área do edital**, na ordem do cadastro; a prova que não usa a área mostra "—".
- **Total** = soma das áreas da prova (decisão C). **Mínimo** = o total vezes a nota de corte **geral**, arredondado **para cima**, com o percentual entre parênteses — a regra que a M13 já fixou ("O Quadro II: total e mínimo"), agora por prova.
- 🔵 **Absorve a M8** (agrupar cargos numa linha do quadro, fora de escopo desde 2026-09): a prova é o agrupamento, declarado pelo usuário e nunca inferido — a condição que a M8 punha. É também a forma que o 002 publica (2 linhas para 9 cargos).

**O modelo de dados** (🔵 proposto na etapa 1; o que existe de fato está em "Etapa 2 — o banco", logo abaixo da lista de etapas):

| Tabela | O quê | Regra no banco |
|---|---|---|
| `edital_areas_prova` | as áreas do edital: `edital_id`, `nome`, `ordem` (a das colunas) | nome não vazio; **único no edital** sem caixa e espaços (mesmo critério do antigo `provas_disciplinas_cargo_nome_key`, que NÃO dobrava acento); `ordem` única no edital |
| `edital_provas` | as provas: `edital_id`, `ordem` | `ordem` única no edital; reordenar por RPC, em transação |
| `edital_prova_cargos` | o cargo na prova: `prova_id`, `edital_cargo_id` | **UNIQUE(`edital_cargo_id`)** — é a decisão A no banco |
| `edital_prova_areas` | a área na prova: `prova_id`, `area_id`, `quantidade_questoes` | questões > 0; UNIQUE(prova, área) |
| `edital_regra_prova_objetiva` | a regra geral, **uma linha por edital** (PK `edital_id`): duração, permanência, caderno, nota de corte, zerar | as CHECKs de hoje (`chk_prova_duracao`, `chk_prova_corte`, os tempos dentro da duração) mudam de tabela |

- 🔴 **"O cargo e a área são do MESMO edital da prova"** — sem isso, um PostgREST direto põe o cargo do edital X na prova do edital Y. 🔵 O contrato previa trigger; a etapa 2 fez **FK composta**, que expressa a regra e pega mais um caminho (ver "Etapa 2 — o banco").
- **CASCADE só deliberado, a confirmar na etapa 2:** excluir a **prova** leva os vínculos dela (são da prova); remover o **cargo do Quadro I** o tira da prova (a confirmação de remoção diz isso). Excluir **área em uso** é **RESTRICT**, com mensagem nomeando as provas — senão a coluna sumiria do quadro calada.
- **A soma não é persistida** (decisão C e "o que é derivado não se persiste"). Some `provas_objetivas_config.total_questoes` e a regra `soma-diferente-do-total` de `conferirProva`, que deixam de ter o que comparar.
- **Peso** some (a M13 já fixou 1 ponto por questão; não há mais coluna de peso).

**O que o portão vai acusar (etapa 5):** cargo do Quadro I **sem prova**; prova **sem cargo**; prova **sem área**; **regra geral incompleta** (duração ou nota de corte vazias — o mínimo sairia "—"); área **sem ementa** no Anexo I. Área cadastrada que nenhuma prova usa é **aviso** (a coluna sairia toda em "—").

**A tela (etapas 3 e 4):** primeiro o cadastro de áreas, depois o quadro de provas; em cada prova, arrastar cargos e áreas para dentro e digitar as questões de cada área. 🔵 **O arrasto se ESCREVE DE NOVO em Editais.** Não há regra no repo proibindo usar código de outro módulo — a regra é de documentação, cada módulo com a sua —, mas os componentes da Alocação de Candidatos são do domínio dela (blocos de cargo, unidades, empacotamento de salas). Reaproveita-se a biblioteca (`@dnd-kit/core` 6.3.1) e **as quatro armadilhas** documentadas em [`../alocacao-candidatos/00-modulo.md`](../alocacao-candidatos/00-modulo.md), "O arrasto": `useDroppable` só dentro do `DndContext`; o clone do overlay não chama `useDraggable`; `pointerWithin` com aninhamento; sem `transform` na origem quando há overlay. ⚠️ O usuário chamou o módulo de "Enturmação"; não existe módulo com esse nome, e o arrasto que existe é o da Alocação de Candidatos. A Alocação não muda.

**Medido no modelo 1.5 (o tamanho da etapa 5):** no capítulo `prova_objetiva` (42 artigos), **3** falam da composição "por cargo" e "disciplinas" (os índices 0, 1 — o artigo de quadro — e 3), e **3** pedem `{{redigir:}}` da duração, da permanência e do caderno "como configurado para este cargo em `provas_objetivas_config`" (índices 35 a 37) — com a regra geral, esses três podem virar `{{campo:}}` preenchidos sozinhos. Fora do capítulo: o artigo 2 de `anexos` ("por cargo e por disciplina") e o 7 de `desempate_e_resultado` (a ordem de desempate por disciplina).

🔵 **Medido no contrato (etapa 1); tudo isto saiu ou mudou nas etapas 3 a 6 — o arquivo de matriz, o hook e a bateria antigos foram apagados.** **Quem lia o desenho antigo (o tamanho das etapas 3 e 6):** `MatrizDaProva` (removido) + `useProvaObjetiva` (removido) (a tela); `edital-prova` (removido; `conferirProva`, e `minimoParaAprovacao`, que mudou para `edital-provas.ts`); `edital-documento.ts` (o Quadro II); `edital-conteudo.ts` (o cruzamento disciplina × ementa do Anexo I); `edital-desempate.ts`; e as baterias `bateria-edital-prova-objetiva` (removida; virou `bateria-edital-vista-prova.sql`), `bateria-edital-conteudo.sql` e `bateria-edital-desempate.sql`, que citam as tabelas antigas e terão de mudar no mesmo passe em que elas saírem.

🔴 **Achado para a etapa 6 — a ementa NÃO pode pender só da área.** "Conhecimentos Específicos" é UMA área numa prova com vários cargos, mas a ementa muda por cargo: no 002, Docente I – Matemática e Docente I – Português fazem a mesma prova e estudam conteúdos diferentes. `conteudo_programatico` já tem o par `cargo_id` / `aplica_a_todos_os_cargos`; o que muda é `nome_disciplina` (texto) virar a **área** (FK), mantendo o escopo por cargo. O mesmo raciocínio vale para o desempate (`criterios_desempate.lista`, texto).

**O dado de hoje:** **0** linhas em `provas_disciplinas` no banco local; produção só tem editais de teste, que o usuário vai apagar (decisão G). Não há o que migrar.

**As 7 etapas (um plano por etapa):**

1. ✅ Contrato: esta seção, o backlog e `invariantes.md`.
2. ✅ Banco: ver "Etapa 2 — o banco" logo abaixo.
3. ✅ Tela, parte 1: ver "Etapa 3 — a tela, sem arrasto" logo abaixo.
4. ✅ Tela, parte 2: ver "Etapa 4 — o arrasto" logo abaixo.
5. ✅ Documento: ver "Etapa 5 — o documento" logo abaixo.
6. ✅ Consumidores e limpeza: ver "Etapa 6 — o Anexo I e o desempate pela área" logo abaixo.
7. ✅ Release: **v3.18.0**, no ar em 2026-12-18 (ver `versionamento.md`). Em produção a migration da etapa 6 apagou 3 linhas da matriz antiga, todas do edital de teste "RPA Superior" (autorizado).

#### Etapa 2 — o banco (2026-12-18, migration `20261218215319`)

**Decisões do usuário no plano:** **H** — remover o cargo do Quadro I o tira da prova. **I** — *"Remover uma prova não pode excluir um cargo do Edital, mas exclui tudo da prova"*. **J** — área em uso não se exclui.

| Peça | O quê |
|---|---|
| `edital_areas_prova` | `edital_id`, `nome`, `ordem`. CHECK `chk_edital_area_prova_nome`; índice único `edital_areas_prova_nome_key` (`lower(btrim(nome))`, NÃO dobra acento); UNIQUE `edital_areas_prova_edital_ordem_key` |
| `edital_provas` | `edital_id`, `ordem`. UNIQUE `edital_provas_edital_ordem_key`. O número publicado é a posição |
| `edital_prova_cargos` | `edital_id`, `prova_id`, `edital_cargo_id`. **UNIQUE `edital_prova_cargos_cargo_key`** (decisão A). FK composta `edital_prova_cargos_prova_fkey` → `edital_provas(id, edital_id)` **CASCADE** (I) e `edital_prova_cargos_cargo_fkey` → `edital_cargos(id, edital_id)` **CASCADE** (H) |
| `edital_prova_areas` | `edital_id`, `prova_id`, `area_id`, `quantidade_questoes` (**pode ser NULA**: no arrasto a área entra antes do número; o portão cobra). CHECK `chk_edital_prova_area_questoes` (> 0); UNIQUE `edital_prova_areas_prova_area_key`; FK composta da prova **CASCADE** (I) e `edital_prova_areas_area_fkey` → `edital_areas_prova(id, edital_id)` **RESTRICT** (J) |
| `edital_regra_prova_objetiva` | PK `edital_id`; duração, permanência, caderno, `nota_corte_percentual`, `permite_zerar_area`. CHECKs `chk_regra_prova_*` (as de `provas_objetivas_config`, que mudaram de tabela). Tudo pode ser nulo enquanto se preenche |
| trigger `edital_area_prova_recusa_exclusao_em_uso` | **PO003**, nomeando as provas pela posição: *"A área "X" está nas Provas 1 e 3. Tire-a das provas antes de excluí-la."* (no singular, "na Prova 2"). Roda antes da FK RESTRICT, que daria um 23503 cru |
| trigger `edital_prova_ou_area_ordem_no_fim` | acrescentar vai para o fim, sob trava por edital e tabela |
| RPCs | `acrescentar_prova_do_edital(edital)`, `acrescentar_area_prova_do_edital(edital, nome)` (sem `ordem`), e `reordenar_do_edital(tabela, edital, ids)` para provas e áreas: domínio fechado de tabela, **PO004** intruso/repetido, **PO005** incompleta, **42501** não-admin |
| permissão | gestão lê (`tem_gestao()`, desde 2027-01-01), admin escreve (superadmin pela hierarquia do `has_role`), anon sem GRANT; `created_by` = `auth.uid()` |

- 🔵 **"Mesmo edital" virou FK COMPOSTA, não trigger** como o contrato previa: cada vínculo carrega `edital_id` e as FKs vão a `(id, edital_id)` dos pais (`edital_cargos` ganhou `edital_cargos_id_edital_key` para ser alvo). É declarativo e pega também **trocar o edital de uma prova já vinculada** (CASO 9b), caminho que um trigger só nos vínculos não veria. ⚠️ Por isso o cliente manda `edital_id` ao vincular.
- **Excluir a prova** apaga só os vínculos dela; o cargo continua no Quadro I e a área no cadastro (CASO 8), e o cargo liberado entra em outra prova (CASO 8b).
- Bateria: [`docs/bateria-edital-provas.sql`](../../../../docs/bateria-edital-provas.sql), 38 casos, cada recusa nomeando quem barrou, com controle positivo. **Falsificada:** sem o UNIQUE do cargo, as FKs compostas de cargo e área e o trigger da área em uso, os CASOS 3b, 4, 5d, 6 e 7 acusam.
- 🔵 ~~As tabelas antigas seguem até a etapa 6~~ — saíram nela (2026-12-18).

#### Etapa 3 — a tela, sem arrasto (2026-12-18)

**Decisão do usuário no plano:** **L** — a regra geral fica **embaixo**, depois das provas.

- **O painel** (`ProvaObjetiva.tsx`, a linha `prova_objetiva` de `EditorDoCapitulo`) tem três seções, nesta ordem: **Áreas de prova**, **Provas**, **Regra geral do concurso**.
- **Áreas:** lista numerada na ordem do cadastro (a das colunas do Quadro II). Renomear grava ao sair, só o nome. Subir/descer manda a lista inteira a `reordenar_do_edital`. Excluir pede confirmação na própria linha. "Nova área" + Acrescentar chama `acrescentar_area_prova_do_edital` (sem `ordem`).
- **Provas:** um cartão por prova, título "Prova N" = posição (`role="region"` com esse nome). "Nova prova", subir/descer e excluir com `AlertDialog` (*"Os cargos e as áreas saem desta prova; os cargos continuam no Quadro I e as áreas no cadastro. As provas seguintes são renumeradas."*). O cartão mostra, **só leitura**, os cargos (alfabético), as áreas (na ordem do cadastro, "a definir" em âmbar quando sem número), o total = soma, quantas áreas estão sem número e, só com a soma fechada, *"aprovação a partir de N acertos"* (`minimoParaAprovacao`, a conta de sempre). Prova vazia: *"Nenhum cargo · nenhuma área"*. Pôr cargo e área na prova é a **etapa 4** (arrasto).
- **Regra geral:** duração, permanência, caderno e corte gravam ao sair, **só o campo** (upsert de `{edital_id, campo}` com `onConflict: edital_id` — o PostgREST só atualiza as colunas do corpo). "Pode zerar uma área?" é `SimNao` (coluna nula = "não respondido").
- **O que a tela NÃO faz:** nenhuma regra do banco vira `if`. Nome repetido, área em uso (PO003), tempo maior que a duração, corte fora de (0, 100] — o banco recusa e `mensagemErroProva` traduz pelo nome da constraint; as mensagens com código próprio passam como vieram. A ordem nova só aparece depois que o banco a confirma.
- `CampoQueGravaAoSair`: grava só se mudou e, se o banco recusar, **volta ao valor gravado** — o campo não fica mostrando o que não existe.
- `useProvasDoEdital` lê as 5 tabelas numa consulta só (`["edital_provas", editalId]`): `undefined` enquanto carrega, e falha em **qualquer** das cinco derruba a leitura inteira (meia leitura pareceria prova sem área ou regra em branco). Escritas de UPDATE/DELETE pedem `.select()` e tratam 0 linha como recusa.
- `useEditalCargos` passou a invalidar `["edital_provas", editalId]` ao salvar/remover cargo: remover do Quadro I tira da prova (H), e o cartão tem de reler.
- **Testes:** `edital-provas.test.ts` (8) e `ProvaObjetiva.ui.test.tsx` (21). Falsificados: sem a volta do campo, com "carregando" virando listas vazias, com UPDATE e upsert mandando mais que o campo e sem o "0 linha = recusa", **7** testes caem.
- **Conferido no navegador local:** áreas criadas, repetida recusada com a mensagem traduzida, reordenação, três provas, cartões com total e "a definir", área em uso recusada nomeando *"nas Provas 1 e 3"*, permanência 200 com duração 180 recusada e o campo de volta ao vazio, e excluir a Prova 1 renumerando a 3 para 2 com os 2 cargos ainda no Quadro I.
- 🔵 ~~O portão (o selo de erros do Studio) e a prévia ainda leem as tabelas antigas~~ — mudaram na etapa 5 (2026-12-18).

#### Etapa 4 — o arrasto (2026-12-18)

**Decisões do usuário no plano:** **M** — cada soltura grava NA HORA (sem rascunho, ao contrário da Alocação). **N** — tirar da prova: o X do item **e** arrastar de volta para a coluna da esquerda. **O** — cargo arrastado de uma prova para outra muda direto. **P** — o aviso de remover cargo do Quadro I diz de qual prova ele sai.

- **O quadro** (`QuadroDasProvas.tsx`, a seção "Provas" do painel): à esquerda a região "Peças" — **"Cargos sem prova"** (`cargosSemProva`, alfabético; *"Todos os cargos estão em uma prova."* quando não sobra nenhum) e **todas as "Áreas"** (uma área vai a várias provas, então nunca sai da lista); à direita os cartões "Prova N". Dentro do cartão, os cargos (alfabético) e as áreas (ordem do cadastro), cada um arrastável e com X; cada área tem o campo de questões (grava ao sair, só `quantidade_questoes`; vazio = NULL, "a definir").
- **O que cada arrasto faz** é `resultadoDoArrasto(peça, destino, áreasNasProvas)` em `edital-provas.ts`, função pura: solto na prova → `vincularCargo`/`acrescentarArea`; de uma prova para outra → `moverCargo`/`moverArea` (UPDATE só do `prova_id`; as questões vão junto); na coluna das peças → `tirarCargo`/`tirarArea`; mesmo lugar → `nada`. O cartão só acende quando a ação não é `nada`.
- 🔴 **Área que já está na prova de destino → `nada`.** É a `edital_prova_areas_prova_area_key` traduzida fielmente (mesma chave, mesma condição), só para não acender nem gerar recusa à toa; quem garante segue sendo o banco.
- **Gravação:** `aplicarArrasto` é UMA mutação para todas as ações — o INSERT manda `edital_id` (a FK composta confere o mesmo edital), UPDATE/DELETE pedem `.select()` e tratam 0 linha como recusa. Enquanto ela corre, os arrastáveis e os X ficam travados e aparece "Gravando…". 🔵 **Desde 2026-12-20 a peça aparece no destino na hora da soltura**, pulsando até a releitura: o quadro desenha o lido **mais** a ação em curso (`comAcaoEmCurso`, função pura em `edital-provas.ts`, alimentada por `arrastoEmCurso` do hook, que dura até o `invalidateQueries` terminar), e o `DragOverlay` tem `dropAnimation={null}`. ⚠️ Até essa data a frase aqui era *"a peça só muda de lugar quando o banco confirma"* — e, com a animação padrão levando o clone de volta à origem, o cargo voltava à coluna e só depois saltava para a prova: **parecia que o arrasto não tinha ido** (relato do usuário). Não é gravação otimista: o cache não é tocado; se o banco recusar, a projeção some e o quadro volta ao lido (testado com o DELETE pendurado em `ProvaObjetiva.ui.test.tsx`). O X do cargo fica **dentro da moldura** da peça e **fora** do nó com os `listeners` (dentro dele, Enter no X começaria arrasto pelo teclado).
- **dnd-kit 6.3.1**, escrito do zero em Editais (não importa os componentes da Alocação), com as quatro armadilhas de `alocacao-candidatos/00-modulo.md`: `useDroppable` em `ColunaDasPecas` e `CartaoDaProva`, nunca no componente que renderiza o `DndContext`; o clone do `DragOverlay` é `VisualDaPeca`, sem `useDraggable`; nada de `transform` na origem. Colisão: `pointerWithin` → `rectIntersection` → `closestCenter` (o teclado não tem ponteiro). Sensores de mouse (distância 5, para o clique no X e no campo não virar arrasto), toque e **teclado**; anúncios e instruções em português.
- **Decisão P:** `QuadroDeCargos` lê `useProvasDoEdital` e o diálogo de remoção acrescenta *"Ele sai também da Prova N."* (N pela posição). Sem prova, não fala de prova; **enquanto as provas não foram lidas** (ou falharam), diz *"Se ele estiver numa prova objetiva, sai dela também."* — nunca afirma que não há prova.
- **Testes:** `resultadoDoArrasto` e `cargosSemProva` em `edital-provas.test.ts` (16 no arquivo; 🔵 +4 de `comAcaoEmCurso` em 2026-12-20), `ProvaObjetiva.ui.test.tsx` (27, 🔵 29 desde 2026-12-20 — o X dentro da moldura e a projeção durante a gravação: coluna das peças, X de cargo e de área, questões só da quantidade, zero recusado e campo de volta) e 3 novos em `QuadroDeCargos.ui.test.tsx`. O arrasto em si não roda no jsdom (sem geometria) — por isso a decisão é função pura. Falsificados: sem a regra da área repetida, sem o "muda direto", com o X apagando pelo id errado, com a questão mandando mais campos e com o aviso afirmando "sem prova" antes de ler — **5** testes caem.
- **Conferido no navegador local, com mouse de verdade:** cargo para a Prova 1, outro para a 2, a coluna dizendo "Todos os cargos estão em uma prova", cargo mudando da 1 para a 2, a mesma área em duas provas, soltar de novo onde já está sem gravar nada, questões 20, zero recusado com o campo voltando a 20, cargo arrastado de volta para a coluna, X tirando cargo, e o aviso do Quadro I com *"Ele sai também da Prova 1."*. Pelo teclado, a peça caiu na prova que o anúncio dizia.

#### Etapa 5 — o documento (2026-12-18, modelo 1.6)

**Decisões do usuário no plano:** **Q** — os tempos saem por extenso, *"3 horas e 30 minutos"*. **R** — no Markdown, o Quadro II sai em **tabela em grade** (a de pipe não aceita quebra de linha na célula). **S** — área que nenhuma prova usa é **erro** do portão.

- **O Quadro II** (`matrizDaProva` em `edital-documento.ts`, fonte `disciplinas` mantida): **Prova · Cargos · uma coluna por área** (ordem do cadastro) **· Total de questões · Mínimo para aprovação**, uma linha por prova. "Prova" é a posição (1, 2…); os cargos, alfabéticos, um por linha na mesma célula (`\n`); área que a prova não usa sai **"—"**; total = soma; mínimo = `minimoParaAprovacao(soma, corte)` com o percentual em pt-BR, `11 (42,5%)`.
- 🔴 **Pendente, nomeando tudo o que falta** (uma frase, `; `): nenhuma prova; "Prova N sem cargo"; "Prova N sem área"; "Prova N: questões a definir em X"; sem nota de corte na regra geral. Cargo do Quadro I **sem prova** e área sem uso **não** deixam o quadro pendente — o quadro sairia certo para o que tem; quem acusa é o portão.
- **A quebra é marcada, não adivinhada:** o quadro traz `quebraNaCelula: true`. Só com ela a prévia usa `whitespace-pre-line` (`QuadroDoArtigo`) e o Markdown sai em grade (`tabelaEmGrade` em `edital-markdown.ts`): cada linha da célula vira um parágrafo (linha em branco entre elas), larguras por ponto de código em NFC, separador do cabeçalho com `=` e `:` à direita nas colunas numéricas. Sem a marca, uma quebra perdida segue virando espaço numa tabela de pipe, como sempre. **Conferido com o pandoc 3.6.1**: no Word, cada cargo é um parágrafo dentro da célula e as colunas numéricas saem alinhadas à direita.
- **O texto (modelo 1.6, `edital-modelo/prova-objetiva.ts`, 43 artigos):** o artigo 0 diz que a prova de cada cargo é a do quadro, *"com as áreas e o número de questões de cada uma, valendo 1 (um) ponto cada questão"*; a legenda do quadro fala de provas e áreas; a aprovação tem **duas variantes** por `prova_permite_zerar_area` — a do Não com *"sem zerar em qualquer uma das áreas"*, a do Sim sem a ressalva; e os três tempos (antes `{{redigir:}}` apontando para `provas_objetivas_config`) viraram `{{campo:prova_duracao}}`, `{{campo:prova_permanencia_minima}}` e `{{campo:prova_tempo_caderno}}`, preenchidos pela regra geral via `formatarDuracao` (`edital-campos.ts`, formato novo `duracao`; zero é "0 minutos", nulo/negativo/fração não entram).
- **A migration** `20261218224813_modelo_edital_versao_1_6_prova_por_area.sql` foi gerada por `sqlDaTrocaDoCapitulo("prova_objetiva", <md5 da 1.5>, "1.6")` — troca o capítulo inteiro do modelo, guardada pela impressão digital, e o `UPDATE … modelo_versao = '1.6'` mora **dentro** do ramo que troca (a versão só sobe se a troca acontecer). Medido depois do `db reset`: o md5 do capítulo no banco é o do TS, 43 artigos, marcas nas ordens 3 e 4, **388** artigos no modelo.
- **A regra Sim/Não nova:** `prova_permite_zerar_area` em `edital-regras.ts` (*"Pode zerar uma área"*, respondida em *Da Prova Objetiva → Regra geral do concurso*), lida de `edital_regra_prova_objetiva.permite_zerar_area`. Sem resposta, as duas variantes saem e é pendência, como toda regra.
- **O portão:** `conferirProvas(dados, cargos)` em `edital-provas.ts`, rodando **uma vez por edital** (não mais por cargo — `conferirProva` deixou de ser chamada por `conferirDoEdital`). Todas são **erro**: sem áreas, sem provas, cargo sem prova (nomeando), prova sem cargo, prova sem área, questões a definir, **área sem prova** (S) e regra geral incompleta (nomeando os campos; permanência ou caderno **zero** não é falta). "Pode zerar" sem resposta não está aqui: é do linter de regras.
- **Vazio enquanto carrega:** `useQuadrosDoEdital` e `useConferenciasDoEdital` esperam `dados !== undefined` das provas; `useCamposDoEdital` põe a carga das provas no `isLoading` (convenção do arquivo — ⚠️ **com erro de consulta `isLoading` é `false`** e os valores saem sem a regra; quem avisa é a faixa de consulta com erro).
- **Testes:** Quadro II (6 em `edital-documento.test.ts`), portão (5 em `edital-provas.test.ts` + 2 em `edital-conferencias.test.ts`), `formatarDuracao`, a regra nova, a grade e o controle da pipe, o modelo 1.6 (tempos como campo, as duas variantes), e três de carga — quadros, conferências e campos (este com uma promessa que nunca resolve como resultado do mock: erro **não** simula "carregando" ali). ⚠️ O teste de carga dos quadros **passava verde com a guarda arrancada**: o render quebrado deixava `current` no `undefined` anterior, e só o `Errors 1` do Vitest acusava; hoje ele captura a exceção e afirma `{ linhas: undefined }`. Falsificados: sem a marca de quebra, sem a regra da área sem uso, singular do minuto, negativo aceito, "—" trocado, regra "zerar" ignorando o dado, portão desligado, ressalva tirada da variante, um tempo trocado por outro e as três guardas de carga — **cada um derruba teste**.
- **Baterias:** `bateria-edital-modelo.sql` — o CASO 12b passou a conferir os textos da 1.6 (até aqui eram os da 1.3, que a 1.6 trocou) e o **CASO 15** novo afirma os 3 campos de tempo, nenhum resto de `provas_objetivas_config`/"disciplina" e as duas variantes; `bateria-edital-regras.sql` CASO 8: **7 capítulos, 42 marcas**, versão ≥ 1.6.
- **Conferido no navegador local** (edital de conferência, 3 cargos, 3 áreas, 2 provas): com defeitos de propósito, o portão acusou *"Cargo sem prova: Médico PO."*, *"Prova 1: questões a definir em Matemática."*, *"Prova 2 sem cargo."* e *"A área Específica não está em nenhuma prova…"*, e o Quadro II saiu pendente nomeando os dois primeiros; os tempos saíram *"3 horas e 30 minutos"*, *"1 hora"*, *"2 horas"*, e com "Não" só a variante com a ressalva. Corrigido, o quadro saiu com *"Agente PO / Vigia PO"* numa célula, "—" nas áreas não usadas e `11 (42,5%)`/`15 (42,5%)`; com "Sim", a aprovação sem ressalva; o Markdown baixado saiu em grade e o pandoc o converteu para Word com os cargos em parágrafos. Nenhum erro no console.
- 🔵 ~~O que ainda lê as tabelas antigas (etapa 6)~~ — nada: a etapa 6 tirou os quatro leitores e as tabelas.

#### Etapa 6 — o Anexo I e o desempate pela área (2026-12-18, modelo 1.7)

**Decisões do usuário no plano:** **T** — o texto do modelo troca "disciplina" por "área de prova" no anexo e no desempate (modelo 1.7). **U** — a migration **apaga** as ementas e os critérios por disciplina que existirem, com um `NOTICE` contando (medido antes: **0** linhas no banco local; produção só tem editais de teste). **V** — as ementas do Anexo I saem na **ordem das áreas no cadastro**, e a coluna `conteudo_programatico.ordem` saiu.

- **O banco** (`20261218232939`): `conteudo_programatico.area_id` **NOT NULL** com FK composta `conteudo_programatico_area_fkey` → `edital_areas_prova(id, edital_id)` **RESTRICT**; os índices únicos viraram `conteudo_programatico_comum_key (edital_id, area_id) WHERE cargo_id IS NULL` e `conteudo_programatico_por_cargo_key (edital_id, cargo_id, area_id) WHERE cargo_id IS NOT NULL`; saíram `nome_disciplina`, `ordem` e as CHECKs `chk_conteudo_disciplina`/`chk_conteudo_ordem`. `criterios_desempate.area_id` (nulo) com `criterios_desempate_area_fkey` (composta, RESTRICT) e `chk_desempate_area`: `(criterio_tipo = 'PONTUACAO_DISCIPLINA') = (area_id IS NOT NULL)` — a bicondicional que era de `disciplina_referencia`. O nome interno do tipo segue `PONTUACAO_DISCIPLINA`; o rótulo é *"Maior pontuação na área de prova"*. `provas_disciplinas` e `provas_objetivas_config` **dropadas** (nada as referenciava além dos gatilhos de `updated_at`; o dump e os seeds não as citam — medido).
- 🔴 **O achado da etapa 1 se manteve: a ementa NÃO pende só da área.** "Conhecimentos Específicos" é UMA área numa prova de vários cargos e a ementa muda por cargo, então a ementa é `(área, escopo)` — comum ou de um cargo. O índice por cargo deixa a mesma área ter uma ementa por cargo (CASO 1 da bateria).
- 🔵 **O `LESGISLAÇÃO DO SUS` ficou impossível.** Com o nome digitado, o erro do Edital 003 entrava e o linter o pegava pelo par "disciplina sem ementa / ementa sem disciplina". Com a FK composta o nome vem da área, e área de outro edital é recusada pelo banco (CASO 5 do conteúdo, CASO 6 do desempate). `chaveDeDisciplina` (a normalização de acento) saiu com o problema.
- **Área em uso não se exclui (decisão J estendida):** com ementa ou critério, a FK RESTRICT recusa e `mensagemErroProva` traduz — *"Essa área tem ementa no Conteúdo Programático (Anexo I). Apague ou troque a área da ementa antes de excluí-la."* / *"Essa área é critério de desempate. Tire o critério ou troque a área dele antes de excluí-la."*. ⚠️ Se a área estiver numa prova, o gatilho **PO003** fala antes (roda em `BEFORE DELETE`).
- **O que segue no linter** (cruza com as provas, não cabe em CHECK; a prova pode ser montada depois):
  - `conferirConteudo` (`edital-conteudo.ts`), entrada `{ ementas, provas, cargosDoEdital }`: **`area-sem-ementa`** (por cargo: área da prova dele sem ementa comum nem do cargo), **`ementa-comum-sem-prova`**, **`ementa-fora-da-prova`** (três frases: cargo fora do Quadro I, cargo sem prova, prova do cargo sem a área) — todos **erro** —, e **`ementa-repetida-identica`** (aviso). Anexo vazio não acusa; **nenhuma prova com área** também não (quem acusa a prova vazia é `conferirProvas`).
  - `conferirDesempate`: **`area-sem-prova`** — critério por área que nenhuma prova usa, inaplicável como publicado; pulada enquanto nenhuma prova tem área.
  - `cargosNasProvas(provas, cargosDoEdital)` dá, por cargo do Quadro I, as áreas da prova dele **na ordem do cadastro**; `coberturaPorCargo` a usa (cargo sem prova fica de fora da cobertura).
- **O documento:** `ordenarEmentas(ementas, áreas, nomeDoCargo)` em `edital-documento.ts` — área (ordem do cadastro), comum antes da específica, nome do cargo, id. A tela e o Anexo I usam a mesma função. Os blocos do anexo (`BlocoDeConteudo.areas`) levam o **nome da área**; `DadosDosQuadros.disciplinas` saiu.
- **As telas:** `ConteudoProgramatico` e `CriteriosDeDesempate` leem `useProvasDoEdital` e **esperam as provas** (`!provas` faz parte da espera — sem isso a cobertura diria "monte as provas" e o painel acusaria toda ementa). Seletor de área em cada ementa e em cada critério (ordem do cadastro); sem área nenhuma, a instrução aponta para *Da Prova Objetiva*. A ementa nova nasce com *"Descreva aqui o programa desta área."* (o banco recusa ementa vazia); o critério novo por área nasce com a primeira área do cadastro (o banco recusa sem área).
- **Saíram:** `MatrizDaProva.tsx`, `useProvaObjetiva.tsx`, `edital-prova.ts` (+ teste; `minimoParaAprovacao` mudou para `edital-provas.ts`, com os testes), `disciplinasParaConteudo` e `DadosDasConferencias.prova`, e `docs/bateria-edital-prova-objetiva.sql` — o que valia dela (a vista de prova) virou `docs/bateria-edital-vista-prova.sql`.
- **Testes:** `edital-conteudo.test.ts` reescrito (15), `edital-desempate.test.ts` (`area-sem-prova` + 2 controles), `ConteudoProgramatico.ui.test.tsx` novo (3: não diz "cadastre as áreas" enquanto as provas chegam, a instrução sem área, a ementa nova grava `area_id` com o seletor na ordem do cadastro), a ordem do Anexo I pela área em `edital-documento.test.ts`, as duas mensagens das FKs, o portão com anexo e desempate em `edital-conferencias.test.ts`, e o modelo 1.7. **Falsificados** (8): sem a instrução, sem esperar as provas, sem os dois atalhos de "nenhuma prova com área", sem `area-sem-prova`, ordem do anexo sem a área, o texto 1.7 voltando a "disciplina" e a tradução da FK — cada um derruba o seu teste.
- **Baterias** (rodadas depois do `db reset`, todas as `bateria-edital-*.sql` verdes): `bateria-edital-conteudo.sql` reescrita (19 casos: índices parciais por área, ementa sem área, **área de outro edital recusada pela FK composta**, área com ementa recusada pela FK da ementa, controle de área sem uso saindo); `bateria-edital-desempate.sql` (CASOS 4/4b pela `chk_desempate_area`, 6 área de outro edital, **6b área sem prova ACEITA** — prova de ausência, regra de linter —, 6c área de critério não sai); `bateria-edital-vista-prova.sql` (a vista + CASO 6: as tabelas velhas não existem); `bateria-edital-modelo.sql` CASO 16 (1.7).
- **Conferido no navegador local** (edital de conferência; ementas criadas na ordem Específica, Matemática, Português): a cobertura por cargo nomeou as áreas; uma ementa comum em Inglês (área sem prova) gerou *"\"Inglês\" tem ementa comum a todos os cargos e não está em nenhuma prova…"*; o critério por área nasceu com Língua Portuguesa e, trocado para Inglês, acusou *"…que não está em nenhuma prova. O critério é inaplicável como publicado."*; excluir Inglês foi recusado com a mensagem da ementa e a área ficou na lista; a prévia do Anexo I saiu **Língua Portuguesa, Matemática, Inglês** (comuns) e depois *CARGO: MÉDICO PO / ESPECÍFICA*, com o texto 1.7 *"por cargo e por área de prova"*; o portão listou as três pendências.

### 🔵 A matriz da prova é POR CARGO, e a soma tem de fechar (fatia 5)

🔵 **FOI SUBSTITUÍDA** pela prova por ÁREAS e PROVAS (2026-12-18): a tela saiu na etapa 3 e as tabelas (`provas_objetivas_config`, `provas_disciplinas`) foram **dropadas** na etapa 6. O que segue é histórico do desenho por cargo — as composições medidas continuam valendo como dado dos editais.

Os editais dizem *"A Prova Objetiva **para os candidatos às vagas de `<cargo>`** constará de…"*, então a configuração pende de `edital_cargos`. Medido:

| edital | total | composição |
|---|---|---|
| 002 Docente I | 50 | 10 Português + 15 Pedagógicos + 25 Específicos |
| 003 Enfermeiro | 70 | 10 Português + 10 Legislação do SUS + 50 Específicos |
| 004 ACS | 50 | 10 Português + 10 Matemática + 30 Específicos |

🔴 **A soma das disciplinas × o total declarado NÃO é CHECK**, e é escolha: não dá para expressar agregação de outra tabela numa CHECK, e um trigger recusaria a digitação no meio do caminho — quem monta a matriz preenche uma disciplina por vez. Grava-se sempre; quem barra a **publicação** é o linter.

⚠️ **O índice de disciplina normaliza caixa e espaço, NÃO acento.** `lingua portuguesa` e `Língua Portuguesa` são disciplinas distintas para ele. É o mesmo comportamento de `cargos_nome_chave_key` — dobrar acento aqui seria identidade, não busca, e poderia fundir nomes legitimamente diferentes. Documentado no CASO 2a da bateria, porque a primeira versão do caso **afirmava a proteção que não existe**.

### 🔴 O Quadro II: total e mínimo para aprovação (M13, 2026-12-17)

🔵 **O formato MUDOU na etapa 5 da Prova Objetiva nova (2026-12-18, modelo 1.6)** — uma linha por PROVA, cargos numa célula, uma coluna por área; ver "Etapa 5 — o documento". O que segue abaixo descreve o formato da M13 (por cargo × disciplina), que **não é mais gerado**. O mínimo arredondado para cima e a ausência de peso continuam.

O quadro gerado é **Cargo · Disciplina · Questões · Total de questões · Mínimo para aprovação**, uma
linha por cargo × disciplina, com o total e o mínimo repetidos em cada linha do cargo. As três
escolhas são do usuário, e cada uma diverge de algo de propósito:

| decisão | o que diverge | por quê |
|---|---|---|
| formato **longo** | o 002 publica **largo** (disciplinas em colunas) | escolha do usuário; agrupar cargos numa linha segue sendo a M8 |
| **sem peso** | até 17/12 havia a coluna "Peso por questão" | os três publicados dizem *"valendo 1 (um) ponto cada uma"* no texto |
| mínimo **para cima** | até 17/12 era `Math.round` | o edital diz *"atingir o mínimo de X%"*: com arredondamento comum, 40% de 33 imprimia 13, e 13 acertos são 39,4% |

- **A célula do mínimo** é `25 (50%)`: o número e o percentual de onde ele veio, por cargo. A conta é
  `minimoParaAprovacao` (`edital-prova.ts`; 🔵 desde a etapa 6 em `edital-provas.ts`), a mesma que a tela da Matriz mostrava — as duas mudaram
  juntas.
- 🔴 **Cargo com disciplina e SEM total ou SEM nota de corte deixa o quadro inteiro PENDENTE**,
  nomeando os cargos: o mínimo é a regra de aprovação, e sairia "—". A pendência mora **no quadro**
  e não em `conferirProva` de propósito — o painel tem um controle deliberado de não acusar total
  vazio enquanto a matriz é montada.
- 🔴 **Peso diferente de 1 é ERRO** (`peso-diferente-de-um`, em `conferirProva`): o documento não
  imprime peso e afirma 1 ponto por questão, e o mínimo em questões deixaria de ser a pontuação
  mínima. A tela não edita o peso; a regra é para o que entra por outro caminho.
- **O texto do modelo acompanhou (versão 1.3):** *"pelo peso por questão indicados no quadro"* virou
  *"valendo 1 (um) ponto cada uma"*; a legenda do quadro anuncia total e mínimo; e *"a pontuação
  mínima indicada para o seu cargo"* virou *"o mínimo de questões indicado para o seu cargo no quadro
  deste capítulo"*. ⚠️ **Edital criado antes da 1.3 guarda o texto antigo** — é documento próprio, e
  o artigo dele promete um peso que o quadro não imprime mais. Revisar à mão.

⚠️ Os três editais exigem *"sem contudo zerar em qualquer uma das áreas"* — conferido nos três depois de eu ter afirmado errado que o 004 não tinha a cláusula (era linha truncada num grep). `permite_zerar_disciplina` segue como parâmetro, mas hoje os três concordam.

### 🔵 O desempate — uma lista ordenada, e o sistema NÃO desempata (fatia 11, 2026-09-17)

🔴 **A fronteira vem primeiro, e está escrita na tela:** o capítulo descreve a ordem que sai publicada; **quem compara candidatos é a correção da prova**, que é outro módulo e não existe. Desempate é a parte do edital que mais vira processo judicial.

As três ordens publicadas, medidas — e elas **diferem de verdade**:

| | 002 (Docente I e II) | 003 (Enf. e Téc.) | 004 (ACS e ACE) |
|---|---|---|---|
| 1º | Conh. Específicos | Conh. Específicos | Conh. Específicos |
| 2º | Conh. Pedagógicos | Legislação do SUS | Língua Portuguesa |
| 3º | Língua Portuguesa | Língua Portuguesa | Matemática |
| 4º | **Prova de Títulos** | Maior Idade | Maior Idade |
| 5º | Maior Idade | — | — |

Antes da lista, os três trazem as mesmas duas preferências legais: **idade ≥ 60 anos** (Lei 10.741/2003) e **função de jurado** (CPP art. 440). Depois, uma lista separada só para **PCD**, idêntica nos três (Leis Municipais 3.113/94 e 3.221/95): arrimo de família · mais dependentes até 21 anos · nenhuma fonte de renda.

#### 🔴 UMA tabela com discriminador, não duas

O esboço propunha `criterios_desempate` e `criterios_desempate_pcd`. São a mesma coisa — **uma lista ordenada de critérios** —, e duas tabelas duplicariam RLS, índices, a regra de ordem e a tela. A única diferença real é *quais tipos cada lista admite*, e isso a CHECK `chk_desempate_tipo_da_lista` expressa melhor que um nome de tabela.

⚠️ **E o item 14.8 do Edital 002 mostra que as duas se encadeiam:** *"esgotados os critérios estabelecidos para as pessoas com deficiência, serão adotados os mesmos critérios para os candidatos à ampla concorrência"*. São dois trechos de um mesmo procedimento.

🔴 **"Arrimo de família" na lista geral seria a regra de PCD aplicada a todo mundo** — e ninguém notaria, porque as duas saem em parágrafos diferentes do mesmo capítulo. É o que aquela CHECK impede.

#### As duas armadilhas do roadmap, atendidas no banco

| | como |
|---|---|
| Dois critérios na mesma posição — *um desempate que empata* | **dois** índices únicos parciais. Um `UNIQUE` comum deixaria passar: nos três editais `cargo_id` é nulo, e nulos são distintos em Postgres |
| Critério "maior pontuação em ___" sem a disciplina | `chk_desempate_disciplina`, **bicondicional** — disciplina num critério que não a usa também é recusada |

⚠️ **O que o banco NÃO garante, e o linter pega:** a ordem com **buraco**. O índice impede duas na mesma posição, não impede `1º, 2º, 4º` — e um degrau na ordem publicada faz quem lê supor que um critério foi omitido.

#### ⚠️ A hora de nascimento NÃO é modelada, e é decisão

Os três têm a mesma regra de último recurso: quem não apresentar a certidão *"terá considerada como hora de nascimento, 23 horas 59 minutos e 59 segundos"*. Não virou coluna porque **o dado o sistema não tem e não vai ter**, e o parâmetro é **idêntico nos três** — coluna que ninguém varia é coluna em que alguém confia sem motivo. Fica como artigo do capítulo, escrito à mão.

⚠️ **E mover um critério troca DUAS posições**, em três passos com uma posição temporária alta: trocar A(1)↔B(2) direto falharia no índice único. **Não virou RPC** — a lista tem 4 a 7 itens e a troca é entre dois vizinhos; uma falha no meio deixa um critério na posição 9999, visível na tela. Na fatia 1 eram 300 artigos e a reescrita era da lista inteira, o que justificava a transação.

### 🎯 O conteúdo programático, e o SEGUNDO defeito publicado que o módulo acha (fatia 10, 2026-09-17)

🔵 **Desde a etapa 6 da Prova Objetiva nova (2026-12-18) a ementa aponta para a ÁREA por FK composta**, e o cruzamento por nome descrito abaixo (`provas_disciplinas`, `nome_disciplina`, a normalização de acento) **não existe mais** — ver "Etapa 6 — o Anexo I e o desempate pela área". O defeito do 003 continua sendo o porquê; a barreira passou a ser o banco.

No **Edital 003/2026**:

| onde | como está escrito | ocorrências |
|---|---|---|
| corpo (itens 11.2, 11.3, 13.5.1) | `Legislação do SUS` | 3 |
| Anexo I | `LESGISLAÇÃO DO SUS` | 2 |

**A prova cobra uma disciplina e o anexo descreve outra, de nome diferente.** E o erro aparece **duas** vezes no anexo porque o bloco foi copiado de um cargo para o outro — o mesmo mecanismo do COREN na fatia 8, agora num nome de disciplina.

🔴 **Por isso a regra central é o cruzamento com `provas_disciplinas`, nas duas direções.** Disciplina na prova sem ementa e ementa sem disciplina na prova aparecem em **par**, e o par é a assinatura do erro de digitação.

⚠️ **A comparação ignora acento, caixa e espaço.** Se comparasse cru, o `LESGISLAÇÃO` ainda seria pego — a letra a mais sobrevive a qualquer normalização —, mas `Legislação` × `LEGISLACAO`, que é a divergência mais comum entre corpo e anexo de um PDF, encheria o painel de falso positivo. ⚠️ É o oposto da escolha dos índices do banco, onde a normalização é só de caixa e espaço: **lá é identidade, aqui é busca.**

#### 🔵 ~~Por que `nome_disciplina` é TEXTO e não FK~~ (deixou de valer na etapa 6: com as áreas por edital, a FK passou a caber — a ementa comum aponta para a área, não para um cargo)

`provas_disciplinas` pende de `edital_cargo_id` — cada cargo tem a sua linha de "Língua Portuguesa". Uma FK obrigaria toda ementa a pertencer a um cargo, e **a ementa comum não pertence a nenhum**: o Edital 002 escreve no título *"LÍNGUA PORTUGUESA (COMUM A TODOS OS CARGOS)"*. Um catálogo de disciplinas resolveria, ao custo de migrar a fatia 5 — mesmo cálculo do e-mail duplicado da fatia 9, mesma conclusão. O CASO 5 da bateria prova que o banco **aceita** o nome divergente.

#### A repetição do 003 é redundância, não conteúdo

Medido: Língua Portuguesa e Legislação do SUS são **idênticas byte a byte** entre os dois cargos (1.049 e 619 caracteres). Só Conhecimentos Específicos difere. **Os 6 blocos publicados são 4 informações** — e foi a repetição que propagou o `LESGISLAÇÃO` duas vezes.

Os dois editais dizem o mesmo de formas diferentes: o **002** escreve uma vez e rotula *"comum a todos"*; o **003** repete o texto idêntico sob cada cargo. `aplica_a_todos_os_cargos` cobre os dois.

⚠️ **E o anexo não tem o mesmo número nos três:** é o Anexo I no 002 e no 003, e o **Anexo II no 004** — que inverte, porque lá o Anexo I são as áreas de abrangência.

#### 🔴 Aqui NÃO há paginação, e é medição — não descuido

O roadmap mandava conferir o teto de 1.000 linhas do PostgREST *"como na fatia 7"*. Medido: **~11 ementas** no Anexo I do 002, **6** no do 003 — duas ordens de grandeza abaixo do teto. Ementas são **poucas e longas**, não muitas e curtas. O contraste com a fatia 7 (843 logradouros, 84% do teto) é o que mostra que a regra é **medir**, não aplicar o padrão por reflexo.

⚠️ **Ementa vazia é recusada pelo banco**, e isso difere da fatia 1 de propósito: lá o artigo em branco é aceito porque "Adicionar artigo" cria a linha. Aqui, uma disciplina no anexo sem ementa é uma seção com título e nada embaixo — o candidato não tem o que estudar.

### 🔴 Inscrição e isenção: UM PAINEL POR CAPÍTULO (2026-12-17)

**Defeito relatado pelo usuário:** a tabela *"Valor do boleto, por cargo"* aparecia nos dois capítulos. Um componente só (`InscricaoTaxasEIsencao`) servia às duas chaves e desenhava taxas, isenção e canais juntos — o capítulo de isenção pedia a taxa, que ele **não publica** (o valor sai só no item `valor_do_boleto` do capítulo de inscrição), o de inscrição mostrava os critérios de isenção, e cada aviso saía duas vezes. Não havia perda de dado: as duas tabelas gravavam a mesma coluna.

| capítulo | componente | o que mostra | o que o texto do capítulo usa |
|---|---|---|---|
| `inscricao_e_pagamento` | `PainelInscricaoEPagamento.tsx` | valor do boleto por cargo + canais de atendimento | o valor do boleto; o posto presencial |
| `isencao_taxa` | `PainelIsencaoDaTaxa.tsx` | critérios + "documentação vale para um cargo" + limite de envelopes | mínimo de doações e limite de envelopes (`edital-campos.ts`: `ondeSePreenche: "isencao_taxa"`) |

- ⚠️ **Os canais são citados por vários capítulos, mas se cadastram num lugar só** — o de inscrição. O painel de isenção diz onde estão o boleto e os canais.
- Os avisos dos dois usam `AvisosDoPainel.tsx`. O teste `PainelInscricaoEIsencao.ui.test.tsx` prova o recorte nos dois sentidos (foi falsificado devolvendo a tabela do boleto à isenção), e `edital-campos.test.ts` confirma por leitura de fonte que o editor de cada capítulo grava as colunas dos campos que o registro diz que se preenchem nele — foi ele que obrigou um arquivo por painel (o despacho do Studio é lido pelo nome do componente).
- ⚠️ Os dois capítulos se desligam independentemente (`padrao: true` só diz que vêm incluídos). Com a inscrição desligada, taxas e canais não aparecem nem são conferidos.

### 🔵 A taxa é por CARGO, e a correlação com o nível é SUGESTÃO (fatia 9, 2026-09-17)

Os 6 valores publicados, medidos:

| | R$ 100,00 | R$ 80,00 |
|---|---|---|
| **002** | Docente I | Docente II |
| **003** | Enfermeiro | Técnico em Enfermagem |
| **004** | — | ACS e ACE |

A correlação com a escolaridade é **perfeita** — 100 para superior, 80 para médio/técnico —, inclusive no caso que quase a derruba: o Docente II, cuja habilitação mínima é *"Curso Normal de Nível **Médio**"*.

🔴 **Mesmo assim o recorte não é por nível.** São 6 pontos com 2 valores distintos: correlação observada, não regra declarada. Os três publicam uma **lista nominal por cargo** (*"A) Docente I – R$ 100,00"*). Modelar por escolaridade obrigaria o edital a obedecer a uma regra que nunca escreveu, e quebraria no dia em que dois cargos superiores tivessem taxas diferentes.

➜ A correlação virou **sugestão** (botão *"sugerir R$ 100"*) e **aviso** (taxas divergentes no mesmo nível), no mesmo desenho de `sugerirCotas`. O CASO 2 da bateria prova que o banco **não** impõe a correlação.

🔵 **E é COLUNA em `edital_cargos`, não tabela.** A relação é 1:1 com o cargo do edital, que já carrega `vencimento_base` e as vagas — uma `taxas_inscricao` de duas colunas seria uma junção a mais para sempre. ⚠️ `NUMERIC(10,2)`, nunca `float`: é dinheiro, e `float` não representa 0,10 exatamente.

#### Os critérios de isenção são TRÊS, e os três editais os escrevem iguais

| | critério | lei |
|---|---|---|
| A | CadÚnico + família de baixa renda | Lei 8.112/90 art. 11; Dec. 6.593/2008 e 11.016/2022 |
| B | Doador regular de sangue **ou** cadastrado no REDOME | Lei Municipal 5.989/2022 |
| C | Prestou serviço à Justiça Eleitoral | Lei Municipal 6.359/2024 |

⚠️ **O item B junta as duas situações numa alínea só.** O esboço do roadmap propunha quatro critérios, separando sangue de medula; o 003 chega a escrever *"de acordo com sua opção (REDOME ou Doador de Sangue)"*. Separá-los publicaria uma alínea que o documento não tem, e daria a mesma lei a dois critérios.

**O que varia de verdade entre os três:** a carteira do REDOME *"emitida no ano vigente"* (003 e 004 exigem; **002 não**), e se a documentação de isenção vale para um cargo só (003 e 004 exigem procedimentos independentes; **002 não tem a cláusula**). O mínimo de **3 doações em 12 meses** é igual nos três.

⚠️ **E `meses_atualizacao_cadunico` NÃO existe.** O roadmap afirmava *"CadÚnico atualizado nos últimos 24 meses"*; `"24 meses"` tem **zero** ocorrências nos três editais. É a quarta coluna proposta que a medição derruba nesta v3.

🔴 **Nada aqui defere isenção.** O capítulo descreve a regra que sai no edital; quem analisa o pedido do candidato é a banca. Isenção é a porta de fraude mais visada de um concurso, e não há validação automática nenhuma neste módulo.

#### O canal é o MEIO, e a finalidade é texto

Medido: **um** endereço presencial (a sede da FEVRE, Rua 154 nº 783) e **dois** e-mails, em três editais. O endereço se repete **quatro vezes só no Edital 002** — entrega de isenção, de laudo PCD, de autodeclaração e de títulos. É duplicação real no documento publicado, e é ela que paga a tabela.

⚠️ **`tipo_canal` é `PORTAL_WEB | EMAIL | TELEFONE | POSTO_PRESENCIAL`.** O esboço propunha `EMAIL_IMPUGNACAO` e `EMAIL_VISTA_PROVA`, misturando meio com finalidade — e o dado mostra por que não dá: o mesmo posto serve a quatro finalidades. A finalidade vai em `rotulo`.

⚠️ **A repetição continua permitida** (CASO 5b). O ganho não é impedir que o endereço apareça duas vezes: é que seja **uma linha referenciada** em vez de quatro textos digitados à mão que podem divergir.

🔴 **O risco do canal duplicado se materializou, e está mitigado, não resolvido.** O roadmap avisava que, se a fatia 5 viesse antes desta, criaria `regras_vista_prova.email_solicitacao` solto. Veio, e criou. A coluna **não foi migrada** — ela tem CHECK própria, e remodelar tabela entregue custa mais que a duplicação de um campo. A regra `email-da-vista-fora-dos-canais` torna a divergência **visível** em vez de silenciosa. 🟢 **Decisão do usuário em 2026-11-19: MANTER assim** — a migração para canal referenciado foi oferecida (E7 do roadmap de consertos) e recusada; o linter e o portão da exportação são a guarda **permanente**. Não reabrir como achado.

### 🎯 O checklist de investidura — onde o defeito de abertura do módulo morre (fatia 8, 2026-09-17)

O item **15.8-L do Edital 004 publicado** exige *"Certidão Nada Consta do COREN"* de Agente Comunitário de Saúde, cargo de nível médio sem conselho de classe. É o defeito que abre este documento.

🔴 **E a medição fechou o diagnóstico.** O Edital 003 (Enfermagem) tem **dois** documentos de COREN — `K) Registro Ativo…` e `N) Certidão Nada Consta…` — e o 004 herdou **só o segundo**, com o mesmo texto entre parênteses. Não é erro sistemático de geração: é uma linha copiada à mão de um documento para o outro.

**A defesa é em duas camadas, e a ordem importa (§2):**

| | onde | o que alcança |
|---|---|---|
| 1 | trigger **`IN001`** em `documentos_investidura` | `conselho_exigido` que nenhum cargo do edital exige. Exato, e vale por psql, PostgREST e script |
| 2 | `conferirInvestidura` | a sigla escrita no **texto livre**, que o trigger não vê |

⚠️ **A camada 2 é heurística de propósito.** Nome de documento varia demais (`COREN`, `Coren-RJ`, `Conselho Regional de Enfermagem`) para virar barreira de banco sem recusar o legítimo. Ela **acusa**; quem **impede** é a camada 1. O CASO 3e da bateria prova que o banco aceita o texto livre, para que ninguém tome a brecha por descuido.

🔴 **O trigger vale para o admin também** (CASO 8b): é `SECURITY INVOKER` e roda depois da RLS. Papel não é salvo-conduto para publicar um edital incoerente.

⚠️ **Na tela, o botão do conselho NÃO EXISTE quando nenhum cargo o exige.** O material de referência propunha *"desabilitados ou ocultos"* — desabilitado ainda é oferecido, e vira habilitado no dia em que alguém "melhorar" a UX.

#### 🔴 Três estados, não dois — e foi uma coluna ÓRFÃ até 17/09

`cargos.conselho_classe_obrigatorio` distingue:

| valor | significa | o linter |
|---|---|---|
| `null` | **não declarado** | acusa `cargo-sem-conselho-declarado` |
| `'NENHUM'` | declarado: o cargo não exige | silêncio — é resposta válida |
| `'COREN'`… | exige | o documento do conselho passa a ser oferecido |

⚠️ **A coluna existia desde 16/09 e era órfã:** nenhuma tela a escrevia, nenhum código a lia, e o cabeçalho do `QuadroDeCargos` afirmava haver ali uma *"trava de conselho de classe"* que não existia. A fatia 8 pagou essa dívida — os campos entraram no `CargoDialog`, que é o catálogo global, e não no editor do edital, porque escolaridade e conselho são propriedades do **cargo**. ⚠️ Desde 2026-12-18 o edital lê a **cópia** feita na inclusão (`edital_cargos.cargo_conselho_classe_obrigatorio`): declarar o conselho no catálogo depois que o cargo entrou no edital só chega ao checklist por **"Puxar do cadastro"** no Quadro I.

🔴 **Ler `null` como "não exige" faria a regra degradar em silêncio:** o documento do conselho nunca seria oferecido, e quem redige descobriria com o edital já publicado sem ele.

#### O que o checklist pré-preenche, e o que NÃO pré-preenche

Dez documentos, medidos como comuns aos três editais. ⚠️ **Ficam de fora, de propósito:** o **ASO**, que é documento só no 002 (nos outros dois está na frase de abertura, *"julgado APTO no exame médico admissional"*), e o **diploma**, que os três escrevem diferente — *"do Curso exigido para o cargo a que concorre"* (002), um por cargo (003), *"do Ensino Médio"* (004). Pré-marcar qualquer um seria pôr na boca do edital o que ele não diz.

⚠️ **E não existe coluna `aplica_apenas_sexo`.** O reservista é o único item condicionado a sexo nos três — mas não é o único condicional: *"de filhos menores de 14 anos"* e *"caso declare"* estão na mesma lista, e os três editais exprimem **todas** as condições dentro do texto do documento. Uma coluna de sexo serviria a 1 linha de 12 e deixaria as outras duas em texto.

🔴 **`aplica_a_todos_os_cargos` existe para desambiguar o nulo.** Sem ele, *"vale para todos"* e *"esqueci de escolher"* seriam o mesmo estado, e o linter não conseguiria acusar documento órfão. A CHECK `chk_doc_inv_escopo` (`(cargo_id IS NULL) = aplica_a_todos_os_cargos`) obriga a escolha explícita.

### 🔵 Territorialidade — a opção de inscrição É a unidade (fatia 7, 2026-09-17)

Só o **Edital 004** é territorializado, e nem ele por inteiro. Medido:

| | vagas | forma |
|---|---|---|
| **ACS** (Quadro II) | 80 | **39 unidades**, cota calculada em cada uma, código próprio (DN-1 a DN-39) |
| **ACE** (Quadro III) | 143 | linha única — **não é territorializado** |

🔴 **Os dois convivem no mesmo documento, e é isso que prova que a territorialização é parâmetro do CARGO, não do edital.** O material de referência intitulava este passo *"(Exclusivo ACS/Polos)"* em dois arquivos; foi recusado pelo mesmo motivo do Magistério na fatia 6 — o ACS é o caso conhecido, não uma condição.

🔴 **O candidato não se inscreve para "ACS": inscreve-se para "ACS na UBSF Belmonte".** Cada unidade tem código de inscrição próprio, e por isso a cota é calculada **por unidade** — foi essa medição que corrigiu a regra de cotas da fatia 2 (ver a seção do Quadro I).

⚠️ **O Quadro I do 004 NÃO TEM coluna de vagas** — publica só cargo, habilitação, carga horária e vencimento, e o item 2.2 manda ao Quadro II. Num edital territorializado o total do cargo é **derivado** da distribuição, e não há número declarado para conferir contra. Por isso `conferirDistribuicao` só acusa divergência quando os **dois** existem: cobrar a igualdade contra um `null` acusaria todo edital desse tipo.

#### 🔴 P1 respondida: catálogo separado de `unidades_prova`

A pergunta do roadmap supunha que os dois catálogos podem apontar para os mesmos prédios. **Medido: a interseção é zero** — 12 escolas, faculdade e a sede da FEVRE de um lado; 39 UBS/UBSF do outro. Somado a isso, `unidades_prova` tem só nome e sigla (nem endereço) e carrega `sala_prova`, que não significa nada para um posto de saúde.

⚠️ **O risco original não sumiu, encolheu:** se um prédio um dia servir às duas coisas, serão duas linhas, e quem renomear renomeia nas duas. É mais barato que um discriminador `tipo` que toda consulta teria de filtrar para sempre.

#### 🔴 A abrangência é por EDITAL; a unidade, do município

`unidades_lotacao` é catálogo global — o posto existe. `territorialidade_abrangencia` tem `edital_id` porque **limite territorial muda com o tempo**, e guardá-lo no catálogo faria um edital novo reescrever, em silêncio, o anexo de um edital já publicado. É o mesmo corte de `cargos` e `edital_cargos`.

#### ⚠️ O logradouro entra CRU, e isso foi medido

O Anexo I lista nome de logradouro e nada mais. Das 843 linhas, 104 têm algo que *parece* faixa — e cada uma é de um tipo diferente: `ALAMEDAS 1 A 7`, `KM 7501 A 8500`, `DO N 03 ATÉ O N 9201`, `RUA 1, 2, 3 e 4 (CONDOMÍNIO VISTA BELA)`, `RUA 552`. Quebrar isso em `numero_inicial`/`numero_final` seria adivinhar. Vale a decisão de 01/08: **dado inválido entra cru; valide na leitura**.

⚠️ **A estrutura do anexo é irregular:** das 28 seções, 12 listam as ruas direto sob a unidade e as outras desdobram por bairro. Por isso `bairro` é anulável, e `agruparPorBairro` mantém a seção nula **onde ela apareceu** — jogá-la num balde no fim mudaria a ordem do documento publicado.

⚠️ **A cobertura é parcial:** 39 unidades no Quadro II, **14** com lista publicada. A tela diz isso — ausência que não se explica parece carregamento pela metade.

#### 🔴 Importar a lista de uma unidade é UMA transação (E4, 2026-12-16)

"Importar" troca **toda** a abrangência daquela unidade naquele edital, pela RPC
`importar_abrangencia_da_unidade(p_edital_id, p_unidade_lotacao_id, p_linhas jsonb) → integer`:
apaga e reinsere na mesma transação, e devolve quantas linhas entraram (é esse o número do toast,
não o tamanho da colagem). 🔵 **Até 2026-12-16 eram dois passos PostgREST no hook** — DELETE, depois
INSERT —, e um INSERT recusado deixava a unidade **sem nenhuma rua**, com o toast mostrando só o erro
do insert. Agora, recusada a lista nova, a anterior fica como estava, e o toast diz isso.

- **`SECURITY INVOKER`**: quem autoriza são as policies de admin da tabela, como em
  `reordenar_itens_do_capitulo`. Não há segunda cópia da regra de papel. ⚠️ Consequência medida
  (CASO 7b): um não-admin que mande lista **vazia** recebe `0` e nada some — a RLS filtra o DELETE.
- `ordem` é a posição no array (0..n-1), calculada no banco; bairro e logradouro entram **crus**.
- **`TA001`**: `p_linhas` que não é array JSON. Logradouro vazio cai em `chk_abrangencia_logradouro`
  (23514) e desfaz a importação inteira; o hook traduz 42501, 23514/23502 e 23503 pelo `error.code`
  (`mensagemErroDaImportacao`).
- **Lista vazia de admin apaga a unidade** (troca por nada, CASO 6). A tela não chega lá: o botão
  exige ≥ 1 linha.
- **Trava por `(edital, unidade)`** (`pg_advisory_xact_lock`): sem ela, duas importações simultâneas
  da mesma unidade deixavam as duas listas **somadas** — medido com duas sessões reais em 16/12
  (com a trava: só a segunda; sem: `S1-A,S1-B,S2-A`).
- Payload medido antes de desenhar: o Anexo I **inteiro** do 004 como se fosse uma unidade só dá
  878 linhas e ~71 KiB — um POST, sem tabela de preparo.

🔴 **843 linhas são 84% do teto de 1.000 do PostgREST, que corta sem erro.** Toda leitura completa passa por `buscar-em-fatias`, com ordem estável (`ordem`, depois `id`). Sem o desempate único, o laço repete uma linha e pula outra — também calado. O sintoma seria uma rua sumindo do anexo publicado.

### 🔵 A prova de títulos, e a única tabela do módulo que NÃO reproduz o publicado (fatia 6, 2026-09-17)

Só o **Edital 002** tem esta etapa entre os três. Os Quadros III e IV dele, medidos item a item:

| | Quadro III — Docente I | Quadro IV — Docente II |
|---|---|---|
| Mestrado Profissional | Área do Componente Curricular — **5** | Docência na Educação Básica — **5** |
| Lato sensu, 360h | Tecnologias Digitais na Educação — **4** | Alfabetização e Letramento — **4** |
| Lato sensu, 360h | Educação Inclusiva — **3** | Educação Inclusiva — **3** |
| | **12** | **12** |

🔴 **A configuração se divide em DUAS chaves, e isso difere da fatia 5 de propósito.** Lá cada edital diz *"a Prova Objetiva **para os candidatos às vagas de `<cargo>`**…"* e tudo pende do cargo. Aqui o item 13.4 declara o teto **uma vez**, para os dois quadros: `titulos_config` é por **edital**, `titulos_itens` é por **cargo**.

🔵 **A aplicabilidade não tem coluna, e é de propósito.** O item 13.2 restringe os títulos a Docente I e Docente II, e é o que acontece sozinho quando um cargo não tem nenhuma linha em `titulos_itens`. Um campo `tem_titulos` seria um segundo lugar dizendo a mesma coisa, livre para divergir do primeiro.

🔴 **O prazo de conclusão é DERIVADO, e não há campo para digitá-lo.** O item 13.17 diz *"concluídos até 30 dias antes do prazo previsto no subitem 5.4"*, e o 5.4 é o fim das inscrições (08/06/2026) — logo, 09/05/2026. Guarda-se o **intervalo**; a data sai de `dataLimiteDeConclusao(fimDasInscricoes, dias)`. Gravar a data resolvida criaria a segunda cópia que envelhece calada quando o cronograma muda — que é o `"dia XX/xx/2026"` do Edital 004 em outra roupa.

⚠️ **As DUAS colunas de pontuação são do documento**, não invenção: o quadro publica *"Pontuação Mínima por Título"* e *"Pontuação Máxima por Título"* lado a lado. **Nos 6 itens reais elas são iguais**, então a diferença entre as duas não é exercitada por dado nenhum que temos — a tela edita as duas com um campo só, e o banco as guarda separadas para o dia em que um edital as diferencie (CASO 3b da bateria).

⚠️ **O que o esboço previa e a medição derrubou:** `pontos_por_item` e `limite_itens_aceitos`. Não há conceito de quantidade de títulos por categoria no Edital 002 — cada um vale um valor fixo e conta uma vez. Campo que ninguém preenche vira, com o tempo, campo em que alguém confia.

#### 🔴 O quadro gerado NÃO agrupa cargos — e isso vale para dois quadros, não um

O Quadro III junta os 8 cargos de Docente I numa linha só (*"Docente I (Arte, Ciências, …)"*); o gerado lista **um cargo por linha**. É **decisão do usuário em 2026-09-16**, tomada com a medição na mão — não descuido. As duas alternativas recusadas estão em [`roadmap-editais-prova-de-titulos.yaml`](../../../analises/roadmap-editais-prova-de-titulos.yaml), para que ninguém as reabra achando que são novas.

⚠️ **E o mesmo vale para o Quadro II de provas (fatia 5), que eu havia afirmado o contrário.** Medido em 2026-09-17: o Quadro II publicado do Edital 002 tem **2 linhas** (`Docente I`, `Docente II`) para **9 cargos**, e as disciplinas são **colunas**; o `MatrizGerada` renderiza **uma linha por cargo × disciplina**, com as disciplinas em linhas. Os dois quadros gerados, então, divergem da forma publicada da mesma maneira — não há exceção, há um padrão:

| | publicado no 002 | gerado hoje |
|---|---|---|
| Quadro II (provas) | 2 linhas, disciplinas em colunas | 1 linha por cargo × disciplina |
| Quadros III/IV (títulos) | 2 tabelas, 8 cargos numa linha | 1 linha por cargo × título |

🔵 O Edital 003 **não** agrupa (1 linha por cargo, e são 2 cargos), então o gerado o reproduz exatamente. O agrupamento do 002 é rótulo de família de cargo escrito à mão por quem redigiu — não é derivável da configuração, porque no 002 as duas famílias têm **números idênticos** (50 = 10+15+25 nas duas) e mesmo assim são linhas separadas. É por isso que derivar o agrupamento foi recusado, e declará-lo ficou fora de escopo.

🔴 **FRONTEIRA: conferir o teto NÃO é respeitar o teto.** Validar que a soma das categorias cabe nos 12 pontos não garante que a pontuação de um candidato os respeite. Isso é **correção de prova**, que é outro módulo e não existe. Sem esta linha alguém vai supor que o sistema já limita a nota de alguém.

⚠️ **Uma regra que quase entrou e não entrou:** *"lato sensu tem de declarar carga horária"*. Nos 4 itens lato sensu reais ela está sempre lá (360h) e o mestrado nunca a declara — mas 4 casos do mesmo edital são costume da FEVRE, não regra. Ela acusaria o primeiro edital que fizesse diferente, e é assim que um painel perde a confiança de quem o lê.

⚠️ **NÃO implementado, e registrado para que ninguém suponha a garantia:** *"título que serve de requisito de investidura não pontua"*. Cruza tabelas (depende da escolaridade exigida do cargo, fatia 2) e, como barreira, seria **trigger** — nunca um `if` no hook (§2).

### 🔴 A data de corte da lactante é DERIVADA — e o porquê é um defeito real (fatia 4)

O item 10.10 do **Edital 003/2026 publicado** diz:

> *"desde que o lactente tenha nascido a partir do dia 16 de março de 2026, considerando o limite de até 6 (seis) meses de idade na data de realização da prova **(16 de setembro de 2026)**"*

Mas o cronograma do mesmo edital marca a prova em **20/09/2026**. O 16/09 é a data do **comprovante de local de prova**.

🔴 **Com a prova em 20/09, o corte correto é 20 de março.** Uma candidata cujo bebê nasceu em 18/03 seria recusada por engano — e isso se discute em juízo.

Por isso **não existe coluna `data_limite_nascimento`**: guarda-se `idade_maxima_lactente_meses`, e a data sai da etapa `prova_objetiva` do cronograma, na renderização. Mesmo princípio da numeração de capítulo — **o que é derivado não se persiste, senão envelhece em silêncio**.

⚠️ As **datas de perícia** seguem a mesma lógica pelo outro lado: elas moram no cronograma, como etapa do tipo `ALTERNATIVAS`, e não em `regras_pcd`. Duplicá-las criaria duas fontes.

⚠️ Os presets recomendados (compensação de 30 min, laudo indeterminado das Leis RJ) são **aviso**, nunca trava: o Edital 002 não compensa tempo e é válido. O modelo precisa reproduzir os três editais sem caso especial — e a bateria prova isso.

### 🔵 O cronograma, e as TRÊS formas de data (fatia 3, 2026-09-16)

🔵 **Desde 2026-12-17 o editor é um FORMULÁRIO** (capítulo Anexos, `CronogramaEtapas`). Antes se escolhia uma etapa num seletor, clicava "Acrescentar" e digitava `AAAA-MM-DD, AAAA-MM-DD` num campo de texto — 22 vezes, porque o texto padrão cita as 22 etapas sugeridas. Agora:

- **As 22 etapas vêm listadas**, na ordem de `ETAPAS_SUGERIDAS`, com seletor de data nativo: um campo para data única, início e fim para intervalo, e um campo por dia (com "+ dia") para alternativas. A **data de publicação** fica no topo (o input do Preâmbulo segue existindo; os dois gravam `editais.data_publicacao`).
- **Preencher a primeira data INCLUI a etapa** (INSERT com `ordem` = posição na ordem do certame); a etapa não preenchida aparece como "fora do cronograma" e **não** entra no quadro. "Tirar do cronograma" apaga a linha.
- 🔴 **Só vai ao banco o que cabe na `chk_cronograma_cardinalidade` e na `chk_cronograma_intervalo_ordenado`** (`situacaoDoRascunho`). Intervalo com uma ponta só, ou invertido, fica na tela como *"Não salva: falta a data de fim"* — mandar ao banco daria erro a cada Tab. Trocar a forma não apaga o gravado: o rascunho convertido só grava se ficar completo.
- E13: a linha manda só o campo que mudou, comparando com **o que ela mesma gravou por último**, não com a última leitura (que chega atrasada).
- 🔵 **"Exibir data", uma chave por etapa (2026-12-23, `cronograma_etapas.exibir_data`, NOT NULL DEFAULT true, migration `20261223093726`).** 🔴 **A etapa sai na TABELA do cronograma se, e só se, a chave está ligada** (`etapasNaTabela`, usada pelo quadro e pela contagem do painel). Ligada sem data sai como "— sem data" e é erro. Todas desligadas: o quadro vira pendência.
  - Desligada, os marcadores `{{campo:cronograma_*}}` dizem **"data a ser divulgada"** (`dataDaEtapaNoTexto`), e a etapa vazia não é erro. A data digitada **continua gravada** e conferida; volta ao religar.
  - Etapa ainda não incluída aparece **desligada**; ligar a inclui sem data, e preencher a data a inclui e liga. A lixeira apaga a linha.
  - ⚠️ A primeira versão, do mesmo dia, mantinha a etapa desligada na tabela com "A definir". O usuário trocou; não restaurar.
  - ⚠️ O **corte da lactante** segue calculado pela data gravada da prova, mesmo com a chave dela desligada (o leitor consegue deduzi-la), e segue sendo erro se não houver data — decisão do usuário.
  - ⚠️ Artigos com *"no período de …"* e *"em um dos seguintes dias: …"* leem mal com "data a ser divulgada"; o autor ajusta o texto. O modelo não mudou.
  - 🔴 `useCronograma().salvar` é `mutateAsync`: as linhas dividem a mutação, e com `mutate` só o callback da última chamada roda — as outras linhas ficariam travadas.
- Etapa gravada com chave fora das sugeridas, ou chave **duplicada**, aparece embaixo, como linha à parte — não some.
- ⚠️ **Nada no banco impede duas linhas da mesma `chave` no mesmo edital** (não há UNIQUE). O formulário evita duplicar (desabilita a linha entre o INSERT e a releitura), mas isso é conveniência, não barreira.

🔵 **Três etapas entraram com a fatia 6, em 2026-09-17:** `entrega_titulos`, `resultado_titulos` e `recurso_titulos`. Faltavam, e a falta era concreta — o Edital 002 publica as três, e sem o fim das inscrições ligado a elas o prazo do item 13.17 não tinha de onde ser derivado. ⚠️ A entrega é **ALTERNATIVAS**, não INTERVALO: *"no dia 22/07/2026 ou no dia 23/07/2026"* são dois dias à escolha do candidato; como intervalo, o documento passaria a dizer "de 22 a 23", que é outra coisa.

🎯 **É aqui que o `"dia XX/xx/2026"` do Edital 004 deixa de ser possível.** Enquanto a data é texto corrido, "vazio" não é estado. Vinda de `cronograma_etapas`, etapa sem data aparece no painel antes de alguém publicar.

⚠️ **Gravar etapa sem data é ESTADO VÁLIDO; publicar não é** (🔵 salvo com "Exibir data" desligado, desde 2026-12-23). O par é deliberado: travar a gravação travaria a redação.

**O modelo tem três formas, e isso foi medido no cronograma real do Edital 003:**

| forma | exemplo real |
|---|---|
| `DATA_UNICA` | Prova objetiva — `20/09/2026` |
| `INTERVALO` | Inscrições — `29/06/2026 a 27/07/2026` |
| `ALTERNATIVAS` | Retirada do atestado — `06/07, 09/07, 13/07, 16/07 ou 20/07` |

🔴 **Espremer as ALTERNATIVAS num intervalo publicaria um edital FALSO** — o candidato leria que pode ir de 06/07 a 20/07, quando só cinco dias são oferecidos. A CHECK `chk_cronograma_cardinalidade` garante que a quantidade de datas combina com o tipo.

**Não há calendário de feriados, e não é omissão.** Medido: a data é escrita e "1 dia útil" é texto descritivo ao lado dela (*"terá 01 (um) dia útil (21/09/2026) para recorrer"*). O sistema **confere, não calcula** — precedência é comparação de datas, e fim de semana sai do dia da semana.

⚠️ **A exceção de fim de semana é a DATA DA PROVA, não a etapa.** O gabarito do Edital 003 é divulgado no mesmo domingo do exame. Das 16 datas do documento, só essa cai em fim de semana.

⚠️ **Cada precedência declara qual PONTA comparar.** "Isenção até o fim das inscrições" compara fim × fim; "inscrições antes da prova" compara fim × início. Comparar sempre fim × início acusa erro em edital válido — foi o que a primeira versão fez com o Edital 003.

### 🔴 O edital guarda a PRÓPRIA cópia do cargo (2026-12-18)

**Decisão do usuário:** *"O Edital deve herdar atributos e salvar na tabela de Edital sem depender da tabela de origem. Sempre. Isso alteraria um edital numa tela que não é a do Edital. Esse comportamento não pode ocorrer em nenhuma circunstância."*

**O achado.** Até aqui `edital_cargos` guardava só `cargo_id`; nome, escolaridade e conselho eram lidos **ao vivo** de `cargos` em 11 lugares do módulo (Quadro I, matriz, conteúdo programático, territorialidade, títulos, investidura, inscrição, a frase de abertura com os cargos (o campo {{campo:cargos_do_edital}}), os quadros do documento e as conferências). Renomear um cargo — ou trocar a escolaridade dele — na tela de Cargos mudava o texto de todo edital que o usava, **inclusive um já publicado, na próxima exportação**, sem ninguém abrir o edital. Apareceu quando se cogitou avisar que "a mudança só vale para editais novos": o sistema fazia o contrário.

| Peça | O quê |
|---|---|
| `edital_cargos.cargo_nome` · `cargo_escolaridade_minima` · `cargo_conselho_classe_obrigatorio` | A cópia. Mesmo domínio do catálogo; `cargo_nome` NOT NULL. O conselho tem a mesma coluna gerada sem `'NENHUM'` + FK RESTRICT para `conselhos_classe` que `cargos` tem — um conselho que só o edital ainda cita não se exclui do cadastro |
| Trigger BEFORE INSERT `edital_cargo_copia_do_cargo` | Copia de `cargos` **sempre**, sobrescrevendo o que o cliente mandar. Cargo inexistente é recusado ali mesmo com 23503 e o nome da FK (sem isso o NOT NULL respondia antes, com mensagem errada — a bateria pegou) |
| Trigger BEFORE UPDATE `edital_cargo_recusa_mexer_na_copia` | `EC001` se a cópia mudar; `EC002` se o `cargo_id` mudar. **A cópia não se edita na tela do edital** (decisão do usuário) |
| RPC `puxar_cargo_do_cadastro(p_edital_cargo_id)` | A **única** forma de atualizar a cópia: troca os três campos pelo cadastro atual; vagas, taxa, vencimento e habilitação ficam. Admin (42501), linha inexistente (P0002). Liga uma configuração local à transação que o trigger reconhece; o PostgREST não alcança `set_config` |
| `cargo_nome DEFAULT ''` | Nunca fica gravado (o trigger sobrescreve; a CHECK recusaria o vazio). Existe só para o tipo gerado não exigir `cargo_nome` no insert do app |

🔴 **O upsert do Quadro I não pode mandar a cópia.** No `ON CONFLICT DO UPDATE` o valor "novo" da cópia já vem do catálogo (o BEFORE INSERT roda antes do conflito), então mandá-la seria um "puxar do cadastro" calado ao salvar uma vaga. O banco recusa (EC001, caso 4 da bateria) e `useEditalCargos.salvar` a retira do payload mesmo se receber a linha inteira (teste próprio).

**Na tela:** o Quadro I mostra a cópia (nome + escolaridade · conselho). Quando o cadastro diverge, a linha diz o que mudou e oferece **"Puxar do cadastro"**. Remover e incluir de novo — a outra saída cogitada — apagaria vagas, taxa e vencimento daquele cargo no edital.

⚠️ **O que ficou de fora, por decisão:** atribuições (o edital ainda não as lê; 🔵 o contrato de quando ler está na seção seguinte, e ele NÃO segue este desenho à risca: a cópia das atribuições é editável e não tem "Puxar do cadastro") e a lista de candidatos (lê `cargos.nome` ao vivo, mas a CG001 já impede renomear cargo com inscritos).

⚠️ **Tabelas que citam cargo só pelo id** (`conteudo_programatico`, `criterios_desempate`, `documentos_investidura`) tiram o nome da cópia em `edital_cargos` **do mesmo edital**; um cargo citado ali e ausente do Quadro I aparece como *"(cargo fora do edital)"* (`CARGO_FORA_DO_EDITAL`). Até 2026-12-18 o marcador era *"(cargo removido)"* / *"(cargo fora do catálogo)"*.

### 🟢 As atribuições do cargo entram no edital (2026-12-18 — as 6 etapas feitas; no ar na v3.17.0)

**Pedido do usuário:** *"Precisamos fazer com que, ao inserir os cargos, o sistema importe as atribuições no formato que o edital padrão prevê."*

**Decisões do usuário (18/12), em resposta às perguntas A, B e C:**

| | Pergunta | Decisão |
|---|---|---|
| A | A descrição sumária vira campo do cargo, ou continua `{{redigir:}}` no edital? | *"No edital os valores são importados"*: **vem do cadastro**, então o cargo ganha o campo |
| B | A cópia no edital fica travada ou é editável? | Importados *"e perdem a ligação com a tabela de cargos no momento da importação"*. Perguntado em seguida: **editáveis no edital** (ajustar texto, acrescentar, apagar, reordenar), sem tocar o cadastro |
| C | Editais que já existem? | *"Não vamos tratar de editais que já existem"* |

**O formato é o do modelo**, definido em `edital-modelo/atribuicoes-dos-cargos.ts` (o molde de 4 artigos). Um bloco por cargo:

```
3.1. **NOME DO CARGO**                       item, nível 0 — o nome da cópia (cargo_nome)
     Descrição sumária, em um parágrafo.     prosa, sem número
     3.1.1. Atribuições:                     item, nível 1, texto fixo
            a) primeira atribuição           alínea, nível 2 — letra CALCULADA, uma por atribuição
            b) segunda atribuição
3.2. **NOME DO OUTRO CARGO**
     …
```

**O que as decisões obrigam:**

- 🔴 **A cópia é FOTO, não vínculo.** No INSERT em `edital_cargos`, a descrição e as atribuições do cadastro são copiadas para o edital, na mesma transação. Dali em diante, mudar o cargo na tela de Cargos não alcança o edital, e mudar a cópia no edital não alcança o cadastro.
- **Não há "Puxar do cadastro" nem aviso de divergência para atribuições.** É a diferença em relação ao nome, à escolaridade e ao conselho, que são travados e têm "Puxar do cadastro".
- 🔴 **"Puxar do cadastro" NÃO toca as atribuições.** Se tocasse, apagaria calado o que o autor editou no edital: é a perda silenciosa que este repo mais teme. A bateria da etapa 3 tem de afirmar isso.
- 🔴 **A cópia editável não pode morar sob a `EC001`.** O trigger `edital_cargo_recusa_mexer_na_copia` recusa qualquer mudança em `cargo_nome`, `cargo_escolaridade_minima` e `cargo_conselho_classe_obrigatorio`. 🔵 Resolvido na etapa 3: a descrição é a coluna `edital_cargos.descricao_sumaria`, **sem** o prefixo `cargo_`, e a EC001 não a olha (ver "Etapa 3 — a cópia no banco").
- **Só o INSERT copia; o upsert do Quadro I não recopia.** No `ON CONFLICT DO UPDATE`, um trigger AFTER INSERT não dispara, porque a linha não foi inserida. Salvar a vaga de um cargo já incluído, portanto, não reimporta as atribuições por cima das editadas. É o controle positivo que a bateria precisa ter.
- **Cargo sem atribuição no cadastro entra com a lista vazia.** O autor acrescenta no edital, e o portão acusa a falta (etapa 4). A inclusão não é recusada.
- **Remover o cargo do edital leva a cópia junto** (decisão F do usuário, 18/12: *"remover com confirmação"*). CASCADE deliberado, porque a cópia é da linha. O diálogo de remoção diz quantas atribuições vão junto. 🔵 Até a etapa 5 (2026-12-18) "Remover do quadro" apagava no primeiro clique, sem confirmação.
- **Decisão C na prática:** editais criados nos modelos 1.0 a 1.4 seguem com o molde de 4 artigos. O trigger fica no banco e copia em qualquer edital (inofensivo), mas só o modelo 1.5 renderiza os blocos a partir da cópia.

**As 6 etapas (um plano por etapa, a pedido do usuário):**

1. ✅ Contrato: esta seção, mais `cargos/00-modulo.md` e o backlog.
2. ✅ Cadastro: a descrição sumária no cargo (coluna `cargos.descricao_sumaria`, no diálogo de atribuições, com "· sem descrição" na listagem — 🔵 aviso removido em 2026-12-27). Ver `cargos/00-modulo.md`, "A descrição sumária".
3. ✅ Banco do edital: ver "Etapa 3 — a cópia no banco" logo abaixo.
4. ✅ Documento: ver "Etapa 4 — o documento gerado" logo abaixo.
5. ✅ Telas do edital: ver "Etapa 5 — a tela" logo abaixo.
6. ✅ Release: **v3.17.0**, no ar em 2026-12-18 (ver `versionamento.md`).

#### Etapa 3 — a cópia no banco (2026-12-18, migration `20261218155620`)

| Peça | O quê |
|---|---|
| `edital_cargos.descricao_sumaria` | A descrição copiada. **Editável** (sem o prefixo `cargo_`, fora da EC001). CHECK `chk_edital_cargo_descricao_sumaria`: nula ou com texto |
| `edital_cargo_atribuicoes` | As atribuições copiadas: `edital_cargo_id` → `edital_cargos` **ON DELETE CASCADE** (decisão F), `texto`, `ordem`. CHECKs `chk_edital_cargo_atribuicao_texto`/`_ordem`, UNIQUE `edital_cargo_atribuicoes_linha_ordem_key`, trigger `edital_cargo_atribuicao_ordem_no_fim` (acrescentar vai para o fim, sob trava da linha). RLS: autenticado lê, admin escreve; anon sem GRANT |
| RPCs `acrescentar_atribuicao_do_edital` · `reordenar_atribuicoes_do_edital` | O molde das do cadastro, com os **mesmos códigos** (`CA001` intruso/repetido, `CA002` incompleta, `42501` não-admin), para a etapa 5 reaproveitar `mensagemErroAtribuicao` |
| Trigger BEFORE INSERT `edital_cargo_copia_do_cargo` | Passou a copiar também a descrição, sobrescrevendo o que o cliente mandar |
| Trigger AFTER INSERT `edital_cargo_copia_as_atribuicoes` | Copia as atribuições do cargo, renumeradas 0, 1, 2… (o cadastro pode ter buracos). SECURITY DEFINER, como a cópia do nome |

- 🔴 **Salvar a vaga não recopia:** no upsert com conflito o AFTER INSERT não dispara (bateria, CASO 7).
- 🔴 **O upsert não pode mandar a descrição**, e aqui o banco NÃO recusa (ela é editável; ele não distingue o upsert da edição): o EXCLUDED vem do cadastro e apagaria a editada. A bateria **confirma o perigo** (CASO 7b), e `useEditalCargos.salvar` tira a coluna do payload, com teste próprio. `useEditalCargos` já LÊ a coluna, para a etapa 4.
- **"Puxar do cadastro" não mudou**: troca o nome e não toca descrição nem atribuições (CASO 8).
- **Remover e incluir de novo** importa o cadastro ATUAL (CASO 15).
- **Decisão C:** sem preenchimento retroativo — as linhas que já estão em editais ficam com descrição NULL e lista vazia.
- Bateria: [`docs/bateria-edital-cargo-atribuicoes.sql`](../../../../docs/bateria-edital-cargo-atribuicoes.sql), 26 casos; falsificada (sem o trigger AFTER INSERT, os casos 1 e 1b acusam).

#### Etapa 4 — o documento gerado (2026-12-18, modelo 1.5)

- **O artigo gerado** (migration `20261218160843`): `edital_itens.tipo = 'gerado'` com `gerado_de` (hoje só `atribuicoes_dos_cargos`). O `texto` é só a **legenda** da tela, nunca sai no documento. `aplicar_edital_modelo` copia a coluna.
- **A expansão** (`edital-atribuicoes.ts`): em `montarEditalCompleto`, depois de `itensQueSaem` e **antes** de `numerarItens`, o artigo gerado vira, por cargo do Quadro I: `**NOME**` (item 0), a descrição (prosa), "Atribuições:" (item 1) e uma alínea por atribuição (item 2). Número, letra, âncora, quadro e exportação não sabem que foi gerado. Sem o dado (carregando), ele não vira nada — a legenda não vaza.
- **Cargo sem descrição** perde o parágrafo, e isso é normal: 🔵 a descrição sumária é **opcional** desde 2026-12-27 (decisão do usuário); **sem atribuição**, perde "Atribuições:".
- **O portão:** `cargo-sem-atribuicao` e `atribuicoes-sem-cargo` (Quadro I vazio), os dois **erro**, o primeiro pelo nome do cargo. 🔵 Até 2026-12-27 havia também `cargo-sem-descricao`, removida. O linter recebe `atribuicoes` (ausente = não carregado, as regras não rodam) e **também expande**, para as regras de texto valerem nas atribuições (o "XX" digitado é pego). `pendenciasDaExportacao` exige `atribuicoes`.
- **A ordem** (decisão do usuário): **alfabética pelo nome** do edital, em pt-BR, desempate pelo id — `cargosEmOrdem`, aplicada **só** em `useEditalCargos`, para Quadro I e blocos nunca divergirem.
- **Modelo 1.5:** o capítulo virou 1 artigo gerado; a âncora `atribuicoes_por_cargo` (ninguém consumia) saiu. 387 artigos. A troca é guardada pelo md5 da 1.4 (medido no TS e no banco, iguais); reaplicar é no-op com NOTICE.
- **Tela (o mínimo):** no Studio o artigo gerado é um cartão somente leitura, sem campo de texto nem âncora. Editar descrição e atribuições é a etapa 5.
- ⚠️ Editais da 1.0–1.4 seguem com o molde: neles a cópia existe (o trigger copia em qualquer edital), mas nada a renderiza.

#### Etapa 5 — a tela (2026-12-18, sem migration)

**Decisões do usuário:** **H** — a edição fica no **capítulo "Das Atribuições dos Cargos"**, não no Quadro I. **I** — *"todos os editais antigos serão apagados"*: o painel aparece em todo edital, sem tratamento para os modelos 1.0–1.4 (quem apaga é o usuário; nada foi apagado aqui).

- **O painel** (`AtribuicoesDosCargos.tsx`, uma linha nova em `EditorDoCapitulo`): um cartão por cargo, na ordem do Quadro I, em acordeão de **um aberto por vez** (os campos de cargos diferentes têm os mesmos rótulos). O cartão fechado mostra "N atribuições" e, em âmbar, "sem atribuição" — calculado por `pendenciasDasAtribuicoes`, a MESMA função do portão. Carregando e falha (do Quadro I ou das atribuições) nunca aparecem como vazio.
- **Um editor só:** `EditorDeAtribuicoes.tsx` (`CampoDaDescricao` + `ListaDeAtribuicoes`) foi extraído do `AtribuicoesDialog` do cadastro, e os dois lados o usam. As regras de gravar ao sair, esvaziar e confirmar na linha moram lá.
- **As escritas** (`useEdicaoDasAtribuicoesDoEdital`): acrescentar e reordenar pelas RPCs do edital; editar e excluir com `.select("id")` (0 linha = erro de permissão, não sucesso). 🔴 **A descrição grava por `UPDATE` só dela** na linha de `edital_cargos` — nunca pelo `salvar` do Quadro I, que a tira do payload de propósito. `mensagemErroAtribuicao` passou a traduzir também as constraints do edital.
- 🔴 **Achado (defeito da etapa 4), corrigido:** `useEditalCargos.salvar`/`remover` só reliam o Quadro I. O banco copia as atribuições na inclusão e as apaga na remoção, então o cargo recém-incluído aparecia na prévia **sem atribuições** e o portão acusava "cargo sem atribuição" até a janela perder e ganhar foco. Hoje os dois invalidam também `["edital_cargo_atribuicoes", editalId]`. Conferido no navegador: incluir e ir ao capítulo, sem recarregar, já mostra a contagem certa.
- **Remover do Quadro I** abre um AlertDialog: *"Vão junto as vagas, a descrição e as N atribuições deste cargo neste edital…"*. Sem a contagem (carregando/falha), diz "todas as atribuições", nunca "0". O `delete` passou a usar `.select("id")`: antes, linha escondida pela RLS "removia" sem remover.
- **Verificado no navegador local** (edital novo do modelo 1.5, 3 cargos): blocos na prévia em 3.1/3.1.1/a), descrição e acréscimo gravados, reordenação, confirmação de remoção com a contagem, e o cadastro intacto depois de tudo.
- ⚠️ **Não tratado:** o cartão do artigo gerado (na lista de artigos abaixo do painel) ainda mostra os botões de aninhar e de excluir. Aninhar não muda nada no documento (a expansão fixa os níveis); excluir tira o capítulo inteiro, e o portão passa a acusá-lo vazio.

🔵 **Achado resolvido na etapa 4 (texto original abaixo).** ~~O Quadro I não tem ordem definida.~~

⚠️ **Achado no caminho (para o plano da etapa 4): o Quadro I não tem ordem definida.** `useEditalCargos` lê `edital_cargos` sem `.order()`, e `quadroDeCargos` usa a ordem recebida. Sem `ORDER BY`, o Postgres não garante ordem nenhuma, e um UPDATE grava uma versão nova da linha que pode mudar de posição. Salvar a vaga de um cargo pode, então, reordenar o Quadro I do documento. Os blocos de atribuições têm de seguir a mesma ordem do Quadro I, e as duas precisam de um critério explícito (ordem de inclusão ou alfabética), a decidir no plano da etapa 4. Não deu para medir no banco local, porque nenhum edital tem mais de um cargo.

⚠️ **Referências:** o modelo publicava a âncora `atribuicoes_por_cargo`, que nenhum artigo consumia — 🔵 saiu na 1.5. A única citação de fora é `{{cap:atribuicoes_dos_cargos}}`, em `vagas-pcd.ts`, e ela continua válida.

### 🔴 A CG001 foi estreitada pela SEGUNDA vez

`cargos` é do módulo Candidatos e é a fonte de verdade (decisão D2) — não se duplica. ⚠️ **A decisão D2 foi REVISTA em 2026-12-18:** o catálogo é a fonte só no momento da **inclusão**; dali em diante o edital guarda a própria cópia (seção acima). Mas o trigger `cargos_recusa_alterar_com_inscritos` barrava **qualquer** UPDATE num cargo com inscritos, sem olhar a coluna. Com isso, o autor do edital não conseguiria definir `conselho_classe_obrigatorio` em nenhum cargo reaproveitado de um certame anterior.

Desde a migration `20260916184254`, **só a troca do NOME tranca** — que é o que a regra realmente protege. A mensagem mudou de *"não pode ser alterado"* para *"não pode ser RENOMEADO"*.

⚠️ Foi a segunda vez: a primeira, em 01/08, tirou `cargo_apelidos` da contagem. O padrão se repete — a regra nasce larga e se estreita conforme o uso mostra onde ela precisa morder.

⚠️ **Conferido antes de liberar:** `cargos.ativo` não tem consumidor nenhum, então liberá-la não esconde dado. Se um dia passar a filtrar alguma listagem, revisitar o caso 4b.3 de `docs/bateria-cargos.sql`.

### A linha de capítulo é um OVERRIDE, não um registro obrigatório

🔵 **Decidido na implementação, contra o roadmap.** Ele previa uma RPC `criar_edital_com_capitulos` que semeasse os 19 capítulos em transação. Se a RPC também conhecesse a lista, o catálogo existiria em **dois lugares** — e divergiriam no dia em que um capítulo novo entrasse.

Então: **capítulo sem linha vale pelo padrão do catálogo.** A linha só nasce quando alguém desliga ou reordena o capítulo — um UPSERT, operação de um passo. (🔵 Até 16/09 escrever texto também a criava; hoje o texto são os artigos, que têm tabela própria.) Sumiu a semeadura, sumiu a transação de vários passos, sumiu o estado pela metade.

Dois efeitos que valem registro: os **3 editais de produção ganharam estrutura de documento sem backfill**, e capítulo novo no catálogo vale para todos eles **sem migration de dados**.

### Todo capítulo é desligável

Decisão do usuário em 2026-09-16. O catálogo diz quais **nascem** ligados (15 dos 17 numerados) e quais nascem desligados (territorialidade e prova de títulos) — mas **qualquer um** pode ser desligado.

⚠️ **"Condicional" NÃO quer dizer "condicional a uma carreira".** Um edital de ACS pode ter prova de títulos; um de enfermagem pode ter territorialidade. O material de referência propunha um mapa carreira → funcionalidade, e ele foi **recusado**. A carreira pode no máximo pré-marcar; nunca determinar, impedir ou esconder.

O preço combinado: desligar um capítulo **padrão** gera **aviso** do linter — permitido, mas incomum.

**Cobertura de testes** (ver [`../../transversais/testes.md`](../../transversais/testes.md)): o módulo é o mais bem coberto do sistema. `useEditais.test.tsx` (14) cobre a listagem, as traduções de `23505`/`23503` e a invalidação dupla; `EditalDialog.test.ts` (8) o schema isolado; `EditalDialog.ui.test.tsx` (11) a interação. O lado da prova está em `ProvaDialog.ui.test.tsx` (10), que guarda a herança e o bloqueio sem edital. E o **guard da rota** está em `pages/guards.test.tsx`: `/editais` recusa deslogado, colaborador e coordenador — foi justamente quebrando este guard de propósito que a bateria foi falsificada antes de ser aceita.

🔵 **A v3 trouxe 276 casos de LÓGICA PURA (2026-09-16 e 17),** em 14 arquivos: `edital-cotas` (36) · `edital-itens` (29) · `edital-linter` (26) · `edital-territorialidade` (24) · `edital-inscricao` (22) · `edital-numeracao` (20) · `edital-investidura` (19) · `edital-cronograma` (18) · `edital-desempate` (17) · `edital-conteudo` (15) · `edital-titulos` (15) · `edital-acoes-afirmativas` (13) · `edital-prova` (13) · `edital-texto` (9). 🔵 **Mais `edital-campos` (17) em 2026-09-18**, e 7 casos novos em `edital-linter` e em `edital-cronograma` cada. Mais **15 de interação** em `ArtigosDoCapitulo.ui.test.tsx`. 🔵 **E `edital-documento` (22) e `edital-anexos` (16) em 2026-11-16**, mais 5 casos de anexo e quadro em `edital-linter` — a ordem da cadeia de marcadores, a numeração do documento montado igual à que o linter vê, e a pendência de cada quadro vazio —, mais `useQuadrosDoEdital.test.tsx` (2), que afirma sobre **todos os renders** que nenhum devolve contagem parcial durante a carga. 🔵 **E `edital-markdown` (37), na etapa 3**: o escape de começo de linha (cada caso com o controle de que a entrada abriria bloco), a quebra dura, o negrito, a tabela, as pendências e o edital modelo inteiro sem nenhuma linha que vire lista. 🔵 **E, na etapa 4, `edital-exportacao` (19), `edital-conferencias` (17), `useConferenciasDoEdital` (2), `useConsultasComErro` (3, com QueryClient real) e `ExportarEdital.ui` (6)**: a confirmação por id (que pegou a versão por contagem), a ordem das recusas, falha ≠ vazio e o botão que só habilita com todas confirmadas.

⚠️ **E 14 baterias SQL**, que é onde mora tudo que a suíte não alcança: `edital-modelo` · `edital-abrangencia-importar` (🔵 2026-12-16, E4) · `edital-capitulos` · `edital-itens` · `edital-cargos` · `edital-cronograma` · `edital-acoes-afirmativas` · `edital-prova-objetiva` · `edital-titulos` · `edital-territorialidade` · `edital-investidura` · `edital-inscricao` · `edital-conteudo` · `edital-desempate`. Nenhuma é alcançada por `npm test` nem por `npm run docs:conferir` — **rodá-las é passo manual**, e uma delas já apodreceu verde neste módulo (ver abaixo). 🔵 Até 2026-12-16 esta linha dizia **12** e omitia a `edital-modelo` (21 casos, rodada 0 do edital padrão).

🟢 **Última rodada: 2026-12-16, as 13 verdes** (142 vereditos `OK`; os `ACEITO` sem `OK` são as aceitações deliberadas, cada uma dizendo que a regra é do linter). A 14ª, `edital-abrangencia-importar`, nasceu verde no mesmo dia, falsificada com três versões sabotadas da RPC. ⚠️ **O `grep '^supabase_db'` do cabeçalho das baterias casa mais de um container** quando há outros projetos Supabase de pé na máquina (havia três) — o deste é `supabase_db_<project_id>`, com o `project_id` de `supabase/config.toml`:

```bash
for f in docs/bateria-edital-*.sql; do
  sg docker -c "docker exec -i supabase_db_dqslqfzqukcahogkieet psql -U postgres -d postgres" < "$f"
done
```

⭐ **O controle positivo são os editais REAIS**, não fixtures inventadas: os três dão três numerações de capítulo diferentes a partir do mesmo catálogo, e o **capítulo 6 do Edital 002** (Da Isenção) exercita os três tipos de linha de uma vez — 17 itens, alíneas em letra sob o 6.1 e o 6.6, e o parágrafo sem número do envelope entre o 6.6 e o 6.7.

Falsificações que passaram: fixar a numeração de capítulo derruba 7 casos (⚠️ e **o Edital 004 sobrevive ao defeito** — é por isso que três fixtures valem mais que uma); fixar a de artigo derruba 9; tirar o reinício de contador ao descer de nível derruba 1; tirar a ordenação de `ancorasDoDocumento` derruba 1.

⚠️ **Duas asserções minhas estavam erradas e o dado real as corrigiu:** o teste de "âncora fora de ordem" usava três artigos com a âncora **no meio**, e passava com ou sem a ordenação; e a primeira regra `nivel-fora-de-sequencia` acusaria a **alínea direto sob o item** — que é a forma normal, com 64 a 74 ocorrências por edital. Ela virou `subitem-sem-item`, que acusa só o caso que gera saída quebrada (`7.0.1`).

O banco é `docs/bateria-edital-capitulos.sql` e `docs/bateria-edital-itens.sql` (29 casos). ⚠️ Em ambos, o caso da FK RESTRICT precisou de um edital **criado na hora**: com um edital existente quem barrava era `provas_edital_id_fkey`, e o caso passava sem exercitar a regra nova.

🔵 **A PÁGINA ganhou bateria própria em 2026-08-02** (`pages/Editais.ui.test.tsx`, 5 casos), e a razão é a mudança do card: o número exibido deixou de ser um campo da linha e passou a vir da contagem real de inscritos, que é de **outro módulo**. Ela guarda os três textos (contando · nenhum importado · N importados), que a contagem case com o **edital certo** quando há mais de um na tela, e que **"0" nunca apareça**. Falsificada: com o card voltando a `?? 0`, caem exatamente os dois casos que tratam de ausência de lista.

## Modelo de dados

```
editais
  id                uuid PK
  nome              text NOT NULL      -- único case/space-insensitive (ver abaixo)
  n_candidatos      integer NULL       -- 🔵 ÓRFÃ desde 02/08: ninguém lê nem escreve (ver abaixo)
  cabecalho_linha1  text DEFAULT 'FUNDAÇÃO EDUCACIONAL DE VOLTA REDONDA'
  cabecalho_linha2  text DEFAULT 'Coordenação de Concursos e Processos Seletivos'
  created_at / updated_at  timestamptz   -- updated_at por trigger update_updated_at_column
  created_by        uuid → auth.users(id)

  -- 🔵 v3 fatia 1 (migration 20260916173801). TODAS ANULÁVEIS: produção tem 3 editais
  -- sem nenhum destes dados, e o seed carrega DEPOIS das migrations — um NOT NULL aqui
  -- quebraria o `db reset`, a mesma armadilha que deixou `provas.edital_id` nullable.
  numero_edital     text       -- ⚠️ SEM CHECK de formato. 🔵 Desde 2026-11-20 guarda SÓ o número
                               -- ("002"); o publicado "002/2026-SMA" é COMPOSTO (comporNumeroDoEdital)
  ano               integer
  natureza_juridica text       -- CHECK: CONCURSO_PUBLICO | PROCESSO_SELETIVO
  orgao_demandante / entidade_executora / decreto_autorizador / regime_trabalho  text
  prazo_validade_anos integer  -- CHECK > 0
  prorrogavel       boolean

  -- 🔵 E2 + M11 (migration 20261120195428), anuláveis e sem CHECK. Quem PUBLICA (não o
  -- órgão demandante): o nome é a 2ª linha do cabeçalho, a sigla o sufixo do número.
  secretaria_publicadora text
  secretaria_sigla       text

  -- 🔵 M5 (migration 20261216235212), anuláveis e sem CHECK. ⚠️ O local NÃO é o órgão
  -- demandante: nos três publicados é o Departamento de Gestão de Pessoas da SMA.
  local_atendimento_candidato text
  email_impugnacao            text
  orgao_oficial_publicacao    text

edital_capitulos                       -- 🔵 v3 fatia 1
  id                uuid PK
  edital_id         uuid → editais(id) ON DELETE RESTRICT
  chave             text       -- slug do catálogo; é por ela que a referência aponta
  ordem             integer    -- CHECK >= 0
  incluido          boolean
  UNIQUE (edital_id, chave)
  -- 🔵 A coluna `texto` foi DROPADA em 20260916225307: o conteúdo virou um registro por
  -- artigo em `edital_itens`. Um capítulo é só posição, inclusão e título.
  -- 🔴 NÃO há coluna `numero`. O número é calculado — ver a seção do documento acima.

edital_itens                           -- 🔵 um registro por ARTIGO (20260916225307)
  id                uuid PK
  edital_id         uuid → editais(id) ON DELETE RESTRICT
  capitulo_chave    text       -- 🔴 TEXT, NÃO FK: ver abaixo
  ordem             integer    -- CHECK >= 0; sem UNIQUE, desempate por created_at
  nivel             smallint   -- CHECK 0..2: item · subitem · alínea
  tipo              text       -- CHECK: item | prosa | quadro
  texto             text       -- ⚠️ pode ser VAZIO: artigo vazio é achado do LINTER
  ancora            text       -- CHECK ^[a-z0-9_]+$
  quadro_fonte      text       -- CHECK: cargos|disciplinas|titulos|vagas_por_area|cronograma
  depende_do_capitulo text     -- 🔵 E12. CHECK ^[a-z0-9_]+$ e <> capitulo_chave; NULL = sai sempre
  CHECK ((tipo = 'quadro') = (quadro_fonte IS NOT NULL))
  UNIQUE (edital_id, ancora) WHERE ancora IS NOT NULL   -- índice PARCIAL
  -- 🔴 NÃO há coluna `numero`, nem aqui nem no capítulo.
```

🔴 **`edital_itens.capitulo_chave` é TEXT e não FK, e isso é escolha.** Uma FK composta para `edital_capitulos(edital_id, chave)` **forçaria a linha de capítulo a existir** — e ela é um override opcional (ver a seção abaixo). O CASO 1d de `docs/bateria-edital-itens.sql` é o que guarda isso: artigo em capítulo sem linha de override.

🔴 **O índice da âncora é PARCIAL** (`WHERE ancora IS NOT NULL`), e o CASO 2c da bateria é o que guarda: a esmagadora maioria dos artigos não tem âncora, e um índice íntegro quebraria o uso normal, não o excepcional. ⚠️ Ele aposentou a regra `ancora-duplicada` do linter — deixou de ser detectada porque deixou de ser possível.

⚠️ **Reordenar vai pela RPC `reordenar_itens_do_capitulo`**, nunca por `update` solto: reescrever a ordem é operação de vários passos (§2). Ela é `SECURITY INVOKER` — a autorização são as policies, e um `DEFINER` criaria uma segunda cópia da regra. Recusa com `EI001` (id de outro capítulo) e `EI002` (lista incompleta, que deixaria buraco).

⚠️ **Apagar a linha de capítulo NÃO leva os artigos junto** (CASO 14 da bateria). Não há FK entre eles de propósito: desligar um capítulo não pode destruir texto redigido.

```
titulos_config                         -- 🔵 v3 fatia 6 (20260916234302)
  edital_id         uuid PK → editais(id) ON DELETE RESTRICT
  teto_maximo_pontos             numeric(6,2)  -- CHECK > 0
  carater_classificatorio        boolean       -- 13.1: é PARÂMETRO, não constante
  exige_historico_escolar        boolean       -- 13.5
  exige_reconhecimento_mec_cne   boolean       -- 13.7
  exige_traducao_juramentada     boolean       -- 13.11
  exige_revalidacao_diploma_estrangeiro boolean -- 13.10
  dias_conclusao_antes_fim_inscricoes integer  -- 13.17; CHECK >= 0
  -- 🔴 INTERVALO, nunca data: a data deriva do fim das inscrições (fatia 3).

titulos_itens                          -- 🔵 um título aferível por linha, por CARGO
  id                uuid PK
  edital_cargo_id   uuid → edital_cargos(id) ON DELETE RESTRICT
  ordem             integer    -- CHECK >= 0
  nivel             text       -- CHECK: DOUTORADO | MESTRADO_ACADEMICO
                               --      | MESTRADO_PROFISSIONAL | ESPECIALIZACAO_LATO_SENSU
  descricao         text       -- a coluna "Títulos Aferíveis" do quadro; CHECK não-vazia
  area_exigida      text
  carga_horaria_minima_horas integer  -- CHECK > 0; NULL é legítimo (mestrado não declara)
  pontos_minimo     numeric(6,2)  -- as DUAS colunas do quadro publicado
  pontos_maximo     numeric(6,2)  -- CHECK ambos > 0 e minimo <= maximo
```

```
unidades_lotacao                       -- 🔵 v3 fatia 7 (20260917082732). GLOBAL, sem edital_id
  id                uuid PK
  nome              text NOT NULL   -- UNIQUE funcional lower(btrim()); CHECK não-vazio
  sigla / endereco / bairro  text
  -- 🔴 Separada de `unidades_prova`: a interseção medida entre as duas é ZERO.

edital_cargo_unidades                  -- 🔵 o Quadro II: vagas por unidade
  id                uuid PK
  edital_cargo_id   uuid → edital_cargos(id) ON DELETE RESTRICT
  unidade_lotacao_id uuid → unidades_lotacao(id) ON DELETE RESTRICT
  codigo_inscricao  text       -- ⚠️ SEM índice único: ver abaixo
  ordem             integer    -- CHECK >= 0
  vagas_ampla_concorrencia / vagas_pcd / vagas_negros  integer  -- CHECK >= 0
  UNIQUE (edital_cargo_id, unidade_lotacao_id)

territorialidade_abrangencia           -- 🔵 o Anexo I do Edital 004
  id                uuid PK
  edital_id         uuid → editais(id) ON DELETE RESTRICT
  unidade_lotacao_id uuid → unidades_lotacao(id) ON DELETE RESTRICT
  bairro            text       -- ANULÁVEL: 12 das 28 seções não desdobram por bairro
  logradouro        text NOT NULL  -- COMO PUBLICADO, sem parsing; CHECK não-vazio
  ordem             integer    -- CHECK >= 0
  INDEX (edital_id, unidade_lotacao_id, ordem)
```

```
documentos_investidura                 -- 🔵 v3 fatia 8 (20260917093000)
  id                uuid PK
  edital_id         uuid → editais(id) ON DELETE RESTRICT
  cargo_id          uuid → cargos(id) ON DELETE RESTRICT   -- NULL = todos os cargos
  aplica_a_todos_os_cargos  boolean NOT NULL
  nome_documento    text NOT NULL   -- CHECK não-vazio
  conselho_exigido  text       -- FK RESTRICT → conselhos_classe(sigla) (era CHECK de lista fechada até 2026-12-17)
  obrigatorio       boolean NOT NULL DEFAULT true
  observacao        text
  ordem             integer    -- CHECK >= 0
  CHECK ((cargo_id IS NULL) = aplica_a_todos_os_cargos)   -- chk_doc_inv_escopo
  TRIGGER check_documento_conselho  -- IN001, em INSERT e UPDATE
```

```
edital_cargos.taxa_inscricao           -- 🔵 v3 fatia 9: COLUNA, não tabela
  numeric(10,2)   -- CHECK >= 0 (taxa zero é concurso sem taxa, decisão legítima)

regras_isencao                         -- 🔵 v3 fatia 9 (20260917104500)
  id, edital_id → editais(id) RESTRICT
  tipo_criterio   text  -- CHECK: CADUNICO | DOADOR_SANGUE_OU_MEDULA | SERVICO_ELEITORAL
  lei_referencia  text
  minimo_doacoes_sangue_12m  integer   -- CHECK > 0; nulo nos outros dois critérios
  redome_exige_ano_vigente   boolean   -- o parâmetro que mais varia entre os três
  UNIQUE (edital_id, tipo_criterio)

inscricao_config                       -- 🔵 parâmetros do EDITAL
  edital_id uuid PK → editais(id) RESTRICT
  documentacao_isencao_vale_para_um_cargo  boolean
  limite_envelopes_por_candidato           integer  -- CHECK > 0

edital_canais_atendimento              -- 🔵 um canal, citado por vários capítulos
  id, edital_id → editais(id) RESTRICT
  tipo_canal  text  -- CHECK: PORTAL_WEB | EMAIL | TELEFONE | POSTO_PRESENCIAL (o MEIO)
  rotulo      text NOT NULL   -- a FINALIDADE, texto livre; CHECK não-vazio
  endereco / horario_funcionamento / observacao  text
  ordem       integer  -- CHECK >= 0
```

```
conteudo_programatico                  -- 🔵 v3 fatia 10 (20260917115000)
  id, edital_id → editais(id) RESTRICT
  cargo_id      uuid → cargos(id) RESTRICT   -- NULL = comum a todos
  aplica_a_todos_os_cargos  boolean NOT NULL
  area_id       uuid NOT NULL → edital_areas_prova(id, edital_id) RESTRICT  -- 🔵 etapa 6 (20261218232939);
                                                                            --    até ali nome_disciplina text + ordem
  texto_ementa     text NOT NULL   -- 🔴 CHECK não-vazio, diferente do artigo da fatia 1
  CHECK ((cargo_id IS NULL) = aplica_a_todos_os_cargos)

  UNIQUE (edital_id, area_id)            WHERE cargo_id IS NULL      -- conteudo_programatico_comum_key
  UNIQUE (edital_id, cargo_id, area_id)  WHERE cargo_id IS NOT NULL  -- conteudo_programatico_por_cargo_key
```

```
criterios_desempate                    -- 🔵 v3 fatia 11 (20260917130000)
  id, edital_id → editais(id) RESTRICT
  cargo_id  uuid → cargos(id) RESTRICT   -- NULL = todos (é o caso dos três editais)
  aplica_a_todos_os_cargos  boolean NOT NULL
  lista             text     -- CHECK: GERAL | PCD
  ordem_prioridade  integer  -- CHECK >= 1
  criterio_tipo     text     -- CHECK: o tipo tem de pertencer à lista
  area_id  uuid → edital_areas_prova(id, edital_id) RESTRICT  -- 🔵 etapa 6; até ali disciplina_referencia text
  CHECK ((cargo_id IS NULL) = aplica_a_todos_os_cargos)
  CHECK ((criterio_tipo = 'PONTUACAO_DISCIPLINA') = (area_id IS NOT NULL))  -- chk_desempate_area

  UNIQUE (edital_id, lista, ordem_prioridade)            WHERE cargo_id IS NULL
  UNIQUE (edital_id, lista, cargo_id, ordem_prioridade)  WHERE cargo_id IS NOT NULL
```

Tipos de `GERAL`: `IDADE_60_MAIS` · `FUNCAO_JURADO` · `PONTUACAO_DISCIPLINA` · `MAIOR_PONTOS_TITULOS` · `MAIOR_IDADE`. De `PCD`: `ARRIMO_FAMILIA` · `MAIS_DEPENDENTES_ATE_21` · `SEM_FONTE_DE_RENDA`.

🔵 ~~`disciplina_referencia` é texto pela mesma razão da fatia 10~~ — desde a etapa 6 é `area_id` com FK composta: o CASO 6 passou a provar que área de outro edital é **recusada**, e o 6b que área do edital fora de toda prova **entra** (quem acusa é o linter, `area-sem-prova`).

🔴 **Dois índices parciais, não um.** Em Postgres nulos são **distintos**, então um `UNIQUE (edital_id, cargo_id, nome)` deixaria passar duas ementas de "Língua Portuguesa" marcadas como comuns — que é o caso mais provável de digitação duplicada. Mesmo padrão do índice de âncora de `edital_itens`.

⚠️ **Comum e específica da MESMA área convivem** (CASO 2d), e é legítimo: o Edital 002 tem *"LÍNGUA PORTUGUESA (comum a todos)"* e também *"DOCENTE I – LÍNGUA PORTUGUESA"*, que é a específica daquele cargo.

⚠️ **`endereco` não tem CHECK de formato, nem para e-mail.** É a decisão de 01/08 (*"dado inválido entra cru; valide na leitura"*), que removeu 4 CHECKs de formato deste repo. O CASO 5e prova que o banco aceita `'isto nao e um email'`; quem acusa é o linter.

🔴 **`IN001` cruza três tabelas** (`documentos_investidura` → `edital_cargos` → `cargos`), e por isso é trigger e não CHECK — CHECK não enxerga outra tabela (§2). ⚠️ Ele cobre **INSERT e UPDATE**: validar só o INSERT deixaria aberto o caminho óbvio de inserir com a coluna nula e preenchê-la depois (CASO 3b).

⚠️ **Ele pergunta sobre o EDITAL, não sobre a linha.** Um edital com Enfermeiro e ACS pode exigir o COREN num documento que vale para todos — é o que o 003 faz, listando o registro uma vez para os dois cargos de enfermagem.

⚠️ **A barreira de domínio de `conselho_exigido` é quase inalcançável, e não é redundante.** Para chegar nela, o valor precisa passar pelo trigger — isto é, algum cargo do edital tem de declará-lo — e `cargos` só admite siglas do cadastro mais `'NENHUM'`. O **único** valor que a exercita é `'NENHUM'`, e é ela que o segura. (É o §8 outra vez: regra nova ofusca regra antiga, e a primeira versão do CASO 6 da bateria afirmava o contrário.) 🔵 **Desde 2026-12-17 essa barreira é a FK `documentos_investidura_conselho_exigido_fkey`** para o cadastro `conselhos_classe` (módulo Cargos), e não mais a CHECK `chk_doc_inv_conselho`; o CASO 6b afirma a FK. A lista de siglas que a heurística do texto livre conhece também passou a ser o cadastro — `conselhoNoTexto` e `conferirInvestidura` a recebem. Ver [`../cargos/00-modulo.md`](../cargos/00-modulo.md) "Conselhos de classe".

🔴 **`edital_cargo_unidades` é um nível ABAIXO do cargo, e TEM de ser:** `edital_cargos` tem `UNIQUE (edital_id, cargo_id)`, então o ACS só cabe uma vez lá — as 39 unidades não caberiam como 39 linhas de cargo.

⚠️ **`codigo_inscricao` NÃO tem índice único, de propósito.** Metade dos 39 códigos fica `NULL` enquanto se digita, e um índice barraria o meio do caminho. Quem acusa repetição é `edital-territorialidade.ts`, e o **CASO 2c da bateria prova a ausência**: o banco aceita. Se alguém puser o índice um dia, aquele caso avisa. (⚠️ E o próprio Edital 004 é incoerente aqui: o ACE tem código `AE 4` no Quadro I e `AE 66` no Quadro III.)

⚠️ **A mesma rua pode estar em DUAS unidades** — o item 5.1.5 do Edital 004 fala em áreas limítrofes de propósito. Um índice único por `(edital, logradouro)` impediria o que o documento prevê; o CASO 6b guarda isso.

⚠️ **`DOUTORADO` e `MESTRADO_ACADEMICO` não aparecem em nenhum dos três editais.** Entram no domínio porque recusá-los barraria título corriqueiro, e o custo de um valor a mais é zero. O CASO 4b da bateria é o que guarda isso: sem ele, alguém estreitaria o domínio aos 2 valores medidos e o primeiro edital com doutorado bateria num muro.

⚠️ **A soma dos pontos contra o teto NÃO é CHECK**, pela mesma razão da fatia 5: agregação de outra tabela não cabe numa CHECK, e um trigger recusaria a digitação no meio do caminho — 5 pontos num teto de 12 é estado intermediário legítimo. O **CASO 9 da bateria prova a ausência**: a soma acima do teto entra no banco. Se alguém puser um trigger para "resolver" isso, aquele caso acusa.

⚠️ **`numero_edital` é `text` sem CHECK de formato, de propósito.** Este repo removeu 4 CHECKs de formato em 2026-08-01 ("dado inválido entra cru; valide na leitura"), e o formato varia no mundo real — o próprio Edital 002 se chama `002/2026-SMA`. Quem valida é a tela e o linter.

🔴 **As FKs de `edital_capitulos` e `edital_itens` são RESTRICT, não CASCADE** (§2). O artigo carrega **texto redigido**: é conteúdo com valor próprio, não anotação descartável. São o **terceiro e o quarto** dependentes RESTRICT de `editais`, junto de `provas` e `candidatos`.

**Unicidade do nome:** `CREATE UNIQUE INDEX editais_nome_key ON editais (lower(btrim(nome)))` — índice **funcional**, mesmo padrão de `colab_email`. Isso aposentou de propósito o antigo `CHAR(30)`, cujo *padding* de espaços era a origem dos ~15 `.trim()` espalhados pelo front. Não troque por um `UNIQUE (nome)` comum: voltariam a conviver `Edital 001` e `edital 001 `.

**Relação com `provas`:** `provas.edital_id uuid REFERENCES editais(id) ON DELETE RESTRICT`. **1 edital → N provas.**

**Relação com `candidatos`** (desde 2026-07-27): `candidatos.edital_id uuid NOT NULL REFERENCES editais(id) ON DELETE RESTRICT`. **1 edital → N inscritos.** São **dois dependentes com RESTRICT**, e o de candidatos é o que mais barra na prática — ver a nota na exclusão, abaixo. O módulo é [`../candidatos/00-modulo.md`](../candidatos/00-modulo.md).

## Permissões

| Operação | RLS |
|---|---|
| SELECT | `tem_gestao()` — **superadmin, admin e coordenador** (até 2027-01-01 era `USING (true)`) |
| INSERT / UPDATE / DELETE | `has_role(auth.uid(), 'admin')` |

Espelha exatamente a política de `provas`: leitura ampla (a prova precisa exibir o nome do edital para coordenadores), escrita só de admin.

✅ **Isto já foi armadilha, e deixou de ser em 2026-07-25.** Este parágrafo afirmava que `has_role` era match literal sem hierarquia, e que um superadmin sem linha `admin` passaria pelo guard da página mas levaria erro do banco ao salvar. **Era verdade até 25/07**; a migration `20260725195530_superadmin_implica_admin_em_has_role.sql` pôs a implicação `superadmin ⇒ admin` dentro do `has_role`, então RLS e UI voltaram a concordar. Corrigido na auditoria de 2026-07-26.

⚠️ **O que continua valendo é a regra que aquilo ensinou:** papel para **autorizar** sai do `has_role`, nunca de `SELECT` literal em `user_roles` — a hierarquia mora lá dentro. A mesma falha ainda apareceu depois na EF `create-coordenador` (terceira ocorrência, corrigida em 2026-07-26). Ver [`../../transversais/auth-e-permissoes.md`](../../transversais/auth-e-permissoes.md).

A tabela herda os `GRANT`s do `ALTER DEFAULT PRIVILEGES` da migration `20260712010000` — sem eles o PostgREST nem chegaria a avaliar a RLS (ver [`../../transversais/desenvolvimento-local.md`](../../transversais/desenvolvimento-local.md)).

## Regras de negócio

**Quantos inscritos o edital tem — 🔴 não é campo deste módulo (desde 2026-08-02).** O card de `/editais` mostra a **contagem real de `candidatos`** (`useContagemCandidatosPorEdital`), com três textos e nenhum "0": *"Contando inscritos…"* enquanto carrega, *"Nenhum inscrito importado"* sem lista, e *"N inscrito(s) importado(s)"* com lista. O número digitado à mão **saiu do formulário**, e a coluna `n_candidatos` ficou órfã — não foi dropada porque o dump (`seed.local.sql`) e o backfill do `seed.pos.sql` a listam, e dropar quebraria o `db reset` local. A decisão e o seu limite estão em [`../candidatos/00-modulo.md`](../candidatos/00-modulo.md).

**Criação/edição (`EditalDialog`):**
- Só `nome` é obrigatório (`z.string().min(1)`); é `.trim()`ado no submit.
- As duas linhas de cabeçalho **nascem pré-preenchidas com os textos da FEVRE** em edital novo; em edição, carregam o valor salvo. String vazia vira `null`.
- O bloco de cabeçalho traz, na própria UI, a frase que explica o modelo: *"Sugestão herdada ao cadastrar uma prova sob este edital. Cada prova pode ajustar a sua."*

**Erros traduzidos** — os dois casos que o usuário realmente encontra:
- **`23505`** (ou match de `editais_nome_key` na mensagem) → *"Já existe um edital com esse nome."* (`mensagemErroEdital` no hook).
- **`23503`** na exclusão → mensagem acionável em vez de erro cru do Postgres. ⚠️ **Desde 2026-07-27 há DOIS textos, escolhidos pelo nome da constraint na mensagem:** se veio `candidatos_edital_id_fkey`, *"Há candidatos importados neste edital. Remova os inscritos (Candidatos → Limpar edital) antes de excluí-lo."*; caso contrário, *"Há provas vinculadas a este edital…"*. Não volte a um texto só: candidatos é o dependente que mais barra (milhares de inscritos contra poucas provas), e culpar "provas" mandaria o usuário procurar no lugar errado.

**Invalidação de cache:** `update` invalida `["editais"]` **e `["provas"]`**. Necessário porque o nome da prova na UI vem de join com editais — sem isso, renomear um edital deixaria a tela de provas mostrando o nome velho.

## Fronteira do módulo — o que NÃO é daqui

**A herança edital → prova é de UI, e só de UI.** Não há trigger, view nem default no banco que propague valores do edital para a prova.

Ao criar uma prova **nova**, `ProvaDialog.handleEditalChange` copia **as duas linhas de cabeçalho** do edital para os campos do formulário, como **sugestão editável**. A partir do save, `provas.prova_cabecalho_linha1/2` são da prova. Consequências que precisam sobreviver:

- **Editar o cabeçalho de um edital não altera os PDFs de provas já criadas.** É intencional: um documento emitido não deve mudar retroativamente.
- 🔵 **E o vínculo em si não muda mais (`PE001`, 02/08):** o edital de uma prova é escolhido na criação e é **imutável** depois — trigger `check_prova_edital_imutavel`. É a mesma proteção do item acima levada à conclusão: antes, trocar o edital de uma prova antiga deixava o cabeçalho dela apontando para um concurso que não é o dela. A regra mora no módulo Aplicação de Provas; ver [`../aplicacao-provas/provas-e-unidades.md`](../aplicacao-provas/provas-e-unidades.md).
- 🔵 **A alocação NÃO lê mais número digitado (02/08).** Este item dizia *"a alocação lê `prova_n_candidatos`, não `edital.n_candidatos`; não troque a fonte"* — e era um aviso que guardava um defeito: o número da prova dizia **200** onde o edital tinha **7.231** inscritos, e o painel pintava a prova de coberta faltando 7.031 lugares. Hoje `GerenciarProva` conta os inscritos reais do edital da prova. Ver [`../candidatos/00-modulo.md`](../candidatos/00-modulo.md).
- **`n_candidatos` saiu da herança junto com o campo.** Herdar previsão para um número que ninguém lê só espalharia cópia desatualizada. O que se herda hoje é **cabeçalho**, e nada mais.
- **Os PDFs leem o cabeçalho da prova.** O que o PDF pega do edital é **só o nome**, via join `prova.editais.nome` (ver [`../aplicacao-provas/documentos-e-relatorios.md`](../aplicacao-provas/documentos-e-relatorios.md)).

Tudo que consome edital do lado da prova — o seletor no `ProvaDialog`, o join que exibe o nome, o ciclo de vida da prova — pertence ao módulo **Aplicação de Provas**: ver [`../aplicacao-provas/provas-e-unidades.md`](../aplicacao-provas/provas-e-unidades.md).

**Dependência dura na direção contrária:** `ProvaDialog` **bloqueia a criação de prova quando não há nenhum edital cadastrado**, com um link "Cadastrar Edital" para `/editais`. Um coordenador, que não tem acesso a este módulo, não consegue destravar isso sozinho — precisa de um admin.

## Dívida de transição em aberto

**A coluna `provas.prova_edital` (CHAR(30)) ainda existe** e continua sendo escrita pelo `ProvaDialog` como cópia denormalizada (`(edital?.nome ?? "").slice(0, 30)`), só para satisfazer seu `NOT NULL`.

Ela não foi dropada porque o backfill em `supabase/seed.pos.sql` **lê dela** para reconstruir os editais a cada `db reset` do dump do v1 — dropar a coluna quebraria o ambiente local. Consequência a não esquecer: **o nome do edital existe em dois lugares**, e o truncamento em 30 caracteres torna a cópia potencialmente diferente do original. **A fonte de verdade é `edital_id` + join.** Nenhum código novo deve ler `prova_edital`.

Por motivo aparentado, **`edital_id` é `NULLABLE` no banco**: um `NOT NULL` seria validado no instante da migration, antes de o seed rodar o backfill, e quebraria o `db reset`. A obrigatoriedade vive no app (`z.string().min(1, "Selecione um edital")`). Quem for endurecer isso precisa resolver a ordem migration→seed primeiro.
