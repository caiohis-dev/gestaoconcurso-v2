/**
 * O painel do capítulo "Da Prova Objetiva" (etapa 3 de 7, 2026-12-18).
 *
 * O que guarda: as três partes na ordem (áreas, provas, regra geral embaixo — decisão L);
 * "Prova N" pela posição; carregando ou falhando NÃO parece vazio; cada gravação manda SÓ o
 * campo mexido (E13); a ordem vai ao banco como lista inteira e a tela não a troca antes; a
 * recusa do banco chega traduzida e o campo volta ao valor gravado.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils";
import {
  builderQueChamou, erroPostgrest, resetSupabaseMock, setRpcResult, setTableResult, setTableResultSequence, supabaseMock,
} from "@/test/supabase-mock";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});
const toast = vi.hoisted(() => vi.fn());
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }), toast }));

import { ProvaObjetiva } from "@/components/ProvaObjetiva";

const CARGOS = [
  { id: "ec-v", cargo_id: "c-v", cargo_nome: "Vigia" },
  { id: "ec-a", cargo_id: "c-a", cargo_nome: "Agente" },
];
// Fora de ordem de propósito: a tela ordena pela `ordem`, e a posição é o número.
const AREAS = [
  { id: "ar-m", nome: "Matemática", ordem: 4 },
  { id: "ar-p", nome: "Língua Portuguesa", ordem: 1 },
];
const PROVAS = [
  { id: "p-b", ordem: 9 },
  { id: "p-a", ordem: 2 },
];
const REGRA = {
  duracao_minutos: 180, tempo_minimo_permanencia_minutos: 60, tempo_minimo_levar_caderno_minutos: 120,
  nota_corte_percentual: 50, permite_zerar_area: null,
};

beforeEach(() => {
  resetSupabaseMock();
  toast.mockClear();
  setTableResult("edital_cargos", { data: CARGOS, error: null });
  setTableResult("edital_areas_prova", { data: AREAS, error: null });
  setTableResult("edital_provas", { data: PROVAS, error: null });
  setTableResult("edital_prova_cargos", {
    data: [{ id: "v1", prova_id: "p-a", edital_cargo_id: "ec-v" }, { id: "v2", prova_id: "p-a", edital_cargo_id: "ec-a" }],
    error: null,
  });
  setTableResult("edital_prova_areas", {
    data: [
      { id: "x1", prova_id: "p-a", area_id: "ar-m", quantidade_questoes: 10 },
      { id: "x2", prova_id: "p-a", area_id: "ar-p", quantidade_questoes: 30 },
    ],
    error: null,
  });
  setTableResult("edital_regra_prova_objetiva", { data: REGRA, error: null });
});

const montar = () => renderWithProviders(<ProvaObjetiva editalId="ed-1" />);

describe("ProvaObjetiva", () => {
  it("🔵 as três partes, na ordem: áreas, provas e a regra geral embaixo (decisão L)", async () => {
    montar();
    await screen.findByText("Áreas de prova");
    const titulos = [...document.querySelectorAll("section")].map((s) => s.querySelector("h3")?.textContent);
    expect(titulos).toEqual(["Áreas de prova", "Provas", "Regra geral do concurso"]);
  });

  it("as áreas vêm na ordem do cadastro, numeradas", async () => {
    montar();
    expect(await screen.findByLabelText("Área 1")).toHaveValue("Língua Portuguesa");
    expect(screen.getByLabelText("Área 2")).toHaveValue("Matemática");
  });

  it("🔴 'Prova N' é a posição; o cartão mostra cargos (alfabético), áreas na ordem do cadastro, total e mínimo", async () => {
    montar();
    const p1 = await screen.findByRole("region", { name: "Prova 1" });
    const arrastaveis = within(p1).getAllByLabelText(/^Arrastar /).map((e) => e.getAttribute("aria-label"));
    expect(arrastaveis).toEqual(["Arrastar Agente", "Arrastar Vigia", "Arrastar Língua Portuguesa", "Arrastar Matemática"]);
    expect(within(p1).getByLabelText("Questões de Língua Portuguesa na Prova 1")).toHaveValue(30);
    expect(within(p1).getByLabelText("Questões de Matemática na Prova 1")).toHaveValue(10);
    expect(within(p1).getByText(/Total: 40 questões/)).toHaveTextContent("aprovação a partir de 20 acertos");
    const p2 = screen.getByRole("region", { name: "Prova 2" });
    expect(within(p2).getByText("Arraste os cargos para cá.")).toBeInTheDocument();
    expect(within(p2).getByText("Arraste as áreas para cá.")).toBeInTheDocument();
  });

  it("área sem número: o total avisa que está incompleto e NÃO dá o mínimo", async () => {
    setTableResult("edital_prova_areas", {
      data: [
        { id: "x1", prova_id: "p-a", area_id: "ar-m", quantidade_questoes: 10 },
        { id: "x2", prova_id: "p-a", area_id: "ar-p", quantidade_questoes: null },
      ],
      error: null,
    });
    montar();
    const p1 = await screen.findByRole("region", { name: "Prova 1" });
    expect(within(p1).getByLabelText("Questões de Língua Portuguesa na Prova 1")).toHaveValue(null);
    const total = within(p1).getByText(/Total: 10 questões/);
    expect(total).toHaveTextContent("1 área sem número de questões");
    expect(total).not.toHaveTextContent("aprovação");
  });

  it("🔴 carregando NÃO é vazio", async () => {
    supabaseMock.from.mockImplementationOnce(() => ({ select: () => ({ eq: () => new Promise(() => {}) }) }) as never);
    montar();
    expect(await screen.findByText("Carregando a prova objetiva…")).toBeInTheDocument();
    expect(screen.queryByText("Nenhuma área cadastrada.")).toBeNull();
    expect(screen.queryByText("Nenhuma prova criada.")).toBeNull();
  });

  it("🔴 falha em UMA das leituras NÃO vira vazio: a tela diz que não carregou", async () => {
    setTableResult("edital_prova_areas", { data: null, error: erroPostgrest("XX000", "boom") });
    montar();
    expect(await screen.findByText(/Não foi possível carregar a prova objetiva: boom/)).toBeInTheDocument();
    expect(screen.queryByText("Nenhuma área cadastrada.")).toBeNull();
  });

  it("edital sem nada: os vazios das duas listas", async () => {
    setTableResult("edital_areas_prova", { data: [], error: null });
    setTableResult("edital_provas", { data: [], error: null });
    setTableResult("edital_prova_cargos", { data: [], error: null });
    setTableResult("edital_prova_areas", { data: [], error: null });
    setTableResult("edital_regra_prova_objetiva", { data: null, error: null });
    montar();
    expect(await screen.findByText("Nenhuma área cadastrada.")).toBeInTheDocument();
    expect(screen.getByText("Nenhuma prova criada.")).toBeInTheDocument();
    expect(screen.getByLabelText("Duração (min)")).toHaveValue(null);
  });

  it("acrescentar área chama a RPC sem `ordem` (o banco põe no fim) e limpa o campo", async () => {
    const user = userEvent.setup();
    montar();
    await user.type(await screen.findByLabelText("Nova área"), "  Específica ");
    await user.click(screen.getByRole("button", { name: /Acrescentar/ }));
    expect(supabaseMock.rpc).toHaveBeenCalledWith("acrescentar_area_prova_do_edital", { p_edital_id: "ed-1", p_nome: "Específica" });
    await waitFor(() => expect(screen.getByLabelText("Nova área")).toHaveValue(""));
  });

  it("nome repetido: a recusa do banco chega traduzida e o texto fica para corrigir", async () => {
    setRpcResult("acrescentar_area_prova_do_edital", {
      data: null,
      error: erroPostgrest("23505", 'duplicate key value violates unique constraint "edital_areas_prova_nome_key"'),
    });
    const user = userEvent.setup();
    montar();
    await user.type(await screen.findByLabelText("Nova área"), "matemática");
    await user.click(screen.getByRole("button", { name: /Acrescentar/ }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({
      description: "Já existe uma área com esse nome neste edital.",
    })));
    expect(screen.getByLabelText("Nova área")).toHaveValue("matemática");
  });

  it("🔴 renomear manda SÓ o nome, e só da área mexida", async () => {
    const user = userEvent.setup();
    montar();
    const campo = await screen.findByLabelText("Área 2");
    await user.clear(campo);
    await user.type(campo, "Raciocínio Lógico");
    await user.tab();
    await waitFor(() => expect(builderQueChamou("edital_areas_prova", "update")).toBeTruthy());
    const b = builderQueChamou("edital_areas_prova", "update");
    expect(b.update).toHaveBeenCalledWith({ nome: "Raciocínio Lógico" });
    expect(b.eq).toHaveBeenCalledWith("id", "ar-m");
  });

  it("🔴 renomear recusado pelo banco: o campo VOLTA ao nome gravado", async () => {
    setTableResultSequence("edital_areas_prova", [
      { data: AREAS, error: null },
      { data: null, error: erroPostgrest("23514", 'violates check constraint "chk_edital_area_prova_nome"') },
      { data: AREAS, error: null },
    ]);
    const user = userEvent.setup();
    montar();
    const campo = await screen.findByLabelText("Área 1");
    await user.clear(campo);
    await user.type(campo, "   ");
    await user.tab();
    await waitFor(() => expect(campo).toHaveValue("Língua Portuguesa"));
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ description: "O nome da área não pode ficar em branco." }));
  });

  it("subir uma área manda a lista INTEIRA à RPC de reordenar; a primeira não sobe", async () => {
    const user = userEvent.setup();
    montar();
    await screen.findByLabelText("Área 1");
    expect(screen.getByRole("button", { name: "Subir Língua Portuguesa" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Subir Matemática" }));
    expect(supabaseMock.rpc).toHaveBeenCalledWith("reordenar_do_edital", {
      p_tabela: "edital_areas_prova", p_edital_id: "ed-1", p_ids: ["ar-m", "ar-p"],
    });
    // A tela não troca as linhas por conta própria: segue a ordem do banco (o mock não mudou).
    expect(screen.getByLabelText("Área 1")).toHaveValue("Língua Portuguesa");
  });

  it("🔴 excluir área pede confirmação; a recusa de área em uso traz a frase do banco", async () => {
    const msg = 'A área "Matemática" está na Prova 1. Tire-a das provas antes de excluí-la.';
    setTableResultSequence("edital_areas_prova", [
      { data: AREAS, error: null },
      { data: null, error: erroPostgrest("PO003", msg) },
      { data: AREAS, error: null },
    ]);
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole("button", { name: "Excluir Matemática" }));
    expect(supabaseMock.from).not.toHaveBeenCalledWith("edital_areas_prova", expect.anything());
    await user.click(screen.getByRole("button", { name: "Excluir Matemática" }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({ description: msg })));
    expect(builderQueChamou("edital_areas_prova", "delete").eq).toHaveBeenCalledWith("id", "ar-m");
  });

  it("nova prova chama a RPC sem `ordem`", async () => {
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole("button", { name: /Nova prova/ }));
    expect(supabaseMock.rpc).toHaveBeenCalledWith("acrescentar_prova_do_edital", { p_edital_id: "ed-1" });
  });

  it("descer a Prova 1 renumera pela RPC (lista inteira)", async () => {
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole("button", { name: "Descer Prova 1" }));
    expect(supabaseMock.rpc).toHaveBeenCalledWith("reordenar_do_edital", {
      p_tabela: "edital_provas", p_edital_id: "ed-1", p_ids: ["p-b", "p-a"],
    });
  });

  it("🔴 excluir prova: a confirmação diz que os cargos ficam no Quadro I, e só então apaga", async () => {
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole("button", { name: "Excluir Prova 1" }));
    const dialogo = await screen.findByRole("alertdialog");
    expect(dialogo).toHaveTextContent("os cargos continuam no Quadro I e as áreas no cadastro");
    expect(() => builderQueChamou("edital_provas", "delete")).toThrow();
    await user.click(within(dialogo).getByRole("button", { name: "Excluir" }));
    await waitFor(() => expect(builderQueChamou("edital_provas", "delete").eq).toHaveBeenCalledWith("id", "p-a"));
  });

  it("🔴 exclusão que a RLS zerou (0 linhas) NÃO passa por sucesso", async () => {
    setTableResultSequence("edital_provas", [{ data: PROVAS, error: null }, { data: [], error: null }, { data: PROVAS, error: null }]);
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole("button", { name: "Excluir Prova 2" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Excluir" }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({
      title: "A prova não foi excluída", description: "Sem permissão: só um administrador altera a prova objetiva.",
    })));
  });

  it("🔵 a coluna das peças: só os cargos SEM prova, e todas as áreas (área vai a várias provas)", async () => {
    setTableResult("edital_cargos", { data: [...CARGOS, { id: "ec-m", cargo_id: "c-m", cargo_nome: "Médico" }], error: null });
    montar();
    const pecas = await screen.findByRole("region", { name: "Peças" });
    expect(within(pecas).getAllByLabelText(/^Arrastar /).map((e) => e.getAttribute("aria-label")))
      .toEqual(["Arrastar Médico", "Arrastar Língua Portuguesa", "Arrastar Matemática"]);
  });

  it("todos os cargos numa prova: a coluna diz isso, em vez de parecer vazia", async () => {
    montar();
    const pecas = await screen.findByRole("region", { name: "Peças" });
    expect(within(pecas).getByText("Todos os cargos estão em uma prova.")).toBeInTheDocument();
  });

  it("🔴 N: o X tira o cargo da prova (DELETE só do vínculo — o cargo do Quadro I não é tocado)", async () => {
    setTableResultSequence("edital_prova_cargos", [
      { data: [{ id: "v1", prova_id: "p-a", edital_cargo_id: "ec-v" }], error: null },
      { data: [{ id: "v1" }], error: null },
      { data: [], error: null },
    ]);
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole("button", { name: "Tirar Vigia da Prova 1" }));
    await waitFor(() => expect(builderQueChamou("edital_prova_cargos", "delete").eq).toHaveBeenCalledWith("id", "v1"));
    expect(supabaseMock.from).not.toHaveBeenCalledWith("edital_cargos", expect.anything());
    expect(() => builderQueChamou("edital_cargos", "delete")).toThrow();
  });

  it("🔴 o X de cargo fica DENTRO da moldura da peça, e fora do nó arrastável (2026-12-20)", async () => {
    montar();
    const x = await screen.findByRole("button", { name: "Tirar Vigia da Prova 1" });
    const arrastavel = screen.getByLabelText("Arrastar Vigia");
    expect(x.parentElement).toBe(arrastavel.parentElement);
    expect(x.parentElement).toHaveClass("border");
    expect(arrastavel).not.toContainElement(x);
  });

  it("🔴 enquanto grava, o quadro já mostra o resultado; se o banco recusar, volta ao lido (2026-12-20)", async () => {
    let responder: (r: { data: unknown; error: unknown }) => void = () => {};
    const gravando = new Promise<{ data: unknown; error: unknown }>((r) => { responder = r; });
    const user = userEvent.setup();
    montar();
    const prova1 = await screen.findByRole("region", { name: "Prova 1" });
    await within(prova1).findByLabelText("Arrastar Vigia");
    // A próxima chamada a `from` é a do DELETE; ela fica pendurada até `responder`.
    supabaseMock.from.mockImplementationOnce((() => ({
      delete: () => ({ eq: () => ({ select: () => gravando }) }),
    })) as never);
    await user.click(screen.getByRole("button", { name: "Tirar Vigia da Prova 1" }));

    const pecas = screen.getByRole("region", { name: "Peças" });
    expect(await within(pecas).findByLabelText("Arrastar Vigia")).toBeInTheDocument();
    expect(within(prova1).queryByLabelText("Arrastar Vigia")).not.toBeInTheDocument();
    expect(screen.getByText("Gravando…")).toBeInTheDocument();

    responder({ data: null, error: erroPostgrest("42501", "permission denied") });
    expect(await within(prova1).findByLabelText("Arrastar Vigia")).toBeInTheDocument();
    expect(within(pecas).queryByLabelText("Arrastar Vigia")).not.toBeInTheDocument();
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: "A mudança na prova não foi gravada" }));
  });

  it("o X tira a área da prova", async () => {
    setTableResultSequence("edital_prova_areas", [
      { data: [{ id: "x1", prova_id: "p-a", area_id: "ar-m", quantidade_questoes: 10 }], error: null },
      { data: [{ id: "x1" }], error: null },
      { data: [], error: null },
    ]);
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByRole("button", { name: "Tirar Matemática da Prova 1" }));
    await waitFor(() => expect(builderQueChamou("edital_prova_areas", "delete").eq).toHaveBeenCalledWith("id", "x1"));
  });

  it("🔴 as questões gravam SÓ a quantidade, da área mexida; vazio grava 'a definir' (null)", async () => {
    setTableResultSequence("edital_prova_areas", [
      { data: [{ id: "x1", prova_id: "p-a", area_id: "ar-m", quantidade_questoes: 10 }], error: null },
      { data: [{ id: "x1" }], error: null },
    ]);
    const user = userEvent.setup();
    montar();
    const campo = await screen.findByLabelText("Questões de Matemática na Prova 1");
    await user.clear(campo);
    await user.tab();
    await waitFor(() => expect(builderQueChamou("edital_prova_areas", "update")).toBeTruthy());
    const b = builderQueChamou("edital_prova_areas", "update");
    expect(b.update).toHaveBeenCalledWith({ quantidade_questoes: null });
    expect(b.eq).toHaveBeenCalledWith("id", "x1");
  });

  it("🔴 zero questões: a recusa do banco chega traduzida e o campo volta", async () => {
    setTableResultSequence("edital_prova_areas", [
      { data: [{ id: "x1", prova_id: "p-a", area_id: "ar-m", quantidade_questoes: 10 }], error: null },
      { data: null, error: erroPostgrest("23514", 'violates check constraint "chk_edital_prova_area_questoes"') },
      { data: [{ id: "x1", prova_id: "p-a", area_id: "ar-m", quantidade_questoes: 10 }], error: null },
    ]);
    const user = userEvent.setup();
    montar();
    const campo = await screen.findByLabelText("Questões de Matemática na Prova 1");
    await user.clear(campo);
    await user.type(campo, "0");
    await user.tab();
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({
      description: "A quantidade de questões tem de ser maior que zero.",
    })));
    await waitFor(() => expect(campo).toHaveValue(10));
  });

  it("🔴 a regra geral grava SÓ o campo mexido, pela linha do edital", async () => {
    setTableResultSequence("edital_regra_prova_objetiva", [
      { data: REGRA, error: null },
      { data: [{ edital_id: "ed-1" }], error: null },
      { data: REGRA, error: null },
    ]);
    const user = userEvent.setup();
    montar();
    const campo = await screen.findByLabelText("Permanência mínima (min)");
    expect(campo).toHaveValue(60);
    await user.clear(campo);
    await user.type(campo, "90");
    await user.tab();
    await waitFor(() => expect(builderQueChamou("edital_regra_prova_objetiva", "upsert")).toBeTruthy());
    expect(builderQueChamou("edital_regra_prova_objetiva", "upsert").upsert)
      .toHaveBeenCalledWith({ edital_id: "ed-1", tempo_minimo_permanencia_minutos: 90 }, { onConflict: "edital_id" });
  });

  it("sair do campo sem mudar não grava nada", async () => {
    const user = userEvent.setup();
    montar();
    await user.click(await screen.findByLabelText("Duração (min)"));
    await user.tab();
    expect(() => builderQueChamou("edital_regra_prova_objetiva", "upsert")).toThrow();
  });

  it("🔴 tempo maior que a duração: a recusa chega traduzida e o campo volta", async () => {
    setTableResultSequence("edital_regra_prova_objetiva", [
      { data: REGRA, error: null },
      { data: null, error: erroPostgrest("23514", 'violates check constraint "chk_regra_prova_permanencia_dentro_da_duracao"') },
      { data: REGRA, error: null },
    ]);
    const user = userEvent.setup();
    montar();
    const campo = await screen.findByLabelText("Permanência mínima (min)");
    await user.clear(campo);
    await user.type(campo, "200");
    await user.tab();
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({
      description: "A permanência mínima não pode passar da duração da prova.",
    })));
    await waitFor(() => expect(campo).toHaveValue(60));
  });

  it("'Pode zerar uma área?' começa sem resposta e grava só a chave", async () => {
    setTableResultSequence("edital_regra_prova_objetiva", [
      { data: REGRA, error: null },
      { data: [{ edital_id: "ed-1" }], error: null },
      { data: { ...REGRA, permite_zerar_area: false }, error: null },
    ]);
    const user = userEvent.setup();
    montar();
    const grupo = await screen.findByRole("group", { name: "Pode zerar uma área?" });
    expect(within(grupo).getByText("não respondido")).toBeInTheDocument();
    await user.click(within(grupo).getByRole("button", { name: "Não" }));
    await waitFor(() => expect(builderQueChamou("edital_regra_prova_objetiva", "upsert").upsert)
      .toHaveBeenCalledWith({ edital_id: "ed-1", permite_zerar_area: false }, { onConflict: "edital_id" }));
  });
});
