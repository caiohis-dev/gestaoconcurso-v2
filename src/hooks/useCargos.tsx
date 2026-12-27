import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

/**
 * Camada de dados dos CARGOS — o catálogo canônico e a memória de apelidos.
 *
 * Doc da feature: `my_rules/estrutura/modulos/cargos/00-modulo.md` (o roadmap do tema está
 * arquivado em `my_rules/analises/concluidos/roadmap-cargos.yaml`).
 *
 * Consumidores em três módulos: a tela do próprio módulo Cargos (`/cargos`, o CRUD); em
 * Candidatos, o passo "Cargos" do assistente de importação, que resolve texto sujo em
 * `cargo_id`, e o **filtro por cargo** da listagem, que só usa `useCargos`; e o módulo
 * Editais, onde vários editores do edital (quadros, matriz, conteúdo programático,
 * investidura, territorialidade, taxas) leem o catálogo.
 *
 * ⚠️ `cargos` NÃO tem relação com `funcoes_colaboradores`. Aquela é o que o COLABORADOR faz
 * ao aplicar a prova (tem pagamento, meta, alocação); esta é a vaga a que o CANDIDATO
 * concorre. Os vocabulários colidem — aquela tabela tem uma coluna `cargo_editavel` — e as
 * entidades são opostas. Nunca unificar.
 */

export interface Cargo {
  id: string;
  nome: string;
  /** `lower(btrim(nome))`, coluna GERADA pelo banco. Nunca escrever pelo app. */
  nome_chave: string | null;
  ativo: boolean;
  /**
   * 🔵 Os dois entraram no SELECT em 2026-09-17, com a fatia 8. As colunas existiam desde
   * 16/09 e eram ÓRFÃS — nenhuma tela as escrevia e nenhum código as lia.
   *
   * 🔴 `conselho_classe_obrigatorio` distingue três estados, e a distinção é a regra:
   * `null` = não declarado · `'NENHUM'` = declarado, não exige · sigla = exige.
   * Ler o nulo como "não exige" faria o checklist de investidura degradar em silêncio.
   */
  escolaridade_minima: string | null;
  conselho_classe_obrigatorio: string | null;
  /**
   * 🔵 2026-12-18. O parágrafo que abre o bloco do cargo no capítulo de atribuições do edital.
   * `null` = não escrita (a CHECK `chk_cargo_descricao_sumaria` recusa o texto só de espaços,
   * então "vazio" tem uma forma só). O edital a COPIA na inclusão do cargo — nunca a lê daqui.
   */
  descricao_sumaria: string | null;
  /**
   * 🔵 2026-12-22 (migration `20261222225813`). Código e grupo do cargo NO CADASTRO — texto,
   * `null` = não informado. ⚠️ O código NÃO é o código de inscrição do edital
   * (`edital_cargos.codigo_inscricao`, que varia por edital) e não vai para o edital.
   */
  codigo: string | null;
  grupo: string | null;
  /**
   * A carga horária: os três juntos ou nenhum (`chk_cargo_carga_horaria_completa`). O edital
   * a COPIA na inclusão do cargo (cópia editável, trigger `edital_cargo_copia_a_carga_horaria`).
   */
  carga_horaria_valor: number | null;
  carga_horaria_medida: MedidaDaCarga | null;
  carga_horaria_periodo: PeriodoDaCarga | null;
  created_at: string | null;
  updated_at: string | null;
}

/** O domínio de `chk_cargo_carga_horaria_medida`. */
export type MedidaDaCarga = "MINUTOS" | "HORAS" | "HORAS_AULA";
/** O domínio de `chk_cargo_carga_horaria_periodo`. */
export type PeriodoDaCarga = "SEMANA" | "MES";

/** Os campos do cadastro que o diálogo de cargo grava — criar e editar mandam os mesmos. */
export interface DadosDoCargo {
  nome: string;
  escolaridade_minima: string | null;
  conselho_classe_obrigatorio: string | null;
  codigo: string | null;
  grupo: string | null;
  carga_horaria_valor: number | null;
  carga_horaria_medida: MedidaDaCarga | null;
  carga_horaria_periodo: PeriodoDaCarga | null;
}

