/**
 * O cronograma de um edital.
 *
 * 🔴 **Etapa sem data é estado VÁLIDO no banco e ERRO no linter.** Esse par é deliberado:
 * gravar tem de ser possível enquanto se redige (senão o trabalho trava), e publicar não
 * — é assim que o `"dia XX/xx/2026"` do Edital 004 deixa de ser possível.
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ehEdicao, type Edicao } from "@/lib/gravacao-parcial";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { EtapaCronograma } from "@/lib/edital-cronograma";

export interface EtapaGravada extends EtapaCronograma {
  id: string;
}

export function useCronograma(editalId: string | undefined) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const query = useQuery({
    queryKey: ["cronograma_etapas", editalId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cronograma_etapas")
        .select("id, chave, nome_evento, tipo, datas, ordem, exibir_data")
        .eq("edital_id", editalId!)
        .order("ordem", { ascending: true });
      if (error) throw error;
      return (data ?? []) as EtapaGravada[];
    },
    enabled: !!editalId,
  });

  const invalidar = () =>
    queryClient.invalidateQueries({ queryKey: ["cronograma_etapas", editalId] });

  const traduzir = (e: { message: string }) => {
    if (/chk_cronograma_cardinalidade/.test(e.message))
      return "A quantidade de datas não combina com o tipo: intervalo pede duas, data única pede uma.";
    if (/chk_cronograma_intervalo_ordenado/.test(e.message))
      return "O intervalo termina antes de começar.";
    return e.message;
  };

  const salvar = useMutation({
    // 🔴 E13: a edição leva SÓ `id` e o que mudou — trocar o tipo logo depois de digitar as
    // datas devolvia as datas antigas. E `created_by` é carimbo de CRIAÇÃO: até 17/12 toda
    // edição o regravava com quem editou por último.
    mutationFn: async (etapa: Edicao<EtapaGravada> | (Partial<EtapaGravada> & { nome_evento: string })) => {
      if (ehEdicao(etapa)) {
        const { error } = await supabase.from("cronograma_etapas").update(etapa).eq("id", etapa.id);
        if (error) throw error;
        return;
      }
      const { data: userData } = await supabase.auth.getUser();
      const { error } = await supabase
        .from("cronograma_etapas")
        .insert({ ...etapa, edital_id: editalId!, created_by: userData.user?.id });
      if (error) throw error;
    },
    onSuccess: invalidar,
    onError: (e: { message: string }) =>
      toast({ title: "Erro ao salvar a etapa", description: traduzir(e), variant: "destructive" }),
  });

  const remover = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("cronograma_etapas").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidar,
    onError: (e: { message: string }) =>
      toast({ title: "Erro ao remover a etapa", description: e.message, variant: "destructive" }),
  });

  return {
    etapas: query.data ?? [],
    isLoading: query.isLoading,
    // 🔴 `mutateAsync`, não `mutate`: as linhas dividem esta mutação, e o React Query só chama os
    // callbacks do ÚLTIMO `mutate`. Desligar "Exibir data" em várias etapas seguidas deixaria as
    // primeiras travadas em "criando". Quem chama trata a rejeição; o aviso já sai no `onError`.
    salvar: salvar.mutateAsync,
    isSalvando: salvar.isPending,
    remover: remover.mutate,
  };
}
