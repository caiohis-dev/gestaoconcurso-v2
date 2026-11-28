# Documentos, Painel e Dashboard

> Documento de área do módulo **Aplicação de Provas** — comece pelo contrato em [`00-modulo.md`](./00-modulo.md). Depende de uma prova finalizada — ver ciclo de vida em [`provas-e-unidades.md`](./provas-e-unidades.md) — e dos dados de alocação/pagamento em [`alocacao-e-funcoes.md`](./alocacao-e-funcoes.md).

## 🔴 O timbre mora em `src/lib/pdf-timbre.ts`, não nas páginas

**Três** páginas geram PDF (`DocumentosImpressao`, `OcorrenciasProva` e, fora deste módulo, `CandidatosImportar`), e até 2026-08-01 as três reescreviam o timbre à mão — inclusive o `useEffect` que converte o logo em base64, copiado verbatim nas três. Hoje o dono é [`src/lib/pdf-timbre.ts`](../../../../src/lib/pdf-timbre.ts):

| Símbolo | O que faz |
|---|---|
| `useLogoBase64()` | carrega o logo no mount; devolve `""` enquanto não chegou, e o timbre sai **sem logo** em vez de falhar |
| `criarDocumentoPaisagem()` | A4 paisagem em mm — todos os PDFs do sistema |
| `desenharTimbre(doc, {logoBase64, linhas, titulo})` | logo + bloco centrado + título; **devolve o Y do TÍTULO** |
| `numerarPaginas(doc)` | "Página i de N" num passe final |
| `ESTILOS_TABELA` / `ESTILOS_CABECALHO` | a base visual das tabelas; aplique com spread e sobrescreva o que variar |
| `LOGO_FEVRE` | a URL, para a pré-visualização em `<img>` |

🔴 **A geometria daqui reproduz EXATAMENTE o que as páginas emitiam antes.** Lista de presença e recibo de pagamento são impressos e assinados: mexer em espaçamento não é cosmético, é reemitir documento com outro leiaute.

⚠️ **`desenharTimbre` devolve o Y do título, não "o Y livre abaixo dele"**, e a diferença é o que preserva as três páginas. `OcorrenciasProva` põe a tabela 7mm abaixo; `DocumentosImpressao` reserva 14mm porque escreve a linha do Coordenador Geral no meio — **e reserva mesmo quando não há coordenador**, para a tabela começar no mesmo Y nas duas folhas. Um helper que devolvesse "o Y livre" teria de saber disso, e não tem como saber.

⚠️ **Cada página numera diferente, DE PROPÓSITO**, e por isso só uma usa `numerarPaginas`: `DocumentosImpressao` reinicia a contagem a cada função (a folha de FISCAL é um documento, a de APOIO é outro), e `OcorrenciasProva` numera dentro do `didDrawPage`, sem total. Unificar mudaria o rodapé de documentos já emitidos.

⚠️ **`OcorrenciasProva` timbra só a PÁGINA 1.** A tabela que transborda continua nas seguintes sem cabeçalho — comportamento anterior, preservado na extração. Se for corrigir, é um `didDrawPage` que timbra, e o documento muda.

## `/documentos-impressao/:provaId` (`DocumentosImpressao.tsx`)

- **Só acessível se `prova.prova_finalizada === true`** — do contrário redireciona para `/gerenciar-prova/:provaId`. Também é **restrita a `admin`** (não a `coordenador`), diferente de outras telas de gestão de prova onde o coordenador tem acesso parcial. ⚠️ **Desde 2026-07-26 o papel é declarado na rota**, no `RequireAcesso` do `App.tsx` — se um coordenador precisar gerar documentos, é lá que muda, não nesta página.
- Gera PDFs 100% client-side com jsPDF + `jspdf-autotable`, em landscape, com cabeçalho customizável **por prova** (`prova_cabecalho_linha1/2`, com fallback para o texto padrão da fundação). O nome exibido no centro do cabeçalho é o do **edital** (via join `prova.editais.nome`).
  - **Importante (desde 2026-07-24):** as duas linhas de cabeçalho lidas pelo PDF são as **da prova**, não as do edital. O edital só fornece o valor inicial (sugestão) ao cadastrar a prova; editar o cabeçalho do edital depois **não** altera os PDFs de provas já existentes. Ver [`provas-e-unidades.md`](./provas-e-unidades.md) (editais como modelo).
