/**
 * A Prova Objetiva nova de UM edital (etapa 3, 2026-12-18): leitura e escritas.
 *
 * Tabelas da migration 20261218215319. O que o banco garante, e por isso NÃO se repete aqui
 * como `if` (bateria `bateria-edital-provas.sql`): nome de área único e não em branco,
 * acrescentar no FIM sob trava do edital (por isso as RPCs, que não mandam `ordem`),
 * reordenar em transação recusando lista intrusa (PO004) ou incompleta (PO005), área em uso
 * não se exclui (PO003, já nomeando as provas), tempos dentro da duração, e só admin escreve.
 *
 * 🔴 `dados` é `undefined` enquanto carrega — NUNCA listas vazias. Vazias, a tela diria
 * "nenhuma área" e "nenhuma prova" num edital que tem as duas: "vazio enquanto carrega".
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  mensagemErroProva, porOrdem, type AcaoDoArrasto, type DadosDasProvas, type RegraDaProvaObjetiva,
} from "@/lib/edital-provas";

/** A chave da consulta — exportada porque `useEditalCargos` a invalida ao remover um cargo (H). */
export const chaveDasProvasDoEdital = (editalId: string | undefined) => ["edital_provas", editalId];

export function useProvasDoEdital(editalId: string | undefined) {
  const query = useQuery({
    queryKey: chaveDasProvasDoEdital(editalId),
    queryFn: async (): Promise<DadosDasProvas> => {
      const id = editalId!;
      const [areas, provas, cargos, areasNas, regra] = await Promise.all([
        supabase.from("edital_areas_prova").select("id, nome, ordem").eq("edital_id", id),
        supabase.from("edital_provas").select("id, ordem").eq("edital_id", id),
        supabase.from("edital_prova_cargos").select("id, prova_id, edital_cargo_id").eq("edital_id", id),
        supabase.from("edital_prova_areas").select("id, prova_id, area_id, quantidade_questoes").eq("edital_id", id),
        supabase
          .from("edital_regra_prova_objetiva")
          .select("duracao_minutos, tempo_minimo_permanencia_minutos, tempo_minimo_levar_caderno_minutos, nota_corte_percentual, permite_zerar_area")
          .eq("edital_id", id)
          .maybeSingle(),
      ]);
      // Uma falha em qualquer das cinco derruba a leitura inteira: meia leitura pareceria
      // "prova sem área" ou "regra em branco", e o usuário preencheria de novo por cima.
      for (const r of [areas, provas, cargos, areasNas, regra]) if (r.error) throw r.error;
      return {
        areas: porOrdem(areas.data ?? []),
        provas: porOrdem(provas.data ?? []),
        cargosNasProvas: cargos.data ?? [],
        areasNasProvas: areasNas.data ?? [],
        regra: (regra.data as RegraDaProvaObjetiva | null) ?? null,
      };
    },
    enabled: !!editalId,
  });
  return { dados: query.data, isLoading: query.isLoading, error: query.error };
}

/** UPDATE/DELETE que a RLS zerou "deu certo" sem mudar nada: isto o transforma em erro. */
function exigirLinha(data: unknown[] | null) {
  if (!data || data.length === 0) throw new Error("permission denied");
}

