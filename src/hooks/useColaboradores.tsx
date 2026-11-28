import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { removerAcentos } from '@/lib/texto';

// Traduz a violação de índice único (CPF, matrícula, PIS, e-mail e chave PIX são
// UNIQUE) numa frase para a pessoa. Devolve null quando o erro não é de duplicidade,
// para o chamador manter a própria mensagem. A constraint violada vem no nome do índice
// (ex.: colaboradores_colab_email_key), que o supabase-js pode entregar em .message ou
// em .details — olhamos os dois.
function mensagemDuplicidade(error: Error): string | null {
  const raw = `${error.message} ${(error as { details?: string }).details ?? ''}`;
  if (!raw.includes('duplicate key')) return null;
  if (raw.includes('colab_cpf')) return 'CPF já cadastrado';
  if (raw.includes('colab_matricula')) return 'Matrícula já cadastrada';
  if (raw.includes('colab_pis')) return 'PIS já cadastrado';
  if (raw.includes('colab_email')) return 'Este e-mail já está cadastrado para outro colaborador. Verifique o endereço e tente novamente.';
  if (raw.includes('colab_chave_pix')) return 'Esta chave PIX já está cadastrada para outro colaborador. Cada chave pertence a uma única pessoa — verifique e tente novamente.';
  return 'Um dos dados informados já está cadastrado para outro colaborador.';
}

/**
 * Traduz a recusa de uma CHECK de `colaboradores` numa frase que nomeia o campo e diz o que
 * corrigir. Devolve null quando o erro não é de CHECK, para o chamador seguir adiante.
 *
 * 🔵 Existe desde 2026-09-24. Até ali só a duplicidade era traduzida, e as 12 CHECKs da
 * tabela chegavam cruas no toast (`new row for relation "colaboradores" violates check
 * constraint "chk_…"`) — o `CadastroLote` já traduzia as mesmas CHECKs, este hook não.
 *
 * ⚠️ Casa o nome SÓ em `message`, nunca em `details`: numa violação de CHECK o Postgres põe
 * em `details` a LINHA INTEIRA (`Failing row contains (…)`), com PII e com o que a pessoa
 * digitou — que pode conter qualquer texto.
 *
 * ⚠️ A lista espelha `pg_constraint` de 2026-09-24. CHECK nova em `colaboradores` sem ramo
 * aqui cai na frase genérica, que ainda orienta, mas não nomeia o campo.
 */
const CHECKS_COLABORADOR: Record<string, string> = {
  chk_colab_email_formato: 'E-mail com formato inválido. Use o formato nome@dominio.com, sem espaços.',
  chk_colab_cpf_numerico: 'CPF inválido: informe os 11 dígitos, só números.',
  chk_colab_nome_preenchido: 'O nome completo não pode ficar em branco.',
  chk_colab_telefone_positivo: 'Telefone inválido: informe só os números, com DDD.',
  chk_colab_numero_casa_nao_negativo: 'O número da casa não pode ser negativo.',
  chk_codigo_banco_numeros: 'Código do banco inválido: selecione o banco na lista.',
  chk_agencia_apenas_numeros: 'Agência inválida: use só números, até 8 dígitos.',
  chk_agencia_dv_formato: 'Dígito da agência inválido: use 1 ou 2 caracteres, números ou X.',
  chk_conta_apenas_numeros: 'Conta inválida: use só números, até 20 dígitos.',
  chk_conta_dv_formato: 'Dígito da conta inválido: use 1 ou 2 caracteres, números ou X.',
  chk_tipo_conta_valido: 'Tipo de conta inválido: escolha corrente ou poupança.',
  colaboradores_tipo_chave_pix_check: 'Tipo de chave PIX inválido: escolha CPF, CNPJ, e-mail, telefone ou aleatória.',
};

