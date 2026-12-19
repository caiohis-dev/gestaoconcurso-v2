/**
 * O Anexo I por ÁREA de prova (etapa 6 da Prova Objetiva nova, 2026-12-18).
 *
 * A ementa aponta para `edital_areas_prova`; a tela lê as provas para saber o que o anexo tem de
 * cobrir. O que se guarda aqui:
 *   - 🔴 "vazio enquanto carrega": com as provas ainda chegando, a tela NÃO diz "cadastre as
 *     áreas" — seria o usuário ouvindo que não tem o que tem;
 *   - sem área nenhuma, a instrução aponta para o capítulo da prova;
 *   - a cobertura nomeia a ÁREA que falta, por cargo, e a ementa nova grava `area_id`.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils";
import { buildersDaTabela, resetSupabaseMock, setTableResult } from "@/test/supabase-mock";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }), toast: vi.fn() }));

import { ConteudoProgramatico } from "@/components/ConteudoProgramatico";

const INSTRUCAO = /Cadastre as áreas de prova no capítulo/;

beforeEach(() => {
  resetSupabaseMock();
  setTableResult("cargos", { data: [{ id: "c-1", nome: "Enfermeiro", ativo: true }], error: null });
  setTableResult("cargo_apelidos", { data: [], error: null });
  setTableResult("edital_cargos", { data: [{ id: "ec-1", cargo_id: "c-1", cargo_nome: "Enfermeiro" }], error: null });
  setTableResult("conteudo_programatico", { data: [], error: null });
  setTableResult("edital_regra_prova_objetiva", { data: null, error: null });
});

describe("ConteudoProgramatico", () => {
  it("🔴 com as provas AINDA chegando, não diz 'cadastre as áreas'", async () => {
    setTableResult("edital_areas_prova", new Promise(() => {}) as unknown as Parameters<typeof setTableResult>[1]);
    renderWithProviders(<ConteudoProgramatico editalId="ed-1" />);
    // Dá tempo às outras consultas de responderem: só as áreas ficam pendentes.
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByText(INSTRUCAO)).not.toBeInTheDocument();
    expect(screen.queryByText(/ementa\(s\)/)).not.toBeInTheDocument();
  });

  it("⭐ CONTROLE: sem área nenhuma, a instrução aparece", async () => {
    setTableResult("edital_areas_prova", { data: [], error: null });
    renderWithProviders(<ConteudoProgramatico editalId="ed-1" />);
    expect(await screen.findByText(INSTRUCAO)).toBeInTheDocument();
  });

  it("🎯 a cobertura nomeia a área da prova sem ementa, e a ementa nova grava `area_id`", async () => {
    setTableResult("edital_areas_prova", {
      data: [{ id: "ar-2", nome: "Legislação do SUS", ordem: 1 }, { id: "ar-1", nome: "Língua Portuguesa", ordem: 0 }],
      error: null,
    });
    setTableResult("edital_provas", { data: [{ id: "p1", ordem: 0 }], error: null });
    setTableResult("edital_prova_cargos", { data: [{ id: "v1", prova_id: "p1", edital_cargo_id: "ec-1" }], error: null });
    setTableResult("edital_prova_areas", {
      data: [{ id: "x1", prova_id: "p1", area_id: "ar-1", quantidade_questoes: 10 },
             { id: "x2", prova_id: "p1", area_id: "ar-2", quantidade_questoes: 10 }],
      error: null,
    });
    renderWithProviders(<ConteudoProgramatico editalId="ed-1" />);
    expect(await screen.findByText("Língua Portuguesa")).toBeInTheDocument();
    expect(screen.getByText("Legislação do SUS")).toBeInTheDocument();
    expect(screen.queryByText(INSTRUCAO)).not.toBeInTheDocument();

    await userEvent.click(screen.getByLabelText("Área da nova ementa"));
    // A ordem do seletor é a do CADASTRO, não a de chegada.
    const opcoes = await screen.findAllByRole("option");
    expect(opcoes.map((o) => o.textContent)).toEqual(["Língua Portuguesa", "Legislação do SUS"]);
    await userEvent.click(opcoes[1]);
    await userEvent.click(screen.getByRole("button", { name: /acrescentar/i }));
    await waitFor(() => expect(buildersDaTabela("conteudo_programatico").some((b) => b.insert.mock.calls.length > 0)).toBe(true));
    const corpo = buildersDaTabela("conteudo_programatico").flatMap((b) => b.insert.mock.calls.map((c) => c[0]))[0];
    expect(corpo).toMatchObject({ edital_id: "ed-1", area_id: "ar-2", aplica_a_todos_os_cargos: true, cargo_id: null });
  });
});
