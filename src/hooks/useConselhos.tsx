import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

/**
 * O cadastro de conselhos de classe (tabela `conselhos_classe`, desde 2026-12-17).
 *
 * Antes era uma lista de 14 siglas escrita em quatro lugares (duas CHECKs e duas
 * constantes no código). Agora a tabela é a fonte única: o seletor do `CargoDialog`, o
 * checklist de investidura e o portão de exportação do edital leem daqui.
 *
 * 🔴 Quem barra é o BANCO: `cargos.conselho_classe_sigla` (coluna gerada) e
 * `documentos_investidura.conselho_exigido` têm FK RESTRICT para a sigla. Conselho em uso
 * não se exclui nem troca de sigla — e a tela não pré-confere, porque "leio e decido" é
 * corrida e a recusa do banco nomeia o obstáculo (`mensagemErroConselho`).
 */

export interface Conselho {
  sigla: string;
  nome: string;
  regional: string | null;
  unidade: string | null;
  endereco: string | null;
  telefone: string | null;
  email: string | null;
  site: string | null;
  observacao: string | null;
}

/** O que o formulário grava — tudo menos as colunas de auditoria. */
export type DadosConselho = Conselho;

const COLUNAS_CONSELHO = "sigla, nome, regional, unidade, endereco, telefone, email, site, observacao";

/**
 * Traduz a recusa do banco em instrução.
 *
 * ⚠️ Cada substring é ACOPLADA a um nome de constraint da migration `20261218000002`.
 * Renomeou lá, renomeie aqui — senão o erro chega cru na tela.
 */
export function mensagemErroConselho(mensagem: string): string {
  const m = mensagem.toLowerCase();
  if (m.includes("cargos_conselho_classe_sigla_fkey")) {
    return "Há cargo que exige este conselho. Troque o conselho desses cargos (em Cargos) antes de excluir ou mudar a sigla.";
  }
  if (m.includes("documentos_investidura_conselho_exigido_fkey")) {
    return "Há documento de investidura de algum edital que exige este conselho. Retire-o do checklist antes de excluir ou mudar a sigla.";
  }
  if (m.includes("conselhos_classe_sigla_sem_caixa_key") || m.includes("conselhos_classe_pkey")) {
    return "Já existe um conselho com essa sigla (a comparação ignora maiúsculas).";
  }
  if (m.includes("chk_conselho_sigla_nao_sentinela")) {
    return "\"NENHUM\" não pode ser sigla: ele é a declaração de que o cargo não exige conselho.";
  }
  if (m.includes("chk_conselho_sigla")) {
    return "A sigla deve ter de 2 a 10 letras, sem hífen, número ou espaço. A regional (ex.: COREN-RJ) tem campo próprio.";
  }
  if (m.includes("chk_conselho_nome")) return "O nome do conselho não pode ficar em branco.";
  if (m.includes("row-level security") || m.includes("permission denied")) {
    return "Sem permissão para alterar conselhos. É necessário ser administrador.";
  }
  return mensagem;
}

/** Vazio vira nulo: "sem telefone" não é a string vazia. */
function limpar(d: DadosConselho): DadosConselho {
  const ou = (v: string | null) => (v && v.trim() !== "" ? v.trim() : null);
  return {
    sigla: d.sigla.trim(),
    nome: d.nome.trim(),
    regional: ou(d.regional),
    unidade: ou(d.unidade),
    endereco: ou(d.endereco),
    telefone: ou(d.telefone),
    email: ou(d.email),
    site: ou(d.site),
    observacao: ou(d.observacao),
  };
}

/** Todos os conselhos, por sigla. */
export function useConselhos() {
  const query = useQuery({
    queryKey: ["conselhos_classe"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("conselhos_classe")
        .select(COLUNAS_CONSELHO)
        .order("sigla", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Conselho[];
    },
  });

  return {
    conselhos: query.data ?? [],
    // ⚠️ "Carregando" NÃO é "não há conselhos": o seletor do cargo e o checklist precisam
    // distinguir, senão oferecem nada (ou acusam nada) sobre um cadastro que só não chegou.
    isLoading: query.isLoading,
    error: query.error,
  };
}

export function useSalvarConselho() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const mutation = useMutation({
    /** `siglaOriginal` presente = edição daquela linha; ausente = cadastro novo. */
    mutationFn: async ({ siglaOriginal, dados }: { siglaOriginal?: string; dados: DadosConselho }) => {
      const linha = limpar(dados);
      if (siglaOriginal) {
        const { error } = await supabase
          .from("conselhos_classe")
          .update(linha)
          .eq("sigla", siglaOriginal);
        if (error) throw error;
      } else {
        const { data: auth } = await supabase.auth.getUser();
        const { error } = await supabase
          .from("conselhos_classe")
          .insert({ ...linha, created_by: auth.user?.id ?? null });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conselhos_classe"] });
      // A sigla aparece nos cargos e no checklist — que leem a própria tabela, mas o
      // catálogo de cargos guarda a sigla e pode ser exibido junto.
      queryClient.invalidateQueries({ queryKey: ["cargos"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao salvar conselho",
        description: mensagemErroConselho(error.message),
        variant: "destructive",
      });
    },
  });

  return { salvarConselho: mutation.mutateAsync, isSalvando: mutation.isPending };
}

export function useExcluirConselho() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const mutation = useMutation({
    mutationFn: async (sigla: string) => {
      // `.select()` devolve as linhas apagadas: zero linhas sem erro é a RLS escondendo a
      // linha (não-admin), e dizer "excluído" aí seria mentir.
      const { data, error } = await supabase
        .from("conselhos_classe")
        .delete()
        .eq("sigla", sigla)
        .select("sigla");
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error("permission denied: nenhuma linha excluída");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conselhos_classe"] });
      toast({ title: "Conselho excluído" });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao excluir conselho",
        description: mensagemErroConselho(error.message),
        variant: "destructive",
      });
    },
  });

  return { excluirConselho: mutation.mutateAsync, isExcluindo: mutation.isPending };
}