export function mensagemRecusaCheck(error: { message: string; code?: string }): string | null {
  if (error.code !== '23514' && !error.message.includes('violates check constraint')) return null;
  const nome = error.message.match(/check constraint "([^"]+)"/)?.[1];
  return (nome && CHECKS_COLABORADOR[nome])
    ?? 'Um dos campos está fora do formato aceito. Revise os dados e tente novamente.';
}

/** O que os toasts de cadastro e edição mostram: CHECK, depois duplicidade, depois o cru. */
function mensagemRecusaGravacao(error: Error): string {
  return mensagemRecusaCheck(error) ?? mensagemDuplicidade(error) ?? error.message;
}

/**
 * Traduz a recusa do banco ao excluir um colaborador com histórico (migration
 * 20260726210000, que trocou CASCADE/SET NULL por RESTRICT nas FKs de participação).
 *
 * Nomeia o obstáculo porque as três situações são diferentes para quem está na tela:
 * alocação tem saída (desalocar), ocorrência e substituição não têm — são registro de
 * algo que aconteceu numa prova, e a decisão do usuário é que isso torne a exclusão
 * impossível, não apenas difícil. Por isso a frase muda de "remova antes" para "não pode
 * ser excluído": prometer uma saída que não existe é pior que recusar com clareza.
 *
 * ⚠️ `substituto_id` vem antes na ordem: o nome da constraint de substituto contém
 * "ocorrencias_colaborador", então casar por essa tabela primeiro engoliria o caso.
 */
export function mensagemErroExclusaoColaborador(error: { message: string; code?: string }): string {
  const comHistorico =
    error.code === '23503' || /foreign key constraint|violates foreign key/i.test(error.message);
  if (!comHistorico) return error.message;

  if (/substituto_id_fkey/.test(error.message)) {
    return 'Este colaborador consta como substituto em uma ocorrência de prova e, por isso, não pode ser excluído.';
  }
  if (/ocorrencias_colaborador/.test(error.message)) {
    return 'Este colaborador tem histórico de ocorrência em prova e, por isso, não pode ser excluído.';
  }
  if (/colaboradores_prova/.test(error.message)) {
    return 'Este colaborador está alocado em uma prova. Remova a alocação antes de excluí-lo.';
  }
  return 'Este colaborador tem histórico registrado e não pode ser excluído.';
}

export interface Colaborador {
  id: string;
  /** Conta do Auth que reivindicou este cadastro. Não-nulo = colab_email é a âncora do login. */
  user_id: string | null;
  colab_matricula: string | null;
  colab_nome_completo: string | null;
  colab_cpf: string;
  colab_data_nascimento: string;
  colab_nacionalidade: string | null;
  colab_pis: string | null;
  colab_rua: string | null;
  colab_numero_casa: number | null;
  colab_bairro: string | null;
  colab_cidade: string | null;
  /** `text` desde 2026-11-28 (era bigint e perdia o zero à esquerda). Ver `src/lib/cep.ts`. */
  colab_cep: string | null;
  colab_estado_civil: number | null;
  colab_raca: number | null;
  colab_grau_instrucao: number | null;
  colab_telefone: number | null;
  colab_complemento_endereco: string | null;
  colab_deficiente: boolean;
  colab_email: string | null;
  colab_chave_pix: string | null;
  colab_ultimo_acesso: string | null;
  codigo_banco: string | null;
  agencia: string | null;
  agencia_dv: string | null;
  conta: string | null;
  conta_dv: string | null;
  tipo_conta: string | null;
  created_at: string;
  updated_at: string;
}

export type ColaboradorInsert = Omit<Colaborador, 'id' | 'created_at' | 'updated_at' | 'colab_ultimo_acesso' | 'user_id'>;

