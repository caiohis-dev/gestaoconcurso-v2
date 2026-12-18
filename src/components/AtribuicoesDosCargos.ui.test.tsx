/**
 * O painel do capítulo "Das Atribuições dos Cargos" (etapa 5, 2026-12-18).
 *
 * O que guarda: a ordem é a do Quadro I (a dos blocos no documento); o selo âmbar diz o mesmo
 * que o portão; cada cartão grava NA CÓPIA DO EDITAL (nunca no cadastro, nunca pelo upsert do
 * Quadro I); e carregando ou falhando NÃO parece "nenhum cargo".
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils";
import { builderQueChamou, buildersDaTabela, erroPostgrest, resetSupabaseMock, setTableResult, supabaseMock } from "@/test/supabase-mock";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }), toast: vi.fn() }));

import { AtribuicoesDosCargos } from "@/components/AtribuicoesDosCargos";

const CARGOS = [
  { id: "ec-v", cargo_id: "c-v", cargo_nome: "Vigia", descricao_sumaria: null },
  { id: "ec-m", cargo_id: "c-m", cargo_nome: "Médico", descricao_sumaria: "Presta assistência médica." },
];
const ATRIBUICOES = [
  { id: "a2", edital_cargo_id: "ec-v", texto: "Fechar o portão.", ordem: 1 },
  { id: "a1", edital_cargo_id: "ec-v", texto: "Rondar o prédio.", ordem: 0 },
];

beforeEach(() => {
  resetSupabaseMock();
  setTableResult("edital_cargos", { data: CARGOS, error: null });
  setTableResult("edital_cargo_atribuicoes", { data: ATRIBUICOES, error: null });
});

const montar = () => renderWithProviders(<AtribuicoesDosCargos editalId="ed-1" />);
const cartoes = () => screen.getAllByRole("button", { expanded: false }).map((b) => b.textContent);

describe("AtribuicoesDosCargos", () => {
  it("🔵 um cartão por cargo, na ordem ALFABÉTICA do Quadro I, com contagem e selo de pendência", async () => {
    montar();
    await screen.findByText("Vigia");
    expect(cartoes()).toEqual([
      "Médico0 atribuições· sem atribuição",
      "Vigia2 atribuições· sem descrição",
    ]);
  });

  it("aberto, mostra a descrição e as atribuições da CÓPIA, na ordem gravada", async () => {
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole("button", { name: /Vigia/ }));
    expect(screen.getByLabelText("Descrição sumária")).toHaveValue("");
    expect(screen.getByLabelText("Atribuição 1")).toHaveValue("Rondar o prédio.");
    expect(screen.getByLabelText("Atribuição 2")).toHaveValue("Fechar o portão.");
  });

  it("🔴 a descrição grava por UPDATE na linha do edital — sem upsert, sem tocar o cadastro", async () => {
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole("button", { name: /Vigia/ }));
    await user.type(screen.getByLabelText("Descrição sumária"), "Zela pelo patrimônio.");
    await user.tab();
    await waitFor(() => expect(builderQueChamou("edital_cargos", "update")).toBeTruthy());
    const b = builderQueChamou("edital_cargos", "update");
    expect(b.update).toHaveBeenCalledWith({ descricao_sumaria: "Zela pelo patrimônio." });
    expect(b.eq).toHaveBeenCalledWith("id", "ec-v");
    expect(buildersDaTabela("edital_cargos").some((x) => x.upsert.mock.calls.length > 0)).toBe(false);
    expect(supabaseMock.from).not.toHaveBeenCalledWith("cargos");
  });

  it("acrescentar manda à RPC do edital com a linha do cargo aberto", async () => {
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole("button", { name: /Médico/ }));
    await user.type(screen.getByLabelText("Nova atribuição"), "Atender pacientes.");
    await user.click(screen.getByRole("button", { name: /Acrescentar/ }));
    await waitFor(() =>
      expect(supabaseMock.rpc).toHaveBeenCalledWith("acrescentar_atribuicao_do_edital", {
        p_edital_cargo_id: "ec-m", p_texto: "Atender pacientes.",
      }),
    );
  });

  it("Quadro I vazio: manda incluir cargos lá", async () => {
    setTableResult("edital_cargos", { data: [], error: null });
    montar();
    expect(await screen.findByText(/Inclua cargos no/)).toBeInTheDocument();
  });

  it("🔴 carregando NÃO é Quadro I vazio", () => {
    montar();
    expect(screen.queryByText(/Inclua cargos no/)).toBeNull();
    expect(screen.queryByText(/sem atribuição/)).toBeNull();
  });

  it("🔴 falha nas atribuições NÃO é 'sem atribuição' — nem cartão aparece", async () => {
    setTableResult("edital_cargo_atribuicoes", { data: null, error: erroPostgrest("XX000", "boom") });
    montar();
    expect(await screen.findByText(/Não foi possível carregar as atribuições dos cargos/)).toBeInTheDocument();
    expect(screen.queryByText("Vigia")).toBeNull();
    expect(screen.queryByText(/sem atribuição/)).toBeNull();
  });

  it("🔴 falha no Quadro I NÃO é 'inclua cargos'", async () => {
    setTableResult("edital_cargos", { data: null, error: erroPostgrest("XX000", "boom") });
    montar();
    expect(await screen.findByText(/Não foi possível carregar as atribuições dos cargos/)).toBeInTheDocument();
    expect(screen.queryByText(/Inclua cargos no/)).toBeNull();
  });
});
