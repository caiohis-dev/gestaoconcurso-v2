# Testes Automatizados

> **Documento transversal.** Ver [`00-indice.md`](../00-indice.md) para o mapa completo. Introduzido em 2026-07-25; antes disso o projeto não tinha teste nenhum.

## Como rodar

| Comando | O que faz |
|---|---|
| `npm test` | roda a suíte uma vez (`vitest run`) |
| `npm run test:watch` | modo interativo |
| `npx vitest run src/hooks/useEditais.test.tsx` | um arquivo só |

🔵 **Há CI desde 2026-11-04** ([`.github/workflows/ci.yml`](../../../.github/workflows/ci.yml)): `tsc`, `npm test`, `build` e `npm run lint:baseline` a cada push e PR. ⚠️ **Mas ele só roda quando alguém empurra**, e empurrar `dev` é decisão do usuário — então rodar os quatro à mão continua fazendo parte de fechar um tema. Não há hook de pre-commit. Os três primeiros, não só o build: o `tsc` já ficou **11 dias vermelho** por um import morto que o build não pegava (o esbuild descarta import não usado antes de resolver o módulo).

## Stack e convenções

**Vitest 2 + React Testing Library + jsdom.** A config está em `vitest.config.ts`, separada do `vite.config.ts` de propósito — o build de produção não precisa carregar nada disto. O alias `@` é duplicado lá; se mudar num, mude no outro.

**Co-localização:** o teste fica ao lado do arquivo testado, não numa pasta `__tests__`.

| Sufixo | Para quê |
|---|---|
| `.test.ts` | contrato puro — schema Zod, função pura. Sem JSX, sem render |
| `.test.tsx` | hook (precisa de provider) ou página (precisa de provider + router) |
| `.ui.test.tsx` | interação com componente renderizado |

Um componente pode ter os dois: `EditalDialog.test.ts` (o schema isolado) e `EditalDialog.ui.test.tsx` (o comportamento na tela).

**Os schemas Zod são exportados** dos componentes justamente para permitir o teste isolado (`export const formSchema = z.object(...)`). Isso gera um aviso de `react-refresh/only-export-components` por arquivo — 9 avisos, aceitos conscientemente.

## A infraestrutura em `src/test/`

### `setup.ts`
Carregado por `setupFiles`. Três responsabilidades, **nenhuma opcional**:
1. matchers do `jest-dom` + `cleanup` entre testes;
2. **env dummy do Supabase** — `client.ts` chama `createClient` na importação, então sem `VITE_SUPABASE_URL` qualquer import transitivo explode com `supabaseUrl is required` antes do primeiro teste;
3. **polyfills do Radix** (`ResizeObserver`, `matchMedia`, `hasPointerCapture`, `scrollIntoView`). Sem eles, todo teste de `Dialog`/`Select` falha com erro que aponta para dentro do Radix, não para o polyfill faltante.

### `supabase-mock.ts`
Mock do client. Como tudo passa por `src/integrations/supabase/client.ts`, mockar aquele módulo cobre 100% do acesso a dados.

```ts
vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});
```

A fábrica é `async` porque `vi.mock` é **içado**: referência direta a `supabaseMock` daria `ReferenceError`.

| Helper | Uso |
|---|---|
| `setTableResult(tabela, r)` | o que `from(tabela)` resolve |
| `setTableResultSequence(tabela, [r1, r2…])` | resultados em ordem, para chamadas sucessivas à mesma tabela |
| `setRpcResult(nome, r)` / `setFunctionResult(nome, r)` | RPC e Edge Function |
| `setRpcResultSequence(nome, [r1, r2…])` | 🔵 2026-09-24. Como a de tabela, para `rpc(nome)` — é o que permite exercitar `buscarEmFatias` sobre uma RPC (com resultado fixo de 1000 linhas o laço nunca terminaria) |
| `erroPostgrest(code, msg)` + `CODIGOS_POSTGREST` | erros por código (`23505`, `23503`) |
| `buildersDaTabela(t)` | todos os builders, na ordem |
| `builderQueChamou(t, metodo)` | **o builder da mutation** — ver armadilha 2 |
| `resetSupabaseMock()` | no `beforeEach`; limpa resultados, sequências e histórico |

O mock tem **teste próprio** (`supabase-mock.test.ts`): é infraestrutura de que todos os testes de hook dependem, então se ele mentir os outros passam ou falham pelo motivo errado.

### `utils.tsx`
`renderWithProviders` e `renderHookWithProviders` — `QueryClientProvider` (com `retry: false` e `gcTime: 0`) + `MemoryRouter`.

**O `AuthProvider` fica de fora de propósito:** ele dispara chamadas ao Supabase no mount, e embuti-lo no helper faria todo teste depender de um efeito invisível. Quem precisa dele monta explicitamente, como faz `useAuth.test.tsx`.

## Testar página: o harness dos guards

`src/pages/guards.test.tsx` testa a AUTORIZAÇÃO de todas as páginas, e o padrão dele vale para os próximos. Três decisões que não são óbvias:

**1. O `useAuth` é mockado, não o `AuthProvider`.** O objeto de teste é o guard ("dado este estado de auth, para onde vai?"), não o provider — que tem cobertura própria em `useAuth.test.tsx`. Montar o provider real obrigaria a simular sessão do Supabase para alcançar cada combinação, e a janela do `rolesLoaded` é praticamente inalcançável por ali. O mock usa `vi.hoisted` para o objeto mutável de estado, porque `vi.mock` é içado.

**2. Uma `<Sonda>` com `useLocation` dentro do `MemoryRouter`, e uma rota `*` sentinela.** O que se afirma é o `pathname` em que o router parou. Assim tanto `<Navigate>` em tempo de render quanto `useEffect` + `navigate` são medidos do mesmo jeito, sem espiar implementação.

**3. A bateria compõe como o `App.tsx` compõe.** Desde a centralização dos guards, cada entrada da matriz declara os papéis que a rota exige e o harness embrulha a página no `RequireAcesso` — senão a bateria testaria uma composição que não existe. É o que a manteve como especificação depois de os guards saírem das páginas.

**4. Toda tabela e RPC do app devolvem lista vazia.** O default do mock é `{ data: null }`, e várias páginas chamam `.some()`/`.map()` sem coalescer — o teste mediria o TypeError, não a autorização.

### Testar o COMPORTAMENTO de uma página (novo em 2026-07-27)

Guard e comportamento são baterias separadas, e de propósito: a matriz de guards mede
"quem entra", e um `.ui.test.tsx` de página mede o que a tela faz depois disso. As duas
telas de Candidatos foram as primeiras. O que se aprendeu ali:

- **Mocke `useAuth` e `useNavigate`, não o router inteiro.** `vi.importActual` + spread
  preserva `MemoryRouter` e `Link` (de que o `Layout` depende) e troca só o `useNavigate`,
  que é o que se quer afirmar.
- **Não coloque espera fixa no helper que renderiza.** Uma página que troca o cabeçalho
  inteiro no estado vazio (é o caso de `Candidatos` sem edital) trava qualquer
  `findByRole("heading", …)` genérico. Cada teste espera pelo que ele mesmo afirma.
- **Input de arquivo `hidden` não aceita `user.upload`** — o userEvent recusa elemento
  invisível. Use `fireEvent.change(input, { target: { files: [arquivo] } })`, que é o que
  dispara o `onChange` de verdade.
- **Planilha de teste se monta com o próprio `xlsx`** (`aoa_to_sheet` + `write({type:"array"})`)
  e se entrega como `File`. É o único jeito de exercitar o caminho real de leitura — e,
  no caso de candidatos, as duas colunas de mesmo nome que são a origem da armadilha.
  Redefina `arrayBuffer` no `File` se o jsdom não o trouxer.

## ⚠️ As doze armadilhas que já custaram tempo aqui

**1. A sequência é consumida pela listagem antes de chegar à mutation.** A query de listagem também chama `from(<tabela>)`, então ela come a primeira entrada e o hook recebe um objeto onde espera array (`coordenadores.map is not a function`). Espere a carga inicial e **só então** instale a sequência — `setTableResultSequence` zera o contador. E a **última entrada precisa ser um array**, porque o refetch disparado pela invalidação cai nela.

```ts
async function carregarEDepois(sequencia) {
  setTableResult("coordenadores_prova", { data: [], error: null });
  const hook = renderHookWithProviders(() => useCoordenadoresProva(PROVA_ID));
  await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
  setTableResultSequence("coordenadores_prova", sequencia);
  return hook;
}
```

**2. `buildersDaTabela(t).at(-1)` pega o refetch, não a mutation.** A mutation invalida a query, o React Query refaz a listagem, e o último builder passa a ser o dela — a asserção compara contra o filtro da listagem e falha de forma confusa. Quebrou 9 testes de uma vez. Use `builderQueChamou(tabela, "update")`.

**3. `act()` em qualquer chamada que atualize estado de provider.** Foi o caso do `signOut` do `useAuth`. Aviso de `act` acumulado vira ruído que esconde problema real na suíte seguinte.

**4. Fake timers: use `shouldAdvanceTime: true`.** Sem isso o `waitFor` da RTL trava contra o relógio congelado. Em compensação o tempo real corre junto, então **não faça asserção na fronteira exata** de um intervalo (29.999ms) — o `waitFor` anterior já consumiu parte dele. Único hook temporal hoje: `useProvaUnidadeLock`.

**5. Nem todo caminho passa pelo mock do Supabase.** A liberação do lock no `pagehide` usa `fetch` cru com `keepalive` (o cliente do Supabase não sobrevive ao unload), então asserção sobre `supabaseMock.rpc` **não vê nada** — é preciso `vi.spyOn(globalThis, "fetch")`. As envs `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` já vêm stubadas em `src/test/setup.ts`, o que permite conferir URL e headers. Eventos de ciclo de vida da página se disparam com `window.dispatchEvent(new Event("pagehide"))`; para o bfcache, monte o `pageshow` com `persisted = true` à mão, porque o jsdom não traz `PageTransitionEvent`.

**6. Timeout nunca é resposta — espera positiva, sempre.** Ao medir o guard das páginas, a primeira versão esperava 400ms pelo fim do spinner e tratava o estouro como "a página está esperando os papéis". Passou isolada e **falhou na suíte cheia**: sob carga, uma página lenta é indistinguível de uma que espera de propósito. A correção é inverter tudo em asserção do que **passa a valer** — `waitFor` até o router chegar no destino, ou até o spinner *aparecer* (que é a evidência positiva de "está esperando"). Com isso o timeout generoso sai de graça, porque o `waitFor` retorna no instante em que a condição vale e só cobra tempo quando o teste realmente vai falhar. A suíte inteira ficou **mais rápida** depois da troca (4,7s contra 6,8s).

