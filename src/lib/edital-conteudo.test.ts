/**
 * O conteúdo programático e o cruzamento com as provas.
 *
 * 🎯 O controle positivo é o Anexo I do Edital 003/2026: dois cargos na mesma prova, duas
 * ementas comuns (Português, Legislação do SUS) e uma específica por cargo.
 *
 * 🔵 Até 2026-12-18 a ementa guardava o NOME da disciplina, e o caso central era o
 * `LESGISLAÇÃO DO SUS` publicado no anexo do 003 enquanto o corpo cobrava `Legislação do SUS`.
 * Desde a etapa 6 da Prova Objetiva nova a ementa aponta para a ÁREA por FK
 * (`conteudo_programatico.area_id`), e esse defeito é impossível — quem o garante é o banco
 * (`bateria-edital-conteudo.sql`). O que sobra aqui é a COBERTURA, nas duas direções.
 */
import { describe, it, expect } from "vitest";
import {
  conferirConteudo,
  coberturaPorCargo,
  cargosNasProvas,
  ementasDoCargo,
  type Ementa,
} from "@/lib/edital-conteudo";
import type { DadosDasProvas } from "@/lib/edital-provas";

let seq = 0;
const comum = (area: string, texto = "Ementa."): Ementa => ({
  id: `e${seq++}`, cargo_id: null, aplica_a_todos_os_cargos: true, area_id: area, texto_ementa: texto,
});
const doCargo = (cargoId: string, area: string, texto = "Ementa."): Ementa => ({
  id: `e${seq++}`, cargo_id: cargoId, aplica_a_todos_os_cargos: false, area_id: area, texto_ementa: texto,
});

/** O Edital 003: Enfermeiro e Técnico na MESMA prova, com três áreas. */
const CARGOS_003 = [
  { id: "ec-enf", cargo_id: "enf", cargo_nome: "Enfermeiro" },
  { id: "ec-tec", cargo_id: "tec", cargo_nome: "Técnico em Enfermagem" },
];
const PROVAS_003: DadosDasProvas = {
  areas: [
    { id: "lp", nome: "Língua Portuguesa", ordem: 0 },
    { id: "sus", nome: "Legislação do SUS", ordem: 1 },
    { id: "esp", nome: "Conhecimentos Específicos", ordem: 2 },
  ],
  provas: [{ id: "p1", ordem: 0 }],
  cargosNasProvas: [
    { id: "v1", prova_id: "p1", edital_cargo_id: "ec-enf" },
    { id: "v2", prova_id: "p1", edital_cargo_id: "ec-tec" },
  ],
  areasNasProvas: [
    { id: "x3", prova_id: "p1", area_id: "esp", quantidade_questoes: 50 },
    { id: "x1", prova_id: "p1", area_id: "lp", quantidade_questoes: 10 },
    { id: "x2", prova_id: "p1", area_id: "sus", quantidade_questoes: 10 },
  ],
  regra: null,
};

/** O Anexo I do 003 como DEVERIA estar: 2 comuns + 2 específicas. */
const ANEXO_003_CORRETO: Ementa[] = [
  comum("lp", "Compreensão e interpretação de textos."),
  comum("sus", "Lei nº 8.080/1990 — princípios e diretrizes."),
  doCargo("enf", "esp", "Ementa do Enfermeiro."),
  doCargo("tec", "esp", "Ementa do Técnico."),
];

const conferir = (ementas: Ementa[], provas = PROVAS_003, cargosDoEdital = CARGOS_003) =>
  conferirConteudo({ ementas, provas, cargosDoEdital });
const regras = (ementas: Ementa[], provas = PROVAS_003) => conferir(ementas, provas).map((a) => a.regra);
const nome = (id: string) => PROVAS_003.areas.find((a) => a.id === id)?.nome ?? id;

describe("⭐ CONTROLE POSITIVO: o Anexo I do Edital 003", () => {
  it("🎯 o anexo correto não acusa nada", () => {
    expect(conferir(ANEXO_003_CORRETO)).toEqual([]);
  });

  it("⭐ CONTROLE: anexo ainda VAZIO não acusa", () => {
    // Edital novo começa sem anexo. Acusar desde o primeiro minuto ensina a ignorar o painel.
    expect(conferir([])).toEqual([]);
  });

  it("a ementa COMUM vale para os dois cargos", () => {
    expect(ementasDoCargo(ANEXO_003_CORRETO, "enf").map((e) => e.area_id)).toEqual(["lp", "sus", "esp"]);
    expect(ementasDoCargo(ANEXO_003_CORRETO, "tec")).toHaveLength(3);
  });
});

describe("cargosNasProvas", () => {
  it("cada cargo do Quadro I com as áreas da prova dele, na ordem do CADASTRO", () => {
    // A prova tem as áreas em outra ordem de inclusão (esp primeiro); sai a do cadastro.
    expect(cargosNasProvas(PROVAS_003, CARGOS_003)).toEqual([
      { cargo_id: "enf", nomeDoCargo: "Enfermeiro", areas: ["lp", "sus", "esp"] },
      { cargo_id: "tec", nomeDoCargo: "Técnico em Enfermagem", areas: ["lp", "sus", "esp"] },
    ]);
  });

  it("cargo sem prova sai com a lista VAZIA, não some", () => {
    const provas = { ...PROVAS_003, cargosNasProvas: PROVAS_003.cargosNasProvas.slice(0, 1) };
    expect(cargosNasProvas(provas, CARGOS_003)[1]).toEqual({ cargo_id: "tec", nomeDoCargo: "Técnico em Enfermagem", areas: [] });
  });
});

