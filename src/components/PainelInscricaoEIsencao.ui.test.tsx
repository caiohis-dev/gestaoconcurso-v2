/**
 * Inscrição × isenção: um painel por capítulo (2026-12-17).
 *
 * O relato: "a tabela 'Valor do boleto, por cargo' repete-se nos capítulos 5 e 6". Era um
 * componente só para as duas chaves. Aqui se prova o recorte nos DOIS sentidos — o boleto não
 * aparece na isenção, os critérios não aparecem na inscrição — e que cada aviso sai uma vez,
 * no capítulo dele.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";
import { resetSupabaseMock, setTableResult } from "@/test/supabase-mock";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }), toast: vi.fn() }));

import { PainelInscricaoEPagamento } from "@/components/PainelInscricaoEPagamento";
import { PainelIsencaoDaTaxa } from "@/components/PainelIsencaoDaTaxa";

const CARGO = "Enfermeiro";

beforeEach(() => {
  resetSupabaseMock();
  setTableResult("cargos", { data: [{ id: "c-1", nome: CARGO, ativo: true, escolaridade_minima: "SUPERIOR" }], error: null });
  setTableResult("cargo_apelidos", { data: [], error: null });
  // taxa NULA → aviso "taxa-nao-declarada", que é da inscrição
  setTableResult("edital_cargos", { data: [{ id: "ec-1", cargo_id: "c-1", cargo_nome: CARGO, cargo_escolaridade_minima: "SUPERIOR", taxa_inscricao: null }], error: null });
  // critério SEM LEI → aviso "criterio-sem-lei", que é da isenção
  setTableResult("regras_isencao", {
    data: [{ id: "r-1", tipo_criterio: "CADUNICO", lei_referencia: null, minimo_doacoes_sangue_12m: null,
      redome_exige_ano_vigente: null, ordem: 0 }],
    error: null,
  });
  setTableResult("edital_canais_atendimento", {
    data: [{ id: "k-1", tipo_canal: "POSTO_PRESENCIAL", rotulo: "Entrega de envelopes", endereco: "Rua 154",
      horario_funcionamento: null, observacao: null, ordem: 0 }],
    error: null,
  });
  setTableResult("inscricao_config", { data: null, error: null });
});

describe("capítulo de inscrição", () => {
  it("mostra o valor do boleto e os canais — e NÃO os critérios de isenção", async () => {
    renderWithProviders(<PainelInscricaoEPagamento editalId="ed-1" />);
    expect(await screen.findByText("Valor do boleto, por cargo")).toBeInTheDocument();
    expect(screen.getByLabelText(`Taxa de inscrição de ${CARGO}`)).toBeInTheDocument();
    expect(screen.getByText(/Canais de atendimento/)).toBeInTheDocument();
    expect(screen.queryByText("Critérios de isenção da taxa")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Limite de envelopes por candidato")).not.toBeInTheDocument();
  });

  it("acusa a taxa que falta, e NÃO o critério de isenção sem lei", async () => {
    renderWithProviders(<PainelInscricaoEPagamento editalId="ed-1" />);
    expect(await screen.findByText(/sem valor de taxa/)).toBeInTheDocument();
    expect(screen.queryByText(/não cita a lei/)).not.toBeInTheDocument();
  });
});

describe("capítulo de isenção", () => {
  it("🔴 NÃO mostra a tabela do boleto — o capítulo não publica taxa", async () => {
    renderWithProviders(<PainelIsencaoDaTaxa editalId="ed-1" />);
    expect(await screen.findByText("Critérios de isenção da taxa")).toBeInTheDocument();
    expect(screen.getByLabelText("Limite de envelopes por candidato")).toBeInTheDocument();
    expect(screen.queryByText("Valor do boleto, por cargo")).not.toBeInTheDocument();
    expect(screen.queryByLabelText(`Taxa de inscrição de ${CARGO}`)).not.toBeInTheDocument();
    expect(screen.queryByText(/Canais de atendimento/)).not.toBeInTheDocument();
    // ⭐ mas diz onde estão — sem isso, quem procura o boleto aqui fica sem resposta
    expect(screen.getByText(/O valor do boleto por cargo e os canais de atendimento/)).toBeInTheDocument();
  });

  it("acusa o critério sem lei, e NÃO a taxa que falta", async () => {
    renderWithProviders(<PainelIsencaoDaTaxa editalId="ed-1" />);
    expect(await screen.findByText(/não cita a lei/)).toBeInTheDocument();
    expect(screen.queryByText(/sem valor de taxa/)).not.toBeInTheDocument();
  });
});