/**
 * As colunas de `Cargo`, numa string só, para TODA leitura do catálogo.
 *
 * 🔴 Existe por causa de um defeito de 2026-12-17: `useCargosComUso` tinha a sua própria
 * lista, sem `escolaridade_minima` nem `conselho_classe_obrigatorio`, e o `as CargoComUso[]`
 * do retorno escondia a falta do tsc. O diálogo de renomear abria com os dois em branco e,
 * ao salvar, mandava `null` — **renomear um cargo apagava a declaração dele**, em silêncio.
 * As outras três leituras traziam os campos; a quarta, escrita à parte, não.
 */
const COLUNAS_CARGO =
  "id, nome, nome_chave, ativo, escolaridade_minima, conselho_classe_obrigatorio, descricao_sumaria, codigo, grupo, carga_horaria_valor, carga_horaria_medida, carga_horaria_periodo, created_at, updated_at";

/** Um texto de planilha e o cargo que ele significa. */
export interface CargoApelido {
  texto_origem: string;
  texto_chave: string | null;
  cargo_id: string;
}

/** Um cargo com o quanto ele é usado — o que a tela de gestão precisa saber para decidir. */
export interface CargoComUso extends Cargo {
  /** Inscritos apontando para este cargo. É o único vínculo que BARRA (FK RESTRICT). */
  candidatos: number;
  /**
   * Textos de planilha memorizados. ⚠️ Eles NÃO barram nada — a FK é CASCADE, então são
   * apagados junto com o cargo. Esta contagem existe para a tela AVISAR sobre essa perda,
   * não para decidir se dá para excluir. (Barraram entre 31/07 e 01/08.)
   */
  apelidos: number;
  /**
   * Editais DISTINTOS que usam o cargo, contados nas MESMAS quatro tabelas que a RPC
   * `excluir_cargo` confere (`edital_cargos`, `conteudo_programatico`,
   * `criterios_desempate`, `documentos_investidura`). Barra a EXCLUSÃO (CA013), não a
   * renomeação. ⚠️ Contar só `edital_cargos` ofereceria Excluir para um cargo que o banco
   * recusa — a tela que antecipa recusa reimplementa fielmente (CLAUDE.md §8).
   */
  editais: number;
  /** Atribuições do cargo. Não barram nada: vão junto na exclusão (CASCADE). */
  atribuicoes: number;
}

/**
 * Cargo com INSCRITO em algum edital é IMUTÁVEL — nem altera, nem exclui.
 *
 * Decisão do usuário em 2026-08-01, e a barreira de verdade é o banco (trigger `CG001` +
 * `candidatos_cargo_id_fkey` RESTRICT). Esta função existe para a tela ANTECIPAR a
 * recusa: deixar o usuário abrir o diálogo, digitar e só então levar erro é barrar sem
 * orientar.
 *
 * ⚠️ **Apelido NÃO conta**, e o nome desta função é a metade que se lê primeiro. Entre
 * 31/07 e 01/08 ela se chamava `cargoTemMencao` e somava `apelidos` — regra que travava o
 * cargo já no passo 3 do assistente, que grava o apelido antes de qualquer inscrito
 * existir.
 *
 * ⚠️ NÃO é pré-check de autorização: se ela discordar do banco, quem manda é o banco.
 */
export function cargoTemInscritos(cargo: CargoComUso): boolean {
  return cargo.candidatos > 0;
}

/**
 * Traduz o erro do Postgres para o que a pessoa pode fazer a respeito.
 *
 * Regra 4 de `invariantes.md`: barreira que devolve erro cru transfere o problema. E a
 * regra que este repo já teve de aprender duas vezes — **mensagem vinda do banco passa
 * adiante; texto próprio é fallback**, nunca substituto.
 *
 * ⚠️ `cargos_nome_chave_key` ficou FORA daqui até 2026-07-30, e o motivo era bom: quem
 * criava era só o `criarCargo`, que transforma a duplicata em sucesso — a violação nunca
 * chegava à UI. **A página de gestão mudou isso:** RENOMEAR para um nome que já existe
 * viola o mesmo índice e não tem para onde escapar. Sem este ramo, a tela mostraria
 * `duplicate key value violates unique constraint "cargos_nome_chave_key"` cru.
 *
 * O ramo é inofensivo para o `criarCargo`, que continua sem alcançá-lo.
 */