### 🔴 A coluna "Nome" da folha de assinatura CORTA nome longo em silêncio — e isso é escolha

`DocumentosImpressao.tsx` fixa a coluna Nome em **80 mm com `overflow: 'hidden'`**, sobre `fontSize: 9` em Times. É deliberado e está comentado no código: a folha tem **15 linhas de altura FIXA** para assinar, e um nome que quebrasse em duas linhas **empurraria a grade inteira**.

**A conta:** ~45 caracteres cabem em 80 mm nessa fonte — e o nome sai sempre em **CAIXA ALTA** (o trigger `tr_uppercase_colab_nome_completo` grava assim), que é mais larga que a caixa baixa. O que passa disso **não aparece no papel**, sem aviso na tela nem no PDF.

⚠️ **Isto passou a ser alcançável em 2026-09-15**, quando `colab_nome_completo` virou `text` sem teto (ver [`colaboradores.md`](./colaboradores.md)): antes o próprio banco limitava o nome a 40 caracteres, dentro do que a coluna comporta. **Ficar assim foi decisão do usuário no mesmo dia**, com o corte medido à vista — é risco aceito, não pendência a resolver por conta própria. Se um dia for tratado, as duas saídas são reduzir a fonte só naquela célula ou alargar a coluna tirando largura de outra, e **as duas exigem reconferir as 15 linhas por página** — é trabalho de leiaute de documento assinado, não de cadastro.

- **Recibo de pagamento** (`gerarReciboPagamento`): busca `colaboradores_prova` da unidade e faz `cp.valor_pagamento || valorDaFunção || 0`. ⚠️ **Até 2026-11-27 esta linha dizia que o valor vinha "congelado" na alocação** — `cp.valor_pagamento` é NULL em 977 de 977 alocações, então o valor que sai é sempre o **ao vivo** de `valores_funcao_prova`, e sem valor cadastrado o recibo sai com **R$ 0,00** (ver [`alocacao-e-funcoes.md`](./alocacao-e-funcoes.md)); busca separadamente o nome do "Coordenador Geral" daquela unidade para exibir no documento; agrupa colaboradores por função (ordenado alfabeticamente) para montar as tabelas.
## As três exportações do `GerenciarProva.tsx` — e a que não é PDF

Além dos documentos da página acima, `GerenciarProva.tsx` tem três exportações próprias, cada uma com seu flag de loading. **Elas não são três variações do mesmo padrão** — a terceira é de outra natureza:

| Função | Flag | Formato | Fonte |
|---|---|---|---|
| `exportColaboradores` — botão **"Exportação DAF"** | `isExporting` | **XLS** (`XLSX.writeFile`) | `colaboradores_prova` da prova + valor **ao vivo** de `valores_funcao_prova` |
| `exportCoordenadores` | `isExportingCoordenadores` | **XLS** (`XLSX.writeFile`) | `coordenadores_prova` da prova |
| **`exportCargosCSV`** | `isExportingCargos` | **CSV** (`new Blob`) | `colaboradores_prova` + `valores_funcao_prova`, agregados por função |

> ⚠️ **Esta tabela dizia PDF nas duas primeiras** — corrigido em 2026-09-10, conferindo o código: **nenhuma das três gera PDF.** Duas escrevem planilha com `XLSX.writeFile` e a terceira monta CSV com `Blob`. A frase que seguia ("ao mexer em **layout de PDF**, `exportColaboradores` e `exportCoordenadores` andam juntas, compartilham padrões visuais") descrevia um trabalho que não existe: planilha não tem layout visual a compartilhar. Quem gera PDF nesta módulo é `DocumentosImpressao.tsx`, na seção acima.