export function useEdicaoDasProvas(editalId: string | undefined) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const reler = () => queryClient.invalidateQueries({ queryKey: chaveDasProvasDoEdital(editalId) });
  const aoFalhar = (titulo: string) => (e: Error) =>
    toast({ title: titulo, description: mensagemErroProva(e.message), variant: "destructive" });
  const ao = (titulo: string) => ({ onSuccess: reler, onError: aoFalhar(titulo) });

  const acrescentarArea = useMutation({
    mutationFn: async (nome: string) => {
      const { error } = await supabase.rpc("acrescentar_area_prova_do_edital", { p_edital_id: editalId!, p_nome: nome.trim() });
      if (error) throw new Error(error.message);
    },
    ...ao("Erro ao acrescentar a área"),
  });

  // E13: só o nome, e só da área mexida.
  const renomearArea = useMutation({
    mutationFn: async ({ id, nome }: { id: string; nome: string }) => {
      const { data, error } = await supabase.from("edital_areas_prova").update({ nome: nome.trim() }).eq("id", id).select("id");
      if (error) throw new Error(error.message);
      exigirLinha(data);
    },
    ...ao("Erro ao renomear a área"),
  });

  const excluirArea = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from("edital_areas_prova").delete().eq("id", id).select("id");
      if (error) throw new Error(error.message);
      exigirLinha(data);
    },
    ...ao("A área não foi excluída"),
  });

  const reordenar = (tabela: "edital_provas" | "edital_areas_prova") => async (ids: string[]) => {
    const { error } = await supabase.rpc("reordenar_do_edital", { p_tabela: tabela, p_edital_id: editalId!, p_ids: ids });
    if (error) throw new Error(error.message);
  };
  const reordenarAreas = useMutation({ mutationFn: reordenar("edital_areas_prova"), ...ao("Erro ao mudar a ordem das áreas") });
  const reordenarProvas = useMutation({ mutationFn: reordenar("edital_provas"), ...ao("Erro ao mudar a ordem das provas") });

  const acrescentarProva = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("acrescentar_prova_do_edital", { p_edital_id: editalId! });
      if (error) throw new Error(error.message);
    },
    ...ao("Erro ao acrescentar a prova"),
  });

  // I: o banco leva só os vínculos da prova (CASCADE); cargos do Quadro I e áreas ficam.
  const excluirProva = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from("edital_provas").delete().eq("id", id).select("id");
      if (error) throw new Error(error.message);
      exigirLinha(data);
    },
    ...ao("A prova não foi excluída"),
  });

  // E13: só o campo mexido. O upsert cria a linha do edital na primeira gravação e, depois,
  // atualiza SÓ a coluna enviada (o PostgREST não toca as que não vieram no corpo).
  const salvarRegra = useMutation({
    // Quem chama passa UM campo, pelo nome da coluna (`{ duracao_minutos: 180 }`) — é assim
    // que o teste do catálogo de campos confere que o painel escreve a coluna de cada campo.
    mutationFn: async (campo: Partial<RegraDaProvaObjetiva>) => {
      const { data, error } = await supabase
        .from("edital_regra_prova_objetiva")
        .upsert({ edital_id: editalId!, ...campo }, { onConflict: "edital_id" })
        .select("edital_id");
      if (error) throw new Error(error.message);
      exigirLinha(data);
    },
    ...ao("Erro ao salvar a regra geral"),
  });

  /**
   * O arrasto e os X (etapa 4): CADA soltura grava na hora (decisão M). Uma mutação só, para
   * o quadro saber que há gravação em curso e travar o próximo arrasto até o banco responder.
   * O INSERT manda `edital_id`: a FK composta é que confere que cargo/área e prova são do
   * mesmo edital. Mudar de prova é UPDATE só do `prova_id` — as questões vão junto.
   */
  const aplicarArrasto = useMutation({
    mutationFn: async (acao: AcaoDoArrasto) => {
      const ed = editalId!;
      const r = await (() => {
        switch (acao.tipo) {
          case "vincularCargo":
            return supabase.from("edital_prova_cargos")
              .insert({ edital_id: ed, prova_id: acao.provaId, edital_cargo_id: acao.editalCargoId }).select("id");
          case "moverCargo":
            return supabase.from("edital_prova_cargos").update({ prova_id: acao.provaId }).eq("id", acao.vinculoId).select("id");
          case "tirarCargo":
            return supabase.from("edital_prova_cargos").delete().eq("id", acao.vinculoId).select("id");
          case "acrescentarArea":
            return supabase.from("edital_prova_areas")
              .insert({ edital_id: ed, prova_id: acao.provaId, area_id: acao.areaId }).select("id");
          case "moverArea":
            return supabase.from("edital_prova_areas").update({ prova_id: acao.provaId }).eq("id", acao.vinculoId).select("id");
          case "tirarArea":
            return supabase.from("edital_prova_areas").delete().eq("id", acao.vinculoId).select("id");
          case "nada":
            return null;
        }
      })();
      if (r === null) return;
      if (r.error) throw new Error(r.error.message);
      exigirLinha(r.data);
    },
    ...ao("A mudança na prova não foi gravada"),
  });

  // E13: só a quantidade, e só da área mexida. Vazio = "a definir" (NULL), que o banco aceita.
  const salvarQuestoes = useMutation({
    mutationFn: async ({ vinculoId, quantidade }: { vinculoId: string; quantidade: number | null }) => {
      const { data, error } = await supabase
        .from("edital_prova_areas").update({ quantidade_questoes: quantidade }).eq("id", vinculoId).select("id");
      if (error) throw new Error(error.message);
      exigirLinha(data);
    },
    ...ao("Erro ao salvar as questões"),
  });

  return {
    aplicarArrasto: aplicarArrasto.mutate,
    isAplicandoArrasto: aplicarArrasto.isPending,
    // A ação gravando AGORA. Fica até a releitura terminar: o `onSuccess` devolve a promessa
    // do `invalidateQueries`, e o TanStack 5 a aguarda antes de sair de `isPending`.
    arrastoEmCurso: aplicarArrasto.isPending ? (aplicarArrasto.variables ?? null) : null,
    salvarQuestoes: salvarQuestoes.mutateAsync,
    acrescentarArea: acrescentarArea.mutateAsync,
    isAcrescentandoArea: acrescentarArea.isPending,
    renomearArea: renomearArea.mutateAsync,
    excluirArea: excluirArea.mutate,
    reordenarAreas: reordenarAreas.mutate,
    isReordenandoAreas: reordenarAreas.isPending,
    acrescentarProva: acrescentarProva.mutate,
    isAcrescentandoProva: acrescentarProva.isPending,
    excluirProva: excluirProva.mutate,
    reordenarProvas: reordenarProvas.mutate,
    isReordenandoProvas: reordenarProvas.isPending,
    salvarRegra: salvarRegra.mutateAsync,
  };
}
