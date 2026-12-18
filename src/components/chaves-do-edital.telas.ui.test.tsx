/**
 * As chaves NAS TELAS do edital (2026-12-18): Sim/Não onde a coluna aceita "não respondido",
 * cada clique grava SÓ o próprio campo.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils";
import { buildersDaTabela, resetSupabaseMock, setTableResult } from "@/test/supabase-mock";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }), toast: vi.fn() }));

import { AcoesAfirmativas } from "@/components/AcoesAfirmativas";
import { PainelIsencaoDaTaxa } from "@/components/PainelIsencaoDaTaxa";

const upserts = (t: string) => buildersDaTabela(t).flatMap((b) => b.upsert.mock.calls.map((c) => c[0]));
const inserts = (t: string) => buildersDaTabela(t).flatMap((b) => b.insert.mock.calls.map((c) => c[0]));
const grupo = (nome: string) => screen.findByRole("group", { name: nome });

beforeEach(() => {
  resetSupabaseMock();
  setTableResult("regras_pcd", { data: null, error: null });
  setTableResult("regras_cotas_raciais", { data: null, error: null });
  setTableResult("regras_lactantes", {
    data: { idade_maxima_lactente_meses: 6, permite_compensacao_tempo: true, tempo_maximo_compensacao_minutos: 30,
      intervalos_permitidos: null, exige_acompanhante_maior: null },
    error: null,
  });
  setTableResult("cronograma_etapas", { data: [], error: null });
  setTableResult("regras_isencao", { data: [], error: null });
  setTableResult("inscricao_config", { data: null, error: null });
});

describe("Ações afirmativas — lactante", () => {
  it("🔴 acompanhante NULO aparece como 'não respondido', e 'Sim' grava só ele", async () => {
    renderWithProviders(<AcoesAfirmativas editalId="ed-1" capitulo="condicoes_especiais_prova" />);
    const g = await grupo("Exige acompanhante maior de idade para a guarda da criança");
    expect(within(g).getByText("não respondido")).toBeInTheDocument();
    await userEvent.click(within(g).getByRole("button", { name: "Sim" }));
    await waitFor(() => expect(upserts("regras_lactantes")).toHaveLength(1));
    expect(upserts("regras_lactantes")[0]).toEqual({ exige_acompanhante_maior: true, edital_id: "ed-1" });
  });

  it("'Não' na compensação limpa o tempo junto (a CHECK recusa os dois)", async () => {
    renderWithProviders(<AcoesAfirmativas editalId="ed-1" capitulo="condicoes_especiais_prova" />);
    const g = await grupo("Compensa o tempo de amamentação");
    await userEvent.click(within(g).getByRole("button", { name: "Não" }));
    await waitFor(() => expect(upserts("regras_lactantes")).toHaveLength(1));
    expect(upserts("regras_lactantes")[0]).toEqual({
      permite_compensacao_tempo: false, tempo_maximo_compensacao_minutos: null, edital_id: "ed-1",
    });
  });
});

describe("Isenção — critério", () => {
  it("🔴 clique duplo no critério cria UMA vez (antes: duas, e o banco recusava a segunda)", async () => {
    renderWithProviders(<PainelIsencaoDaTaxa editalId="ed-1" />);
    const chave = (await screen.findAllByRole("switch"))[0];
    await userEvent.dblClick(chave);
    await waitFor(() => expect(inserts("regras_isencao").length).toBeGreaterThan(0));
    expect(inserts("regras_isencao")).toHaveLength(1);
  });
});