`exportCargosCSV` monta um mapa `funcao_id → { nome, count, valor }` semeado por `valores_funcao_prova` e depois percorre as alocações. Uma função **com gente alocada mas sem valor cadastrado entra assim mesmo**, com `valor: 0` (`if (!map[c.funcao_id]) map[c.funcao_id] = { …, valor: 0 }`) — o relatório não esconde alocação por falta de valor. A linha só é omitida quando `count === 0 && valor === 0`, e se nada sobra a página avisa "Não há cargos alocados nesta prova" em vez de baixar arquivo vazio.

🔴 **As três buscam EM FATIAS desde 2026-09-10, e isso não é opcional.** O PostgREST corta a resposta em `max_rows` (1000 por padrão) **sem erro nenhum**: uma prova com mais de 1.000 alocações gerava um **documento oficial incompleto** e nada denunciava. As três passaram a usar `buscarEmFatias` (`src/lib/buscar-em-fatias.ts`), que percorre com `.range()` até a fatia vir menor que o teto.

⚠️ **O `.order('id')` que veio junto NÃO é cosmético:** sem ordem determinística o banco pode devolver linhas em ordem diferente entre uma fatia e outra, e o laço **repete uma e pula outra** — calado. Medido em 10/09 na maior prova (531 alocações): as fatias `0-499` e `500-999` cobrem as 531 sem repetir e sem pular.

🔵 **A ordem do ARQUIVO mudou, e é mudança consciente.** `exportColaboradores` não ordenava nada — saía na ordem física que o banco devolvesse. Agora a consulta ordena por `id` (para o laço) e o array montado é ordenado por **sigla da unidade, depois nome**, que é a ordem de conferência de uma folha de colaboradores. As outras duas já ordenavam no cliente e não mudaram.

`exportCargosCSV` é independente das outras duas em formato e agregação, mas divide com elas o mesmo laço de fatias.

### 🔴 A Exportação DAF é a entrada do módulo Financeiro

O botão **"Exportação DAF"** (`exportColaboradores`) só aparece na visão de **prova finalizada**, **e só para `superadmin`**, e o arquivo que ele gera é o que o [módulo Financeiro](../financeiro/00-modulo.md) lê para montar a remessa PIX (CNAB 240): os cabeçalhos são os rótulos que `sugerirMapeamento` procura em `COLUNAS_SISTEMA`. **É o arquivo que vira dinheiro.** ⚠️ Até 2026-11-27 nenhuma doc registrava isso — a palavra "DAF" não aparecia em `my_rules/`.

