/**
 * `useEditalCargos` e a CÓPIA do cargo no edital (decisão do usuário, 2026-12-18).
 *
 * O banco copia nome, escolaridade e conselho na inclusão e recusa editá-los (EC001). O hook
 * guarda dois lados disso: a leitura TRAZ a cópia (é dela que o edital tira o nome), e a
 * gravação NUNCA a manda — no ON CONFLICT do upsert o valor "novo" da cópia já viria do
 * catálogo, e salvar uma vaga atualizaria o nome calado se a recusa do banco sumisse.
 */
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

import { useEditalCargos } from "@/hooks/useEditalCargos";

const LINHA = {
  id: "ec-1", cargo_id: "c-1", cargo_nome: "Enfermeiro", cargo_escolaridade_minima: "SUPERIOR",
  cargo_conselho_classe_obrigatorio: "COREN", vagas_total: 10,
  descricao_sumaria: "Presta assistência de enfermagem, editada neste edital.",
};

beforeEach(() => {
  resetSupabaseMock();
  toastMock.mockClear();
  setTableResult("edital_cargos", { data: [LINHA], error: null });
});

describe("useEditalCargos — a cópia do cargo", () => {
  it("🔴 a leitura pede as três colunas da cópia", async () => {
    const { result } = renderHookWithProviders(() => useEditalCargos("ed-1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    const colunas = builderQueChamou("edital_cargos", "select").select.mock.calls[0][0] as string;
    for (const c of ["cargo_nome", "cargo_escolaridade_minima", "cargo_conselho_classe_obrigatorio", "descricao_sumaria"]) {
      expect(colunas).toContain(c);
    }
    expect(result.current.cargosDoEdital[0].cargo_nome).toBe("Enfermeiro");
  });

  it("🔵 o Quadro I vem em ordem ALFABÉTICA pelo nome do edital (decisão do usuário, 18/12)", async () => {
    // O banco devolve sem ordem garantida; antes, salvar uma vaga podia embaralhar o quadro.
    setTableResult("edital_cargos", {
      data: [
        { ...LINHA, id: "ec-3", cargo_id: "c-3", cargo_nome: "Professor" },
        { ...LINHA, id: "ec-1", cargo_id: "c-1", cargo_nome: "Agente de Saúde" },
        { ...LINHA, id: "ec-2", cargo_id: "c-2", cargo_nome: "Enfermeiro" },
      ],
      error: null,
    });
    const { result } = renderHookWithProviders(() => useEditalCargos("ed-1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.cargosDoEdital.map((c) => c.cargo_nome)).toEqual(["Agente de Saúde", "Enfermeiro", "Professor"]);
  });

  it("🔴 salvar com a linha INTEIRA não manda a cópia — só o resto", async () => {
    const { result } = renderHookWithProviders(() => useEditalCargos("ed-1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => result.current.salvar({ ...LINHA, vagas_total: 12 }));
    await waitFor(() => expect(builderQueChamou("edital_cargos", "upsert")).toBeTruthy());
    const payload = buildersDaTabela("edital_cargos").flatMap((b) => b.upsert.mock.calls)[0][0];
    expect(payload).not.toHaveProperty("cargo_nome");
    expect(payload).not.toHaveProperty("cargo_escolaridade_minima");
    expect(payload).not.toHaveProperty("cargo_conselho_classe_obrigatorio");
    // 🔴 2026-12-18: a descrição é editável no edital, então o banco NÃO recusaria — o upsert
    // a trocaria pela do catálogo, calado. Só este teste guarda isso.
    expect(payload).not.toHaveProperty("descricao_sumaria");
    // controle positivo: o que é do edital vai
    expect(payload).toMatchObject({ cargo_id: "c-1", vagas_total: 12, edital_id: "ed-1" });
  });

  it("puxarDoCadastro chama a RPC com o id da linha e avisa o sucesso", async () => {
    setRpcResult("puxar_cargo_do_cadastro", { data: null, error: null });
    const { result } = renderHookWithProviders(() => useEditalCargos("ed-1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => result.current.puxarDoCadastro("ec-1"));
    await waitFor(() => expect(toastMock).toHaveBeenCalledWith({ title: "Cargo atualizado a partir do cadastro" }));
    expect(supabaseMock.rpc).toHaveBeenCalledWith("puxar_cargo_do_cadastro", { p_edital_cargo_id: "ec-1" });
  });

  it("a recusa da cópia (EC001) chega inteira ao usuário", async () => {
    const msg = 'Nome, escolaridade e conselho do cargo no edital são a cópia feita na inclusão e não se editam. Para trazer o cadastro atual, use "Puxar do cadastro" no Quadro I do edital.';
    setRpcResult("puxar_cargo_do_cadastro", { data: null, error: erroPostgrest("EC001", msg) });
    const { result } = renderHookWithProviders(() => useEditalCargos("ed-1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => result.current.puxarDoCadastro("ec-1"));
    await waitFor(() => expect(toastMock).toHaveBeenCalledWith(expect.objectContaining({ description: msg })));
  });
});

describe("useEditalCargos — incluir e remover mexem nas atribuições (etapa 5, 2026-12-18)", () => {
  // 🔴 O achado: o banco copia as atribuições na inclusão e as apaga na remoção, mas só o
  // Quadro I relia — o cargo recém-incluído aparecia na prévia SEM atribuições, com o portão
  // acusando "cargo sem atribuição", até a janela perder e ganhar foco.
  const montar = () => {
    const queryClient = createTestQueryClient();
    const espiao = vi.spyOn(queryClient, "invalidateQueries");
    const r = renderHookWithProviders(() => useEditalCargos("ed-1"), { queryClient });
    const invalidou = (chave: unknown[]) =>
      espiao.mock.calls.some(([f]) => JSON.stringify((f as { queryKey: unknown[] }).queryKey) === JSON.stringify(chave));
    return { ...r, invalidou };
  };

  it("🔴 incluir relê as atribuições do edital — o banco acabou de copiá-las", async () => {
    const { result, invalidou } = montar();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => result.current.salvar({ cargo_id: "c-9" }));
    await waitFor(() => expect(invalidou(["edital_cargo_atribuicoes", "ed-1"])).toBe(true));
    expect(invalidou(["edital_cargos", "ed-1"])).toBe(true);
  });

  it("🔴 remover relê as atribuições — o CASCADE as levou", async () => {
    const { result, invalidou } = montar();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => result.current.remover("ec-1"));
    await waitFor(() => expect(invalidou(["edital_cargo_atribuicoes", "ed-1"])).toBe(true));
    expect(builderQueChamou("edital_cargos", "delete").select).toHaveBeenCalledWith("id");
  });

  it("🔴 remover que não apaga nada (RLS escondeu a linha) é ERRO, não sucesso", async () => {
    const { result, invalidou } = montar();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    setTableResult("edital_cargos", { data: [], error: null });
    act(() => result.current.remover("ec-1"));
    await waitFor(() => expect(toastMock).toHaveBeenCalled());
    expect(toastMock.mock.calls[0][0]).toMatchObject({
      title: "Erro ao remover o cargo",
      description: expect.stringMatching(/não foi removido/),
      variant: "destructive",
    });
    expect(invalidou(["edital_cargo_atribuicoes", "ed-1"])).toBe(false);
  });
});
