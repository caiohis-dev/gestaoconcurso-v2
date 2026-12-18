import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils";
import { supabaseMock, setTableResult, setTableResultSequence, resetSupabaseMock, builderQueChamou, buildersDaTabela } from "@/test/supabase-mock";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }), toast: vi.fn() }));

import { AtribuicoesDialog } from "@/components/AtribuicoesDialog";

const CARGO = { id: "c1", nome: "ENGENHEIRO" };
const LISTA = [
  { id: "a", cargo_id: "c1", texto: "Projetar", ordem: 0 },
  { id: "b", cargo_id: "c1", texto: "Fiscalizar", ordem: 1 },
  { id: "c", cargo_id: "c1", texto: "Laudar", ordem: 2 },
];

const abrir = () => {
  renderWithProviders(<AtribuicoesDialog cargo={CARGO} onOpenChange={vi.fn()} />);
  return userEvent.setup();
};
const rpcs = (nome: string) => supabaseMock.rpc.mock.calls.filter((c) => c[0] === nome);

beforeEach(() => {
  resetSupabaseMock();
  setTableResult("cargo_atribuicoes", { data: LISTA, error: null });
  setTableResult("cargos", { data: { descricao_sumaria: "Projeta e fiscaliza obras." }, error: null });
});

const updatesDeCargos = () =>
  buildersDaTabela("cargos").flatMap((b) => b.update.mock.calls.map((c) => c[0]));

