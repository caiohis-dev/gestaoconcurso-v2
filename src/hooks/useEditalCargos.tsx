/**
 * Os cargos de um edital — o Quadro I.
 *
 * 🔴 **O EDITAL GUARDA A PRÓPRIA CÓPIA DO CARGO** (decisão do usuário, 2026-12-18): nome,
 * escolaridade e conselho são copiados de `cargos` pelo banco quando o cargo entra no
 * Quadro I, e o edital lê só a cópia. Mudar o cargo na tela de Cargos NÃO muda edital
 * nenhum; para trazer o cadastro atual, `puxarDoCadastro` — de dentro do edital.
 *
 * ⚠️ Até 2026-12-18 valia a decisão D2 (2026-09-16): "`cargos` é a fonte de verdade, não se
 * duplica", e o edital lia nome e escolaridade AO VIVO do catálogo. Com isso, renomear um
 * cargo mudava o texto de editais já publicados sem ninguém abrir o edital. O catálogo
 * continua sendo a fonte — mas só no momento da inclusão.
 *
 * ⚠️ Escrever `escolaridade_minima` ou `conselho_classe_obrigatorio` num cargo COM
 * inscritos passou a ser permitido em 2026-09-16 — a CG001 foi estreitada para barrar só
 * a troca do NOME (migration 20260916184254). Renomear continua recusado com `CG001`.
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface EditalCargo {
  id: string;
  cargo_id: string;
  /**
   * 🔴 A CÓPIA do cargo feita pelo banco quando ele entra no edital (migration
   * `20261218101146`). É o que o edital mostra e publica — NUNCA `cargos.nome`: mudar um
   * cargo na tela de Cargos não pode mudar um edital (decisão do usuário, 2026-12-18).
   * Não se editam (EC001); só `puxarDoCadastro` as atualiza. Por isso NÃO vão no upsert.
   */
  cargo_nome: string;
  cargo_escolaridade_minima: string | null;
  cargo_conselho_classe_obrigatorio: string | null;
  codigo_inscricao: string | null;
  habilitacao: string | null;
  carga_horaria_valor: number | null;
  carga_horaria_unidade: string | null;
  regime_plantao_permitido: boolean | null;
  vencimento_base: number | null;
  /** 🔵 v3 fatia 9: o valor do boleto, POR CARGO. Medido — os três editais publicam
   *  uma lista nominal por cargo, não por nível de escolaridade. */
  taxa_inscricao: number | null;
  vagas_total: number | null;
  vagas_ampla_concorrencia: number | null;
  vagas_pcd: number | null;
  vagas_negros: number | null;
  cadastro_reserva: boolean | null;
}

const CAMPOS =
  "id, cargo_id, cargo_nome, cargo_escolaridade_minima, cargo_conselho_classe_obrigatorio, codigo_inscricao, habilitacao, carga_horaria_valor, carga_horaria_unidade, regime_plantao_permitido, vencimento_base, vagas_total, vagas_ampla_concorrencia, vagas_pcd, vagas_negros, cadastro_reserva, taxa_inscricao";

export function useEditalCargos(editalId: string | undefined) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const query = useQuery({
    queryKey: ["edital_cargos", editalId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("edital_cargos")
        .select(CAMPOS)
        .eq("edital_id", editalId!);
      if (error) throw error;
      return (data ?? []) as EditalCargo[];
    },
    enabled: !!editalId,
  });

  const invalidar = () =>
    queryClient.invalidateQueries({ queryKey: ["edital_cargos", editalId] });

  /**
   * Traduz as duas recusas do banco que o usuário realmente encontra. Mensagem crua de
   * Postgres numa tela de redação de edital não diz o que fazer — é dívida que este repo
   * já pagou duas vezes.
   */
  const traduzir = (e: { message: string; code?: string }) => {
    if (e.code === "CG001" || /CG001/.test(e.message)) return e.message;
    // As recusas da cópia (EC001/EC002) já dizem o que fazer — passam inteiras.
    if (e.code === "EC001" || e.code === "EC002") return e.message;
    if (/chk_edital_cargo_vagas_somam/.test(e.message))
      return "As vagas não somam o total declarado. Ajuste ampla concorrência, PCD ou cotas raciais.";
    if (/edital_cargos_edital_cargo_key/.test(e.message))
      return "Este cargo já está no Quadro I deste edital.";
    return e.message;
  };

  const salvar = useMutation({
    mutationFn: async (linha: Partial<EditalCargo> & { cargo_id: string }) => {
      const { data: userData } = await supabase.auth.getUser();
      // 🔴 A cópia do cargo NUNCA vai no upsert. O banco a recusaria (EC001), mas mandá-la
      // seria pior que erro se a recusa sumisse: no ON CONFLICT o valor "novo" da cópia já
      // vem do catálogo, e salvar uma vaga atualizaria o nome calado. Quem chama com a linha
      // inteira (o que a lista devolve) não precisa lembrar disso.
      const { cargo_nome, cargo_escolaridade_minima, cargo_conselho_classe_obrigatorio, ...campos } = linha;
      const { error } = await supabase
        .from("edital_cargos")
        .upsert(
          { ...campos, edital_id: editalId!, created_by: userData.user?.id },
          { onConflict: "edital_id,cargo_id" },
        );
      if (error) throw error;
    },
    onSuccess: invalidar,
    onError: (e: { message: string; code?: string }) =>
      toast({ title: "Erro ao salvar o cargo", description: traduzir(e), variant: "destructive" }),
  });

  const remover = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("edital_cargos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidar,
    onError: (e: { message: string }) =>
      toast({ title: "Erro ao remover o cargo", description: e.message, variant: "destructive" }),
  });

  /**
   * "Puxar do cadastro": troca a cópia (nome, escolaridade, conselho) pelo que o catálogo
   * tem AGORA. Vagas, taxa, vencimento e o resto da linha ficam. É a ÚNICA forma de mudar a
   * cópia (decisão do usuário, 2026-12-18) — remover e incluir de novo apagaria tudo isso.
   */
  const puxar = useMutation({
    mutationFn: async (editalCargoId: string) => {
      const { error } = await supabase.rpc("puxar_cargo_do_cadastro", { p_edital_cargo_id: editalCargoId });
      if (error) throw error;
    },
    onSuccess: () => {
      invalidar();
      toast({ title: "Cargo atualizado a partir do cadastro" });
    },
    onError: (e: { message: string; code?: string }) =>
      toast({ title: "Erro ao puxar do cadastro", description: traduzir(e), variant: "destructive" }),
  });

  return {
    cargosDoEdital: query.data ?? [],
    isLoading: query.isLoading,
    salvar: salvar.mutate,
    isSalvando: salvar.isPending,
    remover: remover.mutate,
    puxarDoCadastro: puxar.mutate,
    isPuxando: puxar.isPending,
  };
}
