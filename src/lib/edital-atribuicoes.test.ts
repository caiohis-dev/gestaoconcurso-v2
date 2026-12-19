/**
 * O capítulo de atribuições GERADO (modelo 1.5, 2026-12-18).
 *
 * O que este arquivo guarda, e por quê:
 * - o FORMATO do bloco é o do molde que o modelo trazia (nome · descrição · "Atribuições:" ·
 *   alíneas), e a numeração sai da autoridade de sempre (`numerarItens`) — 3.1, 3.1.1, a), b);
 * - a ordem dos blocos é a do Quadro I, ALFABÉTICA pelo nome (decisão do usuário);
 * - cargo sem descrição ou sem atribuição perde só a parte que falta, e o portão o acusa PELO
 *   NOME; Quadro I vazio também;
 * - sem o dado (carregando), a legenda NÃO vaza para o documento e o portão não acusa por
 *   ignorância.
 */
import { describe, expect, it } from "vitest";
import { montarDocumento } from "@/lib/edital-numeracao";
import { CAPITULOS_DO_MODELO } from "@/lib/edital-modelo";
import type { ItemBruto } from "@/lib/edital-itens";
import { montarEditalCompleto, type DadosDosQuadros } from "@/lib/edital-documento";
import { analisarEdital } from "@/lib/edital-linter";
import {
  cargosEmOrdem,
  expandirArtigosGerados,
  pendenciasDasAtribuicoes,
  type DadosDasAtribuicoes,
} from "@/lib/edital-atribuicoes";

const GERADO: ItemBruto = {
  id: "g1",
  capitulo_chave: "atribuicoes_dos_cargos",
  ordem: 0,
  nivel: 0,
  tipo: "gerado",
  gerado_de: "atribuicoes_dos_cargos",
  texto: "legenda que não sai",
  ancora: null,
  quadro_fonte: null,
};

const DADOS: DadosDasAtribuicoes = {
  cargos: [
    { id: "ec-enf", cargo_nome: "Enfermeiro", descricao_sumaria: "Presta assistência de enfermagem." },
    { id: "ec-med", cargo_nome: "Médico", descricao_sumaria: "Presta assistência médica." },
  ],
  atribuicoes: [
    // fora de ordem de propósito: a expansão ordena por `ordem`
    { id: "a2", edital_cargo_id: "ec-enf", texto: "Administrar medicamentos.", ordem: 1 },
    { id: "a1", edital_cargo_id: "ec-enf", texto: "Realizar curativos.", ordem: 0 },
    { id: "a3", edital_cargo_id: "ec-med", texto: "Atender pacientes.", ordem: 0 },
  ],
};

const resumo = (itens: readonly ItemBruto[]) => itens.map((i) => `${i.tipo}/${i.nivel}:${i.texto}`);

describe("expandirArtigosGerados", () => {
  it("⭐ um bloco por cargo, no formato do modelo: nome · descrição · Atribuições: · alíneas", () => {
    expect(resumo(expandirArtigosGerados([GERADO], DADOS))).toEqual([
      "item/0:**Enfermeiro**",
      "prosa/0:Presta assistência de enfermagem.",
      "item/1:Atribuições:",
      "item/2:Realizar curativos.",
      "item/2:Administrar medicamentos.",
      "item/0:**Médico**",
      "prosa/0:Presta assistência médica.",
      "item/1:Atribuições:",
      "item/2:Atender pacientes.",
    ]);
  });

  it("mantém a posição do artigo gerado entre os vizinhos, e os ids são estáveis", () => {
    const antes = { ...GERADO, id: "x0", tipo: "item", gerado_de: null, texto: "antes" };
    const depois = { ...GERADO, id: "x9", tipo: "item", gerado_de: null, texto: "depois" };
    const saida = expandirArtigosGerados([antes, GERADO, depois], DADOS);
    expect(saida[0].texto).toBe("antes");
    expect(saida[saida.length - 1].texto).toBe("depois");
    expect(saida.map((i) => i.id)).toEqual(expandirArtigosGerados([antes, GERADO, depois], DADOS).map((i) => i.id));
    expect(new Set(saida.map((i) => i.id)).size).toBe(saida.length);
  });

  it("cargo sem descrição perde só o parágrafo; sem atribuição, perde 'Atribuições:'", () => {
    const dados: DadosDasAtribuicoes = {
      cargos: [{ id: "ec-x", cargo_nome: "Vigia", descricao_sumaria: null }],
      atribuicoes: [],
    };
    expect(resumo(expandirArtigosGerados([GERADO], dados))).toEqual(["item/0:**Vigia**"]);
  });

  it("🔴 sem o dado (carregando), o artigo gerado não vira NADA — a legenda não vaza", () => {
    expect(expandirArtigosGerados([GERADO], undefined)).toEqual([]);
  });

  it("controle: artigo que não é gerado passa intacto", () => {
    const comum = { ...GERADO, tipo: "item", gerado_de: null };
    expect(expandirArtigosGerados([comum], DADOS)).toEqual([comum]);
  });
});