export function mensagemErroCargo(mensagem: string): string {
  const m = mensagem.toLowerCase();
  if (m.includes("inscrito(s) em algum edital")) {
    // A mensagem do trigger CG001 já traz o nome do cargo e a contagem — é exatamente o
    // que o usuário precisa. Passa adiante inteira, como manda a regra da casa.
    //
    // ⚠️ Esta substring é ACOPLADA ao texto do `RAISE EXCEPTION` da migration
    // `20260801103940`. Mexeu num, mexa no outro — senão o erro chega cru na tela.
    return mensagem;
  }
  if (m.includes("candidatos_cargo_id_fkey")) {
    return "Este cargo está em uso por candidatos e não pode ser excluído.";
  }
  // ⚠️ NÃO existe ramo para `cargo_apelidos_cargo_id_fkey`, e a ausência é deliberada:
  // desde 01/08 essa FK é CASCADE, então ela nunca recusa nada. Havia um ramo aqui entre
  // 31/07 e 01/08, quando ela era RESTRICT. Guarda que não pode disparar é armadilha.
  if (m.includes("cargos_nome_chave_key")) {
    // A unicidade é sobre a coluna GERADA `nome_chave` (lower + btrim), então "Docente II"
    // e " docente ii " colidem. Dizer só "nome duplicado" deixaria o usuário olhando dois
    // textos diferentes na tela sem entender por que o banco os considera iguais.
    return "Já existe um cargo com esse nome (a comparação ignora maiúsculas e espaços nas pontas).";
  }
  if (m.includes("chk_cargo_nome_preenchido")) return "O nome do cargo não pode ficar em branco.";
  // A tela manda `null` no lugar do vazio, então este ramo só dispara se alguém mandar
  // espaços por outro caminho — mas, se disparar, a mensagem tem de chegar legível.
  if (m.includes("chk_cargo_descricao_sumaria")) {
    return "A descrição não pode ser só espaços. Para apagá-la, esvazie o campo.";
  }
  // 🔵 2026-12-22. O diálogo não deixa chegar a estas (manda `null` no vazio e a carga
  // inteira ou nada), mas, por outro caminho, a mensagem tem de chegar legível.
  if (m.includes("cargos_codigo_sem_caixa_key")) {
    // Decisão do usuário (2026-12-22): dois cargos não têm o mesmo código. A comparação é
    // sobre `lower(btrim(codigo))` — dizer só "repetido" deixaria o usuário comparando "ab 1"
    // com "AB 1" sem entender por que o banco os acha iguais.
    return "Já existe um cargo com esse código (a comparação ignora maiúsculas e espaços nas pontas).";
  }
  if (m.includes("chk_cargo_codigo")) return "O código não pode ser só espaços. Para apagá-lo, esvazie o campo.";
  if (m.includes("chk_cargo_grupo")) return "O grupo não pode ser só espaços. Para apagá-lo, esvazie o campo.";
  if (m.includes("chk_cargo_carga_horaria_completa")) {
    return "Carga horária incompleta: informe o número, a medida (minutos, horas ou horas-aula) e o período (semana ou mês) — ou deixe os três vazios.";
  }
  if (m.includes("chk_cargo_carga_horaria_valor")) return "A carga horária tem de ser maior que zero.";
  if (m.includes("row-level security") || m.includes("permission denied")) {
    return "Sem permissão para alterar cargos. É necessário ser administrador.";
  }
  return mensagem;
}

/**
 * O catálogo inteiro, ordenado por nome.
 *
 * Lista TUDO, inclusive `ativo = false`. A coluna existe para uma futura tela de gestão
 * (etapa 7 do roadmap) e não tem consumidor hoje — filtrar aqui esconderia cargo que já
 * está em uso por candidatos, e a lista do passo de importação precisa poder exibir o
 * cargo de qualquer inscrito já gravado.
 */