**7. Em formulário com `<form>` + botão submit, o `min`/`max` do input barra ANTES do Zod.** A validação nativa do navegador impede o evento de submit, e a mensagem em português do schema **nunca aparece** — o usuário vê o balão do navegador, no idioma dele. Aconteceu em três campos (`unid_andares`, `quantidade` e `sala_andar`) e custou dois testes escritos errado, que esperavam a mensagem do app.

> 🔴 **E custou muito mais que dois testes: custou um campo que parecia QUEBRADO.** Em `/salas-prova`, o `max={unid_andares}` do campo de andar barrava o submit sem mensagem nenhuma — em 7 das 11 unidades, cadastradas com 1 andar. Digitar `2` e clicar em Criar não produzia reação visível. Levou meses para virar um pedido ("esse input não está funcionando"), e a causa não estava no campo: estava na validação nativa engolindo a recusa. **A saída, em 03/08, foi tirar `min`/`max` dos inputs e deixar o Zod falar.** É a resposta padrão quando a mensagem importa mais que o bloqueio.
>
> ⚠️ **Dos três campos citados acima, `unid_andares` não existe mais** (coluna dropada no fim do mesmo dia) e `quantidade`/`sala_andar` perderam os atributos nativos. O fenômeno continua valendo para qualquer campo novo — e é por isso que a armadilha fica.

> Como testar cada caso: se o valor viola `min`/`max`, afirme `onSubmit` não chamado + `campo.validity.rangeUnderflow` (ou `rangeOverflow`) — é a prova de que foi o nativo. Se quiser exercitar a mensagem do Zod, use um caminho que o nativo deixa passar (campo **vazio**, por exemplo, quando não é `required`).
>
> ⚠️ **O inverso também é armadilha, e é pior:** diálogo cujo botão chama o handler no `onClick`, **sem `<form>`**, não tem validação nativa nenhuma — o `min="0"` ali é decorativo. Foi assim que o `ValoresFuncaoProvaDialog` aceitou valor de pagamento negativo até 2026-07-26.

> Corolário para quem for medir "não aconteceu nada": só é seguro afirmar isso quando a página não tem query pendente que possa mudar a decisão depois. Caso contrário, o teste está medindo o meio do caminho.

**8. 🔴 Teste verde pode estar GUARDANDO um defeito — e o comentário dele te convence de que é regra.** Apareceu em 2026-07-30. O teste dizia *"duas linhas com CPF impossível não viram duas: o CPF vira NULL e a chave é a mesma"*, com um comentário explicando por que aquilo era necessário. Estava verde desde 27/07. Só que os dois CPFs do arquivo real são **valores diferentes**: ao virarem `NULL`, a chave natural ficava idêntica e o `deduplicar()` **fundia dois inscritos num só** — um sumia da lista, que é o único erro grave possível naquela tabela. O teste não estava errado sobre o comportamento; estava errado sobre o comportamento ser **desejável**.

> **Como detectar:** quando um teste afirma que duas coisas **colapsam**, pergunte se elas eram a mesma coisa. Fusão silenciosa é o oposto de duplicação e ninguém a procura, porque o sintoma é "tem menos linha do que eu esperava" — e quem importa 7.416 inscritos não conta.
>
> **A regra que fica:** ao mudar uma regra de negócio, os testes que caem **não são obstáculo, são a pergunta**. Cada um deles afirmava algo; antes de reescrever, decida se aquilo era verdade ou só era o que o código fazia.

**9. ⚠️ No jsdom, gerar arquivo GRAVA ARQUIVO — a suíte suja a raiz do repo.** São duas funções, e a segunda só apareceu quando o segundo lugar passou a exportar:

| Chamada | O que faz no jsdom | Como neutralizar |
|---|---|---|
| `doc.save(...)` (jsPDF) | escreve o `.pdf` no diretório atual | mocke `criarDocumentoPaisagem` e troque `doc.save` por um spy |
| `XLSX.writeFile(...)` | escreve o `.xlsx` no diretório atual | mocke o módulo `xlsx` com `{ ...real, writeFile: spy }` |

A primeira custou **4 PDFs commitáveis na raiz** antes de alguém notar, em 01/08. O spy não é só limpeza: é ele que permite afirmar **o nome do arquivo** e, no caso do XLS, **quais abas o workbook levou** — asserção que pegou o caso de a aba "Cargos" sair vazia onde deveria não existir.

⚠️ **Vale para qualquer teste novo que exporte.** Rode `git status` depois de escrever um: arquivo gerado aparecendo como não rastreado é o sintoma.

**10. Provider ausente derruba a ÁRVORE, não o componente — e o sintoma engana** (05/08). Um `Tooltip` do Radix sem `TooltipProvider` lança e a página inteira renderiza **vazia**; o erro que aparece é *"Unable to find element with the text X"*, apontando para o texto que você procurava, não para a causa. Perdi duas hipóteses erradas antes de olhar o DOM.

⚠️ **Quando um `findByText` falhar, dê uma olhada no `<body>` ANTES de teorizar sobre o seletor.** `<body><div /></body>` significa que nada renderizou — o problema não é a query. E o teste expõe uma fragilidade real: o app funcionava por causa de um provider na raiz do `App.tsx`, e depender de ancestral distante é a mesma família do `useDroppable` fora do `DndContext`. A correção é o provider **local**.

**11. `role="button"` não prova que o controle está ativo** (05/08). O dnd-kit mantém `role="button"` em draggable desabilitado; asserir o role daria um teste **verde afirmando o contrário do real**. Quem diz a verdade é `aria-disabled`. É a armadilha 8 com outra roupa — e o mesmo remédio: afirme o atributo que a biblioteca realmente muda, não o que parece razoável.

**12. 🔴 O CABEÇALHO do teste envelhece — e ele tem mais autoridade que o código** (10/09). `useFuncoesAssociadas.test.tsx` abria com um bloco afirmando que as FKs de `funcao_id` eram `CASCADE`/`SET NULL` e que *"a única barreira é este hook, no cliente — não há rede no banco"*. **Era verdade em 25/07, quando foi escrito, e virou falso UM DIA DEPOIS** (`20260726190000_*_on_delete_restrict.sql` trocou as três por `RESTRICT`). Os casos continuaram passando o tempo todo: eles exercitavam o hook, não a FK.

O preço veio em 10/09: o bloco foi lido de boa-fé numa varredura e virou um **item de backlog afirmando que truncar a consulta "libera exclusão de função em uso"** — falso, e classificado como bug de correção quando era de performance. Só não foi executado assim porque alguém foi **medir as FKs** antes.

⚠️ **Por que nada pega isso:** `npm test` não confere comentário, e `docs:conferir` não lê `src/`. Um cabeçalho de teste é documentação **sem verificação nenhuma**, no lugar onde se tem mais confiança nela. **Ao mudar uma FK, constraint ou trigger, procure o cabeçalho do teste que fala dela no mesmo passe** — é o mesmo hábito que o `CLAUDE.md` manda ter com os blocos `⚠️`.

⚠️ **Texto curto é âncora ruim.** `getByText("1")` casou em vários pontos da tela. Prefira `aria-label` — ele é único, é legível e documenta a intenção: `"DOCENTE II — PCD, 1 a distribuir"`.

### 🔵 Não é armadilha de teste, mas o teste não a pega sozinho: `<ScrollArea>` com `max-h` (2026-12-17)

No Radix o `className` do `<ScrollArea>` vai para a raiz (`overflow-hidden`), e quem rola é o viewport interno, com `h-full`. Sob um **teto** (`max-h-*`) a raiz não tem altura definida: o viewport cresce com o conteúdo e o excesso é **cortado, sem barra**. Foi assim que a lista de pendências do diálogo Exportar e o popover de achados do Studio esconderam itens. Altura **fixa** (`h-[60vh]`) funciona; teto variável pede `<div className="max-h-… overflow-y-auto">`.

⚠️ O jsdom não calcula layout, então nenhum teste de tela vê o corte. Por isso `src/components/ui/scroll-area.test.ts` lê a fonte e recusa qualquer `<ScrollArea … max-h-…>` em `src/`.

## O que está coberto (2026-07-27)

