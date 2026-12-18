/**
 * As atribuições de UM cargo — uma linha por atribuição, em ordem (2026-12-17).
 *
 * Tabela `cargo_atribuicoes` (migration 20261218012129). O que o banco garante, e por isso
 * NÃO se repete aqui como `if`:
 *   - texto em branco é recusado (`chk_cargo_atribuicao_texto`);
 *   - acrescentar põe no FIM, calculado no banco sob trava do cargo — por isso se acrescenta
 *     pela RPC `acrescentar_atribuicao`, que não manda `ordem` (calculada no cliente, duas
 *     abas colidiriam);
 *   - reordenar é a RPC `reordenar_atribuicoes`, em transação, que recusa lista com
 *     atribuição de outro cargo (CA001) ou incompleta (CA002);
 *   - só admin escreve (RLS), e o `created_by` vem do `DEFAULT auth.uid()`.
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface Atribuicao {
  id: string;
  cargo_id: string;
  texto: string;
  ordem: number;
}

/**
 * Traduz a recusa do banco para o que a pessoa pode fazer.
 *
 * 🔵 Serve ao cadastro (`cargo_atribuicoes`) e, desde 2026-12-18, à cópia do edital
 * (`edital_cargo_atribuicoes`): as RPCs do edital usam os mesmos códigos, e as constraints têm
 * nome próprio, reconhecido aqui também — antes chegariam cruas.
 */
export function mensagemErroAtribuicao(mensagem: string): string {
  const m = mensagem.toLowerCase();
  if (/chk_(edital_)?cargo_atribuicao_texto/.test(m)) return "A atribuição não pode ficar em branco.";
  if (/chk_(edital_)?cargo_descricao_sumaria/.test(m)) return "A descrição não pode ser só espaços. Para apagá-la, esvazie o campo.";
  if (m.includes("cargo_atribuicoes_cargo_ordem_key") || m.includes("edital_cargo_atribuicoes_linha_ordem_key")) {
    return "Outra pessoa mexeu nas atribuições deste cargo ao mesmo tempo. Recarregue a página e tente de novo.";
  }
  // CA001 / CA002 já chegam em português, dizendo o que fazer — passam inteiras.
  if (m.startsWith("ca001:") || m.startsWith("ca002:")) return mensagem.replace(/^CA00\d:\s*/, "");
  if (m.includes("row-level security") || m.includes("permission denied") || m.includes("só um administrador")) {
    return "Sem permissão para alterar atribuições. É necessário ser administrador.";
  }
  return mensagem;
}

export function useCargoAtribuicoes(cargoId: string | undefined) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const chave = ["cargo_atribuicoes", cargoId];

  const query = useQuery({
    queryKey: chave,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cargo_atribuicoes")
        .select("id, cargo_id, texto, ordem")
        .eq("cargo_id", cargoId!)
        .order("ordem", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Atribuicao[];
    },
    enabled: !!cargoId,
  });

  const aoMudar = () => {
    queryClient.invalidateQueries({ queryKey: chave });
    // A contagem da listagem de cargos ("Atribuições: N") também mudou.
    queryClient.invalidateQueries({ queryKey: ["cargos", "com-uso"] });
  };
  const aoFalhar = (titulo: string) => (e: Error) =>
    toast({ title: titulo, description: mensagemErroAtribuicao(e.message), variant: "destructive" });

  const acrescentar = useMutation({
    mutationFn: async (texto: string) => {
      // RPC, e não `.insert`: ela insere SEM `ordem`, e o banco põe no fim sob trava do cargo.
      const { error } = await supabase.rpc("acrescentar_atribuicao", { p_cargo_id: cargoId!, p_texto: texto.trim() });
      if (error) throw new Error(error.message);
    },
    onSuccess: aoMudar,
    onError: aoFalhar("Erro ao acrescentar a atribuição"),
  });

  // E13: só o texto, e só da linha mexida — nunca a linha inteira com a `ordem` lida antes.
  const editar = useMutation({
    mutationFn: async ({ id, texto }: { id: string; texto: string }) => {
      const { error } = await supabase.from("cargo_atribuicoes").update({ texto: texto.trim() }).eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: aoMudar,
    onError: aoFalhar("Erro ao salvar a atribuição"),
  });

  const excluir = useMutation({
    mutationFn: async (id: string) => {
      // `.select` para distinguir "apagou" de "a RLS escondeu a linha e nada aconteceu".
      const { data, error } = await supabase.from("cargo_atribuicoes").delete().eq("id", id).select("id");
      if (error) throw new Error(error.message);
      if (!data || data.length === 0) throw new Error("permission denied");
    },
    onSuccess: aoMudar,
    onError: aoFalhar("Erro ao excluir a atribuição"),
  });

  const reordenar = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.rpc("reordenar_atribuicoes", { p_cargo_id: cargoId!, p_ids: ids });
      if (error) throw new Error(error.message);
    },
    onSuccess: aoMudar,
    onError: aoFalhar("Erro ao mudar a ordem"),
  });

  return {
    atribuicoes: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    acrescentar: acrescentar.mutateAsync,
    isAcrescentando: acrescentar.isPending,
    editar: editar.mutate,
    excluir: excluir.mutate,
    reordenar: reordenar.mutate,
    isReordenando: reordenar.isPending,
  };
}

/** A lista de ids com a atribuição `id` trocada de lugar com a vizinha. `null` se não há vizinha. */
export function idsComTroca(atribuicoes: readonly { id: string }[], id: string, direcao: -1 | 1): string[] | null {
  const i = atribuicoes.findIndex((a) => a.id === id);
  const j = i + direcao;
  if (i < 0 || j < 0 || j >= atribuicoes.length) return null;
  const ids = atribuicoes.map((a) => a.id);
  [ids[i], ids[j]] = [ids[j], ids[i]];
  return ids;
}