- 🔴 **Pré-condição: toda unidade da prova com o registro de ocorrências ENCERRADO** (decisão do usuário, 2026-11-27). No clique, a página consulta **fresco** `prova_unidades.ocorrencias_encerradas` da prova (não o `provaUnidades` em cache: lista vazia enquanto carrega passaria calada) e, havendo pendente, **não exporta** e abre `OcorrenciasPendentesDafDialog`, que **lista quais** unidades (`unidadesComOcorrenciasAbertas`, em `exportacao-daf.ts`) e oferece **"Ir para Ocorrências"**. Falha na consulta **não** vale como "nada pendente": cai no erro de exportação. O porquê: ocorrência ainda tira gente do pagamento (falta remove de `colaboradores_prova`). Encerrar segue possível com a prova finalizada — a RPC não olha `prova_finalizada` —, então o bloqueio tem saída. Medido em 27/11: **Edital 001/2026 SMA** (finalizada) tem **0 de 2** unidades encerradas e passa a ter o DAF bloqueado; Edital 002 tem 11/11. ⚠️ **É regra de processo da TELA, não do banco** — o DAF é montado no cliente com leituras que a RLS já libera ao admin; não há escrita onde barrar. 🧪 4 casos em `GerenciarProva.ui.test.tsx` (bloqueio + lista, navegação, **controle positivo**, falha da consulta), falsificados: desligar a checagem derruba os 2 de bloqueio; engolir o erro derruba o da falha.
- 🔴 **Só `superadmin` vê o botão** (decisão do usuário, 2026-11-28). O arquivo traz CPF, chave PIX e valor de cada colaborador, e o módulo que o consome — o Financeiro — já nasceu sem `admin` (D1). ⚠️ **Até 28/11 o botão não tinha guarda nenhuma**, e a rota é `papeis={["admin", "coordenador"]}`: admin **e coordenador** o viam. É **guarda de tela**, não de banco: CPF e PIX seguem legíveis ao admin pela RLS de `colaboradores`, que o cadastro exige — não há barreira de banco que separe "ler para cadastrar" de "ler para exportar". 🧪 3 casos em `GerenciarProva.ui.test.tsx` ("quem vê o botão": admin não, coordenador não, **controle positivo** superadmin sim), ancorados em "Configuração da Prova Finalizada" — ⚠️ não em "Exportar Coordenadores", que existe também na visão não finalizada e faria o "não vê" passar de graça. Falsificados: guarda em `isAdmin` derruba o do admin; sem guarda, caem os dois.
- **Formato de campos (decisões do usuário, 2026-11-28):** o arquivo se chama **`DAF_<edital>.xls`** (era `colaboradores_…`); **"Data Nascimento" sai `DD-MM-AAAA`** (era `AAAA-MM-DD`, cru do banco), convertida por texto em `dataNascimentoDaf` — nunca por `new Date()`, que recua um dia no fuso -03 — e o que vier fora do formato sai como veio; **"Valor Líquido" é o rótulo certo** (confirmado; é também o do contrato com o Financeiro). ⚠️ **CEP:** medido em 28/11, **nenhum CEP tinha perdido zero à esquerda** — os 25 de 788 fora de 8 dígitos começam todos com `27` (Sul Fluminense): são **digitação** (23 com 7 dígitos, 1 com 6, 1 com 9). Completar com zero os transformaria em CEP de São Paulo, calado; a exportação os manda como estão. Desde 28/11 a coluna é `text` e CEP novo ou alterado precisa de 8 dígitos (`CE001`) — ver [`colaboradores.md`](./colaboradores.md).
- **Falha mostra ONDE parou e POR QUÊ** (decisão do usuário, 2026-11-28): `mensagemErroDaf(etapa, erro)` em `exportacao-daf.ts` — as quatro etapas são conferir as ocorrências, buscar os colaboradores, buscar os valores e montar a planilha. Traduz só o jargão (rede, sessão expirada, RLS/`42501`, tempo esgotado/`57014`); frase de regra do sistema (`P0001` e SQLSTATE próprio, fora `HV`/`XX` do Postgres) passa **intacta**; o resto vira "erro inesperado (código)" — o código fica, para alguém achar a causa. ⚠️ Até 28/11 era sempre *"Não foi possível exportar os colaboradores"*. 🧪 7 casos em `exportacao-daf.test.ts` + 2 em `GerenciarProva.ui.test.tsx` (falsificado: sem marcar a etapa "colaboradores", o caso dela cai).
- **A montagem mora em `src/lib/exportacao-daf.ts`** desde 27/11 (`COLUNAS_DAF`, `linhasDaExportacaoDaf`, `nomeDoArquivoDaf`) — extraída da página **sem mudar comportamento**. A página só busca (em fatias) e escreve o arquivo, agora com `json_to_sheet(data, { header: [...COLUNAS_DAF] })`: a ordem das colunas era implícita na ordem das chaves do objeto.
- **"Valor Líquido" é o valor AO VIVO da função** (decisão de 27/11; congelado só pela finalização da prova, `PF001`). Função sem valor sai **em branco** — não zero —, e o Financeiro recusa a linha à vista ("valor em branco"). Valor `0` cadastrado sai `0` (`?? ""`, não `|| ""`).
- 🧪 **`src/lib/exportacao-daf.test.ts` (10 casos) guarda o CONTRATO**: o mapeamento automático do Financeiro acha toda coluna obrigatória **e** casa cada campo de dinheiro com a coluna certa (`Estado Civil` ≠ `Estado Civil (Descrição)`); e um caso **ponta a ponta** gera o `.xls` como a página gera (BIFF8), lê com `lerPlanilha` e confere o pagamento resultante (valor 150, CPF, unidade) e a recusa da linha sem valor. Falsificado: renomear "Valor Líquido" derruba os 3 casos de contrato; trocar o branco por zero derruba o caso do branco.
- ⚠️ **Não exporta `tipo_chave_pix`**, que existe em `colaboradores` — o Financeiro infere o tipo da chave. Hoje sem perda (821 de 821 com a coluna vazia, medido em 27/11); **decisão do usuário: não mexer**.

