/**
 * O editor do Quadro I — os dois campos que só ganharam tela em 2026-12-16 (E10).
 *
 * O que se guarda: habilitação e carga horária são ESCRITAS por esta tela. Até então as colunas
 * existiam, o Quadro I gerado imprimia a habilitação, e nenhuma tela a escrevia — saía "—" em
 * todo edital real. Quem achou foi a montagem do 002 (E3), e tarde: os dados tinham entrado por
 * SQL, que não passa por aqui.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils";
import { builderQueChamou, buildersDaTabela, resetSupabaseMock, setTableResult } from "@/test/supabase-mock";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));

import { QuadroDeCargos } from "@/components/QuadroDeCargos";

const LINHA = {
  id: "ec-1", cargo_id: "c-1", codigo_inscricao: "MT 22", habilitacao: null,
  carga_horaria_valor: null, carga_horaria_unidade: null, regime_plantao_permitido: null,
  vencimento_base: 1807.29, taxa_inscricao: null, vagas_total: 17, vagas_ampla_concorrencia: 12,
  vagas_pcd: 2, vagas_negros: 3, cadastro_reserva: null,
};

beforeEach(() => {
  resetSupabaseMock();
  setTableResult("cargos", { data: [{ id: "c-1", nome: "Docente I – Matemática", ativo: true }], error: null });
  setTableResult("cargo_apelidos", { data: [], error: null });
  setTableResult("edital_cargos", { data: [LINHA], error: null });
  setTableResult("regras_pcd", { data: null, error: null });
  setTableResult("regras_cotas_raciais", { data: null, error: null });
});

const gravou = () => buildersDaTabela("edital_cargos").some((b) => b.upsert.mock.calls.length > 0);
// Cada gravação é um builder novo: o último upsert pode não estar no primeiro que gravou.
const ultimaLinhaGravada = () => {
  expect(builderQueChamou("edital_cargos", "upsert")).toBeTruthy();
  const chamadas = buildersDaTabela("edital_cargos").flatMap((b) => b.upsert.mock.calls);
  return chamadas[chamadas.length - 1][0];
};

describe("QuadroDeCargos — habilitação e carga horária (E10)", () => {
  it("🔴 a habilitação digitada é GRAVADA, aparada", async () => {
    renderWithProviders(<QuadroDeCargos editalId="ed-1" />);
    const campo = await screen.findByLabelText("Habilitação de Docente I – Matemática");
    await userEvent.type(campo, "  Licenciatura Plena em Matemática ");
    await userEvent.tab();
    await waitFor(() => expect(gravou()).toBe(true));
    expect(ultimaLinhaGravada()).toMatchObject({
      cargo_id: "c-1", edital_id: "ed-1", habilitacao: "Licenciatura Plena em Matemática",
    });
  });

  it("🔴 a carga horária grava o NÚMERO e a UNIDADE", async () => {
    renderWithProviders(<QuadroDeCargos editalId="ed-1" />);
    await userEvent.type(await screen.findByLabelText("Carga horária de Docente I – Matemática"), "18");
    await userEvent.tab();
    await waitFor(() => expect(gravou()).toBe(true));
    expect(ultimaLinhaGravada()).toMatchObject({ carga_horaria_valor: 18 });

    await userEvent.click(screen.getByLabelText("Unidade da carga horária de Docente I – Matemática"));
    await userEvent.click(await screen.findByRole("option", { name: "horas-aula por semana" }));
    await waitFor(() => expect(ultimaLinhaGravada()).toMatchObject({ carga_horaria_unidade: "HORAS_AULA_SEMANAIS" }));
  });

  it("🔴 cada gravação manda SÓ a coluna mexida — a linha lida antes não regrava o resto", async () => {
    // O mock devolve sempre a linha com carga NULL, como uma releitura que ainda não chegou.
    // Mandando `...linha`, escolher a unidade regravaria carga_horaria_valor = null por cima
    // do 18 recém-digitado — a perda provada no navegador em 2026-12-16.
    renderWithProviders(<QuadroDeCargos editalId="ed-1" />);
    await userEvent.type(await screen.findByLabelText("Carga horária de Docente I – Matemática"), "18");
    await userEvent.tab();
    await waitFor(() => expect(gravou()).toBe(true));
    expect(ultimaLinhaGravada()).toEqual({ cargo_id: "c-1", carga_horaria_valor: 18, edital_id: "ed-1", created_by: "user-teste-1" });

    await userEvent.click(screen.getByLabelText("Unidade da carga horária de Docente I – Matemática"));
    await userEvent.click(await screen.findByRole("option", { name: "horas-aula por semana" }));
    await waitFor(() => expect(ultimaLinhaGravada()).toMatchObject({ carga_horaria_unidade: "HORAS_AULA_SEMANAIS" }));
    expect(ultimaLinhaGravada()).not.toHaveProperty("carga_horaria_valor");
    expect(ultimaLinhaGravada()).not.toHaveProperty("vagas_total");
  });

  it("controle: apagar a habilitação grava NULL, não string vazia", async () => {
    setTableResult("edital_cargos", { data: [{ ...LINHA, habilitacao: "Licenciatura" }], error: null });
    renderWithProviders(<QuadroDeCargos editalId="ed-1" />);
    const campo = await screen.findByLabelText("Habilitação de Docente I – Matemática");
    await userEvent.clear(campo);
    await userEvent.tab();
    await waitFor(() => expect(gravou()).toBe(true));
    expect(ultimaLinhaGravada()).toMatchObject({ habilitacao: null });
  });
});