describe("cargosEmOrdem — a ordem do Quadro I e dos blocos", () => {
  it("🔵 alfabética pelo nome do edital, em pt-BR: acento e caixa não empurram para o fim", () => {
    const cargos = [
      { id: "3", cargo_nome: "Professor" },
      { id: "1", cargo_nome: "Ágente de Saúde" },
      { id: "2", cargo_nome: "enfermeiro" },
    ];
    expect(cargosEmOrdem(cargos).map((c) => c.cargo_nome)).toEqual(["Ágente de Saúde", "enfermeiro", "Professor"]);
  });

  it("nome igual desempata pelo id — a ordem não muda entre consultas", () => {
    const cargos = [{ id: "b", cargo_nome: "Médico" }, { id: "a", cargo_nome: "Médico" }];
    expect(cargosEmOrdem(cargos).map((c) => c.id)).toEqual(["a", "b"]);
    expect(cargosEmOrdem([...cargos].reverse()).map((c) => c.id)).toEqual(["a", "b"]);
  });
});

describe("pendenciasDasAtribuicoes", () => {
  it("acusa, PELO NOME, o cargo sem descrição e o cargo sem atribuição", () => {
    const p = pendenciasDasAtribuicoes("Das Atribuições", {
      cargos: [
        { id: "ec-1", cargo_nome: "Vigia", descricao_sumaria: null },
        { id: "ec-2", cargo_nome: "Médico", descricao_sumaria: "Atende." },
      ],
      atribuicoes: [{ id: "a", edital_cargo_id: "ec-1", texto: "Vigiar.", ordem: 0 }],
    });
    expect(p.map((x) => x.regra)).toEqual(["cargo-sem-descricao", "cargo-sem-atribuicao"]);
    expect(p[0].mensagem).toContain('"Vigia"');
    expect(p[1].mensagem).toContain('"Médico"');
  });

  it("Quadro I vazio: UMA pendência dizendo que o capítulo sairia vazio", () => {
    const p = pendenciasDasAtribuicoes("Das Atribuições", { cargos: [], atribuicoes: [] });
    expect(p).toHaveLength(1);
    expect(p[0].regra).toBe("atribuicoes-sem-cargo");
  });

  it("controle positivo: cargos completos não geram pendência", () => {
    expect(pendenciasDasAtribuicoes("Das Atribuições", DADOS)).toEqual([]);
  });
});

// ── O documento e o portão, com o artigo REAL do modelo ─────────────────────────────

const capituloDoModelo = CAPITULOS_DO_MODELO.find((c) => c.chave === "atribuicoes_dos_cargos")!;
const itensDoModelo: ItemBruto[] = capituloDoModelo.artigos.map((a, ordem) => ({
  id: `m${ordem}`,
  capitulo_chave: capituloDoModelo.chave,
  ordem,
  nivel: a.nivel ?? 0,
  tipo: a.tipo,
  texto: a.texto,
  ancora: a.ancora ?? null,
  quadro_fonte: a.quadroFonte ?? null,
  gerado_de: a.geradoDe ?? null,
}));

const quadros = (atribuicoes: DadosDasAtribuicoes): DadosDosQuadros => ({
  cargosDoEdital: [],
  nomesDosCargos: new Map(),
  provas: { areas: [], provas: [], cargosNasProvas: [], areasNasProvas: [], regra: null },
  titulos: [],
  distribuicao: [],
  nomesDasUnidades: new Map(),
  etapas: [],
  atribuicoes,
});