**2.041 testes em 104 arquivos** (medido em 2026-09-23, com as Fases 1 e 2 do módulo Financeiro —
7 arquivos novos de lógica pura em `src/lib/financeiro-*.ts` (71 casos, nenhum existia na origem
`gera_cnab_pix`: inferência de chave PIX, conversão de planilha, e o layout CNAB 240 conferido
posição a posição) e `guards.test.tsx` foi de 235 para **271** ao ganhar o papel `financeiro`
(controle negativo em toda página que não é dele) e a rota `/financeiro` (25→26 páginas). Antes
eram 1.930 em 97 (2026-09-19, com o **EDITAL PADRÃO COMPLETO** — `edital-modelo.test.ts` fechou com **120 casos**, e os dois últimos são os portões do tema: `ANCORAS_PENDENTES` vazia e os 19 capítulos do catálogo com texto. Eram **1.910** ao fim das rodadas 15 e 16, e **1.898** com DUAS sessões no mesmo dia: as **rodadas 13 e 14 do edital padrão** puseram 16 casos em `edital-modelo.test.ts`, que passou a ter 88, e o **autosserviço de e-mail do cadastro** trouxe os outros 16, em dois arquivos novos — `ReivindicarAcessoCard.ui.test.tsx` e `src/lib/auth-erros.test.ts`. Eram **1.866** ao fim de dois temas do mesmo dia: a **rodada 12 do edital padrão** e o **Painel de Dados na visão de prova finalizada** — este trouxe 4 casos a `GerenciarProva.ui.test.tsx`, dois deles controles: o coordenador que NÃO vê o botão, e a prova aberta que continua com ele. Eram **1.862** ao fim da rodada 12; eram 1.854 em 2026-09-18, ao fim de DUAS rodadas paralelas — o **destino do colaborador sem gestão** e os **marcadores de dado variável do edital** — mais as rodadas 1 a 11) — sete arquivos novos: `src/lib/papeis.test.ts` (10 casos, a tabela-verdade do predicado de destino), `src/components/AlterarSenhaCard.ui.test.tsx` (4), `src/pages/PerfilColaborador.ui.test.tsx` (3, o beco sem saída), `src/hooks/useAvisarAoSair.test.tsx` (4, o aviso do navegador ao fechar a aba), `src/hooks/useModeloPadrao.test.tsx` (11, a tradução das guardas EM001-EM005), `src/lib/edital-modelo.test.ts` (**72**, a coerência do texto do modelo e a sincronia com a migration — ⚠️ esta linha dizia **18**, que era a contagem de uma rodada inicial e não acompanhou as seguintes: cada capítulo transcrito acrescenta o seu bloco) e os **+52** de `guards.test.tsx`, que passou de 183 para 235 ao ganhar dois papéis na matriz. Mais `src/lib/edital-campos.test.ts` (17) e casos novos em `edital-linter` (+7) e `edital-cronograma` (+7). Antes eram 1.664 em 88 (2026-09-17, fatia 11 da v3 de Editais).

⚠️ **`useAvisarAoSair.test.tsx` é o caso mais honesto de cobertura PARCIAL da suíte, e vale ler antes de confiar nele.** O hook chama `preventDefault()` **e** atribui `returnValue` — a segunda linha existe para Chrome e Safari antigos. **No jsdom as duas são o mesmo bit**, então remover a do `returnValue` deixa a suíte verde. Está dito no cabeçalho do próprio teste, em vez de uma asserção que finge cobrir.

⭐ **O controle positivo são as TRÊS ordens publicadas, e elas diferem de verdade** — o 002 tem 5 critérios (com títulos), o 003 e o 004 têm 4, e a 2ª e 3ª posições mudam em cada um. 🔴 Um dos casos afirma justamente que **as três diferem**: sem ele, "as três saem do mesmo código" poderia estar comparando a mesma lista três vezes. Falsificado 3 vezes: numerar as duas listas juntas derruba 4; tirar a normalização de acento derruba 2; cobrar critério final também na lista de PCD derruba 1.

Eram **1.647 em 87** no tema anterior do mesmo dia, a **fatia 10 — conteúdo programático** — arquivo novo `src/lib/edital-conteudo.test.ts` (15 casos).

🎯 **O controle desta bateria é um defeito PUBLICADO, não inventado:** o Anexo I do Edital 003 escreve `LESGISLAÇÃO DO SUS` enquanto o corpo cobra `Legislação do SUS` — e o erro aparece duas vezes no anexo porque o bloco foi copiado de um cargo para o outro. Os casos afirmam que o linter o pega **nas duas direções**, e que o par (disciplina sem ementa + ementa sem disciplina) é a assinatura do defeito.

🔴 **E o controle negativo importa tanto quanto:** `Legislação` × `LEGISLACAO` **não** pode acusar. É a divergência mais comum entre corpo e anexo de um PDF, e acusá-la encheria o painel de falso positivo — enquanto o `LESGISLAÇÃO` continua sendo pego, porque a letra a mais sobrevive a qualquer normalização. Falsificado 3 vezes: tirar a normalização de acento derruba 2; deixar a ementa de um cargo cobrir o outro derruba 2; acusar numa direção só derruba 2.

Eram **1.632 em 86** no tema anterior do mesmo dia, a **fatia 9 — inscrição, taxas e isenção** — arquivo novo `src/lib/edital-inscricao.test.ts` (22 casos).

⭐ O controle positivo são os capítulos [6] e [7] dos **três** editais, que no caso da isenção são idênticos palavra por palavra, e no caso da taxa dão os 6 valores que decidiram o recorte do modelo. Falsificado 3 vezes: sugerir um valor para nível não medido derruba 1; comparar e-mail sensível a caixa derruba 1; tratar taxa **zero** como ausente derruba 1 — e essa última é a que guarda que concurso sem taxa é decisão legítima, não campo em branco.

⚠️ **A metade que a suíte NÃO alcança é `docs/bateria-edital-inscricao.sql`** (24 casos). 🔴 Dois provam AUSÊNCIAS deliberadas: o **CASO 2** (o banco aceita dois cargos de mesmo nível com taxas diferentes — a correlação é sugestão, não regra) e o **CASO 5e** (e-mail malformado entra cru). E o **CASO 1b** guarda que `numeric` devolve os centavos exatos, que é a razão de não ser `float`.

Eram **1.610 em 85** no tema anterior do mesmo dia, a **fatia 8 — investidura e posse** — arquivo novo `src/lib/edital-investidura.test.ts` (19 casos).

🎯 **O controle positivo desta bateria é um PAR, e provar metade não prova nada:** (1) num edital com Enfermeiro, o documento do COREN é legítimo e não acusa; (2) num edital só de Agente Comunitário de Saúde, o **mesmo** documento acusa. O risco declarado no roadmap era "testar só o caso feliz" — que é literalmente o que aconteceu no Edital 004/2026.

🔴 **UM TESTE MEU PASSOU VERDE SEM GUARDAR NADA, e só a falsificação o pegou.** O caso *"CRM não casa dentro de CRMV"* dizia guardar a **fronteira de palavra** da sigla — e não guardava: a ordenação por tamanho (siglas maiores primeiro) já resolvia CRMV/CRM sozinha, então trocar a regex por `includes` mantinha os 18 casos verdes. Entrou um caso que exercita de verdade: **"MICROEMPREENDEDOR" contém "CRO"**, e sem a fronteira um checklist que peça declaração de MEI seria acusado de exigir registro no conselho de odontologia.

⚠️ **E o mesmo defeito de substring apareceu noutro teste meu, na mesma sessão:** a asserção *"o padrão não inclui ASO"* falhava porque "ASO" casa dentro de **"caso declare"**. Duas ocorrências do mesmo engano em arquivos diferentes, no mesmo dia — vale como padrão a vigiar, não como acidente: **`toContain` em texto é quase sempre a asserção errada; a fronteira de palavra é a certa.**

⚠️ **A metade que a suíte NÃO alcança é `docs/bateria-edital-investidura.sql`** (20 casos), e aqui ela alcança o que mais importa: o trigger `IN001`. 🔴 O **CASO 3e prova uma AUSÊNCIA deliberada** — o mesmo texto com a coluna vazia é ACEITO pelo banco, porque barrar texto livre recusaria documento legítimo; quem varre o texto é o linter. E o **CASO 8b** prova que o trigger vale **para o admin também**.

🔴 **Dois casos da bateria não exercitavam o que diziam**, os dois pelo §8 (regra nova ofusca a antiga): o CASO 6 era barrado pelo TRIGGER e não pela CHECK que ele nomeava, e o CASO 10 caía em `edital_cargos_cargo_id_fkey` em vez da FK deste módulo. Corrigidos — o segundo é o mesmo defeito que a bateria de capítulos já teve.

Eram **1.591 em 84** no tema anterior do mesmo dia, a **fatia 7 — territorialidade e lotação** — arquivo novo `src/lib/edital-territorialidade.test.ts` (24 casos).

⭐ O controle positivo é o **Edital 004 inteiro**: o Quadro II (ACS, 80 vagas em 39 UBSF) e o Quadro III (ACE, 143 numa linha só). Os dois convivem no mesmo documento, e é isso que prova que a territorialização é parâmetro do **cargo**, não do edital.

🔴 **8 dos 24 casos guardam uma AUSÊNCIA DE PERDA SILENCIOSA**, que é o formato de defeito que este repo mais teme. Quem cola 843 linhas do Anexo I não confere de cabeça: toda linha recusada sai **nomeada** na tela, não contada. Falsificado: silenciar as recusadas derruba 1; guardar a numeração do PDF em vez de descartá-la derruba 4.

🔴 **UM CASO MUDOU DUAS VEZES EM DOIS DIAS, e as duas por motivo legítimo** — é armadilha 8 acontecendo à vista, e vale mais que qualquer explicação dela. O caso de `ArtigosDoCapitulo.ui.test.tsx` afirmava que `titulos` era fonte de quadro PENDENTE; a fatia 6 a tornou pronta e ele caiu; foi reapontado para `vagas_por_area` **com a anotação de que cairia de novo na fatia 7** — e caiu. Hoje guarda o que sobreviveu das duas versões: a linha do artigo diz de **onde** a tabela vem. ⚠️ Consertar um caso assim sem perguntar *por que* ele caiu é como se perde a cobertura de uma regra inteira.

⚠️ **A metade que a suíte NÃO alcança é `docs/bateria-edital-territorialidade.sql`** (21 casos). 🔴 Dois deles provam AUSÊNCIAS deliberadas: o **CASO 2c** (código de inscrição repetido é aceito — quem acusa é o linter, porque um índice barraria a digitação no meio do caminho) e o **CASO 6b** (a mesma rua em duas unidades entra, porque áreas limítrofes são previstas pelo edital). E o **CASO 9** carrega as 843 linhas reais, para que o volume do Anexo I seja exercitado e não estimado.

Eram **1.567 em 83** no tema anterior do mesmo dia, a **fatia 6 — a prova de títulos** — arquivo novo `src/lib/edital-titulos.test.ts` (15 casos).

⭐ O controle positivo são os **Quadros III e IV do Edital 002**, o único dos três com esta etapa: os dois somam exatamente os 12 pontos publicados, e saem do mesmo código sem caso especial por cargo. Falsificado 3 vezes: somar pelo mínimo em vez do máximo derruba **1** — e só 1, porque nos 6 títulos reais mínimo e máximo são iguais e nenhum outro caso distingue os dois; tirar o meio-dia do cálculo da data derruba **3** (é o bug de fuso em que `new Date('2026-06-08')` volta um dia); tornar o teto inatingível um erro em vez de aviso derruba **1**.

🔴 **Um caso de OUTRO arquivo caiu, e caiu certo.** `ArtigosDoCapitulo.ui.test.tsx` usava `titulos` como exemplo de fonte de quadro PENDENTE. A fatia 6 a tornou pronta e o caso quebrou — **o contrato mudou, o teste não estava errado** (armadilha 8). Foi reapontado para `vagas_por_area`, a última fonte pendente, com a anotação de que cairá de novo quando a fatia 7 entrar. ⚠️ Consertar um caso assim sem perguntar *por que* ele caiu é como se perde a cobertura de uma regra inteira.

🔴 **E 5 casos entraram em `edital-cotas.test.ts` por um achado da etapa 0 da fatia 7** — o melhor exemplo de armadilha 8 por AUSÊNCIA deste arquivo. A regra de cotas estava errada para cargo de 3 vagas, e **nenhum dos 31 testes cobria o caso, porque nenhum dos 22 valores medidos tinha 3 vagas**. Dado que não existe não vira teste, e teste que não existe não acusa. O Quadro II do Edital 004 trouxe 39 valores novos e o caso apareceu. Falsificado: desfazer o corte derruba 4 dos 5.

⚠️ **A metade que a suíte NÃO alcança é `docs/bateria-edital-titulos.sql`** (22 casos): as 8 CHECKs, as duas FKs RESTRICT, a PK por edital e a RLS. 🔴 O **CASO 9 prova uma AUSÊNCIA** — a soma acima do teto é aceita pelo banco, porque quem confere é o linter. Sem ele, alguém acrescentaria um trigger e ninguém notaria que a digitação título-a-título deixou de ser possível.

Eram **1.547 em 82** no tema anterior, a refatoração **o ARTIGO vira registro próprio** no módulo Editais — dois arquivos novos: `src/lib/edital-texto.test.ts` (9 casos) e `src/components/ArtigosDoCapitulo.ui.test.tsx` (15).

🔴 **A bateria de UI existe pela mesma razão que a do lock, e é a distinção que este arquivo mais repete:** `edital-itens.test.ts` prova que `numerarItens` numera certo; nada ali prova que a TELA mostra esse número, que ele é read-only, ou que "subir" do primeiro artigo está desabilitado. Falsificada três vezes, cada uma derrubando exatamente o que guarda: trocar o número calculado pela `ordem` crua derruba 6 casos, `primeiro={false}` derruba 1, e ignorar `travado` num botão derruba 1.

🔴 **DUAS ASSERÇÕES MINHAS CAÍRAM CONTRA O DADO REAL, e as duas são armadilha 8 ao contrário** — teste verde que não guardava nada, e regra que acusaria o mundo inteiro:

- *"A âncora resolve mesmo com os registros fora de ordem"* usava três artigos com a âncora **no meio**. Invertida, ela caía no mesmo `7.2`: o caso passava com ou **sem** a ordenação. Quatro artigos, com a âncora fora do centro, e a falsificação passou a derrubá-lo.
- A regra `nivel-fora-de-sequencia` do linter acusaria a **alínea direto sob o item** — que é a forma NORMAL, com **64 a 74 ocorrências por edital** (o item 6.1 do Edital 002 tem `A) B) C)` logo abaixo). Teria enchido o painel de aviso falso em todo edital, que é o começo de ninguém mais olhar o painel. Virou `subitem-sem-item`, que acusa só o caso de saída quebrada (`7.0.1`).

⭐ **O controle positivo é o capítulo 6 do Edital 002 publicado** (Da Isenção da Taxa), escolhido porque exercita os três tipos de linha de uma vez: 17 itens, alíneas em letra sob o 6.1 e o 6.6, e um parágrafo **sem número** entre o 6.6 e o 6.7. Se a prosa consumisse número, as 32 referências cruzadas daquele edital passariam todas a apontar para o artigo errado.

⚠️ **A metade que a suíte NÃO alcança é `docs/bateria-edital-itens.sql`** (29 casos): as 7 CHECKs, o índice único **parcial** da âncora, a RLS, a FK RESTRICT e a RPC de reordenação com `EI001`/`EI002`. Nela, o CASO 12 (não-admin reordena) na primeira versão passava o array **na ordem em que os artigos já estavam** — no-op mesmo com a permissão aberta, ou seja, guardava nada. Passou a pedir a inversão, e a falsificação confirmou que o mesmo pedido feito por admin move o artigo.

⚠️ **Uma regra SAIU dos testes porque virou barreira de banco:** `ancora-duplicada`. Enquanto era laço no linter, valia só para quem passasse pela tela; hoje é `edital_itens_ancora_key`, e quem a verifica é a bateria SQL. Testá-la aqui seria afirmar o comportamento de um código que não existe mais.

Eram **1.501 em 80** no tema anterior do mesmo dia (os 5 últimos entraram no ajuste que ligou o percentual declarado ao cálculo do Quadro I — ver o contrato do módulo.

⚠️ Esse mesmo ajuste foi pego por `dialogos-acessibilidade.test.ts`: o `SheetContent` da prévia nasceu sem `SheetDescription`. É a "invariante estática" descrita mais abaixo funcionando — ela vale para os 31 diálogos de uma vez, e nenhum teste de página teria alcançado um componente recém-criado.

Eram **1.496** ao fim da **fatia 5 da v3 do módulo Editais — a matriz da prova** — arquivo novo `edital-prova.test.ts` (13 casos; 🔵 removido em 2026-12-18 com a matriz por cargo — os casos de `minimoParaAprovacao` mudaram para `edital-provas.test.ts`).

⭐ O controle positivo são as **três composições reais**, e elas saem do mesmo código sem caso especial: 50 = 10+15+25 (002, com Pedagógicos), 70 = 10+10+50 (003, com Legislação do SUS) e 50 = 10+10+30 (004, com Matemática). Três núcleos comuns diferentes, nenhum `if` por carreira.

⚠️ Um caso registra uma FRONTEIRA que nenhum edital real exercita: 50% de total ímpar. Os três dão conta exata (25 e 35), então a linha que decide entre 22 e 23 num total de 45 está escrita mas não testada pelo mundo.

Eram **1.483 em 79** ao fim da fatia 4 do mesmo dia — ações afirmativas** — arquivo novo `src/lib/edital-acoes-afirmativas.test.ts` (13 casos).

🔴 **Ele nasceu de um TERCEIRO defeito achado no material publicado.** O item 10.10 do Edital 003/2026 chama **16/09/2026** de "data de realização da prova" e deriva dali o corte da lactante em 16 de março; o cronograma do mesmo edital marca a prova em **20/09/2026** (16/09 é a data do comprovante de local de prova). Com a prova em 20/09, o corte correto é **20 de março** — uma candidata cujo bebê nasceu em 18/03 seria recusada por engano.

Por isso a data de corte **não é campo**: é derivada da etapa `prova_objetiva` do cronograma. Os casos guardam a derivação e reproduzem o valor errado a partir da data errada, para deixar claro de onde veio.

Eram **1.470 em 78** ao fim da fatia 3 do mesmo dia — o cronograma** — arquivo novo `src/lib/edital-cronograma.test.ts` (18 casos).

⭐ **O controle positivo é o cronograma REAL do Edital 003/2026**, as 16 etapas como publicadas, e ele tem de passar SEM UM ÚNICO AVISO.

🔴 **Ele pegou DOIS defeitos meus na primeira execução**, e nenhum teste inventado teria pego: (1) a exceção de fim de semana olhava a etapa chamada "prova", e o gabarito é divulgado no MESMO domingo; (2) a precedência comparava sempre "fim de A × início de B", acusando que a isenção (08/07) vem depois do início das inscrições (29/06) — quando a regra é até o FIM delas (27/07). Comparar a ponta errada **inventa erro em edital válido**, que é o jeito mais rápido de ensinar alguém a ignorar o painel.

⚠️ Também guarda a armadilha de fuso: `new Date("2026-09-20").getDay()` é UTC e devolveria sábado no Brasil. A conta é feita sobre os números do calendário.

Eram **1.452 em 77** ao fim da fatia 2 do mesmo dia — o Quadro I** — arquivo novo `src/lib/edital-cotas.test.ts` (26 casos).

⭐ **O controle positivo são os 22 valores REAIS dos Editais 002 e 003** — 11 cargos, com AC/PCD/CN como publicados. A regra de cotas não foi estimada: foi inferida desses números, e cada grupo deles descarta uma hipótese (teto, piso, meio-para-o-par, base no AC em vez do total).

🔴 **A falsificação pegou um defeito MEU, e não do código.** `ceil` e `floor` derrubam 10 casos cada, mas trocar minha implementação elaborada por `Math.round` cru **não derrubou nenhum**. Medido em seguida: zero divergências entre as duas em 200.000 totais. A implementação foi simplificada — manter complexidade sustentada por um perigo que não se demonstra é carregar um comentário que envelhece como verdade.

Eram **1.426 em 76** ao fim da fatia 1 do mesmo dia — a espinha do documento** — três arquivos novos, todos de LÓGICA PURA: `src/lib/edital-numeracao.test.ts` (20 casos), `src/lib/edital-itens.test.ts` (15) e `src/lib/edital-linter.test.ts` (18).

🔴 **`edital-itens.test.ts` nasceu de uma pergunta do usuário que mudou o desenho**: "os artigos são tratados isoladamente ou estão todos na mesma caixa?" A medição respondeu — nos três editais há **95 referências cruzadas e NENHUMA aponta para capítulo**; todas apontam para item. O mecanismo que eu tinha entregue referenciava justamente o que ninguém referencia.

⭐ **O controle positivo deles são os TRÊS EDITAIS REAIS da FEVRE**, medidos no material de referência: 002 tem 16 capítulos, 003 tem 15, 004 tem 16 — e o capítulo de PCD cai em **7, 7 e 8**, conforme a territorialidade entre ou não. Três numerações diferentes saindo do mesmo catálogo; é o que prova que o modelo descreve a realidade.

🔴 **Falsificado, e o resultado ensina por que três fixtures valem mais que uma:** injetar o defeito de "numeração fixa" (contar o capítulo excluído) derrubou **exatamente 7 casos** — os três editais, a renumeração e as três resoluções de referência — e deixou 13 de pé. ⚠️ **O Edital 004 sobreviveu ao defeito**, porque com a territorialidade ligada contar-excluídos dá o mesmo número. Um fixture só teria aprovado o código quebrado.

⚠️ **Nada disso alcança o banco**: FK RESTRICT, UNIQUE por (edital, capítulo), CHECKs de domínio e RLS são `docs/bateria-edital-capitulos.sql`, com controle positivo. E `guards.test.tsx` foi de 24 para **25 páginas** com a rota `/editais/:editalId`.

Eram **1.366 em 73** no tema anterior do mesmo dia, **o lock de edição passa a ser por unidade, a funcionar, e com identidade vinda de `auth.uid()`** — arquivo novo `src/pages/GerenciarColaboradoresProva.ui.test.tsx` (3 casos), a **primeira cobertura dessa página**. 🔴 Ele existe porque o defeito estava na **LIGAÇÃO**, num ponto que nenhum dos 14 casos de `useProvaUnidadeLock.test.tsx` podia alcançar: eles exercitam o hook com os parâmetros que o próprio teste passa, e o erro era **qual id a página entrega** — um `prova_unidades.id` indo para uma coluna com FK para `provas`. Falsificado devolvendo o defeito (passar `provaId` derruba exatamente 1 caso, o da ligação). ⚠️ O total **caiu 1** na segunda metade do tema: os casos "sem userId" e "sem userName" do `it.each` de `useProvaUnidadeLock.test.tsx` **sumiram porque os parâmetros sumiram** da assinatura, e entrou 1 no lugar, afirmando que nenhum payload carrega identidade. Não foram consertados — o contrato é que mudou (armadilha 8). ⚠️ **A maior parte deste tema a suíte NÃO alcança** — FK, UNIQUE, timeout de 10 min, CASCADE, grants e **toda a autorização por `auth.uid()`** são `docs/bateria-lock-edicao-unidade.sql`, 22 casos com controle positivo. O mock aceita qualquer string como uuid, então a suíte teria ficado verde por mais 8 meses. Eram **1.364 em 72** no tema anterior, de 2026-09-15 **ordenação pelas quatro colunas do painel de dados + o teto de 1000** — arquivo novo `src/pages/PainelDadosColaboradores.ui.test.tsx` (7 casos), a **primeira cobertura dessa página**. Ela guarda a ORDEM EXATA das linhas em cada coluna, porque ordenação é o caso clássico de "parece funcionar": a lista muda e o olho aceita. O fixture foi desenhado para as quatro ordens serem **distintas entre si** — se duas colunas dessem a mesma sequência, o teste passaria sem provar qual ordenava. Os 2 casos finais cobrem o **teto de 1000**: que a busca em fatias traz a linha que só existe na SEGUNDA fatia, e que falha de consulta vira mensagem visível em vez de "nenhum colaborador encontrado" — este último **pegou um defeito meu na hora**, um `e instanceof Error` que descartava a mensagem do PostgREST porque `buscarEmFatias` lança o objeto cru. Falsificado quatro vezes, cada uma derrubando exatamente o caso que a guarda: trocar `localeCompare` por `<` derruba o caso do acento (`ÁLVARO` é U+00C1 e iria para depois de `Z`), e remover o desempate pelo nome derruba o caso do empate. ⚠️ A busca dos botões é escopada ao cabeçalho: solta, `/Unidade/i` casa com "Unidades de Prova" no menu do `Layout` — foi como a bateria falhou na primeira execução. Eram **1.355 em 71** no tema anterior do mesmo dia, **correção de nome e nascimento de 107 colaboradores em produção** — arquivo novo `src/lib/data-planilha.test.ts` (10 casos). 🔴 **Ele existe porque a função foi EXTRAÍDA para poder ser testada:** `converterDataExcel` morava dentro de `CadastroLote.tsx` e era inalcançável pela suíte, exatamente como a linha sobre `candidatos-import` avisa mais abaixo. O que ela guarda é um bug real e medido em produção: a base do serial do Excel era **20/12/1899** em vez de 30/12, e isso gravou **89 datas de nascimento exatamente 10 dias antes da verdade**. Falsificado: devolver a base antiga derruba 4 casos, um deles comparando a conversão com a de `candidatos-import.ts`, que sempre esteve certa. ⚠️ **A suíte não alcança a correção do DADO** — essa é um script de produção, fora do repo por carregar PII. Eram **1.345 em 70** no tema anterior do mesmo dia, **o nome do colaborador virou `text`** — nenhum arquivo novo: **saiu** o caso do `it.each` que afirmava "`colab_nome_completo` aceita 40 e recusa um a mais" e **entraram 2** no lugar (nome de 41 e de 200 passa; vazio continua recusado). ⚠️ **O caso que caiu não foi consertado** — a regra que ele guardava deixou de ser a desejada, e é a pergunta da armadilha 8. 🔴 **A parte que importa desse tema a suíte NÃO alcança**: tipo de coluna, CHECK, NOT NULL, trigger de caixa alta e a coluna computada da busca são `docs/bateria-nome-colaborador-text.sql`, 6 casos com controle positivo, falsificada devolvendo o `varchar(40)` em transação — os 2 controles negativos seguiram passando e só o positivo reprovou, que é exatamente por que ele existe. Eram **1.344 em 70** em 2026-09-12, ao fim do tema **pickers de colaborador fora do teto de 1000** — nenhum arquivo novo, e o total caiu de novo: saíram os 6 casos do `useColaboradores()` removido e o 1 da `colaboradoresAlocadosQuery`, entraram 6 do `useBuscarColaboradoresParaAlocacao`. ⚠️ **O que a suíte NÃO alcança aqui é o essencial** — o JOIN, o `LIMIT` e a RLS da RPC: isso é `docs/bateria-buscar-colaboradores-alocacao.sql`, 15 casos. Eram **1.345 em 70** no tema anterior do mesmo dia, **acesso de coordenador pela conta do cadastro** — nenhum arquivo novo, e o total **CAIU**: `CoordenadoresProvaDialog.ui.test.tsx` foi de 23 para 16 casos porque o e-mail, a senha gerada e os dois formatos de erro da Edge Function deixaram de existir, enquanto `useCoordenadoresProva.test.tsx` ganhou 5 (os dois impedimentos e a RPC). ⚠️ **Os casos que caíram não foram "consertados"** — o comportamento que eles afirmavam deixou de ser o desejado; ver a armadilha 8. Eram **1.347 em 70** ao fim do tema **export em fatias** — arquivo novo `src/lib/buscar-em-fatias.test.ts`, lógica pura, falsificado com a regressão realista ("simplificar" o laço de volta para uma consulta só derruba 3 casos). Eram **1.340 em 69** ao fim do tema **`funcoes_em_uso`** — o arquivo `useFuncoesAssociadas.test.tsx` foi reescrito e ENCOLHEU (8 casos → 6), porque os três `it.each` por tabela viraram um caso só: a união passou a ser feita no banco. ⚠️ Foi nesse arquivo que se achou um cabeçalho de teste que afirmava o oposto da realidade desde 26/07 — ver a armadilha 8. Eram **1.342 em 69** ao fim da troca da **rota de entrada do módulo Aplicação de Provas** para `/provas` — os 3 casos novos são o cruzamento entre `modulos.ts` e a matriz de guards, que nada obrigava a concordar. Eram **1.339 em 69** ao fim do tema **totalizadores de `/provas` atrás da lanterna** — arquivo novo `ProvaCard.ui.test.tsx`, que guarda outra AUSÊNCIA: a listagem não consulta nem tabela nem RPC ao montar. Eram **1.333 em 68** no tema anterior do mesmo dia, **busca sob demanda em `/colaboradores`** — dois arquivos novos: `ColaboradoresList.ui.test.tsx`, que guarda uma AUSÊNCIA (a tela não consulta ao montar), e `src/lib/texto.test.ts`, que compara o mapa de acentos do cliente com o `translate()` da migration — falsificado nos dois sentidos, porque divergir os mapas quebra a busca em silêncio e nada mais pegaria — o arquivo novo é `src/components/ColaboradoresList.ui.test.tsx`, e o que ele guarda é uma AUSÊNCIA: a tela não consulta `colaboradores` ao montar. Eram **1.307 em 66** em 2026-08-06, ao fim do tema **nº de inscrição até 12 caracteres** — nenhum arquivo novo: um teste do limite antigo virou o do novo, e entraram 2 controles positivos em `candidatos-import.test.ts`. Eram **1.305 em 66** em 2026-08-05, ao fim do tema **alocação por arrasto** — o quadro de planejamento, os três blocos por cargo, o marcador "fora do automático" e a lista de todos os candidatos; o arquivo novo é `src/lib/alocacao-dnd.test.ts`, as transições puras do rascunho. Eram **1.260 em 65** em 2026-08-04, ao fim do módulo **Alocação de Candidatos** — que trouxe 4 arquivos novos: a tradução de erro do módulo, a tela do quadro, a coluna de vagas de `/unidades-prova` e os testes puros dela; eram 1.188 em 61 arquivos em 03/08, ao fim do tema "a unidade não declara mais andares" — que **removeu** ~11 casos de teto e acrescentou os controles positivos do oposto; eram 1.194 em 03/08, ao fim dos temas "capacidade no seletor de unidades" e "criação de salas em faixa de andares"; eram 1.149 em 60 arquivos no fim de 02/08, ao fim dos temas "fonte única do nº de inscritos", "CPF pela regra oficial" e das duas baterias de página que fecharam o dia; eram 974 em 51 arquivos em 30/07, e 965 em 29/07).

🔵 **Os dois temas de 02/08 renderam mais casos REESCRITOS do que novos**, e é o padrão a esperar quando uma regra muda: 11 casos caíram ao unificar o nº de inscritos (afirmavam a herança de `n_candidatos` e o payload com o campo) e 2 ao trocar a rotulagem do CPF inválido (afirmavam `"tamanho"` para um valor cuja causa é um caractere intruso). **Nenhum deles estava errado no veredito** — estavam certos sobre o código de ontem. Ver a armadilha 8 e a regra em destaque acima.

⚠️ **Os 9 testes novos de 30/07 quase todos AFIRMAM O CONTRÁRIO do que a suíte afirmava na véspera** — a decisão inverteu a regra (o campo impossível deixou de virar `NULL` e passou a entrar cru). **Um deles guardava um defeito**: "duas linhas com CPF impossível não viram duas" descrevia o `deduplicar()` fundindo dois inscritos distintos num só. É o caso exemplar da armadilha 8 abaixo.

✅ **Os três arquivos que estavam marcados como "nunca executados" rodaram.** `useCandidatos.test.tsx` (24), `Candidatos.ui.test.tsx` (23) e `CandidatosImportar.ui.test.tsx` (18) — os primeiros testes de comportamento de página do projeto.

⚠️ **Dois deles estavam vermelhos, e os dois eram erro do teste, não do código.** Vale como aviso porque são modos de falha fáceis de repetir:

1. **Contar caractere de escape na mão.** O teste do filtro esperava UM espaço onde há DOIS: em `"SOUZA, A (50%)"`, o `%` e o `)` viram **cada um** um espaço. Prefira montar a string esperada por composição (uma constante com o trecho normalizado) a digitá-la inteira.
2. **Regex de substring em texto que se repete na tela.** `/7416 inscrito\(s\)/` casa tanto com o cabeçalho da lista quanto com o card `"7416 inscrito(s) importado(s)"`, e o teste morre por ambiguidade. Quando dois elementos legitimamente exibem o mesmo número, use **busca exata**.

A lição geral: **teste que nunca rodou não é cobertura, é intenção** — e ao rodá-lo pela primeira vez, desconfie do teste antes do código.

⚠️ **O que esta suíte NÃO cobre, e é preciso saber:** ela mocka o Supabase, então **não exercita RLS, constraints, triggers nem transação**. Todo o trabalho de banco de 2026-07-26 (RESTRICTs, triggers, RPCs transacionais e o recorte de RLS) e o de 2026-07-27/28 (`candidatos`, `cargos`, `cargo_apelidos`, a troca da chave natural e o trigger de reapontamento) foi verificado **à mão contra o banco local**, com `ROLLBACK` e controle positivo. Quem mexer nessas regras refaz a verificação manualmente — as consultas estão em [`invariantes.md`](./invariantes.md), em [`../../../docs/bateria-cargos.sql`](../../../docs/bateria-cargos.sql) e no [`backlog.md`](../../backlog.md).

### ⭐ Verificar pelo POSTGREST, não só por SQL

Quando a regra depende de o **app** acertar (upsert com `on_conflict`, tradução de erro), SQL direto no psql **não prova nada**: ele passaria mesmo com o app quebrado. O caso real é o índice único da importação — é o PostgREST que precisa *inferir* o índice a partir do `on_conflict`, e o jeito de provar que inferiu é o **controle positivo**: reimportar com um campo mudado e ver que **atualizou**. Sem ele, "não duplicou" pode ser só o insert falhando em silêncio.

Foi assim que as chaves de 27/07 e 28/07 foram verificadas, e é assim que se repete.

⭐ **O mesmo vale para JOIN embutido (`select` com relação).** A suíte prova que o hook *manda* a string; só o PostgREST diz se ela é válida, se a relação devolve **objeto ou array**, e se o join é à esquerda. Medido em 29/07 na listagem de candidatos: o embed padrão devolve 3 linhas (a de FK nula com `"cargos": null`), e `cargos!inner` devolve **2** — o inscrito sem cargo desaparece **e o `Content-Range` cai junto**, então o contador concorda com o erro. É defeito que nenhum teste sobre mock pode ver.

⚠️ Um achado que só apareceu por aí: o **SQLSTATE customizado de um trigger chega em `error.code`, nunca dentro de `error.message`**. Um tradutor de erro que case por `includes('<codigo>')` na mensagem é guarda que não pode disparar.

### ⭐ Duas práticas que 2026-07-27 consolidou

**1. Falsificar antes de aceitar.** Teste que passa de primeira sobre um mock pode estar afirmando o mock. A cada asserção central, sabote o código e confira que cai *exatamente* o teste esperado — e nada além. No tema Cargos isso rodou nove vezes; a que mais valeu foi trocar `ignoreDuplicates` de `true` para `false`, porque o defeito que ela guarda (criar um cargo renomeando outro) é invisível na tela.

> ⭐ **A falsificação também diz QUAL teste tem dentes, e a resposta surpreende.** Na etapa 6 (29/07), o teste marcado ⭐ era *"a lista mostra o cargo canônico, não o texto sujo"*, com asserção negativa incluída. Sabotando a coluna para `c.cargos?.nome ?? c.cargo ?? "—"` — o *fallback esquecido*, que é o erro realista — ele **passou**: o fixture tinha cargo canônico, então o fallback nunca disparava. Quem pegou foi o teste auxiliar, o do inscrito **sem** `cargo_id`. **Asserção negativa só tem dentes se o fixture puder chegar ao ramo errado**; o caso de borda é que guardava a regra, e sem a sabotagem eu teria confiado no teste errado.

**2. `npm test` sozinho NÃO é o gate.** `CODIGOS_POSTGREST.RLS` não existe — a constante só tem `DUPLICADO` e `CHAVE_ESTRANGEIRA`, e os ~10 arquivos que precisam do 42501 usam o literal. O vitest passou **verde** com a chave inexistente (`undefined` em runtime não quebra o mock); quem pegou foi o `tsc`. Fechar tema exige os três comandos, sempre.

### ⚠️ Endurecer uma regra transforma o teste que a guardava

Quando uma regra passa de *aviso* para *impedimento*, o teste que a protegia não "quebra": ele **muda de objeto**. Aconteceu com o mais importante do módulo Candidatos — era *"ALERTA EM VERMELHO quando o cargo está sem parear"* (aviso ignorável, única barreira contra a perda de 396 inscritos) e virou *"sem o cargo pareado NÃO DÁ para avançar"*.

Duas coisas a fazer nesse momento, e as duas são fáceis de esquecer:
- **manter a exigência de que a tela EXPLIQUE** — barrar sem orientar só troca um problema por outro;
- **procurar o código morto que o endurecimento criou.** Ali, dois trechos ficaram inalcançáveis (um alerta dentro de uma prévia que só aparece depois da condição, e um ramo de "nenhum cargo lido" que virou impossível). **Guarda que não pode disparar é armadilha, não segurança.**

✅ **`lib/candidatos-import.test.ts` (40) é a exceção que vale imitar.** A lógica difícil da importação de candidatos — pareamento de colunas, conversão de data/hora, a distinção erro-vs-aviso, a deduplicação — foi posta num módulo **puro** (`src/lib/candidatos-import.ts`), fora do componente. Por isso tem teste de verdade, sem mock nenhum. Compare com `CadastroLote.tsx`, onde a mesma classe de lógica vive dentro de um componente de 1.100 linhas e **não tem como ser exercitada**. Ao escrever importador novo, separe primeiro a parte pura.

| Área | Arquivos |
|---|---|
| Registro de módulos | `lib/modulos.test.ts` — inclui invariantes que rodam sobre `MODULOS` inteiro |
| **Importação de candidatos** | `lib/candidatos-import.test.ts` (40) — **puro, sem mock**: pareamento por índice, conversores, erro-vs-aviso e deduplicação. Os casos de dado sujo são medidos no arquivo real de 7.416 inscritos |
| Acessibilidade | `components/dialogos-acessibilidade.test.ts` — invariante **estática**: lê o fonte e exige `DialogDescription` em cada um dos 31 `DialogContent` (contando as variantes AlertDialog/Sheet) |
| Schemas Zod (9) | `*Dialog.test.ts`, `pages/Auth.test.ts`, `lib/acesso-sistema.test.ts` (🔵 era `pages/GerenciarUsuarios.test.ts` até 2026-09-24, quando o schema saiu da página junto com a senha) |
| Auth | `useAuth.test.tsx` — hierarquia, `colaborador` paralelo, `rolesLoaded`, `signOut` |
| Hooks de dados | `useEditais`, `useColaboradores`, `useColaboradoresProva`, `useCoordenadoresProva`, `useValoresFuncaoProva`, `useMetaColaboradoresUnidade`, `useProvaUnidadeLock`, `useOcorrencias`, `useCoordenadorUnidades`, `useProvas`, `useProvaUnidades`, `useSalasDistribuidas` (+ `useSalasDistribuidasCapacidade` e `useFiscaisSala`), `useFuncoesColaboradores`, `useFuncoesAssociadas`, `useUsers`, `useUnidadesProva`, `useSalasProva` (+ `useCapacidadeTemplateUnidades`), `useUnidadeCapacidade`, `useBancos` — **a camada está fechada** |
| UI | `EditalDialog.ui.test.tsx`, `ProvaDialog.ui.test.tsx`, **`PasswordConfirmDialog.ui.test.tsx`** (16 — a barreira das ações destrutivas), **`CoordenadoresProvaDialog.ui.test.tsx`** (16 — a concessão de acesso de coordenador; eram 23 até 2026-09-12, quando o diálogo parou de criar conta), **`ValoresFuncaoProvaDialog`** + **`MetaColaboradoresDialog`** (20 + 13 — o caminho do dinheiro), **`CorrigirEmailAcessoDialog`** (16 — a âncora de identidade), **`UnidadeProvaDialog`** · **`FuncaoColaboradorDialog`** · **`SalaProvaDialog`** · **`SalaExtraDialog`** (42 no total) |
| **Guards de página** | `pages/guards.test.tsx` — a matriz **27 páginas × 8 papéis** (27 desde 2026-12-17, com `/cargos/conselhos`) (⚠️ esta linha dizia "151 testes, 21 páginas × 5 papéis" havia várias rodadas — não acompanhou o crescimento da matriz), mais a janela do `rolesLoaded` e o `isLoggingOut` |
| **Hooks de candidatos** | `hooks/useCandidatos.test.tsx` (28) — paginação com `count` do servidor, `onConflict` da chave natural, o **join do cargo canônico** (e que ele é à esquerda), o **recorte por cargo no servidor** com controle positivo, blocos de 1.000, parada no meio e tradução de erro |
| **Hooks de cargos** | `hooks/useCargos.test.tsx` — a **assimetria dos dois upserts** (`ignoreDuplicates` em `cargos`, `merge` em `cargo_apelidos`), o `isLoading` distinguível de lista vazia, e o nome repetido que vira associação em vez de erro |
| **Páginas de candidatos** | `pages/Candidatos.ui.test.tsx` (34) e `pages/CandidatosImportar.ui.test.tsx` (38) — os **primeiros testes de comportamento de página** do projeto (até aqui, das páginas só o guard era testado). O do assistente monta um `.xlsx` real e guarda o alerta que impede a perda silenciosa de inscritos; o da listagem guarda o **cargo canônico** (com o par negativo: o texto sujo NÃO aparece mais) e a **regressão do "limpar edital"**, que anunciava o total filtrado numa ação que apaga o edital inteiro |

| 🔵 **Salas distribuídas** | `pages/GerenciarSalasDistribuidas.ui.test.tsx` (13) + `lib/salas.test.ts` (8), de **2026-08-03** — **três assuntos** na tela: (a) prova ou unidade finalizada deixa tudo somente leitura, com o motivo escrito; (b) o refetch de foco de janela não apaga mais edição não salva; (c) os campos numéricos aceitam ficar vazios enquanto se digita. ⚠️ **Nenhum caso da tela prova barreira**: quem recusa é o trigger `PF001`, verificado na §4 de `docs/bateria-salas-renumeracao.sql`. O refetch se dispara pelo `focusManager` do react-query — `dispatchEvent("focus")` não basta no jsdom |
| 🔵 **Salas do cadastro (`/salas-prova`)** | `lib/salas.test.ts` (+16, a numeração em faixa de andares) · `SalaProvaDialog.test.ts` e `.ui.test.tsx` reescritos (21 casos na UI), de **2026-08-03**. Guardam o lote `De`/`Até` (quantidade **por andar**), a recusa do estouro de 99 salas **antes de escrever**, a prévia dos números, e — o mais importante — que as recusas **falam**: os `min`/`max` nativos saíram, então a mensagem em português passou a aparecer onde antes só havia o balão do navegador. ⚠️ **Dois casos foram INVERTIDOS** (armadilha 8): "no térreo (andar 0) a numeração é 1, 2, 3…" afirmava um payload que a CHECK `chk_sala_andar_min` **sempre** recusou, e "não avisa ao estourar" descrevia a colisão que chegava como erro de corrida. A parte de banco é `docs/bateria-salas-cadastro.sql`. 🔵 **Reescritos de novo horas depois**, quando `unid_andares` foi dropada: ~11 casos de teto saíram e entraram os pares invertidos (andar 9 e faixa 40–50 **passam**; a explicação do teto **sumiu** da tela; `createFormSchema.length === 0`). Duas reescritas na mesma sessão, nenhuma delas errada sobre o código do seu momento |
| 🔵 **Capacidade no seletor de unidades** | `lib/unidades.test.ts` (6) + o último bloco de `pages/GerenciarProva.ui.test.tsx` (5), de **2026-08-03** — o rótulo `SIGLA - Nome (capacidade: N)`. O que se guarda é a **fonte** (`sala_prova`, o cadastro — e não o snapshot da prova, que é vazio para unidade não vinculada) e os **três estados** do número: contando, sem sala cadastrada, e a soma. O fixture dá à unidade disponível 350 no cadastro e **nada** no snapshot, para que ler a fonte errada apareça como falha |
| 🔵 **Nº de inscritos nas telas** | `pages/Editais.ui.test.tsx` (5) e `pages/GerenciarProva.ui.test.tsx` (17 no total, dos quais **4 guardam que a página NÃO abre modal sozinha** e 5 são do seletor de unidades, não da contagem), de **2026-08-02** — a ligação entre as telas e a contagem real de inscritos. Guardam que **nenhum estado vira "0"** (carregando, sem lista, prova sem edital), que a contagem casa com o **edital certo** quando há mais de um, e que o painel de alocação **só existe para admin**. A aritmética não está aqui: é `lib/alocacao.test.ts`, função pura |

**A camada de hooks fechou em 2026-07-26** — os 20 hooks de dados têm teste (`use-mobile` e `use-toast` são utilitários do shadcn, fora da conta). **Os 12 diálogos estão cobertos.**

### ⭐ O que a bateria de `GerenciarProva` ensinou sobre FIXTURE

Quatro coisas que valem para qualquer teste de página nova, e que só apareceram ao escrever:

1. 🔴 **Fixture com números que coincidem não prova nada.** A primeira versão deixou a capacidade das salas em zero — então "Total de Inscritos" e "Não Alocados" davam **ambos 7231**, e a asserção não distinguia um do outro. Quem denunciou foi o `getByText` ambíguo da RTL, não o resultado. **Escolha números que só batem se a ligação estiver certa** (aqui: 7231 inscritos, 5000 lugares, 2231 faltando), e ponha no fixture um **segundo edital com outra contagem**, para que pegar a chave errada apareça como falha em vez de acerto por sorte.
2. 🔵 **`GerenciarProva` abria um dialog sozinho** quando a prova não tinha valor de função — sem um `valores_funcao_prova` no fixture, o modal cobria a tela e toda asserção falhava por um motivo que não era o medido. **O efeito foi abolido em 02/08** e a armadilha morreu com ele; fica registrada porque *qualquer* página que abra modal por `useEffect` a recria, e porque a bateria de `GerenciarProva` ainda a exercita ao contrário (reintroduzir a abertura automática derruba 4 casos, um deles nem é do assunto).
3. 🔴 **"O modal não apareceu" exige ESPERAR o modal — e o `queryBy…` logo após a âncora não espera** (02/08). Os casos da abertura automática nasceram com `expect(screen.queryByRole("dialog")).not.toBeInTheDocument()` logo depois de achar o cabeçalho da página, e passavam por **vácuo**: o cabeçalho aparece quando `provas` assenta, **antes** de `valores_funcao_prova` assentar, então a asserção media um instante em que a página nem tinha o dado que abre o modal. Falsifiquei removendo a guarda `isAdmin` do efeito: os testes **continuaram verdes** (armadilha 8 em estado puro). A forma que bate é `await expect(screen.findByRole("dialog")).rejects.toThrow()` — uma espera que tem de **estourar** —, e o par positivo no mesmo fixture é o que prova que a espera é longa o bastante (hoje é o caso do **clique no botão**, que abre o mesmo modal em ~200 ms; ele também é o que impede "não aparece" de significar "o dialog virou código morto").
   > ⚠️ **Isto NÃO contradiz a armadilha 6** ("timeout nunca é resposta"), e a diferença é a fronteira das duas: lá o timeout media *presença* — "esperei e o spinner não sumiu, logo a página espera de propósito" —, e presença tem asserção positiva disponível, então usar timeout era preguiça. Aqui o objeto é **ausência permanente**, que não tem forma positiva: só se prova não-aparecer esperando. O que a armadilha 6 exige e vale nos dois casos é o **par positivo com o mesmo fixture** — sem ele, "não apareceu" segue significando "nada renderizou".

4. 🔴 **Clicar ANTES de a visão assentar clica num nó que já saiu do DOM — e não acontece nada** (19/09). O caso "o clique leva ao painel" nasceu com `await userEvent.click(await screen.findByRole("button", …))` como primeira linha: o botão é encontrado, a página termina uma carga assíncrona e **re-renderiza**, o nó achado é substituído, e o clique cai no elemento destacado. **Sem erro nenhum** — a navegação simplesmente não ocorre, e o teste falha por um motivo que não é o medido. O conserto é uma âncora de assentamento antes do clique (aqui, `await screen.findByText("Configuração da Prova Finalizada")`). ⚠️ O sintoma engana: parece "o `onClick` não está ligado", e foi assim que li o primeiro relatório.

**A âncora dos dois arquivos é TEXTO, não classe** — `findByRole("heading")` + `closest("div.rounded-lg")` do primitivo `Card`, e o rótulo do contador para achar o número ao lado. ⚠️ Ancorar em classe de layout da página não funciona: o `CardHeader` também é `div.flex`, então um `closest("div.flex")` devolve o cabeçalho e as asserções vão procurar, fora do card, um texto que está no `CardContent`.

### Edge Functions (Deno)

As **Edge Functions** (que rodam em Deno e interagem direto com o banco/Auth) estão fora do escopo do Vitest e ganharam uma infraestrutura própria em 2026-07-28 usando o test runner nativo do Deno (`deno test`). Elas são tratadas como **testes de integração reais** contra o Supabase local (exigindo que a stack do banco esteja online via `npx supabase start`).

O coração dessa infraestrutura é o `supabase/functions/_shared/test-utils.ts`, que forja JWTs localmente (usando a constante `JWT_SECRET` e a biblioteca `jose`). Isso resolve o maior obstáculo desse tipo de teste: permite invocar funções assumindo qualquer papel (como `superadmin` ou `admin`) sem precisar trafegar senhas ou fazer requisições lentas de login no Auth.

| Função | Cobertura |
|---|---|
| `conceder-papel-sistema` | `index.test.ts` (9 passos; 🔵 substituiu o de `create-admin` em 2026-09-24). Recusas `401`/`403`, coordenador e sem-e-mail recusados **com contagem igual antes e depois**, e o controle do defeito que derrubou a `create-admin`: no colaborador **vinculado**, a pessoa **ainda entra com a senha dela** depois da concessão, e nenhum e-mail sai. ⚠️ O passo "sem conta → convite" **envia e-mail**: só roda com `EF_TESTE_ENVIA_EMAIL=1`, para domínio `.invalid`. |
| `resetar-senha-colaborador` | `index.test.ts` (7 passos, 🔵 2026-11-25). Não envia e-mail em ramo nenhum — roda sem combinado. Recusas `401`/`403`/`404`/`409` (sem conta, própria conta) **sem escrever na trilha**; o superadmin do teste **não tem linha `admin`** (controle da hierarquia); a senha nova entra, a antiga não, a trilha registra quem fez; e a **sessão aberta antes do reset morre** (comportamento do GoTrue, fixado aqui para avisar se mudar). Falsificado trocando `superadmin` por `admin` no `has_role`: cai o caso 403. Mais `_shared/senha-provisoria.test.ts` (5 casos). |

*(Baterias manuais prévias, como a `docs/bateria-create-admin-autorizacao.md`, tornaram-se obsoletas com esta infraestrutura e são mantidas apenas para registro histórico.)*

#### Como rodar — e as duas pré-condições que ninguém tinha escrito

### 🔵 Desde 2026-08-02: `npm run test:ef`

Com a stack de pé, é só isso:

```bash
npm run test:ef                      # todos os testes de EF
npm run test:ef -- supabase/functions/conceder-papel-sistema/index.test.ts   # um arquivo
```

🔴 **E um caso em que a suíte NÃO avisou nada, que vale mais que qualquer número:** ao consertar a autorização de `finalizar_prova`/`reabrir_prova` (12/09), previa-se que "os testes que exercitam essas RPCs vão cair". **Nenhum caiu** — ninguém afirmava o corpo da chamada, e o `tsc` também não impede reintroduzir o parâmetro (medido). A testemunha que faltava virou bateria: `docs/bateria-finalizacao-autorizacao.sql`. **Teste que não existe não avisa, e a ausência dele não dá sinal nenhum.**

🔵 **Terceiro arquivo desde 2026-09-12: `_shared/rate-limit.test.ts`** (13 casos) — a chave de origem (IPv6 colapsado no `/64`, o primeiro elemento do `X-Forwarded-For`) e o **contrato de falha**: erro da RPC tem de BLOQUEAR. ⚠️ Ele usa um **cliente dublê**, e isso é deliberado: as quatro Edge Functions que consomem o helper **não** são exercitadas, porque três delas enviam e-mail de verdade — o banco local é cópia de produção, com endereços reais. O que o teto faz no banco é a bateria `docs/bateria-rate-limit.sql`.

🔵 **Desde 2026-09-28: `_shared/cooldown-link.test.ts`** (8 casos) — o cooldown de 2 min por conta, puro, agora compartilhado por `recuperar-senha` e `reivindicar-acesso`. O caso que importa é o do **convite recém-enviado** (só `confirmation_sent_at`/`invited_at`, `recovery_sent_at` NULL): falsificado olhando só o recovery, caem 3 dos 8. No mesmo tema, `enviar-link-acesso.test.ts` ganhou 5 casos de `contextoParaContaExistente` (o texto do e-mail para conta existente; o corte de 1 s, falsificado com corte 0). Pela mesma razão do arquivo acima, as EFs em si **não** são exercitadas.

🔵 **Desde 2026-09-28 (mais tarde): `_shared/ilike.test.ts`** (6 casos) — `padraoLiteral`, o escape do valor digitado antes do `.ilike()`. O caso que importa é a **ordem** (a barra primeiro): falsificado escapando a barra por último, caem 4 dos 6. ⚠️ Ele prova a string, não o caminho: que o escape sobrevive a supabase-js → URL → PostgREST → ILIKE foi provado **à parte**, contra o PostgREST local, com o controle positivo da caixa (roadmap `ilike-curinga-email`, Etapa 3).

O script (`scripts/test-ef.sh`) lê as três variáveis do próprio `supabase status`, então elas não vivem copiadas em lugar nenhum. **Executado em 02/08: 8 passos, todos verdes, sem resíduo no banco** — o teste tinha 4 dias sem nunca ter rodado.

**A decisão de instalar o Deno**, com o que foi medido, está em [`../../analises/concluidos/backlog-itens-concluidos.md`](../../analises/concluidos/backlog-itens-concluidos.md).

⚠️ **`deno` NÃO é dependência do projeto** e não entra no `package.json` — é um binário à parte (2.9.4, em `~/.deno/bin`). O script o localiza e, se faltar, **falha com a instrução de instalação** em vez de sumir em silêncio.

⚠️ **`npm test` continua sem alcançar esta camada.** Instalar o Deno resolveu *"não dá para rodar"*; **não** resolveu *"nada avisa"*. 🔵 O CI existe desde 2026-11-04, mas **deixa esta camada de fora de propósito** (pede Deno e alguns casos enviam e-mail real), então rodar `test:ef` continua dependendo de alguém lembrar — a diferença é que agora existe um comando descoberto, e não três `export` enterrados nesta doc.

> O comando cru, se precisar dele fora do script:
> ```bash
> export SUPABASE_URL="http://127.0.0.1:54321"
> export SUPABASE_ANON_KEY="<ANON_KEY>"
> export SUPABASE_SERVICE_ROLE_KEY="<SERVICE_ROLE_KEY>"
> deno test --allow-net --allow-env supabase/functions/conceder-papel-sistema/index.test.ts
> ```

🔴 **As três variáveis são obrigatórias, e desde 2026-07-31 a ausência LANÇA.** Antes, `callFunction` omitia o header `Authorization` quando `SUPABASE_ANON_KEY` faltava — e o caso *"A1 — Anon Key crua (401)"* passava a exercitar **"requisição sem header nenhum"**, que também dá 401. O teste seguia verde afirmando outro cenário, e o que ele existe para guardar — que **`verify_jwt` não é autorização**, porque a anon key *é* um JWT válido e público, a falha que já apareceu em `send-email` e `create-admin` — deixava de ser coberto. `getAdminClient` já lançava; `callFunction` passou a fazer igual.

Para testar de propósito a ausência de header, passe `""` como token — é explícito, e não se confunde com env var faltando.

### 🔴 Antes de escrever teste para OUTRA Edge Function

São **10 EFs e 2 têm teste de integração**: `conceder-papel-sistema` (que herdou o lugar da `create-admin` em 2026-09-24) e, 🔵 desde 2026-11-25, `resetar-senha-colaborador`. ⚠️ Esta linha dizia "9 EFs e apenas 1". Expandir esbarra numa condição deste ambiente que não vale a pena descobrir do jeito errado:

⚠️ **`public-create-colaborador`, `reivindicar-acesso`, `recuperar-senha` e `send-email` ENVIAM E-MAIL DE VERDADE daqui**, e o banco local é cópia de produção — 771 endereços reais. Um teste que dispare qualquer uma delas contra a linha errada manda e-mail com SPF/DKIM da FEVRE para a caixa de uma pessoa real. Ver [`integracoes-externas.md`](./integracoes-externas.md).

⚠️ **Esta linha dizia que a `create-admin` era a única que rodava sem combinado prévio, por não enviar e-mail.** A sucessora **envia** no ramo "colaborador sem conta" (é o convite). O teste dela resolve isso cortando o passo: ele só roda com `EF_TESTE_ENVIA_EMAIL=1` e usa um cadastro de teste com e-mail `@….invalid` (RFC 2606, não entrega a ninguém). Os outros 8 passos não enviam nada e rodam sempre.

⚠️ **Estes testes são de INTEGRAÇÃO e criam/apagam usuários e cadastros reais no Auth/banco local.** O de `conceder-papel-sistema` faz o teardown num `finally` e foi verificado sem deixar resíduo; se o processo morrer no meio, sobra conta `test_runner_*` num banco que é cópia de prod.

⚠️ **A função nova só existe para o runtime local depois de recriá-lo.** O container `supabase_edge_runtime_*` fixa a lista de funções ao nascer: com uma EF nova (ou renomeada), ele responde 404, e se estiver parado, **503 em todas** — que parece erro do teste e não é. `npx supabase functions serve` (em segundo plano, via `sg docker`) relê o diretório. Aconteceu em 2026-09-24.
**Das páginas, o que está coberto é o guard, não o comportamento.** A bateria afirma quem entra e para onde o recusado é mandado; ela não exercita formulário, listagem nem ação de página nenhuma. As **4 páginas fora da matriz** são as que não têm guard a testar, todas públicas por natureza: `/auth`, `/cadastro-publico`, `/redefinir-senha` e `NotFound`.

O inventário completo, com ordem de prioridade e o que **não** se testa aqui, está no [`backlog.md`](../../backlog.md) → "Completar a suíte de testes (Vitest)".

## O princípio

Os testes miram **comportamento e contrato**, não cobertura de linhas — para sobreviverem a refatoração. E acabam servindo de documentação executável: ao contrário de um `.md`, este texto **quebra quando deixa de ser verdade**.

**Invariante estática é um tipo válido de teste aqui.** Quando a regra vale para *todos* os arquivos de uma categoria e renderizar cada um custaria mais que o problema, ler o fonte e afirmar a regra cobre tudo de uma vez — é o que faz o `dialogos-acessibilidade.test.ts` com os 31 diálogos. Dois cuidados ao escrever uma dessas: inclua uma asserção de que **a varredura achou arquivos** (senão o teste passa por vacuidade quando o caminho quebra), e **prove que ela falha** removendo a propriedade de propósito uma vez, antes de confiar nela.

Onde um teste afirma comportamento **errado** de propósito, ele leva `⚠️ DEFEITO` no nome e um comentário explicando por quê. O teste vira então um alarme invertido: **ele quebra quando o bug é corrigido**, e é esse o sinal de que deve ser reescrito para o comportamento certo.

O ciclo já se fechou uma vez, e vale como modelo: dois testes de `useProvaUnidadeLock` (então `useProvaLock`) afirmavam que `isLoading` ficava preso em `true`, porque ficava; ao consertar o hook em 2026-07-25 eles quebraram, como previsto, e foram reescritos como **teste de regressão** — mesma montagem, asserção invertida, e o comentário passou de "defeito conhecido" para "isto já quebrou uma vez, não deixe voltar". Preserve esse comentário: é ele que impede alguém de "simplificar" o `else` que resolve o estado.

**Há hoje UMA marca `⚠️ DEFEITO`**, e todas têm item no `backlog.md` — a regra é essa: **marca sem item vira defeito aceito por esquecimento**, então abra os dois na mesma unidade de trabalho.

| Onde | O que o teste afirma, sabendo que está errado |
|---|---|
| `useUsers` | `addCoordenadorAccess` fabrica uma alocação falsa com um colaborador arbitrário |

**O ciclo se fechou três vezes em 2026-07-26, e é a confirmação do método** — a marca serve para *ser derrubada*:

| Marca | Como caiu | No que virou |
|---|---|---|
| `useProvaUnidadeLock` (`isLoading` preso) | consertado o hook | teste de regressão com a asserção invertida |
| `/perfil` (renderiza para deslogado) | entrou o guard | duas regressões: o formulário **não escapa** no caminho para o `/auth`, e o nome vem preenchido quando a sessão resolve depois do mount |
| `CoordenadoresProvaDialog` (barreira não pega superadmin) | os dois SELECT literais viraram `has_role` | regressão que afirma **a quem se pergunta** (`has_role`), não como se filtra a tabela. ⚠️ **Esse teste saiu em 2026-09-12:** a barreira deixou de ser um SELECT no diálogo e virou recusa da RPC `conceder_coordenador`, onde não se contorna pelo PostgREST — o que a guarda agora é o **caso 3.2 da bateria**, que fabrica um superadmin SEM linha `admin` |
| `ValoresFuncaoProvaDialog` (aceita valor negativo) | CHECK no banco + recusa no cliente | regressão: recusa e **preserva o preenchimento**, e o zero segue aceito |
| `ValoresFuncaoProvaDialog` (excluir sem confirmar) | entrou `AlertDialog` | quatro regressões: abre, nomeia a função, confirma, cancela |
| `CorrigirEmailAcessoDialog` (descartava a mensagem do servidor) | extraído o helper `mensagemDeErroDaFuncao` | duas regressões, uma na consulta e outra na correção |
| `ColaboradorDialog` (CPF incompleto virava outro CPF) | validação de DV **antes** do `padStart` | recusa incompleto, DV errado, repetidos — e o legado segue editável |
| `ColaboradorDialog` (aviso `aria-hidden`) | o aviso passou para **dentro** do `DialogContent` | acessível sem `hidden: true`, e o hack de `z-[60]` sumiu |
| `useOcorrencias` (lista vazia devolvia a prova inteira) | `undefined` e `[]` deixaram de cair no mesmo ramo | zero linhas com `[]`, sem restrição com `undefined` |
| `Dashboard` (colaborador puro em tela branca) | o `RequireAcesso` substituiu o proxy `role !== null` | ele passou a ser recusado como em qualquer outra página |
| `useUsers` (revogar coordenador em dois passos) | virou a RPC transacional `revogar_coordenador` | três regressões: vai pela RPC, falha não deixa estado parcial, e outros papéis seguem no DELETE direto |

Existe também a marca mais fraca **`⚠️ ATENÇÃO`**, para quando o comportamento **não é defeito**, mas morde quem depende dele. Não abre item de backlog; existe para quem for mexer ali não achar que pode simplificar aquilo. Cinco casos: `useCoordenadorUnidades` (lista vazia indistinguível de "ainda carregando" sem olhar `isLoading`); o bloco da **janela do `rolesLoaded`** em `guards.test.tsx` — 13 páginas decidem sem esperar os papéis, o que hoje não expulsa ninguém só porque o `role` anterior sobrevive ao refetch; o `PasswordConfirmDialog`, que **só zera senha e erro pelo Cancelar/Esc**, não quando o pai fecha via prop `open` (nenhuma das 5 páginas faz isso hoje); e o `MetaColaboradoresDialog`, em que **meta de função que perdeu o valor fica órfã** — o upsert nunca apaga, então a linha continua no banco sem aparecer na tela.

> 🔵 **Uma quinta marca caiu em 2026-08-03.** Era o `useSalasProva`: *"o esquema `andar × 100 + sequência` comporta 99 salas por andar e invade o andar seguinte em silêncio ao estourar"*. **A marca era fraca demais para o defeito** — invadir o andar seguinte não é "morde quem depende", é colisão com o índice único chegando ao usuário como *"provavelmente outra pessoa criou salas ao mesmo tempo"*. Hoje `numerosDoLote` recusa antes de escrever, e o caso virou teste de regressão. Fica como aviso sobre a própria marca: `⚠️ ATENÇÃO` num comportamento que **produz erro** é classificação errada.