/**
 * As colunas que as LISTAGENS realmente usam — 8 das 33 da tabela (eram 7 até o
 * `user_id`, abaixo).
 *
 * 🔴 Não é micro-otimização: `select('*')` traz CPF, PIS, banco, agência, conta e chave
 * PIX de todo mundo para o navegador de qualquer coordenador. Medido em 2026-09-10
 * contra o banco local (771 linhas): 707 kB com `*` contra 198 kB com estas 7 — e o que
 * sai do fio é a base bancária inteira, que nenhuma listagem mostra.
 *
 * 🔵 Hoje serve UM consumidor: a busca de `/colaboradores`. ⚠️ Este bloco dizia que
 * servia também o picker de alocação de `GerenciarColaboradoresProva` — deixou de valer
 * em 2026-09-12, quando o picker passou para `useBuscarColaboradoresParaAlocacao` (RPC
 * própria, colunas próprias).
 *
 * `user_id` entrou em 2026-11-25 para o "Resetar senha" do superadmin: o botão fica
 * desabilitado, com o motivo, em quem ainda não tem conta. É um uuid, não PII — e é só
 * conveniência de tela: quem recusa de verdade é a EF `resetar-senha-colaborador`.
 *
 * A EDIÇÃO não depende disto: `ColaboradoresList.handleEdit` busca a linha completa com
 * `.eq('id').single()` no momento do clique.
 */
const COLUNAS_LISTAGEM =
  'id, colab_matricula, colab_nome_completo, colab_cpf, colab_telefone, colab_chave_pix, colab_ultimo_acesso, user_id';

/** O recorte que as listagens recebem. Ver {@link COLUNAS_LISTAGEM}. */
export type ColaboradorListagem = Pick<
  Colaborador,
  | 'id'
  | 'colab_matricula'
  | 'colab_nome_completo'
  | 'colab_cpf'
  | 'colab_telefone'
  | 'colab_chave_pix'
  | 'colab_ultimo_acesso'
  | 'user_id'
>;

/**
 * O filtro da busca por nome/matrícula/CPF — um lugar só, porque depende de DOIS lados
 * casarem (ver `useBuscarColaboradores`) e duas cópias divergiriam em silêncio.
 */
function filtroBuscaColaborador(criterio: string): string {
  // Mesmo escape de `useCandidatos`: `%`, `,` e parênteses são sintaxe do `or` do
  // PostgREST, e um deles digitado na busca quebraria a expressão inteira.
  const escapado = criterio.replace(/[%,()]/g, ' ');
  // O termo sem acento só serve para o NOME, que é o lado normalizado no banco.
  const semAcento = removerAcentos(escapado);
  return `colab_nome_busca.ilike.%${semAcento}%,colab_matricula.ilike.%${escapado}%,colab_cpf.ilike.%${escapado}%`;
}

/**
 * Só as escritas, sem consulta nenhuma.
 *
 * 🔴 Existe porque `ColaboradorDialog` usava `useColaboradores()` apenas pelas mutations
 * — e pagava a listagem inteira junto, sob outra `queryKey`, para jogar fora. Em
 * `/cadastro-publico` era pior: o diálogo monta para visitante ANÔNIMO, a consulta batia
 * na RLS (`42501 permission denied`) e o React Query, sem `retry` configurado, repetia
 * 4 vezes por visita. Medido em 2026-09-10.
 *
 * Quem precisa das duas coisas usa `useColaboradores`, que compõe este hook.
 */
