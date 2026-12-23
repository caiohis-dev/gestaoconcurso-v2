/**
 * O formulário de datas do edital (2026-12-17): as 22 etapas listadas, seletor de data, e só
 * vai ao banco o que cabe na `chk_cronograma_cardinalidade`.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils";
import { buildersDaTabela, erroPostgrest, resetSupabaseMock, setTableResult } from "@/test/supabase-mock";
import { ETAPAS_SUGERIDAS } from "@/lib/edital-cronograma";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }), toast: vi.fn() }));

import { CronogramaEtapas } from "@/components/CronogramaEtapas";

const chamadas = (tabela: string, metodo: "insert" | "update" | "delete") =>
  buildersDaTabela(tabela).flatMap((b) => b[metodo].mock.calls.map((c) => c[0]));

/** Preenche um campo de data como o seletor nativo faz: um valor ISO completo, depois sai dele. */
const preencher = (el: HTMLElement, iso: string) => {
  fireEvent.change(el, { target: { value: iso } });
  fireEvent.blur(el);
};

beforeEach(() => {
  resetSupabaseMock();
  setTableResult("cronograma_etapas", { data: [], error: null });
  setTableResult("editais", { data: { id: "ed-1", nome: "Edital", data_publicacao: null }, error: null });
  setTableResult("edital_capitulos", { data: [], error: null });
});