describe("a cobertura por cargo", () => {
  const cargos = cargosNasProvas(PROVAS_003, CARGOS_003);

  it("🎯 separa o que tem ementa do que não tem, pelo NOME da área", () => {
    const c = coberturaPorCargo(cargos, [comum("lp")], nome);
    expect(c).toHaveLength(2);
    expect(c[0].nomeDoCargo).toBe("Enfermeiro");
    expect(c[0].comEmenta).toEqual(["Língua Portuguesa"]);
    expect(c[0].semEmenta).toEqual(["Legislação do SUS", "Conhecimentos Específicos"]);
  });

  it("🔴 a ementa ESPECÍFICA de um cargo não cobre o outro — mesmo na MESMA prova", () => {
    // É o achado da etapa 1: "Específica" é UMA área numa prova de vários cargos, e a ementa
    // muda por cargo. Sem isto, a do Enfermeiro contaria como programa do Técnico.
    const c = coberturaPorCargo(cargos, [doCargo("enf", "esp")], nome);
    expect(c.find((x) => x.cargo_id === "enf")!.comEmenta).toEqual(["Conhecimentos Específicos"]);
    expect(c.find((x) => x.cargo_id === "tec")!.comEmenta).toEqual([]);
  });

  it("cargo sem prova não entra na cobertura (quem acusa é o portão da prova)", () => {
    expect(coberturaPorCargo([{ cargo_id: "x", nomeDoCargo: "X", areas: [] }], ANEXO_003_CORRETO, nome)).toEqual([]);
  });
});

describe("as regras", () => {
  it("🎯 área da prova sem ementa nenhuma — por cargo, nomeando a área", () => {
    const a = conferir([comum("lp")]);
    expect(a.map((x) => x.regra)).toEqual(["area-sem-ementa", "area-sem-ementa"]);
    expect(a[0].severidade).toBe("erro");
    expect(a[0].mensagem).toBe(
      "Enfermeiro: Legislação do SUS, Conhecimentos Específicos — está na prova do cargo e não tem ementa no anexo. O candidato é cobrado em algo que o edital não descreve.",
    );
  });

  it("🎯 ementa de cargo numa área que a prova DELE não tem", () => {
    const provas: DadosDasProvas = {
      ...PROVAS_003,
      areas: [...PROVAS_003.areas, { id: "mat", nome: "Matemática", ordem: 3 }],
      provas: [{ id: "p1", ordem: 0 }, { id: "p2", ordem: 1 }],
      areasNasProvas: [...PROVAS_003.areasNasProvas, { id: "x9", prova_id: "p2", area_id: "mat", quantidade_questoes: 5 }],
    };
    const a = conferir([...ANEXO_003_CORRETO, doCargo("enf", "mat")], provas);
    expect(a.map((x) => [x.severidade, x.regra])).toEqual([["erro", "ementa-fora-da-prova"]]);
    expect(a[0].mensagem).toBe('"Matemática" tem ementa para Enfermeiro, e a prova desse cargo não tem essa área.');
  });

  it("🎯 ementa de cargo SEM prova, e de cargo fora do Quadro I — as duas acusam, cada uma com o seu porquê", () => {
    const provas = { ...PROVAS_003, cargosNasProvas: PROVAS_003.cargosNasProvas.slice(0, 1) };
    const a = conferir([comum("lp"), comum("sus"), doCargo("enf", "esp"), doCargo("tec", "esp"), doCargo("fantasma", "lp", "Outro texto.")], provas);
    expect(a.map((x) => x.mensagem)).toEqual([
      '"Conhecimentos Específicos" tem ementa para Técnico em Enfermagem, que não está em nenhuma prova.',
      '"Língua Portuguesa" tem ementa para um cargo que não está no Quadro de Cargos.',
    ]);
  });

  it("🎯 ementa COMUM numa área que nenhuma prova usa", () => {
    const provas: DadosDasProvas = { ...PROVAS_003, areas: [...PROVAS_003.areas, { id: "ing", nome: "Inglês", ordem: 3 }] };
    const a = conferir([...ANEXO_003_CORRETO, comum("ing")], provas);
    expect(a.map((x) => [x.severidade, x.regra])).toEqual([["erro", "ementa-comum-sem-prova"]]);
    expect(a[0].mensagem).toContain('"Inglês"');
  });

  it("⭐ CONTROLE: nenhuma prova com área ainda — não há o que cruzar", () => {
    // O usuário pode começar pelo anexo. Acusar toda ementa seria acusar essa ordem de trabalho.
    const provas = { ...PROVAS_003, areasNasProvas: [] };
    expect(regras(ANEXO_003_CORRETO, provas)).toEqual([]);
  });

  it("🎯 ementa comum REPETIDA por cargo com texto idêntico, como aviso", () => {
    // É o que o Edital 003 faz — Português idêntico byte a byte nos dois cargos. É
    // redundância, não incoerência; mas é ela que propagou o erro de digitação.
    const a = conferir([...ANEXO_003_CORRETO, doCargo("enf", "lp", "Compreensão e interpretação de textos.")]);
    expect(a.map((x) => [x.severidade, x.regra])).toEqual([["aviso", "ementa-repetida-identica"]]);
    expect(a[0].mensagem).toContain('"Língua Portuguesa"');
  });

  it("⭐ CONTROLE NEGATIVO: mesma área com texto DIFERENTE não acusa", () => {
    // É legítimo e o Edital 002 faz: "LÍNGUA PORTUGUESA (comum a todos)" e também a específica.
    expect(regras([...ANEXO_003_CORRETO, doCargo("enf", "lp", "Ementa específica, outro texto.")])).toEqual([]);
  });
});