export function useColaboradoresMutations() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createMutation = useMutation({
    mutationFn: async (colaborador: ColaboradorInsert) => {
      const { data, error } = await supabase
        .from('colaboradores')
        .insert(colaborador)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['colaboradores'] });
      toast({
        title: 'Sucesso',
        description: 'Colaborador cadastrado com sucesso!',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao cadastrar',
        description: mensagemRecusaGravacao(error),
        variant: 'destructive',
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...colaborador }: Partial<Colaborador> & { id: string }) => {
      const { data, error } = await supabase
        .from('colaboradores')
        .update(colaborador)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['colaboradores'] });
      toast({
        title: 'Sucesso',
        description: 'Colaborador atualizado com sucesso!',
      });
    },
    onError: (error: Error) => {
      let message = error.message;

      if (error.message.includes('row-level security policy')) {
        message = 'Você não tem permissão para editar este colaborador.';
      } else {
        message = mensagemRecusaGravacao(error);
      }

      toast({
        title: 'Erro ao atualizar',
        description: message,
        variant: 'destructive',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      // O pré-check que existia aqui (SELECT em colaboradores_prova e throw) foi removido
      // em 2026-07-26, junto com a migration que pôs RESTRICT nas FKs de participação.
      //
      // Ele protegia menos do que aparentava: checava alocação e NÃO checava ocorrência,
      // então quem tinha histórico de ocorrência sem alocação era excluído POR ESTA TELA,
      // levando o histórico junto. E, sendo "leio e então decido", era uma corrida — o
      // vínculo podia nascer entre o SELECT e o DELETE.
      //
      // Agora quem recusa é o banco, e a mensagem dele nomeia o obstáculo com mais
      // precisão do que o pré-check conseguia.
      const { error } = await supabase
        .from('colaboradores')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['colaboradores'] });
      toast({
        title: 'Sucesso',
        description: 'Colaborador excluído com sucesso!',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao excluir',
        description: mensagemErroExclusaoColaborador(error),
        variant: 'destructive',
      });
    },
  });

  return {
    create: createMutation.mutate,
    update: updateMutation.mutate,
    delete: deleteMutation.mutate,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}

/*
 * 🔵 `useColaboradores()` — a listagem INTEIRA — saiu em 2026-09-12.
 *
 * Ela baixava todos os colaboradores (`COLUNAS_LISTAGEM`, com CPF, telefone e chave PIX)
 * e tinha UM consumidor: o picker de `GerenciarColaboradoresProva`. Sem `.range()`, batia
 * no teto `max_rows` do PostgREST — 771 linhas contra 1000, e o corte é SILENCIOSO.
 *
 * O que a substituiu, por caso de uso:
 *   · picker de alocação  → `useBuscarColaboradoresParaAlocacao` (abaixo), que busca e
 *     cruza no banco, com LIMIT;
 *   · listagem de /colaboradores → `useBuscarColaboradores` (busca paginada, sob demanda);
 *   · escritas → `useColaboradoresMutations`, separado desde 2026-09-10.
 *
 * O ramo `isCoordenador` saiu junto: fazia `get_coordenador_colaboradores` e depois
 * `.in('id', allowedIds)` com a lista inteira na URL — o mesmo teto, mais um limite de
 * tamanho de URL. A RPC nova respeita a RLS por ser SECURITY INVOKER, então o recorte do
 * coordenador continua valendo sem precisar ser remontado no cliente.
 */

export type OrdemColaboradores = 'nome' | 'ultimo_acesso';

const COLUNA_ORDEM: Record<OrdemColaboradores, string> = {
  nome: 'colab_nome_completo',
  ultimo_acesso: 'colab_ultimo_acesso',
};

export const POR_PAGINA_COLABORADORES = 50;

export interface FiltroColaboradores {
  /** Critério digitado. Vazio (ou só espaços) NÃO consulta — ver `enabled` abaixo. */
  termo: string;
  pagina?: number;
  porPagina?: number;
  ordenarPor?: OrdemColaboradores | null;
  direcao?: 'asc' | 'desc';
}

/**
 * Busca paginada de colaboradores, SOB DEMANDA.
 *
 * 🔴 `enabled` é a barreira, não o botão desabilitado. A tela não consulta no load nem
 * com critério vazio — decisão do usuário em 2026-09-10, depois de medir que a listagem
 * antiga baixava 707 kB (33 colunas × 771 linhas) a cada montagem E a cada volta de foco
 * da janela, já que o `QueryClient` do `App.tsx` nasce sem `staleTime`.
 *
 * 🔵 A busca IGNORA ACENTO desde 2026-09-10: "jose" acha "José", e vice-versa. ⚠️ Isso
 * depende de DOIS lados casarem — `colab_nome_busca`, a coluna computada do PostgREST
 * (migration `20260911011204`), tira o acento do DADO; `removerAcentos` tira o do que foi
 * DIGITADO. Mexer num só faz a busca parar de achar, sem erro. Medido: 97 dos 771 nomes
 * têm acento, e enviar o termo cru devolve lista vazia.
 *
 * ⚠️ Só o NOME ignora acento. `colab_matricula` e `colab_cpf` continuam comparados como
 * estão — não têm acento, e normalizá-los seria trabalho sem efeito.
 *
 * A paginação não é enfeite: uma busca por "a" volta a encostar no teto de 1000 linhas
 * que o PostgREST aplica em silêncio.
 */
