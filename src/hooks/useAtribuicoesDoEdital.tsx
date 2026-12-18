/**
 * A cópia da descrição e das atribuições dos cargos de UM edital (2026-12-18).
 *
 * Tabela `edital_cargo_atribuicoes` (migration 20261218155620): importada do cadastro na
 * inclusão do cargo, editável no edital, sem ligação com o cadastro depois. É dela que o artigo
 * gerado do capítulo de atribuições escreve os blocos (`edital-atribuicoes.ts`, modelo 1.5).
 *
 * 🔴 `undefined` enquanto carrega — NUNCA uma lista vazia. Vazia, o documento montaria os
 * blocos sem as atribuições e o portão acusaria "cargo sem atribuição" em todos os cargos: a
 * armadilha "vazio enquanto carrega", a que mais se repetiu neste repo.
 */
import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEditalCargos } from "@/hooks/useEditalCargos";
import { mensagemErroAtribuicao } from "@/hooks/useCargoAtribuicoes";
import { useToast } from "@/hooks/use-toast";
import type { AtribuicaoDoEdital, DadosDasAtribuicoes } from "@/lib/edital-atribuicoes";

/** A chave da consulta — exportada porque `useEditalCargos` a invalida ao incluir e remover. */
export const chaveDasAtribuicoesDoEdital = (editalId: string | undefined) => ["edital_cargo_atribuicoes", editalId];

/** As atribuições copiadas de todos os cargos do edital, numa consulta só. */
export function useAtribuicoesDoEdital(editalId: string | undefined) {
  const query = useQuery({
    queryKey: chaveDasAtribuicoesDoEdital(editalId),
    queryFn: async () => {
      // O filtro pelo edital passa pela linha do cargo (`!inner`): a tabela não tem
      // `edital_id`, e a cópia pertence à linha de `edital_cargos`.
      const { data, error } = await supabase
        .from("edital_cargo_atribuicoes")
        .select("id, edital_cargo_id, texto, ordem, edital_cargos!inner(edital_id)")
        .eq("edital_cargos.edital_id", editalId!)
        .order("ordem", { ascending: true });
      if (error) throw error;
      return (data ?? []).map(
        (a): AtribuicaoDoEdital => ({ id: a.id, edital_cargo_id: a.edital_cargo_id, texto: a.texto, ordem: a.ordem }),
      );
    },
    enabled: !!editalId,
  });
  return { atribuicoes: query.data, isLoading: query.isLoading, error: query.error };
}

/**
 * Os cargos do Quadro I (na ordem dele) e as atribuições copiadas — o dado do artigo gerado.
 * `undefined` enquanto qualquer das duas consultas carrega.
 */
export function useDadosDasAtribuicoes(editalId: string | undefined): DadosDasAtribuicoes | undefined {
  const { cargosDoEdital, isLoading: carregandoCargos } = useEditalCargos(editalId);
  const { atribuicoes, isLoading: carregandoAtribuicoes } = useAtribuicoesDoEdital(editalId);
  return useMemo(() => {
    if (!editalId || carregandoCargos || carregandoAtribuicoes || atribuicoes === undefined) return undefined;
    return {
      cargos: cargosDoEdital.map((c) => ({ id: c.id, cargo_nome: c.cargo_nome, descricao_sumaria: c.descricao_sumaria })),
      atribuicoes,
    };
  }, [editalId, carregandoCargos, carregandoAtribuicoes, cargosDoEdital, atribuicoes]);
}

/**
 * As escritas na cópia do edital (etapa 5, 2026-12-18) — o molde de `useCargoAtribuicoes`.
 *
 * O que o banco garante, e por isso NÃO se repete aqui como `if` (bateria
 * `bateria-edital-cargo-atribuicoes.sql`): texto em branco recusado, acrescentar no FIM sob
 * trava da linha (por isso a RPC, que não manda `ordem`), reordenar em transação recusando
 * lista intrusa (CA001) ou incompleta (CA002), e só admin escreve.
 *
 * 🔴 A descrição grava por UPDATE só dela, e NUNCA pelo `salvar` do Quadro I: aquele tira a
 * descrição do payload de propósito (no upsert ela voltaria a ser a do cadastro, calada).
 */
export function useEdicaoDasAtribuicoesDoEdital(editalId: string | undefined) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const aoMudarAtribuicoes = () => queryClient.invalidateQueries({ queryKey: chaveDasAtribuicoesDoEdital(editalId) });
  const aoFalhar = (titulo: string) => (e: Error) =>
    toast({ title: titulo, description: mensagemErroAtribuicao(e.message), variant: "destructive" });

  const acrescentar = useMutation({
    mutationFn: async ({ editalCargoId, texto }: { editalCargoId: string; texto: string }) => {
      const { error } = await supabase.rpc("acrescentar_atribuicao_do_edital", {
        p_edital_cargo_id: editalCargoId,
        p_texto: texto.trim(),
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: aoMudarAtribuicoes,
    onError: aoFalhar("Erro ao acrescentar a atribuição"),
  });

  // E13: só o texto, e só da linha mexida.
  const editar = useMutation({
    mutationFn: async ({ id, texto }: { id: string; texto: string }) => {
      const { data, error } = await supabase
        .from("edital_cargo_atribuicoes").update({ texto: texto.trim() }).eq("id", id).select("id");
      if (error) throw new Error(error.message);
      // A RLS esconde a linha de quem não é admin, e o UPDATE "dá certo" sem mudar nada.
      if (!data || data.length === 0) throw new Error("permission denied");
    },
    onSuccess: aoMudarAtribuicoes,
    onError: aoFalhar("Erro ao salvar a atribuição"),
  });

  const excluir = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from("edital_cargo_atribuicoes").delete().eq("id", id).select("id");
      if (error) throw new Error(error.message);
      if (!data || data.length === 0) throw new Error("permission denied");
    },
    onSuccess: aoMudarAtribuicoes,
    onError: aoFalhar("Erro ao excluir a atribuição"),
  });

  const reordenar = useMutation({
    mutationFn: async ({ editalCargoId, ids }: { editalCargoId: string; ids: string[] }) => {
      const { error } = await supabase.rpc("reordenar_atribuicoes_do_edital", {
        p_edital_cargo_id: editalCargoId,
        p_ids: ids,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: aoMudarAtribuicoes,
    onError: aoFalhar("Erro ao mudar a ordem"),
  });

  const salvarDescricao = useMutation({
    mutationFn: async ({ editalCargoId, texto }: { editalCargoId: string; texto: string }) => {
      const limpo = texto.trim();
      const { data, error } = await supabase
        .from("edital_cargos")
        .update({ descricao_sumaria: limpo === "" ? null : limpo })
        .eq("id", editalCargoId)
        .select("id");
      if (error) throw new Error(error.message);
      if (!data || data.length === 0) throw new Error("permission denied");
    },
    // A descrição mora na linha do Quadro I: é essa consulta que relê.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["edital_cargos", editalId] }),
    onError: aoFalhar("Erro ao salvar a descrição"),
  });

  return {
    acrescentar: acrescentar.mutateAsync,
    isAcrescentando: acrescentar.isPending,
    editar: editar.mutate,
    excluir: excluir.mutate,
    reordenar: reordenar.mutate,
    isReordenando: reordenar.isPending,
    salvarDescricao: salvarDescricao.mutateAsync,
    isSalvandoDescricao: salvarDescricao.isPending,
  };
}