const CABECALHO = {
  numero_edital: "002",
  ano: 2026,
  secretaria_sigla: "SMA",
  secretaria_publicadora: "Secretaria Municipal de Administração",
  natureza_juridica: "CONCURSO_PUBLICO",
  orgao_demandante: "Secretaria Municipal de Educação",
};

describe("o capítulo do MODELO 1.5 montado no documento", () => {
  const montar = (q: DadosDosQuadros | undefined) =>
    montarEditalCompleto({
      cabecalho: CABECALHO,
      documento: montarDocumento(),
      porCapitulo: new Map([[capituloDoModelo.chave, itensDoModelo]]),
      valores: new Map(),
      quadros: q,
    }).capitulos.find((c) => c.chave === "atribuicoes_dos_cargos")!;

  it("⭐ numera os blocos pela autoridade de sempre: 3.1, 3.1.1, a), b), 3.2 …", () => {
    const cap = montar(quadros(DADOS));
    expect(cap.numero).toBe(3);
    expect(cap.artigos.map((a) => `${a.numero}|${a.texto}`)).toEqual([
      "3.1|**Enfermeiro**",
      "|Presta assistência de enfermagem.",
      "3.1.1|Atribuições:",
      "a|Realizar curativos.",
      "b|Administrar medicamentos.",
      "3.2|**Médico**",
      "|Presta assistência médica.",
      "3.2.1|Atribuições:",
      "a|Atender pacientes.",
    ]);
  });

  it("🔴 a legenda do artigo gerado nunca sai no documento", () => {
    const textos = montar(quadros(DADOS)).artigos.map((a) => a.texto).join(" ");
    expect(textos).not.toContain("Gerado pelo sistema");
    expect(montar(undefined).artigos).toEqual([]);
  });

  it("o portão acusa o cargo incompleto no capítulo de atribuições — e só com o dado carregado", () => {
    const incompleto: DadosDasAtribuicoes = {
      cargos: [{ id: "ec-x", cargo_nome: "Vigia", descricao_sumaria: null }],
      atribuicoes: [],
    };
    const regrasCom = analisarEdital({ documento: montarDocumento(), itens: itensDoModelo, atribuicoes: incompleto })
      .filter((a) => a.capitulo === "atribuicoes_dos_cargos")
      .map((a) => `${a.severidade}:${a.regra}`);
    expect(regrasCom).toEqual(["erro:cargo-sem-descricao", "erro:cargo-sem-atribuicao"]);

    // Sem o dado: nada acusado por ignorância, e o capítulo não é dado como vazio.
    const regrasSem = analisarEdital({ documento: montarDocumento(), itens: itensDoModelo })
      .filter((a) => a.capitulo === "atribuicoes_dos_cargos");
    expect(regrasSem).toEqual([]);
  });

  it("Quadro I vazio: o portão diz o porquê UMA vez, sem também acusar 'capítulo vazio'", () => {
    const regras = analisarEdital({
      documento: montarDocumento(),
      itens: itensDoModelo,
      atribuicoes: { cargos: [], atribuicoes: [] },
    })
      .filter((a) => a.capitulo === "atribuicoes_dos_cargos")
      .map((a) => a.regra);
    expect(regras).toEqual(["atribuicoes-sem-cargo"]);
  });

  it("as regras de TEXTO valem para a atribuição gerada (o 'XX' digitado no edital é pego)", () => {
    const comXX: DadosDasAtribuicoes = {
      cargos: [{ id: "ec-x", cargo_nome: "Vigia", descricao_sumaria: "Vigia." }],
      atribuicoes: [{ id: "a", edital_cargo_id: "ec-x", texto: "Rondar até XX horas.", ordem: 0 }],
    };
    const regras = analisarEdital({ documento: montarDocumento(), itens: itensDoModelo, atribuicoes: comXX })
      .filter((a) => a.capitulo === "atribuicoes_dos_cargos")
      .map((a) => a.regra);
    expect(regras).toContain("placeholder-nao-preenchido");
  });
});