export function useCargos() {
  const query = useQuery({
    queryKey: ["cargos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cargos")
        .select(COLUNAS_CARGO)
        .order("nome", { ascending: true });

      if (error) throw error;
      return (data ?? []) as Cargo[];
    },
  });

  return {
    cargos: query.data ?? [],
    // ⚠️ Quem consome PRECISA distinguir "ainda não sei" de "não há cargos". É o padrão de
    // defeito mais repetido deste repo — apareceu três vezes num único dia em 26/07. Se a
    // tela do passo 3 tratar carregando como catálogo vazio, ela mostra todo cargo como
    // não-associado e o usuário cria duplicata do que já existe.
    isLoading: query.isLoading,
    error: query.error,
  };
}

/**
 * A memória "este texto de planilha significa aquele cargo", já como mapa pronto para o
 * pré-preenchimento: `texto_chave` → `cargo_id`.
 *
 * A chave é o `texto_chave` do banco (coluna gerada, `lower(btrim(texto_origem))`), que é a
 * MESMA normalização de `cargosDaPlanilha`. Se as duas divergirem, o pré-preenchimento erra
 * o alvo em silêncio — o cargo aparece como não-associado mesmo tendo sido resolvido antes.
 */
export function useCargoApelidos() {
  const query = useQuery({
    queryKey: ["cargo_apelidos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cargo_apelidos")
        .select("texto_origem, texto_chave, cargo_id");

      if (error) throw error;

      const porTexto = new Map<string, string>();
      for (const a of (data ?? []) as CargoApelido[]) {
        // `texto_chave` é gerada e nunca é nula na prática; o fallback existe porque o
        // tipo gerado a declara nullable, e recalcular é mais honesto que um `!`.
        porTexto.set(a.texto_chave ?? a.texto_origem.trim().toLowerCase(), a.cargo_id);
      }
      return porTexto;
    },
  });

  return {
    apelidos: query.data ?? new Map<string, string>(),
    isLoading: query.isLoading,
    error: query.error,
  };
}

/**
 * Cria um cargo — ou devolve o que já existe com aquele nome.
 *
 * ⭐ POR QUE `ignoreDuplicates: true` E NÃO `false`, que é o que o roadmap propunha:
 * medido contra o banco real em 2026-07-27. Com `merge-duplicates` (ON CONFLICT DO UPDATE),
 * criar "docente ii" quando existe "DOCENTE II" **RENOMEIA o cargo existente** — a resposta
 * do PostgREST volta com `nome: "docente ii"` e o catálogo inteiro passa a exibir a grafia
 * nova. Seria um efeito colateral invisível: o usuário quis criar e acabou renomeando o
 * cargo de milhares de inscritos.
 *
 * Com `ignore-duplicates` (ON CONFLICT DO NOTHING) o nome existente é PRESERVADO, e a
 * resposta volta `[]`. Daí os dois passos abaixo: `[]` significa "já existia", e aí se
 * busca o id de quem está lá.
 *
 * Os dois passos também são o que resolve a corrida de dois admins importando ao mesmo
 * tempo (D10): quem perde recebe `[]` e passa a usar a linha de quem ganhou. Não há como
 * os dois criarem duplicata — o índice único não deixa.
 */