export function useBuscarColaboradores({
  termo,
  pagina = 0,
  porPagina = POR_PAGINA_COLABORADORES,
  ordenarPor = null,
  direcao = 'asc',
}: FiltroColaboradores) {
  const { user } = useAuth();
  const criterio = termo.trim();

  const query = useQuery({
    queryKey: ['colaboradores', 'busca', user?.id, criterio, pagina, porPagina, ordenarPor, direcao],
    enabled: !!user && criterio.length > 0,
    queryFn: async () => {
      const coluna = ordenarPor ? COLUNA_ORDEM[ordenarPor] : 'colab_nome_completo';

      const { data, error, count } = await supabase
        .from('colaboradores')
        .select(COLUNAS_LISTAGEM, { count: 'exact' })
        .or(filtroBuscaColaborador(criterio))
        // `nullsFirst: false` põe quem NUNCA acessou no fim, não no topo — ordenar por
        // "último acesso" existe justamente para achar essa gente, e o padrão do Postgres
        // (NULLS FIRST no DESC) entregaria a lista ao contrário do esperado.
        .order(coluna, { ascending: direcao === 'asc', nullsFirst: false })
        // Desempate estável: sem ele, duas linhas com o mesmo nome podem trocar de lugar
        // entre uma página e outra, repetindo uma e escondendo a outra.
        .order('id', { ascending: true })
        .range(pagina * porPagina, pagina * porPagina + porPagina - 1);

      if (error) throw error;
      return {
        colaboradores: (data ?? []) as unknown as ColaboradorListagem[],
        total: count ?? 0,
      };
    },
  });

  return {
    colaboradores: query.data?.colaboradores ?? [],
    total: query.data?.total ?? 0,
    isFetching: query.isFetching,
    error: query.error,
    /** Houve uma busca concluída? Distingue "ainda não buscou" de "não achou nada". */
    buscou: query.isSuccess,
  };
}

/** Uma linha da busca de conceder papel de sistema. */
export type ColaboradorParaAcesso = Pick<Colaborador, 'id' | 'colab_nome_completo' | 'colab_email' | 'user_id'>;

/**
 * Busca para o diálogo de conceder papel de sistema (`/gerenciar-usuarios`, só
 * superadmin). Existe à parte de `useBuscarColaboradores` por causa de `colab_email`:
 * a listagem compartilhada roda no navegador de COORDENADOR e não pode trazê-lo (o
 * teste "NÃO seleciona `*`" guarda isso). Aqui ele é preciso para dizer, antes do
 * clique, se a pessoa tem conta, vai receber convite ou não pode (sem e-mail).
 */
export function useBuscarColaboradoresParaAcesso(termo: string, limite = 10) {
  const { user } = useAuth();
  const criterio = termo.trim();

  const query = useQuery({
    queryKey: ['colaboradores', 'busca-acesso', user?.id, criterio, limite],
    enabled: !!user && criterio.length > 0,
    queryFn: async () => {
      const { data, error, count } = await supabase
        .from('colaboradores')
        .select('id, colab_nome_completo, colab_email, user_id', { count: 'exact' })
        .or(filtroBuscaColaborador(criterio))
        .order('colab_nome_completo', { ascending: true })
        .order('id', { ascending: true })
        .range(0, limite - 1);
      if (error) throw error;
      return { colaboradores: (data ?? []) as ColaboradorParaAcesso[], total: count ?? 0 };
    },
  });

  return {
    colaboradores: query.data?.colaboradores ?? [],
    total: query.data?.total ?? 0,
    isFetching: query.isFetching,
    error: query.error,
    buscou: query.isSuccess,
  };
}

