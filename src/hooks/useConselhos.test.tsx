/**
 * O cadastro de conselhos de classe (2026-12-17).
 *
 * ⚠️ O que este arquivo NÃO prova: que o banco recusa conselho em uso, sigla com hífen,
 * 'NENHUM' ou repetição sem caixa. Isso é FK/CHECK/índice, e a suíte mocka o Supabase —
 * está em `docs/bateria-conselhos-classe.sql`. Aqui se prova o que é do cliente: que a
 * recusa do banco chega TRADUZIDA, que vazio vira nulo e que edição atinge a linha certa.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { act, waitFor } from "@testing-library/react";
import {
  setTableResult,
  resetSupabaseMock,
  erroPostgrest,
  builderQueChamou,
  buildersDaTabela,
} from "@/test/supabase-mock";
import { renderHookWithProviders } from "@/test/utils";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});

const { toastMock } = vi.hoisted(() => ({ toastMock: vi.fn() }));
vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: toastMock }),
  toast: toastMock,
}));

import {
  useConselhos,
  useSalvarConselho,
  useExcluirConselho,
  mensagemErroConselho,
  type DadosConselho,
} from "@/hooks/useConselhos";

const COREN: DadosConselho = {
  sigla: "COREN",
  nome: "Conselho Regional de Enfermagem",
  regional: "COREN-RJ",
  unidade: "Subseção de Volta Redonda",
  endereco: "Largo 9 de Abril, 27",
  telefone: "(24) 3342-7210",
  email: "voltaredonda@coren-rj.org.br",
  site: "https://www.coren-rj.org.br",
  observacao: null,
};

const descricoes = () => toastMock.mock.calls.map((c) => (c[0] as { description?: string }).description ?? "");

beforeEach(() => {
  resetSupabaseMock();
  toastMock.mockClear();
});

describe("useConselhos — a listagem", () => {
  it("lê de conselhos_classe, por sigla", async () => {
    setTableResult("conselhos_classe", { data: [COREN], error: null });
    const { result } = renderHookWithProviders(() => useConselhos());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.conselhos).toEqual([COREN]);
    expect(buildersDaTabela("conselhos_classe")[0].order).toHaveBeenCalledWith("sigla", { ascending: true });
  });

  it("⚠️ carregando NÃO é lista vazia", () => {
    setTableResult("conselhos_classe", { data: [COREN], error: null });
    const { result } = renderHookWithProviders(() => useConselhos());
    expect(result.current.isLoading).toBe(true);
    expect(result.current.conselhos).toEqual([]);
  });
});

describe("useSalvarConselho", () => {
  it("cadastro novo é INSERT, com vazio virando nulo e o autor gravado", async () => {
    setTableResult("conselhos_classe", { data: null, error: null });
    const { result } = renderHookWithProviders(() => useSalvarConselho());
    await act(() =>
      result.current.salvarConselho({
        dados: { ...COREN, sigla: " CAU ", nome: "Conselho de Arquitetura e Urbanismo", telefone: "   ", observacao: "" },
      }),
    );
    expect(builderQueChamou("conselhos_classe", "insert").insert).toHaveBeenCalledWith(
      expect.objectContaining({
        sigla: "CAU",
        nome: "Conselho de Arquitetura e Urbanismo",
        telefone: null,
        observacao: null,
        created_by: "user-teste-1",
      }),
    );
  });

  it("edição é UPDATE da linha da sigla ORIGINAL", async () => {
    setTableResult("conselhos_classe", { data: null, error: null });
    const { result } = renderHookWithProviders(() => useSalvarConselho());
    await act(() => result.current.salvarConselho({ siglaOriginal: "COREN", dados: { ...COREN, telefone: "(24) 1111-1111" } }));
    const b = builderQueChamou("conselhos_classe", "update");
    expect(b.update).toHaveBeenCalledWith(expect.objectContaining({ telefone: "(24) 1111-1111" }));
    expect(b.eq).toHaveBeenCalledWith("sigla", "COREN");
  });

  it("🔴 sigla repetida chega traduzida, e a mutação rejeita (o diálogo fica aberto)", async () => {
    setTableResult("conselhos_classe", {
      data: null,
      error: erroPostgrest("23505", 'duplicate key value violates unique constraint "conselhos_classe_sigla_sem_caixa_key"'),
    });
    const { result } = renderHookWithProviders(() => useSalvarConselho());
    await expect(act(() => result.current.salvarConselho({ dados: COREN }))).rejects.toBeTruthy();
    await waitFor(() => expect(descricoes()).toEqual([expect.stringMatching(/já existe um conselho com essa sigla/i)]));
  });
});

describe("useExcluirConselho", () => {
  it("🔴 conselho exigido por cargo: a recusa da FK diz ONDE trocar", async () => {
    setTableResult("conselhos_classe", {
      data: null,
      error: erroPostgrest(
        "23503",
        'update or delete on table "conselhos_classe" violates foreign key constraint "cargos_conselho_classe_sigla_fkey" on table "cargos"',
      ),
    });
    const { result } = renderHookWithProviders(() => useExcluirConselho());
    await expect(act(() => result.current.excluirConselho("COREN"))).rejects.toBeTruthy();
    await waitFor(() => expect(descricoes()).toEqual([expect.stringMatching(/cargo que exige este conselho.*em Cargos/i)]));
  });

  it("🔴 zero linhas apagadas sem erro NÃO é sucesso (a RLS escondeu a linha)", async () => {
    setTableResult("conselhos_classe", { data: [], error: null });
    const { result } = renderHookWithProviders(() => useExcluirConselho());
    await expect(act(() => result.current.excluirConselho("COREN"))).rejects.toBeTruthy();
    expect(toastMock).not.toHaveBeenCalledWith(expect.objectContaining({ title: "Conselho excluído" }));
    await waitFor(() => expect(descricoes()).toEqual([expect.stringMatching(/sem permissão/i)]));
  });

  it("⭐ CONTROLE POSITIVO: sem uso, exclui e avisa", async () => {
    setTableResult("conselhos_classe", { data: [{ sigla: "COREN" }], error: null });
    const { result } = renderHookWithProviders(() => useExcluirConselho());
    await act(() => result.current.excluirConselho("COREN"));
    expect(builderQueChamou("conselhos_classe", "delete").eq).toHaveBeenCalledWith("sigla", "COREN");
    expect(toastMock).toHaveBeenCalledWith(expect.objectContaining({ title: "Conselho excluído" }));
  });
});

describe("mensagemErroConselho — cada constraint da migration tem tradução", () => {
  it.each([
    ["documentos_investidura_conselho_exigido_fkey", /documento de investidura/i],
    ["chk_conselho_sigla_nao_sentinela", /NENHUM/],
    ['new row violates check constraint "chk_conselho_sigla"', /de 2 a 10 letras/i],
    ["chk_conselho_nome", /nome do conselho/i],
    ["conselhos_classe_pkey", /já existe/i],
    ["new row violates row-level security policy", /administrador/i],
  ])("%s", (msg, esperado) => {
    expect(mensagemErroConselho(msg)).toMatch(esperado);
  });

  it("🔴 a sentinela NÃO cai no ramo genérico da sigla (o nome de uma contém o da outra)", () => {
    expect(mensagemErroConselho("chk_conselho_sigla_nao_sentinela")).not.toMatch(/2 a 10 letras/);
  });
});