describe("formulário de datas", () => {
  it("cronograma vazio: as 22 etapas já aparecem, todas fora do cronograma", async () => {
    renderWithProviders(<CronogramaEtapas editalId="ed-1" />);
    expect(await screen.findByText(`0 de ${ETAPAS_SUGERIDAS.length} etapas na tabela do cronograma.`, { exact: false })).toBeInTheDocument();
    for (const s of ETAPAS_SUGERIDAS) expect(screen.getByText(s.nome)).toBeInTheDocument();
    expect(screen.getAllByText(/fora do cronograma/)).toHaveLength(ETAPAS_SUGERIDAS.length);
    // nada se grava só por abrir
    expect(chamadas("cronograma_etapas", "insert")).toEqual([]);
  });

  it("preencher a data INCLUI a etapa, com a ordem do certame", async () => {
    renderWithProviders(<CronogramaEtapas editalId="ed-1" />);
    preencher(await screen.findByLabelText("Data de Prova objetiva"), "2026-09-20");
    await waitFor(() => expect(chamadas("cronograma_etapas", "insert")).toHaveLength(1));
    expect(chamadas("cronograma_etapas", "insert")[0]).toMatchObject({
      chave: "prova_objetiva", nome_evento: "Prova objetiva", tipo: "DATA_UNICA", datas: ["2026-09-20"], exibir_data: true,
      ordem: ETAPAS_SUGERIDAS.findIndex((s) => s.chave === "prova_objetiva"), edital_id: "ed-1",
    });
  });

  it("🔴 intervalo com só o início NÃO vai ao banco e diz o que falta; com o fim, vai inteiro", async () => {
    renderWithProviders(<CronogramaEtapas editalId="ed-1" />);
    preencher(await screen.findByLabelText("Início de Inscrições"), "2026-06-29");
    expect(await screen.findByText(/Não salva: falta a data de fim/)).toBeInTheDocument();
    expect(chamadas("cronograma_etapas", "insert")).toEqual([]);

    preencher(screen.getByLabelText("Fim de Inscrições"), "2026-07-27");
    await waitFor(() => expect(chamadas("cronograma_etapas", "insert")).toHaveLength(1));
    expect(chamadas("cronograma_etapas", "insert")[0]).toMatchObject({ chave: "inscricoes", tipo: "INTERVALO", datas: ["2026-06-29", "2026-07-27"] });
    expect(screen.queryByText(/Não salva/)).not.toBeInTheDocument();
  });

  it("🔴 intervalo invertido: avisa e não grava (o banco recusaria)", async () => {
    renderWithProviders(<CronogramaEtapas editalId="ed-1" />);
    preencher(await screen.findByLabelText("Início de Inscrições"), "2026-07-27");
    preencher(screen.getByLabelText("Fim de Inscrições"), "2026-06-29");
    expect(await screen.findByText(/Não salva: o intervalo termina antes de começar/)).toBeInTheDocument();
    expect(chamadas("cronograma_etapas", "insert")).toEqual([]);
  });

  it("datas alternativas: acrescentar dia, e grava os dias em ordem", async () => {
    renderWithProviders(<CronogramaEtapas editalId="ed-1" />);
    const nome = "Entrega dos títulos";
    preencher(await screen.findByLabelText(`Dia 1 de ${nome}`), "2026-07-23");
    await waitFor(() => expect(chamadas("cronograma_etapas", "insert")).toHaveLength(1));
    expect(chamadas("cronograma_etapas", "insert")[0]).toMatchObject({ tipo: "ALTERNATIVAS", datas: ["2026-07-23"] });
    await userEvent.click(screen.getByLabelText(`Acrescentar dia em ${nome}`));
    expect(screen.getByLabelText(`Dia 2 de ${nome}`)).toBeInTheDocument();
  });

  it("etapa gravada: tirar do cronograma apaga a linha", async () => {
    setTableResult("cronograma_etapas", {
      data: [{ id: "ce-1", chave: "prova_objetiva", nome_evento: "Prova objetiva", tipo: "DATA_UNICA", datas: ["2026-09-20"], ordem: 13, exibir_data: true }],
      error: null,
    });
    renderWithProviders(<CronogramaEtapas editalId="ed-1" />);
    expect(await screen.findByLabelText("Data de Prova objetiva")).toHaveValue("2026-09-20");
    expect(screen.getByText(`1 de ${ETAPAS_SUGERIDAS.length} etapas na tabela do cronograma.`, { exact: false })).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("Tirar Prova objetiva do cronograma"));
    await waitFor(() => expect(buildersDaTabela("cronograma_etapas").some((b) => b.delete.mock.calls.length > 0)).toBe(true));
  });

  const chave = (nome: string) => screen.findByRole("switch", { name: `Exibir data de ${nome}` });

  it("Exibir data: desligar numa etapa gravada manda SÓ a chave, e a data continua na tela", async () => {
    setTableResult("cronograma_etapas", {
      data: [{ id: "ce-1", chave: "prova_objetiva", nome_evento: "Prova objetiva", tipo: "DATA_UNICA", datas: ["2026-09-20"], ordem: 13, exibir_data: true }],
      error: null,
    });
    renderWithProviders(<CronogramaEtapas editalId="ed-1" />);
    const s = await chave("Prova objetiva");
    expect(s).toBeChecked();
    await userEvent.click(s);
    await waitFor(() => expect(chamadas("cronograma_etapas", "update")).toEqual([{ id: "ce-1", exibir_data: false }]));
    expect(s).not.toBeChecked();
    expect(screen.getByLabelText("Data de Prova objetiva")).toHaveValue("2026-09-20");
    expect(screen.getByText(/Não sai na tabela do cronograma/)).toBeInTheDocument();
  });

  it("Exibir data: a etapa gravada desligada abre desligada, e religar grava `true`", async () => {
    setTableResult("cronograma_etapas", {
      data: [{ id: "ce-1", chave: "prova_objetiva", nome_evento: "Prova objetiva", tipo: "DATA_UNICA", datas: [], ordem: 13, exibir_data: false }],
      error: null,
    });
    renderWithProviders(<CronogramaEtapas editalId="ed-1" />);
    const s = await chave("Prova objetiva");
    expect(s).not.toBeChecked();
    await userEvent.click(s);
    await waitFor(() => expect(chamadas("cronograma_etapas", "update")).toEqual([{ id: "ce-1", exibir_data: true }]));
  });

  it("🔴 Exibir data: fora do cronograma nasce desligada; ligar INCLUI — e várias seguidas não travam", async () => {
    renderWithProviders(<CronogramaEtapas editalId="ed-1" />);
    const a = await chave("Prova objetiva");
    const b = await chave("Resultado preliminar");
    expect(a).not.toBeChecked();
    fireEvent.click(a);
    fireEvent.click(b);
    await waitFor(() => expect(chamadas("cronograma_etapas", "insert")).toHaveLength(2));
    expect(chamadas("cronograma_etapas", "insert")[0]).toMatchObject({ chave: "prova_objetiva", datas: [], exibir_data: true });
    expect(a).toBeChecked();
    // com `mutate`, o callback da primeira nunca viria e a linha ficaria desabilitada
    await waitFor(() => expect(a).toBeEnabled());
    expect(b).toBeEnabled();
  });

  it("Exibir data: preencher a data liga a chave", async () => {
    renderWithProviders(<CronogramaEtapas editalId="ed-1" />);
    preencher(await screen.findByLabelText("Data de Prova objetiva"), "2026-09-20");
    await waitFor(async () => expect(await chave("Prova objetiva")).toBeChecked());
  });

  it("Exibir data: se o banco recusar, a chave volta ao que está gravado", async () => {
    setTableResult("cronograma_etapas", {
      data: [{ id: "ce-1", chave: "prova_objetiva", nome_evento: "Prova objetiva", tipo: "DATA_UNICA", datas: ["2026-09-20"], ordem: 13, exibir_data: true }],
      error: null,
    });
    renderWithProviders(<CronogramaEtapas editalId="ed-1" />);
    const s = await chave("Prova objetiva");
    setTableResult("cronograma_etapas", { data: null, error: erroPostgrest("23514", "recusado") });
    await userEvent.click(s);
    await waitFor(() => expect(chamadas("cronograma_etapas", "update")).toHaveLength(1));
    await waitFor(() => expect(s).toBeChecked());
  });

  it("a data de publicação está no formulário e grava em `editais`", async () => {
    renderWithProviders(<CronogramaEtapas editalId="ed-1" />);
    preencher(await screen.findByLabelText("Data de publicação"), "2026-06-01");
    await waitFor(() => expect(chamadas("editais", "update")).toEqual([{ data_publicacao: "2026-06-01" }]));
  });
});
