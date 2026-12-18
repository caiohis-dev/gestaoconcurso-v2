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
import { renderHookWithProviders } from "@/test/utils";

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
    for (const c of ["cargo_nome", "cargo_escolaridade_minima", "cargo_conselho_classe_obrigatorio"]) {
      expect(colunas).toContain(c);
    }
    expect(result.current.cargosDoEdital[0].cargo_nome).toBe("Enfermeiro");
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