/** Uma linha do picker de alocação — o que `buscar_colaboradores_para_alocacao` devolve. */
export interface ColaboradorParaAlocacao {
  id: string;
  colab_nome_completo: string;
  colab_cpf: string | null;
  /** Em que unidade DESTA prova a pessoa já está alocada. `null` = livre. */
  alocado_prova_unidade_id: string | null;
  alocado_unid_sigla: string | null;
}

export const LIMITE_PICKER_ALOCACAO = 50;

export interface FiltroAlocacao {
  provaId: string | undefined;
  termo: string;
  /** Quem já está NESTA unidade sai da lista. Omitido, ninguém sai. */
  excluirProvaUnidadeId?: string | null;
  limite?: number;
  /** O picker só consulta quando abre — ver a nota abaixo. */
  habilitado?: boolean;
}

/**
 * Busca colaboradores para ALOCAR, já sabendo quem está em qual unidade da prova.
 *
 * 🔴 Substitui, desde 2026-09-12, o par "baixa todos + cruza no cliente" que vivia em
 * `useColaboradores({fetchAll:true})` + `useColaboradoresProva.colaboradoresAlocadosQuery`.
 * Aquilo batia no teto `max_rows` do PostgREST (1000, `config.toml:22`), que **corta sem
 * erro nenhum** — medido em 12/09: 771 colaboradores (77% do teto) e 531 alocações na
 * maior prova. O sintoma seria um colaborador sumindo do picker, sem sinal. A RPC tem
 * `LIMIT`, então o teto deixou de alcançar esta tela.
 *
 * ⚠️ **O acento depende dos DOIS lados casarem.** A RPC normaliza o dado (a mesma
 * `colab_nome_busca` de `/colaboradores`) e aqui o termo digitado passa por
 * {@link removerAcentos}. Mexer num só faz a busca parar de achar, sem erro.
 *
 * ⚠️ **Termo vazio devolve as primeiras `limite` por nome — não lista vazia.** É a
 * diferença deliberada em relação a `useBuscarColaboradores`, cujo `enabled` exige
 * critério: lá a tela montava sozinha e baixava 707 kB; aqui o `<Select>` só consulta
 * quando é aberto, e quem aloca costuma escolher sem digitar. Zerar a lista trocaria um
 * defeito silencioso por um fluxo quebrado.
 */
export function useBuscarColaboradoresParaAlocacao({
  provaId,
  termo,
  excluirProvaUnidadeId = null,
  limite = LIMITE_PICKER_ALOCACAO,
  habilitado = true,
}: FiltroAlocacao) {
  const { user } = useAuth();
  const criterio = termo.trim();

  const query = useQuery({
    queryKey: [
      'colaboradores', 'alocacao', user?.id, provaId, criterio, excluirProvaUnidadeId, limite,
    ],
    enabled: !!user && !!provaId && habilitado,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('buscar_colaboradores_para_alocacao', {
        p_prova_id: provaId!,
        // O lado do dado já está sem acento; o termo tem de chegar igual.
        p_termo: removerAcentos(criterio),
        p_excluir_prova_unidade_id: excluirProvaUnidadeId,
        p_limite: limite,
      });

      if (error) throw error;
      return (data ?? []) as ColaboradorParaAlocacao[];
    },
  });

  return {
    colaboradores: query.data ?? [],
    isFetching: query.isFetching,
    error: query.error,
    /**
     * A lista pode estar truncada em `limite`? Então há mais gente que o termo alcança, e
     * a tela precisa dizer isso — senão quem procura alguém que ficou de fora conclui que
     * a pessoa não existe, que é exatamente o defeito que este tema veio fechar.
     */
    podeHaverMais: (query.data?.length ?? 0) >= limite,
  };
}
