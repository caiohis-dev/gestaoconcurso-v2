/**
 * `useEdital.alternarInclusao` — a chave "Incluir" do capítulo (2026-12-18).
 *
 * 🔴 O defeito: a chave chamava `gravarCapitulo({ ...capitulo, incluido })`, um upsert que manda
 * `ordem` junto — a posição lida ANTES. Se o capítulo tinha sido reordenado em outra aba, ligar
 * ou desligar desfazia a reordenação, calado. Agora: linha existente → UPDATE só de `incluido`.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { act, waitFor } from "@testing-library/react";
import {
  setTableResult, setTableResultSequence, resetSupabaseMock, buildersDaTabela, erroPostgrest,
} from "@/test/supabase-mock";
import { renderHookWithProviders } from "@/test/utils";
import type { CapituloResolvido } from "@/lib/edital-numeracao";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }), toast: vi.fn() }));

import { useEdital } from "@/hooks/useEdital";

const CAP = { chave: "prova_de_titulos", ordem: 7, incluido: false } as unknown as CapituloResolvido;
const chamadas = (metodo: "update" | "insert" | "upsert") =>
  buildersDaTabela("edital_capitulos").flatMap((b) => b[metodo].mock.calls.map((c) => c[0]));

beforeEach(() => {
  resetSupabaseMock();
  setTableResult("editais", { data: { id: "ed-1", nome: "E" }, error: null });
});

describe("alternarInclusao", () => {
  it("🔴 linha existente: UPDATE só de `incluido` — a posição NÃO vai", async () => {
    // a releitura dos capítulos e depois o UPDATE...select, que devolve a linha
    setTableResult("edital_capitulos", { data: [{ chave: "prova_de_titulos" }], error: null });
    const { result } = renderHookWithProviders(() => useEdital("ed-1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(() => result.current.alternarInclusao({ cap: CAP, incluido: true }));
    expect(chamadas("update")).toEqual([{ incluido: true }]);
    expect(chamadas("insert")).toEqual([]);
    expect(chamadas("upsert")).toEqual([]);
  });

  it("controle: sem linha, INSERT com a posição do catálogo (ordem é NOT NULL)", async () => {
    setTableResultSequence("edital_capitulos", [
      { data: [], error: null }, // a leitura dos capítulos
      { data: [], error: null }, // o UPDATE não achou linha
      { data: null, error: null }, // o INSERT
    ]);
    const { result } = renderHookWithProviders(() => useEdital("ed-1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(() => result.current.alternarInclusao({ cap: CAP, incluido: true }));
    expect(chamadas("insert")[0]).toMatchObject({ edital_id: "ed-1", chave: "prova_de_titulos", ordem: 7, incluido: true });
  });

  it("a recusa REJEITA a promessa — é o que faz a chave desvirar", async () => {
    setTableResultSequence("edital_capitulos", [
      { data: [], error: null },
      { data: null, error: erroPostgrest("42501", "permission denied") },
    ]);
    const { result } = renderHookWithProviders(() => useEdital("ed-1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await expect(result.current.alternarInclusao({ cap: CAP, incluido: true })).rejects.toBeTruthy();
  });
});
