import { describe, it, expect, beforeEach, vi } from "vitest";
import { act, waitFor } from "@testing-library/react";
import {
  supabaseMock, setTableResult, setRpcResult, resetSupabaseMock, erroPostgrest, builderQueChamou, buildersDaTabela,
} from "@/test/supabase-mock";
import { renderHookWithProviders, createTestQueryClient } from "@/test/utils";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});
const { toastMock } = vi.hoisted(() => ({ toastMock: vi.fn() }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: toastMock }), toast: toastMock }));

import { useCargoAtribuicoes, mensagemErroAtribuicao, idsComTroca } from "@/hooks/useCargoAtribuicoes";

const A = (id: string, ordem: number) => ({ id, cargo_id: "c1", texto: `t${id}`, ordem });

beforeEach(() => {
  resetSupabaseMock();
  toastMock.mockClear();
  setTableResult("cargo_atribuicoes", { data: [A("a", 0), A("b", 1), A("c", 2)], error: null });
});

describe("useCargoAtribuicoes", () => {
  it("lista as do cargo, ordenadas por `ordem`", async () => {
    const { result } = renderHookWithProviders(() => useCargoAtribuicoes("c1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    const b = builderQueChamou("cargo_atribuicoes", "select");
    expect(b.eq).toHaveBeenCalledWith("cargo_id", "c1");
    expect(b.order).toHaveBeenCalledWith("ordem", { ascending: true });
    expect(result.current.atribuicoes.map((a) => a.id)).toEqual(["a", "b", "c"]);
  });

  it("sem cargo não consulta nada", () => {
    renderHookWithProviders(() => useCargoAtribuicoes(undefined));
    expect(buildersDaTabela("cargo_atribuicoes")).toHaveLength(0);
  });

  it("🔴 acrescentar vai pela RPC, SEM ordem (o banco põe no fim), com o texto aparado", async () => {
    const { result } = renderHookWithProviders(() => useCargoAtribuicoes("c1"));
    await act(async () => { await result.current.acrescentar("  Nova  "); });
    expect(supabaseMock.rpc).toHaveBeenCalledWith("acrescentar_atribuicao", { p_cargo_id: "c1", p_texto: "Nova" });
    expect(buildersDaTabela("cargo_atribuicoes").some((b) => b.insert.mock.calls.length > 0)).toBe(false);
  });

  it("editar manda SÓ o texto (E13), pelo id", async () => {
    const { result } = renderHookWithProviders(() => useCargoAtribuicoes("c1"));
    act(() => result.current.editar({ id: "b", texto: " Outro " }));
    await waitFor(() => expect(builderQueChamou("cargo_atribuicoes", "update").update).toHaveBeenCalledWith({ texto: "Outro" }));
    expect(builderQueChamou("cargo_atribuicoes", "update").eq).toHaveBeenCalledWith("id", "b");
  });

  it("excluir que a RLS escondeu (0 linhas) AVISA, não finge sucesso", async () => {
    setTableResult("cargo_atribuicoes", { data: [], error: null });
    const { result } = renderHookWithProviders(() => useCargoAtribuicoes("c1"));
    act(() => result.current.excluir("b"));
    await waitFor(() => expect(toastMock).toHaveBeenCalledWith(expect.objectContaining({
      description: expect.stringMatching(/Sem permissão/),
    })));
  });

  it("reordenar manda a lista inteira à RPC e invalida a contagem da listagem", async () => {
    const queryClient = createTestQueryClient();
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    const { result } = renderHookWithProviders(() => useCargoAtribuicoes("c1"), { queryClient });
    act(() => result.current.reordenar(["c", "a", "b"]));
    await waitFor(() => expect(supabaseMock.rpc).toHaveBeenCalledWith("reordenar_atribuicoes", { p_cargo_id: "c1", p_ids: ["c", "a", "b"] }));
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ["cargos", "com-uso"] }));
  });

  it("a recusa CA002 chega traduzida, sem o código", async () => {
    setRpcResult("reordenar_atribuicoes", {
      data: null,
      error: erroPostgrest("23514", "CA002: faltam 1 atribuição(ões) deste cargo na lista de reordenação — alguém acrescentou outra enquanto você ordenava. Recarregue a página e tente de novo."),
    });
    const { result } = renderHookWithProviders(() => useCargoAtribuicoes("c1"));
    act(() => result.current.reordenar(["a", "b"]));
    await waitFor(() => expect(toastMock).toHaveBeenCalledWith(expect.objectContaining({
      description: expect.stringMatching(/^faltam 1 atribuição/),
    })));
  });
});

describe("mensagemErroAtribuicao", () => {
  it("traduz as constraints e a RLS", () => {
    expect(mensagemErroAtribuicao('violates check constraint "chk_cargo_atribuicao_texto"')).toMatch(/em branco/);
    expect(mensagemErroAtribuicao('duplicate key value violates unique constraint "cargo_atribuicoes_cargo_ordem_key"')).toMatch(/ao mesmo tempo/);
    expect(mensagemErroAtribuicao("new row violates row-level security policy")).toMatch(/administrador/);
    expect(mensagemErroAtribuicao("Só um administrador pode reordenar as atribuições.")).toMatch(/administrador/);
  });
});

describe("idsComTroca", () => {
  const lista = [A("a", 0), A("b", 1), A("c", 2)];
  it("troca com a vizinha", () => {
    expect(idsComTroca(lista, "b", -1)).toEqual(["b", "a", "c"]);
    expect(idsComTroca(lista, "b", 1)).toEqual(["a", "c", "b"]);
  });
  it("nas pontas não há vizinha", () => {
    expect(idsComTroca(lista, "a", -1)).toBeNull();
    expect(idsComTroca(lista, "c", 1)).toBeNull();
    expect(idsComTroca(lista, "x", 1)).toBeNull();
  });
});