## `/painel-dados-colaboradores/:provaId` (`PainelDadosColaboradores.tsx`)

Painel read-only dos colaboradores alocados numa prova (nome, e-mail, unidade, último acesso), com busca e ordenação **pelas quatro colunas**. Restrito a `admin` pela rota. Faz fetch manual (`useState`/`useEffect`), não React Query.

🔵 **As quatro colunas ordenam desde 2026-09-15.** Até então só Nome e Último Acesso ordenavam — Email e Unidade eram cabeçalho morto. ⚠️ Esta linha dizia *"ordenação por nome / último acesso"*.

🔵 **A coluna "Último Acesso" desta página voltou a receber dado em 2026-09-20** (migration `20260921002249_carimbar_ultimo_acesso_no_login.sql`), pelo mesmo caminho de `/colaboradores`. ⚠️ Esta linha dizia que ela *"mostra dado congelado"* — valia desde 15/07 e deixou de valer. **O passado não foi corrigido por decisão do usuário**, então quem não logou desde 20/09 ainda aparece com a data velha ou como "Nunca acessou". Ver [`colaboradores.md`](./colaboradores.md).

🔵 **O link para cá também aparece com a prova FINALIZADA desde 2026-09-19** (pedido do usuário). Antes o botão *"Painel de Dados dos Colaboradores"* vivia só na visão de edição de `GerenciarProva`, e fechar a configuração o fazia sumir — justamente no momento em que se confere o que ficou. Como a página **não escreve nada**, expô-la ali não abre caminho nenhum em volta do congelamento de `PF001`: é leitura, e o `prova_finalizada` nunca governou esta rota.

⚠️ **O botão é `isAdmin &&` nos DOIS lugares, e isso não é decoração:** `/gerenciar-prova/:provaId` aceita `admin` **e** `coordenador`, enquanto esta rota é `papeis={["admin"]}`. Sem a guarda, o coordenador veria um botão que só o devolve para a home. 🧪 Os 4 casos de `GerenciarProva.ui.test.tsx` cobrem os dois papéis e o destino do clique.

Três coisas do desenho que valem saber antes de mexer:

- **A ordenação é no CLIENTE**, sobre as linhas já buscadas — diferente de `/colaboradores`, que ordena no servidor. Aqui não há paginação, então ordenar no cliente ordena o conjunto inteiro e não mente. ⚠️ Mas veja o aviso do teto de 1000 abaixo.
- **Colunas de texto comparam com `localeCompare(…, "pt-BR")`**, o que põe acento junto da letra base (`ÁLVARO` perto de `ALVES`, não no fim). Trocar por `<` parece equivalente e não é: `Á` é U+00C1 e cairia depois de `Z`. Há caso de teste falsificado nisso.
- **Empate desempata pelo nome, explicitamente.** Sem isso o empate cairia na ordem de chegada da consulta (hoje nome ASC) — daria no mesmo resultado, mas por acidente, e sumiria se alguém mexesse no `.order()` da query.

O cabeçalho ordenável é um **`<button>` dentro do `<th>`**, com `aria-sort` no `th`. Antes o clique vivia num `onClick` do próprio `<th>` com um `<div>` dentro: funcionava a mouse, **não alcançava o teclado** e não havia estado para leitor de tela anunciar. Se acrescentar coluna, use o `ColunaOrdenavel` do próprio arquivo em vez de repetir o markup.

🧪 **`PainelDadosColaboradores.ui.test.tsx` (7 casos), de 2026-09-15** — a primeira cobertura desta página. Afirma a **ordem exata** das linhas nas quatro colunas (o fixture é desenhado para as quatro ordens serem distintas entre si), a inversão no segundo clique, o desempate e os quatro botões com `aria-sort`. ⚠️ A busca dos botões é **escopada ao cabeçalho da tabela**: solta, `/Unidade/i` casa também com "Unidades de Prova" no menu do `Layout` e o teste morre por ambiguidade.