export function useCriarCargo() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const mutation = useMutation({
    mutationFn: async (nome: string): Promise<Cargo> => {
      const { data: userData } = await supabase.auth.getUser();
      const nomeLimpo = nome.trim();

      const { data: criados, error } = await supabase
        .from("cargos")
        .upsert(
          { nome: nomeLimpo, created_by: userData.user?.id ?? null },
          { onConflict: "nome_chave", ignoreDuplicates: true },
        )
        .select(COLUNAS_CARGO);

      if (error) throw error;

      const criado = (criados ?? [])[0] as Cargo | undefined;
      if (criado) return criado;

      // Chegou aqui: o cargo já existia. Busca o dono do nome, que é quem o usuário quis.
      const { data: existente, error: erroBusca } = await supabase
        .from("cargos")
        .select(COLUNAS_CARGO)
        .eq("nome_chave", nomeLimpo.toLowerCase())
        .maybeSingle();

      if (erroBusca) throw erroBusca;
      if (!existente) {
        // Não deveria acontecer: o upsert não inseriu, logo havia conflito. Se acontecer,
        // dizer isso é melhor do que devolver undefined e quebrar a tela mais adiante.
        throw new Error(`O cargo "${nomeLimpo}" não pôde ser criado nem localizado.`);
      }
      return existente as Cargo;
    },
    onSuccess: () => {
      // Sem isto o Select do passo 3 não mostra o cargo recém-criado, e o usuário tenta
      // criá-lo de novo.
      queryClient.invalidateQueries({ queryKey: ["cargos"] });
    },
    onError: (error: { message: string }) => {
      toast({
        title: "Erro ao criar cargo",
        description: mensagemErroCargo(error.message),
        variant: "destructive",
      });
    },
  });

  return {
    criarCargo: mutation.mutateAsync,
    isCriando: mutation.isPending,
  };
}

/**
 * Cadastra um cargo pela TELA DE GESTÃO — e recusa nome repetido.
 *
 * ⭐ Não é `useCriarCargo`, e a diferença é de propósito. Aquele faz `upsert` com
 * `ignoreDuplicates` e devolve o cargo existente quando o nome já está lá (D10): é o certo
 * na importação, onde "criar DOCENTE II" com DOCENTE II já cadastrado significa "use esse".
 * Na tela de gestão, o mesmo gesto é engano do usuário, e era tratado como sucesso: a tela
 * dizia "Cargo criado" e a escolaridade e o conselho do formulário SOBRESCREVIAM os do
 * cargo existente (defeito de 2026-12-17).
 *
 * Aqui é um `INSERT` simples: quem recusa a duplicata é o índice único
 * `cargos_nome_chave_key` (sobre a coluna gerada `nome_chave`), e `mensagemErroCargo` já
 * o traduz. Sem pré-checagem no cliente — "leio e então decido" seria uma corrida, e o
 * banco nomeia o obstáculo melhor.
 *
 * ⭐ E é UMA gravação, com os três campos juntos. A criação em dois passos (criar pelo
 * nome, depois gravar escolaridade e conselho) deixava, se o 2º falhasse, um cargo criado
 * sem a declaração que o usuário tinha preenchido.
 */
export function useCadastrarCargo() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const mutation = useMutation({
    mutationFn: async (dados: DadosDoCargo): Promise<Cargo> => {
      const { data: userData } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("cargos")
        .insert({
          nome: dados.nome.trim(),
          escolaridade_minima: dados.escolaridade_minima,
          conselho_classe_obrigatorio: dados.conselho_classe_obrigatorio,
          codigo: dados.codigo,
          grupo: dados.grupo,
          carga_horaria_valor: dados.carga_horaria_valor,
          carga_horaria_medida: dados.carga_horaria_medida,
          carga_horaria_periodo: dados.carga_horaria_periodo,
          created_by: userData.user?.id ?? null,
        })
        .select(COLUNAS_CARGO)
        .single();
      if (error) throw error;
      return data as Cargo;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cargos"] });
    },
    onError: (error: { message: string }) => {
      toast({
        title: "Erro ao criar cargo",
        description: mensagemErroCargo(error.message),
        variant: "destructive",
      });
    },
  });

  return { cadastrarCargo: mutation.mutateAsync, isCadastrando: mutation.isPending };
}

/**
 * O catálogo com o USO de cada cargo — quantos inscritos e quantos apelidos.
 *
 * Existe separado de `useCargos()` porque só a tela de gestão precisa das contagens: o
 * passo 3 do assistente carrega o catálogo a cada importação e não tem uso para elas.
 *
 * ⭐ UMA requisição, não uma por cargo. O embed de agregação do PostgREST
 * (`candidatos(count)`) resolve no servidor — foi medido em 2026-07-30 antes de o código
 * existir, justamente porque o fallback seria uma RPC e mudaria o escopo. O índice
 * `idx_candidatos_cargo` é o que torna a contagem barata.
 *
 * ⚠️ Cargo sem uso volta `[{ count: 0 }]`, NÃO array vazio — também medido. Um
 * `?.[0]?.count ?? 0` cobre os dois casos e não depende dessa observação continuar valendo.
 *
 * ⭐ A queryKey é `["cargos", "com-uso"]` e isso NÃO exige invalidação própria: o
 * `invalidateQueries({ queryKey: ["cargos"] })` das mutations casa por PREFIXO e alcança
 * esta também. Não acrescente uma segunda invalidação achando que falta — ela seria
 * redundante, e redundância aqui é a forma de alguém depois "limpar" a errada.
 */