describe("AtribuicoesDialog — a descrição sumária (2026-12-18)", () => {
  it("mostra a descrição gravada acima da lista, e o título nomeia as duas coisas", async () => {
    abrir();
    expect(await screen.findByLabelText("Descrição sumária")).toHaveValue("Projeta e fiscaliza obras.");
    expect(screen.getByText("Descrição e atribuições — ENGENHEIRO")).toBeInTheDocument();
    expect(builderQueChamou("cargos", "select").eq).toHaveBeenCalledWith("id", "c1");
  });

  it("grava ao sair, só se mudou — e manda SÓ a descrição (E13)", async () => {
    setTableResultSequence("cargos", [
      { data: { descricao_sumaria: "Antiga." }, error: null },
      { data: [{ id: "c1" }], error: null },
      { data: { descricao_sumaria: "Nova." }, error: null },
    ]);
    const user = abrir();
    const campo = await screen.findByLabelText("Descrição sumária");
    await waitFor(() => expect(campo).toHaveValue("Antiga."));
    await user.click(campo);
    await user.tab(); // saiu sem mudar
    expect(updatesDeCargos()).toEqual([]);

    await user.clear(campo);
    await user.type(campo, "  Nova.  ");
    await user.tab();
    await waitFor(() => expect(updatesDeCargos()).toEqual([{ descricao_sumaria: "Nova." }]));
    // depois de gravar, o campo mostra o que o banco guardou
    await waitFor(() => expect(screen.getByLabelText("Descrição sumária")).toHaveValue("Nova."));
  });

  it("🔵 esvaziar APAGA (grava null) — o contrário da atribuição, de propósito", async () => {
    setTableResultSequence("cargos", [
      { data: { descricao_sumaria: "Antiga." }, error: null },
      { data: [{ id: "c1" }], error: null },
      { data: { descricao_sumaria: null }, error: null },
    ]);
    const user = abrir();
    const campo = await screen.findByLabelText("Descrição sumária");
    await waitFor(() => expect(campo).toHaveValue("Antiga."));
    await user.clear(campo);
    await user.tab();
    await waitFor(() => expect(updatesDeCargos()).toEqual([{ descricao_sumaria: null }]));
  });

  it("🔴 falha ao gravar NÃO apaga o que a pessoa digitou", async () => {
    setTableResultSequence("cargos", [
      { data: { descricao_sumaria: null }, error: null },
      { data: null, error: { message: "permission denied", code: "42501" } as never },
    ]);
    const user = abrir();
    const campo = await screen.findByLabelText("Descrição sumária");
    await user.type(campo, "Texto que não gravou.");
    await user.tab();
    await waitFor(() => expect(updatesDeCargos()).toHaveLength(1));
    await waitFor(() => expect(screen.getByLabelText("Descrição sumária")).not.toBeDisabled());
    expect(screen.getByLabelText("Descrição sumária")).toHaveValue("Texto que não gravou.");
  });

  it("🔴 falha de carga da descrição NÃO é descrição vazia — não há campo para reescrever", async () => {
    setTableResult("cargos", { data: null, error: { message: "boom", code: "500" } as never });
    abrir();
    expect(await screen.findByText(/Não foi possível carregar a descrição/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Descrição sumária")).toBeNull();
    // a lista de atribuições segue de pé: as duas leituras são independentes
    expect(await screen.findByLabelText("Atribuição 1")).toHaveValue("Projetar");
  });
});

describe("AtribuicoesDialog", () => {
  it("mostra as atribuições numeradas, na ordem", async () => {
    abrir();
    expect(await screen.findByLabelText("Atribuição 1")).toHaveValue("Projetar");
    expect(screen.getByLabelText("Atribuição 2")).toHaveValue("Fiscalizar");
    expect(screen.getByLabelText("Atribuição 3")).toHaveValue("Laudar");
  });

  it("lista vazia diz que não há nenhuma — e o campo de acrescentar está lá", async () => {
    setTableResult("cargo_atribuicoes", { data: [], error: null });
    abrir();
    expect(await screen.findByText(/Nenhuma atribuição cadastrada/)).toBeInTheDocument();
    expect(screen.getByLabelText("Nova atribuição")).toBeInTheDocument();
  });

  it("🔴 falha de carga NÃO é lista vazia — e não oferece acrescentar", async () => {
    setTableResult("cargo_atribuicoes", { data: null, error: { message: "boom", code: "500" } as never });
    abrir();
    expect(await screen.findByText(/Não foi possível carregar/)).toBeInTheDocument();
    expect(screen.queryByText(/Nenhuma atribuição cadastrada/)).toBeNull();
    expect(screen.queryByLabelText("Nova atribuição")).toBeNull();
  });

  it("acrescentar manda o texto à RPC e limpa o campo", async () => {
    const user = abrir();
    await screen.findByLabelText("Atribuição 1");
    const botao = screen.getByRole("button", { name: /Acrescentar/ });
    expect(botao).toBeDisabled();
    await user.type(screen.getByLabelText("Nova atribuição"), "Vistoriar");
    await user.click(botao);
    await waitFor(() => expect(rpcs("acrescentar_atribuicao")).toEqual([["acrescentar_atribuicao", { p_cargo_id: "c1", p_texto: "Vistoriar" }]]));
    await waitFor(() => expect(screen.getByLabelText("Nova atribuição")).toHaveValue(""));
  });

  it("editar grava ao sair, só se mudou", async () => {
    const user = abrir();
    const campo = await screen.findByLabelText("Atribuição 2");
    await user.click(campo);
    await user.tab(); // saiu sem mudar
    expect(buildersDaTabela("cargo_atribuicoes").some((b) => b.update.mock.calls.length > 0)).toBe(false);
    await user.clear(campo);
    await user.type(campo, "Fiscalizar obras");
    await user.tab();
    await waitFor(() => expect(builderQueChamou("cargo_atribuicoes", "update").update).toHaveBeenCalledWith({ texto: "Fiscalizar obras" }));
  });

  it("🔴 esvaziar NÃO apaga nem grava: o texto volta e o aviso aponta o Excluir", async () => {
    const user = abrir();
    const campo = await screen.findByLabelText("Atribuição 2");
    await user.clear(campo);
    await user.tab();
    expect(campo).toHaveValue("Fiscalizar");
    expect(screen.getByText(/não pode ficar em branco — o texto voltou/)).toBeInTheDocument();
    expect(buildersDaTabela("cargo_atribuicoes").some((b) => b.update.mock.calls.length > 0 || b.delete.mock.calls.length > 0)).toBe(false);
  });

  it("subir/descer manda a lista inteira trocada à RPC; nas pontas o botão está desabilitado", async () => {
    const user = abrir();
    await screen.findByLabelText("Atribuição 1");
    expect(screen.getByRole("button", { name: "Subir a atribuição 1" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Descer a atribuição 3" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Subir a atribuição 3" }));
    await waitFor(() => expect(rpcs("reordenar_atribuicoes")).toEqual([["reordenar_atribuicoes", { p_cargo_id: "c1", p_ids: ["a", "c", "b"] }]]));
    // ⭐ a tela NÃO troca as linhas antes do banco: a ordem mostrada é a gravada
    expect(screen.getByLabelText("Atribuição 3")).toHaveValue("Laudar");
  });

  it("excluir pede confirmação NA LINHA; cancelar não apaga, confirmar apaga pelo id", async () => {
    const user = abrir();
    await screen.findByLabelText("Atribuição 1");
    await user.click(screen.getByRole("button", { name: "Excluir a atribuição 2" }));
    const linha = screen.getByText("Excluir esta atribuição?").closest("li")!;
    await user.click(within(linha).getByRole("button", { name: "Cancelar" }));
    expect(buildersDaTabela("cargo_atribuicoes").some((b) => b.delete.mock.calls.length > 0)).toBe(false);

    await user.click(screen.getByRole("button", { name: "Excluir a atribuição 2" }));
    await user.click(within(screen.getByText("Excluir esta atribuição?").closest("li")!).getByRole("button", { name: "Excluir" }));
    await waitFor(() => expect(builderQueChamou("cargo_atribuicoes", "delete").eq).toHaveBeenCalledWith("id", "b"));
  });
});
