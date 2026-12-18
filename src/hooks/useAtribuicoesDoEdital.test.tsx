/**
 * A leitura da cópia das atribuições do edital (2026-12-18, modelo 1.5).
 *
 * O que guarda: a consulta filtra pelo edital ATRAVÉS da linha do cargo (a tabela não tem
 * `edital_id`), e carregando NÃO é lista vazia — vazia, o portão acusaria "cargo sem
 * atribuição" em todos os cargos no primeiro frame.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { act, waitFor } from "@testing-library/react";
import { setTableResult, setRpcResult, resetSupabaseMock, builderQueChamou, supabaseMock, erroPostgrest } from "@/test/supabase-mock";
import { renderHookWithProviders } from "@/test/utils";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});
const { toastMock } = vi.hoisted(() => ({ toastMock: vi.fn() }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: toastMock }), toast: toastMock }));

import {
  useAtribuicoesDoEdital, useDadosDasAtribuicoes, useEdicaoDasAtribuicoesDoEdital,
} from "@/hooks/useAtribuicoesDoEdital";
import { mensagemErroAtribuicao } from "@/hooks/useCargoAtribuicoes";

const ATRIBUICOES = [
  { id: "a1", edital_cargo_id: "ec-2", texto: "Atender.", ordem: 0, edital_cargos: { edital_id: "ed-1" } },
  { id: "a2", edital_cargo_id: "ec-1", texto: "Vigiar.", ordem: 0, edital_cargos: { edital_id: "ed-1" } },
];
const CARGOS = [
  { id: "ec-2", cargo_id: "c-2", cargo_nome: "Vigia", descricao_sumaria: null },
  { id: "ec-1", cargo_id: "c-1", cargo_nome: "Médico", descricao_sumaria: "Atende." },
];

beforeEach(() => {
  resetSupabaseMock();
  toastMock.mockClear();
  setTableResult("edital_cargo_atribuicoes", { data: ATRIBUICOES, error: null });
  setTableResult("edital_cargos", { data: CARGOS, error: null });
});

describe("useAtribuicoesDoEdital", () => {
  it("filtra pelo edital através da linha do cargo, em ordem, e devolve só as colunas da cópia", async () => {
    const { result } = renderHookWithProviders(() => useAtribuicoesDoEdital("ed-1"));
    await waitFor(() => expect(result.current.atribuicoes).toBeDefined());
    const b = builderQueChamou("edital_cargo_atribuicoes", "select");
    expect(b.select.mock.calls[0][0]).toContain("edital_cargos!inner(edital_id)");
    expect(b.eq).toHaveBeenCalledWith("edital_cargos.edital_id", "ed-1");
    expect(b.order).toHaveBeenCalledWith("ordem", { ascending: true });
    expect(result.current.atribuicoes![0]).toEqual({ id: "a1", edital_cargo_id: "ec-2", texto: "Atender.", ordem: 0 });
  });

  it("🔴 carregando é `undefined`, NUNCA lista vazia", () => {
    const { result } = renderHookWithProviders(() => useAtribuicoesDoEdital("ed-1"));
    expect(result.current.atribuicoes).toBeUndefined();
  });
});

describe("useDadosDasAtribuicoes", () => {
  it("junta os cargos NA ORDEM DO QUADRO I (alfabética) com a descrição copiada", async () => {
    const { result } = renderHookWithProviders(() => useDadosDasAtribuicoes("ed-1"));
    await waitFor(() => expect(result.current).toBeDefined());
    expect(result.current!.cargos).toEqual([
      { id: "ec-1", cargo_nome: "Médico", descricao_sumaria: "Atende." },
      { id: "ec-2", cargo_nome: "Vigia", descricao_sumaria: null },
    ]);
    expect(result.current!.atribuicoes).toHaveLength(2);
  });

  it("🔴 `undefined` enquanto carrega", () => {
    const { result } = renderHookWithProviders(() => useDadosDasAtribuicoes("ed-1"));
    expect(result.current).toBeUndefined();
  });
});

describe("useEdicaoDasAtribuicoesDoEdital — as escritas na cópia (etapa 5)", () => {
  const montar = () => renderHookWithProviders(() => useEdicaoDasAtribuicoesDoEdital("ed-1"));

  it("acrescentar vai pela RPC do edital, aparado e SEM ordem (o banco põe no fim)", async () => {
    const { result } = montar();
    await act(() => result.current.acrescentar({ editalCargoId: "ec-1", texto: "  Rondar.  " }));
    expect(supabaseMock.rpc).toHaveBeenCalledWith("acrescentar_atribuicao_do_edital", {
      p_edital_cargo_id: "ec-1", p_texto: "Rondar.",
    });
  });

  it("reordenar manda a lista inteira à RPC do edital", async () => {
    const { result } = montar();
    act(() => result.current.reordenar({ editalCargoId: "ec-1", ids: ["a2", "a1"] }));
    await waitFor(() =>
      expect(supabaseMock.rpc).toHaveBeenCalledWith("reordenar_atribuicoes_do_edital", {
        p_edital_cargo_id: "ec-1", p_ids: ["a2", "a1"],
      }),
    );
  });

  it("editar manda SÓ o texto, da linha mexida, e confere que gravou (E13)", async () => {
    const { result } = montar();
    act(() => result.current.editar({ id: "a1", texto: " Atender bem. " }));
    await waitFor(() => expect(builderQueChamou("edital_cargo_atribuicoes", "update")).toBeTruthy());
    const b = builderQueChamou("edital_cargo_atribuicoes", "update");
    expect(b.update).toHaveBeenCalledWith({ texto: "Atender bem." });
    expect(b.eq).toHaveBeenCalledWith("id", "a1");
    expect(b.select).toHaveBeenCalledWith("id");
  });

  it("🔴 excluir que não apaga nada (RLS) é ERRO com a mensagem de permissão", async () => {
    setTableResult("edital_cargo_atribuicoes", { data: [], error: null });
    const { result } = montar();
    act(() => result.current.excluir("a1"));
    await waitFor(() => expect(toastMock).toHaveBeenCalled());
    expect(toastMock.mock.calls[0][0]).toMatchObject({
      title: "Erro ao excluir a atribuição",
      description: "Sem permissão para alterar atribuições. É necessário ser administrador.",
    });
  });

  it("🔴 a descrição grava por UPDATE só dela na linha do edital — nunca pelo upsert do Quadro I", async () => {
    const { result } = montar();
    await act(() => result.current.salvarDescricao({ editalCargoId: "ec-1", texto: "  Atende.  " }));
    const b = builderQueChamou("edital_cargos", "update");
    expect(b.update).toHaveBeenCalledWith({ descricao_sumaria: "Atende." });
    expect(b.eq).toHaveBeenCalledWith("id", "ec-1");
    expect(b.upsert).not.toHaveBeenCalled();
  });

  it("descrição esvaziada grava NULL (o banco recusaria só espaços)", async () => {
    const { result } = montar();
    await act(() => result.current.salvarDescricao({ editalCargoId: "ec-1", texto: "   " }));
    expect(builderQueChamou("edital_cargos", "update").update).toHaveBeenCalledWith({ descricao_sumaria: null });
  });

  it("recusa da RPC chega traduzida, e acrescentar REJEITA (o texto fica no campo)", async () => {
    setRpcResult("acrescentar_atribuicao_do_edital", {
      data: null,
      error: erroPostgrest("23514", 'new row violates check constraint "chk_edital_cargo_atribuicao_texto"'),
    });
    const { result } = montar();
    await expect(
      act(() => result.current.acrescentar({ editalCargoId: "ec-1", texto: "x" })),
    ).rejects.toThrow();
    await waitFor(() => expect(toastMock).toHaveBeenCalled());
    expect(toastMock.mock.calls[0][0].description).toBe("A atribuição não pode ficar em branco.");
  });
});

describe("mensagemErroAtribuicao — as constraints da cópia do edital", () => {
  it("🔴 os nomes do edital são traduzidos como os do cadastro — antes chegavam crus", () => {
    expect(mensagemErroAtribuicao('violates "chk_edital_cargo_atribuicao_texto"')).toBe("A atribuição não pode ficar em branco.");
    expect(mensagemErroAtribuicao('duplicate key "edital_cargo_atribuicoes_linha_ordem_key"')).toMatch(/Outra pessoa mexeu/);
    expect(mensagemErroAtribuicao('violates "chk_edital_cargo_descricao_sumaria"')).toMatch(/descrição não pode ser só espaços/);
  });

  it("controle: as do cadastro seguem traduzidas", () => {
    expect(mensagemErroAtribuicao('violates "chk_cargo_atribuicao_texto"')).toBe("A atribuição não pode ficar em branco.");
    expect(mensagemErroAtribuicao('duplicate key "cargo_atribuicoes_cargo_ordem_key"')).toMatch(/Outra pessoa mexeu/);
  });
});