🔵 **O teto de 1000 foi fechado em 2026-09-15, no mesmo tema.** A consulta não usava `.range()`: o PostgREST corta em `max_rows` (1000) **em silêncio**, e uma prova com mais de 1.000 alocações mostraria um painel incompleto como se fosse completo — agora com quatro formas de reordenar o pedaço truncado. Passou a usar [`buscarEmFatias`](../../../../src/lib/buscar-em-fatias.ts), a mesma saída dos três exports de `GerenciarProva` (10/09). Hoje ainda não mordia: a maior prova medida tinha 531 alocações.

⚠️ **O `.order('colab_nome_completo')` virou `.order('id')`, e isso é obrigatório, não preferência.** Sem ordem determinística o banco pode devolver linhas em ordem diferente entre uma fatia e outra, e o laço **repete uma e pula outra** — calado. A ordem da tela não se perde porque ela é decidida no cliente; foi o desempate explícito pelo nome (acima) que tornou essa troca segura.

🔵 **Falha de consulta passou a APARECER.** Era `if (!error && data)`: o erro sumia, a lista ficava vazia e a tela dizia *"Nenhum colaborador encontrado"* — a mesma frase de uma prova sem ninguém alocado. Duas causas, uma mensagem, e a errada indistinguível da normal. ⚠️ **A mensagem do banco chega ao usuário**, e o caminho tem uma armadilha: `buscarEmFatias` faz `throw error` com o objeto **cru** do PostgREST, que **não é um `Error`** — um `e instanceof Error` ali descarta a mensagem e mostra texto genérico. Foi o teste que pegou.

**O achatamento do join mora em `montarLinhas`, fora do componente** — função pura que deduplica por colaborador (quem está em duas unidades da mesma prova volta em duas linhas). Saiu de dentro do `useEffect` porque lá empurrava a complexidade do `fetchData` acima do teto do lint; de brinde, o `as any[]` do laço deixou de existir.

> **Envio de e-mail em massa aposentado na 2D (2026-07-15).** A página tinha um botão "Solicitar Atualização de Dados" que mandava e-mail em lote (`buildEmailHtml` + `send-email`) aos colaboradores com campos pendentes ou sem primeiro acesso. Esse e-mail embutia `colab_codigo_acesso` (morto) e apontava para o login antigo `fevre.online/auth`; na 2D optou-se por **remover a feature inteira** (botão, `buildEmailHtml`, `getCamposFaltantes`, o dialog e a leitura de `email_atualizacao_log`), não reescrevê-la. A tabela `email_atualizacao_log` **fica** (histórico de 232 envios), apenas deixou de ser alimentada. Ver [`../analises/roadmap-auth-colaborador.md`](../../../analises/concluidos/roadmap-auth-colaborador.md).

## `/dashboard` (`Dashboard.tsx`)

Restrito a `admin` pela rota. KPIs simples via `useQuery` direto (contagens de `provas`, `provas_finalizadas`, etc., usando `count: "exact", head: true` para evitar trazer os dados) + gráfico de pizza (Recharts) com paleta de cores fixa definida no próprio arquivo (`COLORS`). Não usa hooks de entidade compartilhados (`useProvas` etc.) — faz suas próprias queries de agregação porque só precisa de contagens, não das linhas completas.

🔵 **"Já atuaram" e a capacidade total vêm da RPC `totais_do_dashboard()` desde 2026-09-24** (migration `20260925005346`, `SECURITY INVOKER`, bateria `docs/bateria-totais-do-dashboard.sql`). ⚠️ Este parágrafo dizia que o Dashboard usava só `count/head` "para evitar trazer os dados" — **dois cards não usavam**: liam `colaboradores_prova` e `sala_prova` **inteiras** para contar distintos num `Set` e somar no cliente. O PostgREST corta em `max_rows` (1000) **sem erro**, e `colaboradores_prova` estava com **977** linhas (555 em 12/09) — o card passaria a mentir na próxima prova. 🔴 **Não troque de volta por `select` + conta no cliente.** Coberto por `src/pages/Dashboard.ui.test.tsx`, que afirma também a AUSÊNCIA: a tela não lê mais `colaboradores_prova`.