export function useCargosComUso() {
  const query = useQuery({
    queryKey: ["cargos", "com-uso"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cargos")
        .select(
          `${COLUNAS_CARGO}, candidatos(count), cargo_apelidos(count), cargo_atribuicoes(count), edital_cargos(edital_id), conteudo_programatico(edital_id), criterios_desempate(edital_id), documentos_investidura(edital_id)`,
        )
        .order("nome", { ascending: true });

      if (error) throw error;

      type Ids = { edital_id: string }[] | null;
      type LinhaComContagem = Cargo & {
        candidatos: { count: number }[] | null;
        cargo_apelidos: { count: number }[] | null;
        cargo_atribuicoes: { count: number }[] | null;
        edital_cargos: Ids;
        conteudo_programatico: Ids;
        criterios_desempate: Ids;
        documentos_investidura: Ids;
      };
      const editaisDistintos = (c: LinhaComContagem) =>
        new Set(
          [c.edital_cargos, c.conteudo_programatico, c.criterios_desempate, c.documentos_investidura]
            .flatMap((l) => l ?? [])
            .map((x) => x.edital_id),
        ).size;

      // ⚠️ O tipo de retorno vai ANOTADO no map, e não como `as CargoComUso[]` no fim: com o
      // cast, um campo esquecido aqui compilava — foi assim que escolaridade e conselho
      // sumiram da tela de gestão. Anotado, o tsc recusa o objeto incompleto.
      return ((data ?? []) as LinhaComContagem[]).map((c): CargoComUso => ({
        id: c.id,
        nome: c.nome,
        nome_chave: c.nome_chave,
        ativo: c.ativo,
        escolaridade_minima: c.escolaridade_minima,
        conselho_classe_obrigatorio: c.conselho_classe_obrigatorio,
        descricao_sumaria: c.descricao_sumaria,
        codigo: c.codigo,
        grupo: c.grupo,
        carga_horaria_valor: c.carga_horaria_valor,
        carga_horaria_medida: c.carga_horaria_medida,
        carga_horaria_periodo: c.carga_horaria_periodo,
        created_at: c.created_at,
        updated_at: c.updated_at,
        candidatos: c.candidatos?.[0]?.count ?? 0,
        apelidos: c.cargo_apelidos?.[0]?.count ?? 0,
        editais: editaisDistintos(c),
        atribuicoes: c.cargo_atribuicoes?.[0]?.count ?? 0,
      }));
    },
  });

  return {
    cargos: query.data ?? [],
    // Mesma advertência de `useCargos`: carregando NÃO é catálogo vazio.
    isLoading: query.isLoading,
    error: query.error,
  };
}

/**
 * Atualiza um cargo: nome e, quando informados, escolaridade e conselho.
 *
 * ⭐ É a operação mais valiosa da tela, e só é segura por causa da etapa 5: com
 * `cargo_id` na chave natural, o nome virou ATRIBUTO. Renomear é um `UPDATE` numa linha e
 * não duplica ninguém — antes da etapa 5, a mesma correção criava 481 registros.
 *
 * ⚠️ NÃO escrever `nome_chave`: é coluna GENERATED, o banco a recalcula sozinha no
 * rename. Preenchê-la à mão é erro de escrita em coluna gerada.
 */
