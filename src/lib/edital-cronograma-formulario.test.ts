import { describe, expect, it } from "vitest";
import { camposDaForma, linhasDoFormulario, situacaoDoRascunho } from "@/lib/edital-cronograma-formulario";
import { ETAPAS_SUGERIDAS, type EtapaCronograma } from "@/lib/edital-cronograma";

describe("situacaoDoRascunho — a CHECK de cardinalidade, reimplementada", () => {
  it("tudo vazio é vazio, em qualquer forma (o banco aceita `{}`)", () => {
    expect(situacaoDoRascunho("DATA_UNICA", [""])).toEqual({ tipo: "vazio" });
    expect(situacaoDoRascunho("INTERVALO", ["", ""])).toEqual({ tipo: "vazio" });
    expect(situacaoDoRascunho("ALTERNATIVAS", ["", " "])).toEqual({ tipo: "vazio" });
  });

  it("data única com uma data é completa", () => {
    expect(situacaoDoRascunho("DATA_UNICA", ["2026-09-20"])).toEqual({ tipo: "completo", datas: ["2026-09-20"] });
  });

  it("🔴 intervalo com uma ponta só é INCOMPLETO, e diz qual falta — não vai ao banco", () => {
    expect(situacaoDoRascunho("INTERVALO", ["2026-06-29", ""])).toEqual({ tipo: "incompleto", motivo: "falta a data de fim" });
    expect(situacaoDoRascunho("INTERVALO", ["", "2026-07-27"])).toEqual({ tipo: "incompleto", motivo: "falta a data de início" });
  });

  it("🔴 intervalo invertido é recusado como a `chk_cronograma_intervalo_ordenado`; mesmo dia passa (é `<=`)", () => {
    expect(situacaoDoRascunho("INTERVALO", ["2026-07-27", "2026-06-29"]).tipo).toBe("invertido");
    // controle positivo: início = fim é aceito pelo banco
    expect(situacaoDoRascunho("INTERVALO", ["2026-07-01", "2026-07-01"])).toEqual({ tipo: "completo", datas: ["2026-07-01", "2026-07-01"] });
    expect(situacaoDoRascunho("INTERVALO", ["2026-06-29", "2026-07-27"])).toEqual({ tipo: "completo", datas: ["2026-06-29", "2026-07-27"] });
  });

  it("alternativas: ignoram campo vazio, ordenam e tiram repetição", () => {
    expect(situacaoDoRascunho("ALTERNATIVAS", ["2026-07-13", "", "2026-07-06", "2026-07-13"])).toEqual({
      tipo: "completo", datas: ["2026-07-06", "2026-07-13"],
    });
  });
});

describe("camposDaForma — trocar a forma aproveita o digitado", () => {
  it("de alternativas para data única fica o primeiro dia preenchido", () => {
    expect(camposDaForma("DATA_UNICA", ["", "2026-07-06", "2026-07-09"])).toEqual(["2026-07-06"]);
  });
  it("de data única para intervalo vira o início, e o fim fica por preencher", () => {
    expect(camposDaForma("INTERVALO", ["2026-06-29"])).toEqual(["2026-06-29", ""]);
  });
  it("para alternativas, sempre ao menos um campo", () => {
    expect(camposDaForma("ALTERNATIVAS", ["", ""])).toEqual([""]);
    expect(camposDaForma("ALTERNATIVAS", ["2026-06-29", "2026-07-27"])).toEqual(["2026-06-29", "2026-07-27"]);
  });
});

describe("linhasDoFormulario", () => {
  const etapa = (id: string, chave: string | null, extra: Partial<EtapaCronograma> = {}) => ({
    id, chave, nome_evento: chave ?? "Etapa própria", tipo: "DATA_UNICA" as const, datas: [], ordem: 99, exibir_data: true, ...extra,
  });

  it("as 22 sugeridas aparecem, na ordem do certame, mesmo com o cronograma vazio", () => {
    const linhas = linhasDoFormulario([]);
    expect(linhas).toHaveLength(ETAPAS_SUGERIDAS.length);
    expect(linhas.map((l) => l.chave)).toEqual(ETAPAS_SUGERIDAS.map((s) => s.chave));
    expect(linhas.every((l) => l.gravada === null)).toBe(true);
    expect(linhas.map((l) => l.ordem)).toEqual(ETAPAS_SUGERIDAS.map((_, i) => i));
  });

  it("a etapa gravada cai na linha da sua chave", () => {
    const linhas = linhasDoFormulario([etapa("e-1", "prova_objetiva", { datas: ["2026-09-20"] })]);
    expect(linhas.find((l) => l.chave === "prova_objetiva")!.gravada?.id).toBe("e-1");
    expect(linhas).toHaveLength(ETAPAS_SUGERIDAS.length);
  });

  it("🔴 etapa própria e chave DUPLICADA não somem: aparecem depois das sugeridas", () => {
    const linhas = linhasDoFormulario([
      etapa("e-1", "prova_objetiva"), etapa("e-2", "prova_objetiva"), etapa("e-3", null),
    ]);
    expect(linhas).toHaveLength(ETAPAS_SUGERIDAS.length + 2);
    expect(linhas.slice(-2).map((l) => l.gravada?.id)).toEqual(["e-2", "e-3"]);
  });
});