export function useAtualizarCargo() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const mutation = useMutation({
    mutationFn: async ({
      id, nome, ...opcionais
    }: { id: string; nome: string } & Partial<Omit<DadosDoCargo, "nome">>): Promise<void> => {
      // 🔵 Os campos além do nome são OPCIONAIS na assinatura de propósito (escolaridade e
      // conselho desde 2026-09-17; código, grupo e carga desde 2026-12-22).
      const campos: Record<string, unknown> = { nome: nome.trim() };
      // ⚠️ `undefined` é "não mexer" e `null` é "apagar" — os dois precisam ser
      // distinguíveis, senão editar o nome de um cargo apagaria o conselho dele.
      for (const [coluna, valor] of Object.entries(opcionais)) {
        if (valor !== undefined) campos[coluna] = valor;
      }
      const { error } = await supabase.from("cargos").update(campos).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cargos"] });
      // 🔴 A SEGUNDA invalidação é o ponto. Desde a etapa 6 a listagem e a ficha de
      // candidatos exibem `cargos.nome` por join embutido — sem invalidar `candidatos`, o
      // usuário renomeia, volta para a lista e continua vendo o nome ANTIGO, concluindo
      // que o rename não funcionou. Mesmo motivo pelo qual `useEditais` invalida `provas`.
      queryClient.invalidateQueries({ queryKey: ["candidatos"] });
      // 🔵 Sem toast de SUCESSO aqui desde 2026-12-17. Este hook dizia "Cargo renomeado",
      // e a tela o chamava também no 2º passo da CRIAÇÃO — quem acabava de criar lia que
      // tinha renomeado. (A criação virou `useCadastrarCargo`, uma gravação só.) Quem sabe
      // o que aconteceu é quem chama — `Cargos.tsx` dá a mensagem.
    },
    onError: (error: { message: string }) => {
      toast({
        // Neutro: o diálogo grava nome, escolaridade e conselho, não só renomeia.
        title: "Erro ao salvar cargo",
        description: mensagemErroCargo(error.message),
        variant: "destructive",
      });
    },
  });

  return { atualizarCargo: mutation.mutateAsync, isAtualizando: mutation.isPending };
}

/**
 * A descrição sumária de UM cargo: leitura e gravação (2026-12-18).
 *
 * Lê do banco pelo id, e não do objeto que a tela passou ao abrir o diálogo: aquele objeto é
 * uma foto da listagem, e depois de gravar o campo voltaria a mostrar o texto antigo. A
 * queryKey começa por `["cargos"]`, então toda invalidação de cargos a alcança.
 *
 * Gravar manda SÓ `descricao_sumaria` (E13), aparada; vazio vira `null` — "apagar a descrição"
 * é esvaziar o campo, porque não há outro botão para isso. `.select("id")` distingue "gravou"
 * de "a RLS escondeu a linha e o UPDATE não fez nada" (não-admin): sem ele, a tela diria
 * que gravou.
 */
export function useDescricaoDoCargo(cargoId: string | undefined) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const query = useQuery({
    queryKey: ["cargos", "descricao", cargoId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cargos")
        .select("descricao_sumaria")
        .eq("id", cargoId!)
        .single();
      if (error) throw error;
      return data.descricao_sumaria ?? null;
    },
    enabled: !!cargoId,
  });

  const mutation = useMutation({
    mutationFn: async (texto: string) => {
      const valor = texto.trim() === "" ? null : texto.trim();
      const { data, error } = await supabase
        .from("cargos")
        .update({ descricao_sumaria: valor })
        .eq("id", cargoId!)
        .select("id");
      if (error) throw new Error(error.message);
      if (!data || data.length === 0) throw new Error("permission denied");
    },
    onSuccess: () => {
      // Prefixo: alcança esta leitura e a listagem, que também traz a descrição.
      queryClient.invalidateQueries({ queryKey: ["cargos"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao salvar a descrição",
        description: mensagemErroCargo(error.message),
        variant: "destructive",
      });
    },
  });

  return {
    descricao: query.data ?? null,
    isLoading: query.isLoading,
    error: query.error,
    salvar: mutation.mutateAsync,
    isSalvando: mutation.isPending,
  };
}

/**
 * Exclui um cargo.
 *
 * ⚠️ DUAS FKs apontam para `cargos`, e elas são OPOSTAS de propósito — "apelido é atalho
 * de digitação, candidato é gente":
 *   - `candidatos.cargo_id` é RESTRICT → cargo com inscrito NÃO é excluível. O banco é
 *     quem barra; não há pré-check no cliente, e é assim que tem de ser (um "leio e então
 *     decido" seria uma corrida, e a mensagem do banco nomeia o obstáculo melhor).
 *   - `cargo_apelidos.cargo_id` é CASCADE → os apelidos somem JUNTO, em silêncio.
 *     Quem chama tem de avisar antes: é a memória de pré-preenchimento das próximas
 *     importações que está indo embora. `Cargos.tsx` avisa, e há teste guardando.
 *
 * ⚠️ A assimetria valeu, caiu em 31/07 (as duas viraram RESTRICT) e voltou em 01/08, com
 * o bloqueio estreitado para inscritos. Ver a migration `20260801103940`.
 */
export function useExcluirCargo() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const mutation = useMutation({
    // 🔴 Desde 2026-12-17 é a RPC, e não `.from("cargos").delete()`: o DELETE direto foi
    // revogado de `authenticated` (migration 20261218012129) para que a SENHA seja o único
    // caminho. A RPC exige login por senha de no máximo 5 min (o `amr` do JWT) — quem chama
    // tem de ter feito `signInWithPassword` logo antes; é o que o `PasswordConfirmDialog` faz.
    mutationFn: async (id: string): Promise<void> => {
      const { error } = await supabase.rpc("excluir_cargo", { p_cargo_id: id });
      if (error) throw new Error(mensagemErroCargo(error.message));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cargos"] });
      // Apelidos e atribuições foram junto por CASCADE — as queries deles estão velhas.
      queryClient.invalidateQueries({ queryKey: ["cargo_apelidos"] });
      queryClient.invalidateQueries({ queryKey: ["cargo_atribuicoes"] });
      toast({ title: "Cargo excluído" });
    },
    // ⚠️ SEM toast de erro: a recusa aparece DENTRO do diálogo de senha, que fica aberto
    // (senha errada, cargo em edital, inscrito). Um toast em cima repetiria a mensagem.
  });

  return { excluirCargo: mutation.mutateAsync, isExcluindo: mutation.isPending };
}

/** Um par "texto da planilha → cargo escolhido", como o passo 3 produz. */
export interface ApelidoParaSalvar {
  texto_origem: string;
  cargo_id: string;
}

/**
 * Grava a memória dos apelidos ao fim do passo Cargos.
 *
 * ⚠️ Aqui o upsert é `merge-duplicates` (o padrão), ao contrário de `useCriarCargo` — e a
 * assimetria é a decisão, não descuido. Lá, sobrescrever apagaria o nome canônico de um
 * cargo em uso; aqui, sobrescrever é justamente o que se quer: se o usuário reassociar uma
 * grafia a outro cargo, a decisão NOVA vence a antiga. Verificado no banco: o upsert
 * atualiza a linha em vez de criar uma segunda, que seria um apelido ambíguo.
 *
 * Um lote só, e não uma requisição por par: são ~9 apelidos, mas mandar em lote também
 * torna a gravação atômica dentro do bloco — ou entram todos, ou nenhum.
 */
export function useSalvarApelidos() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const mutation = useMutation({
    mutationFn: async (pares: ApelidoParaSalvar[]) => {
      if (pares.length === 0) return;

      const { data: userData } = await supabase.auth.getUser();
      const createdBy = userData.user?.id ?? null;

      const { error } = await supabase.from("cargo_apelidos").upsert(
        pares.map((p) => ({
          texto_origem: p.texto_origem.trim(),
          cargo_id: p.cargo_id,
          created_by: createdBy,
        })),
        { onConflict: "texto_chave" },
      );

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cargo_apelidos"] });
    },
    onError: (error: { message: string }) => {
      toast({
        title: "Erro ao guardar a associação dos cargos",
        description: mensagemErroCargo(error.message),
        variant: "destructive",
      });
    },
  });

  return {
    salvarApelidos: mutation.mutateAsync,
    isSalvando: mutation.isPending,
  };
}
