/**
 * O documento montado — a única montagem que a prévia e a exportação desenham.
 *
 * O que este arquivo guarda, e por quê:
 * - a ORDEM da cadeia de resolução: um valor de campo contendo `{{` não pode virar
 *   referência (era garantia do `EditalStudio` e saiu de lá junto com a cadeia);
 * - a numeração do documento montado é a MESMA que o linter enxerga (`ancorasDoDocumento`)
 *   — se divergirem, o arquivo exportado diz um número e o painel de pendências, outro;
 * - quadro sem linha vira PENDÊNCIA nomeada, nunca tabela vazia;
 * - as formas que o documento publicado exige e a tela já fazia (vaga reservada zero em
 *   branco, o cargo só no rótulo quando há mais de um, o dia da semana por extenso).
 */
import { describe, expect, it } from "vitest";
import { montarDocumento } from "@/lib/edital-numeracao";
import { CAPITULOS_DO_MODELO } from "@/lib/edital-modelo";
import { ancorasDoDocumento, type ItemBruto } from "@/lib/edital-itens";
import {
  matrizDaProva,
  montarCabecalho,
  montarEditalCompleto,
  montarQuadro,
  quadroDeCargos,
  cargaHoraria,
  quadroDeTitulos,
  quadroDoCronograma,
  resolverMarcadores,
  rotuloDoNumero,
  vagasPorArea,
  type DadosDoCabecalho,
  type DadosDosQuadros,
} from "@/lib/edital-documento";

/** O cabeçalho do Edital 002/2026 como publicado — completo, então não gera pendência. */
const CABECALHO_002: DadosDoCabecalho = {
  numero_edital: "002",
  ano: 2026,
  secretaria_sigla: "SMA",
  secretaria_publicadora: "Secretaria Municipal de Administração",
  natureza_juridica: "CONCURSO_PUBLICO",
  orgao_demandante: "Secretaria Municipal de Educação",
};

let seq = 0;
function artigo(capitulo_chave: string, p: Partial<ItemBruto> = {}): ItemBruto {
  seq += 1;
  return {
    id: `i${String(seq).padStart(3, "0")}`,
    capitulo_chave,
    ordem: seq,
    nivel: 0,
    tipo: "item",
    texto: `artigo ${seq}`,
    ancora: null,
    quadro_fonte: null,
    ...p,
  };
}

function porCapitulo(itens: ItemBruto[]): Map<string, ItemBruto[]> {
  const m = new Map<string, ItemBruto[]>();
  for (const i of itens) m.set(i.capitulo_chave, [...(m.get(i.capitulo_chave) ?? []), i]);
  return m;
}

const SEM_DADOS: DadosDosQuadros = {
  cargosDoEdital: [],
  nomesDosCargos: new Map(),
  provas: { areas: [], provas: [], cargosNasProvas: [], areasNasProvas: [], regra: null },
  titulos: [],
  distribuicao: [],
  nomesDasUnidades: new Map(),
  etapas: [],
  atribuicoes: { cargos: [], atribuicoes: [] },
};

const EC = (id: string, cargo_id: string) => ({
  id,
  cargo_id,
  codigo_inscricao: null,
  habilitacao: null,
  carga_horaria_valor: null,
  carga_horaria_unidade: null,
  vagas_total: null,
  vagas_ampla_concorrencia: null,
  vagas_pcd: null,
  vagas_negros: null,
  vencimento_base: null,
});

describe("resolverMarcadores — a cadeia dos seis marcadores", () => {
  const documento = montarDocumento();
  const ancoras = new Map([["laudo", "8.4"]]);
  const base = {
    documento,
    ancoras,
    anexos: new Map([["conteudo_programatico", "II"]]),
    quadros: new Map([["vagas_ubsf", "III"]]),
  };

  it("resolve capítulo, item, anexo, quadro, campo e redigir no mesmo texto", () => {
    const t = resolverMarcadores(
      "ver {{cap:quadro_de_cargos}} e {{item:laudo}}, Anexo {{anexo:conteudo_programatico}}, " +
        "Quadro {{quadro:vagas_ubsf}}, edital {{campo:numero_edital}}. {{redigir:o objeto}}",
      { ...base, valores: new Map([["numero_edital", "002/2026"]]) },
    );
    expect(t).toBe("ver 2 e 8.4, Anexo II, Quadro III, edital 002/2026. [a redigir: o objeto]");
  });

  it("🔴 um VALOR contendo marcador NÃO vira referência — o campo é resolvido depois", () => {
    const t = resolverMarcadores("{{campo:numero_edital}} {{campo:ano}}", {
      ...base,
      valores: new Map([
        ["numero_edital", "{{item:laudo}}"],
        ["ano", "{{anexo:conteudo_programatico}}"],
      ]),
    });
    expect(t).toBe("{{item:laudo}} {{anexo:conteudo_programatico}}");
  });

  it("o que não resolve fica VISÍVEL; valores ainda não carregados não somem", () => {
    const t = resolverMarcadores(
      "{{cap:nao_existe}} {{item:nada}} {{anexo:abrangencia}} {{quadro:nada}} {{campo:numero_edital}}",
      { ...base, valores: undefined },
    );
    expect(t).toBe("[?nao_existe] [?item:nada] [?anexo:abrangencia] [?quadro:nada] [?campo:numero_edital]");
  });
});

describe("montarEditalCompleto", () => {
  it("só capítulos INCLUÍDOS, na ordem, com o número calculado", () => {
    const doc = montarEditalCompleto({ cabecalho: CABECALHO_002,
      documento: montarDocumento(),
      porCapitulo: new Map(),
      valores: new Map(),
      quadros: undefined,
    });
    const chaves = doc.capitulos.map((c) => c.chave);
    // Os dois condicionais nascem desligados e não entram.
    expect(chaves).not.toContain("distribuicao_geografica");
    expect(chaves).not.toContain("prova_de_titulos");
    expect(chaves[0]).toBe("preambulo");
    expect(doc.capitulos[0].numero).toBeNull();
    expect(doc.capitulos.find((c) => c.chave === "quadro_de_cargos")?.numero).toBe(2);
  });

  it("numera item, subitem e alínea; prosa fica sem número; a referência acompanha a âncora", () => {
    const itens = [
      artigo("disposicoes_preliminares", { texto: "primeiro" }),
      artigo("disposicoes_preliminares", { tipo: "prosa", texto: "parágrafo solto" }),
      artigo("disposicoes_preliminares", { texto: "segundo", ancora: "alvo" }),
      artigo("disposicoes_preliminares", { nivel: 1, texto: "sub" }),
      artigo("disposicoes_preliminares", { nivel: 2, texto: "alínea" }),
      artigo("quadro_de_cargos", { texto: "conforme {{item:alvo}}" }),
    ];
    const doc = montarEditalCompleto({ cabecalho: CABECALHO_002,
      documento: montarDocumento(),
      porCapitulo: porCapitulo(itens),
      valores: new Map(),
      quadros: undefined,
    });
    const cap1 = doc.capitulos.find((c) => c.chave === "disposicoes_preliminares")!;
    expect(cap1.artigos.map((a) => rotuloDoNumero(a) + a.texto)).toEqual([
      "1.1. primeiro",
      "parágrafo solto",
      "1.2. segundo",
      "1.2.1. sub",
      "a) alínea",
    ]);
    const cap2 = doc.capitulos.find((c) => c.chave === "quadro_de_cargos")!;
    expect(cap2.artigos[0].texto).toBe("conforme 1.2");
  });

  it("ordena pela `ordem` gravada, não pela ordem em que os registros chegaram", () => {
    const a = artigo("disposicoes_preliminares", { ordem: 2, texto: "depois" });
    const b = artigo("disposicoes_preliminares", { ordem: 1, texto: "antes" });
    const doc = montarEditalCompleto({ cabecalho: CABECALHO_002,
      documento: montarDocumento(),
      porCapitulo: porCapitulo([a, b]),
      valores: new Map(),
      quadros: undefined,
    });
    const cap = doc.capitulos.find((c) => c.chave === "disposicoes_preliminares")!;
    expect(cap.artigos.map((x) => `${x.numero} ${x.texto}`)).toEqual(["1.1 antes", "1.2 depois"]);
  });

  it("🔴 a numeração do documento montado é a MESMA que o linter enxerga", () => {
    // Liga a territorialidade: todos os capítulos abaixo dela sobem um número. É o caso
    // que separa o Edital 004 dos outros dois.
    const documento = montarDocumento([{ chave: "distribuicao_geografica", incluido: true }]);
    const itens = [
      artigo("distribuicao_geografica", { ancora: "abrangencia" }),
      artigo("vagas_pcd", { ancora: "laudo" }),
      artigo("vagas_pcd", { nivel: 1, ancora: "laudo_prazo" }),
      artigo("prova_objetiva", { nivel: 2, ancora: "alinea_x" }),
    ];
    const pc = porCapitulo(itens);
    const doc = montarEditalCompleto({ cabecalho: CABECALHO_002, documento, porCapitulo: pc, valores: new Map(), quadros: undefined });

    const doLinter = ancorasDoDocumento(
      documento.map((c) => ({ chave: c.chave, numero: c.numero, incluido: c.incluido, itens: pc.get(c.chave) ?? [] })),
    );
    const doDocumento = itens.map((i) => {
      const cap = doc.capitulos.find((c) => c.chave === i.capitulo_chave)!;
      return { ancora: i.ancora, capitulo: cap.chave, numero: cap.artigos.find((a) => a.id === i.id)!.numero };
    });
    expect(doDocumento).toEqual(doLinter);
    expect(doLinter.find((a) => a.ancora === "laudo")?.numero).toBe("8.1");
  });

  it("artigo de capítulo EXCLUÍDO não entra, e a referência a ele fica visível", () => {
    const itens = [
      artigo("prova_de_titulos", { ancora: "titulos" }),
      artigo("disposicoes_preliminares", { texto: "ver {{item:titulos}}" }),
    ];
    const doc = montarEditalCompleto({ cabecalho: CABECALHO_002,
      documento: montarDocumento(),
      porCapitulo: porCapitulo(itens),
      valores: new Map(),
      quadros: undefined,
    });
    expect(doc.capitulos.some((c) => c.chave === "prova_de_titulos")).toBe(false);
    expect(doc.capitulos.find((c) => c.chave === "disposicoes_preliminares")!.artigos[0].texto).toBe(
      "ver [?item:titulos]",
    );
  });

  it("quadro: sem dado dos quadros sai `null`; com dado, montado pela fonte", () => {
    const itens = [artigo("quadro_de_cargos", { tipo: "quadro", quadro_fonte: "cargos", texto: "Quadro I" })];
    const entrada = { documento: montarDocumento(), porCapitulo: porCapitulo(itens), valores: new Map() };

    const sem = montarEditalCompleto({ cabecalho: CABECALHO_002, ...entrada, quadros: undefined });
    const comArtigo = (d: typeof sem) => d.capitulos.find((c) => c.chave === "quadro_de_cargos")!.artigos[0];
    expect(comArtigo(sem).quadro).toBeNull();
    // A legenda é numerada: o Quadro I é o item 2.1 no Edital 002.
    expect(comArtigo(sem).numero).toBe("2.1");

    const com = montarEditalCompleto({ cabecalho: CABECALHO_002, ...entrada, quadros: SEM_DADOS });
    expect(comArtigo(com).quadro?.fonte).toBe("cargos");
    expect(comArtigo(com).quadro?.pendencia).toMatch(/Nenhum cargo/);
  });
});

describe("os quadros", () => {
  it("🔴 cada fonte sem linha vira PENDÊNCIA nomeada, nunca tabela vazia", () => {
    for (const fonte of ["cargos", "disciplinas", "titulos", "vagas_por_area", "cronograma"]) {
      const q = montarQuadro(fonte, SEM_DADOS);
      expect(q.linhas).toHaveLength(0);
      expect(q.pendencia, fonte).toMatch(/sairia vazia/);
      // As colunas existem mesmo pendente: quem desenha sabe a forma da tabela que falta.
      expect(q.colunas.length, fonte).toBeGreaterThan(0);
    }
  });

  it("fonte fora do domínio é DITA, não desenhada em branco", () => {
    expect(montarQuadro("inventada", SEM_DADOS).pendencia).toBe("Fonte de quadro desconhecida: inventada.");
  });

  it("Quadro de cargos: nulo vira traço, vencimento em reais, cargo sem nome é dito", () => {
    const q = quadroDeCargos({
      ...SEM_DADOS,
      cargosDoEdital: [
        { ...EC("ec1", "c1"), habilitacao: "Licenciatura", vagas_total: 17, vagas_ampla_concorrencia: 12, vagas_pcd: 2, vagas_negros: 3, vencimento_base: 3036 },
        EC("ec2", "c-fora"),
      ],
      nomesDosCargos: new Map([["c1", "DOCENTE I"]]),
    });
    expect(q.pendencia).toBeNull();
    expect(q.linhas[0].slice(0, 7)).toEqual(["—", "DOCENTE I", "17", "12", "2", "3", "Licenciatura"]);
    expect(q.linhas[0][8].replace(/\s/g, " ")).toBe("R$ 3.036,00");
    expect(q.linhas[1]).toEqual(["—", "(cargo fora do edital)", "—", "—", "—", "—", "—", "—", "—"]);
  });

  it("🔴 Quadro I com CÓDIGO e CARGA HORÁRIA, na ordem dos publicados — as linhas do 002 (E10)", () => {
    // Até 2026-12-16 as duas colunas eram gravadas e não saíam: o 002 publica "AR 01" e
    // "18h/aula", e o gerado não tinha onde pôr nenhum dos dois.
    const q = quadroDeCargos({
      ...SEM_DADOS,
      cargosDoEdital: [
        { ...EC("ec1", "c1"), codigo_inscricao: "MT 22", habilitacao: "Licenciatura Plena em Matemática", carga_horaria_valor: 18,
          carga_horaria_unidade: "HORAS_AULA_SEMANAIS", vagas_total: 17, vagas_ampla_concorrencia: 12, vagas_pcd: 2, vagas_negros: 3, vencimento_base: 1807.29 },
        { ...EC("ec2", "c2"), codigo_inscricao: "DC 25", carga_horaria_valor: 27, carga_horaria_unidade: "HORAS_SEMANAIS" },
      ],
      nomesDosCargos: new Map([["c1", "Docente I – Matemática"], ["c2", "Docente II"]]),
    });
    expect(q.colunas.map((c) => c.titulo)).toEqual(
      ["Código", "Cargo", "Vagas", "AC", "PcD", "Negros", "Habilitação", "Carga horária", "Vencimento"]);
    expect(q.linhas[0].slice(0, 8)).toEqual(
      ["MT 22", "Docente I – Matemática", "17", "12", "2", "3", "Licenciatura Plena em Matemática", "18h-aula/semana"]);
    expect(q.linhas[0][8].replace(/\s/g, " ")).toBe("R$ 1.807,29");
    expect(q.linhas[1][0]).toBe("DC 25");
    expect(q.linhas[1][7]).toBe("27h/semana");
  });

  it("carga horária: a unidade vira sufixo; sem unidade o número NÃO some; fração em pt-BR", () => {
    expect(cargaHoraria(220, "HORAS_MENSAIS")).toBe("220h/mês");
    expect(cargaHoraria(40, null)).toBe("40h");
    expect(cargaHoraria(22.5, "HORAS_SEMANAIS")).toBe("22,5h/semana");
    expect(cargaHoraria(null, "HORAS_SEMANAIS")).toBe("—");
  });

  it("🔵 as 3 unidades de 2026-12-22 — as que a herança do cadastro de cargos pode trazer", () => {
    // Sem elas, a carga herdada de um cargo em minutos sairia "30h" no Quadro I: o sufixo
    // desconhecido cai no "h" genérico, e a unidade mentiria.
    expect(cargaHoraria(30, "MINUTOS_SEMANAIS")).toBe("30min/semana");
    expect(cargaHoraria(90, "MINUTOS_MENSAIS")).toBe("90min/mês");
    expect(cargaHoraria(72, "HORAS_AULA_MENSAIS")).toBe("72h-aula/mês");
  });

  // ── 🔵 Quadro II da Prova Objetiva nova (modelo 1.6, 2026-12-18) ─────────────────────
  // Uma linha por prova (D), cargos um por linha na célula, uma coluna por área do edital na
  // ordem do cadastro com "—" onde a prova não a usa, total = soma (C), mínimo para cima.
  const AREAS = [
    { id: "ar-m", nome: "Matemática", ordem: 1 },
    { id: "ar-p", nome: "Língua Portuguesa", ordem: 0 },
    { id: "ar-e", nome: "Específica", ordem: 2 },
  ];
  const REGRA = {
    duracao_minutos: 180, tempo_minimo_permanencia_minutos: 60, tempo_minimo_levar_caderno_minutos: 120,
    nota_corte_percentual: 50, permite_zerar_area: false,
  };
  const comProvas = (provas: Partial<DadosDosQuadros["provas"]>): DadosDosQuadros => ({
    ...SEM_DADOS,
    cargosDoEdital: [EC("ec1", "c1"), EC("ec2", "c2"), EC("ec3", "c3")],
    nomesDosCargos: new Map([["c1", "Vigia"], ["c2", "Agente"], ["c3", "Médico"]]),
    provas: {
      areas: AREAS.slice().sort((a, b) => a.ordem - b.ordem),
      provas: [{ id: "p1", ordem: 0 }, { id: "p2", ordem: 5 }],
      cargosNasProvas: [
        { id: "v1", prova_id: "p1", edital_cargo_id: "ec1" },
        { id: "v2", prova_id: "p1", edital_cargo_id: "ec2" },
        { id: "v3", prova_id: "p2", edital_cargo_id: "ec3" },
      ],
      areasNasProvas: [
        { id: "x1", prova_id: "p1", area_id: "ar-p", quantidade_questoes: 15 },
        { id: "x2", prova_id: "p1", area_id: "ar-m", quantidade_questoes: 10 },
        { id: "x3", prova_id: "p2", area_id: "ar-p", quantidade_questoes: 10 },
        { id: "x4", prova_id: "p2", area_id: "ar-e", quantidade_questoes: 23 },
      ],
      regra: REGRA,
      ...provas,
    },
  });

  it("⭐ uma linha por prova: cargos um por linha (alfabético), áreas na ordem do cadastro com '—', total e mínimo", () => {
    const q = matrizDaProva(comProvas({}));
    expect(q.pendencia).toBeNull();
    expect(q.colunas.map((c) => c.titulo)).toEqual([
      "Prova", "Cargos", "Língua Portuguesa", "Matemática", "Específica", "Total de questões", "Mínimo para aprovação",
    ]);
    expect(q.colunas.map((c) => c.numerica)).toEqual([false, false, true, true, true, true, true]);
    expect(q.linhas).toEqual([
      ["1", "Agente\nVigia", "15", "10", "—", "25", "13 (50%)"],
      ["2", "Médico", "10", "—", "23", "33", "17 (50%)"],
    ]);
    expect(q.quebraNaCelula).toBe(true);
  });

  it("🔴 o mínimo arredonda para CIMA e o percentual sai em pt-BR", () => {
    const q = matrizDaProva(comProvas({ regra: { ...REGRA, nota_corte_percentual: 42.5 } }));
    // 42,5% de 33 = 14,025 → 15. Arredondamento comum daria 14, abaixo do percentual.
    expect(q.linhas[1][6]).toBe("15 (42,5%)");
  });

  it("nenhuma prova: pendente", () => {
    const q = matrizDaProva(comProvas({ provas: [], cargosNasProvas: [], areasNasProvas: [] }));
    expect(q.linhas).toEqual([]);
    expect(q.pendencia).toBe("Nenhuma prova criada — a tabela sairia vazia.");
  });

  it("🔴 prova sem cargo, sem área, questão a definir e sem corte: pendente, nomeando TUDO o que falta", () => {
    const q = matrizDaProva(comProvas({
      provas: [{ id: "p1", ordem: 0 }, { id: "p2", ordem: 1 }, { id: "p3", ordem: 2 }],
      cargosNasProvas: [{ id: "v1", prova_id: "p1", edital_cargo_id: "ec1" }, { id: "v3", prova_id: "p3", edital_cargo_id: "ec3" }],
      areasNasProvas: [
        { id: "x1", prova_id: "p1", area_id: "ar-p", quantidade_questoes: null },
        { id: "x2", prova_id: "p2", area_id: "ar-m", quantidade_questoes: 10 },
      ],
      regra: { ...REGRA, nota_corte_percentual: null },
    }));
    expect(q.linhas).toEqual([]);
    expect(q.pendencia).toBe(
      "Prova 1: questões a definir em Língua Portuguesa; Prova 2 sem cargo; Prova 3 sem área; " +
      "sem nota de corte na regra geral do concurso — o mínimo para aprovação sairia \"—\".",
    );
  });

  it("controle: cargo do Quadro I sem prova e área sem uso NÃO tornam o quadro pendente (é o portão que acusa)", () => {
    const q = matrizDaProva(comProvas({
      cargosNasProvas: [{ id: "v1", prova_id: "p1", edital_cargo_id: "ec1" }, { id: "v3", prova_id: "p2", edital_cargo_id: "ec3" }],
    }));
    expect(q.pendencia).toBeNull();
    expect(q.linhas[0][1]).toBe("Vigia");
  });

  it("sem regra geral nenhuma: pendente pelo corte", () => {
    expect(matrizDaProva(comProvas({ regra: null })).pendencia).toMatch(/sem nota de corte/i);
  });

  it("títulos: a área sai em negrito e a carga horária só quando declarada", () => {
    const q = quadroDeTitulos({
      ...SEM_DADOS,
      cargosDoEdital: [EC("ec1", "c1")],
      nomesDosCargos: new Map([["c1", "DOCENTE I"]]),
      titulos: [
        { id: "t1", edital_cargo_id: "ec1", nivel: "ESPECIALIZACAO_LATO_SENSU", descricao: "Especialização", area_exigida: "Educação", carga_horaria_minima_horas: 360, pontos_minimo: 2, pontos_maximo: 2 },
        { id: "t2", edital_cargo_id: "ec1", nivel: "MESTRADO_PROFISSIONAL", descricao: "Mestrado", area_exigida: null, carga_horaria_minima_horas: null, pontos_minimo: 4, pontos_maximo: 4 },
      ],
    });
    expect(q.linhas.map((l) => l[1])).toEqual([
      "Especialização — **Educação**, carga horária mínima de 360 horas",
      "Mestrado",
    ]);
  });

  it("vagas por área: reserva ZERO sai em branco, como no Quadro II publicado", () => {
    const dados: DadosDosQuadros = {
      ...SEM_DADOS,
      cargosDoEdital: [EC("ec1", "c1")],
      nomesDosCargos: new Map([["c1", "ACS"]]),
      nomesDasUnidades: new Map([["u1", "UBSF Retiro"]]),
      distribuicao: [
        { id: "v1", edital_cargo_id: "ec1", unidade_lotacao_id: "u1", codigo_inscricao: "ACS 1", vagas_ampla_concorrencia: 3, vagas_pcd: 0, vagas_negros: 0 },
      ],
    };
    expect(vagasPorArea(dados).linhas).toEqual([["UBSF Retiro", "ACS 1", "3", "", ""]]);
  });

  it("vagas por área: o cargo só entra no rótulo quando o edital tem MAIS de um", () => {
    const dados: DadosDosQuadros = {
      ...SEM_DADOS,
      cargosDoEdital: [EC("ec1", "c1"), EC("ec2", "c2")],
      nomesDosCargos: new Map([["c1", "ACS"], ["c2", "ACE"]]),
      nomesDasUnidades: new Map([["u1", "UBSF Retiro"]]),
      distribuicao: [
        { id: "v1", edital_cargo_id: "ec2", unidade_lotacao_id: "u1", codigo_inscricao: null, vagas_ampla_concorrencia: 1, vagas_pcd: 1, vagas_negros: 2 },
      ],
    };
    expect(vagasPorArea(dados).linhas).toEqual([["UBSF Retiro — ACE", "—", "1", "1", "2"]]);
  });

  it("cronograma: o dia da semana POR EXTENSO, e a etapa sem data é dita", () => {
    const q = quadroDoCronograma({
      ...SEM_DADOS,
      etapas: [
        { id: "e1", nome_evento: "Prova objetiva", tipo: "DATA_UNICA", datas: ["2026-09-20"], exibir_data: true },
        { id: "e2", nome_evento: "Resultado", tipo: "DATA_UNICA", datas: [], exibir_data: true },
        { id: "e3", nome_evento: "Recurso", tipo: "DATA_UNICA", datas: ["2026-09-21"], exibir_data: false },
      ],
    });
    // O defeito de 18/09: o quadro saía "20/09/2026 (0)".
    expect(q.linhas[0]).toEqual(["Prova objetiva", "20/09/2026 (domingo)"]);
    expect(q.linhas[1]).toEqual(["Resultado", "— sem data"]);
    // 🔴 "Exibir data" desligado: a etapa não sai na tabela, mesmo com data gravada.
    expect(q.linhas).toHaveLength(2);
  });

  it("cronograma com TODAS as chaves desligadas é pendência, não tabela vazia", () => {
    const q = quadroDoCronograma({
      ...SEM_DADOS,
      etapas: [{ id: "e1", nome_evento: "Prova", tipo: "DATA_UNICA", datas: ["2026-09-20"], exibir_data: false }],
    });
    expect(q.linhas).toEqual([]);
    expect(q.pendencia).toContain("Exibir data");
  });
});

describe("os ANEXOS no documento montado", () => {
  // 🔵 Desde a etapa 6 (2026-12-18) a ementa aponta para a ÁREA; o nome e a ordem vêm do cadastro.
  const AREAS_DO_ANEXO = [
    { id: "a-sus", nome: "SUS", ordem: 0 },
    { id: "a-port", nome: "Português", ordem: 1 },
    { id: "a-des", nome: "Desenho", ordem: 2 },
    { id: "a-tec", nome: "Técnicas", ordem: 3 },
  ];
  const cargos = {
    ...SEM_DADOS,
    cargosDoEdital: [EC("ec1", "c1"), EC("ec2", "c2")],
    nomesDosCargos: new Map([["c1", "ENFERMEIRO"], ["c2", "TÉCNICO"], ["c9", "ARTE"]]),
    provas: { ...SEM_DADOS.provas, areas: AREAS_DO_ANEXO },
  };
  const ementa = (id: string, cargo_id: string | null, nome: string) => ({
    id, cargo_id, aplica_a_todos_os_cargos: cargo_id === null,
    area_id: AREAS_DO_ANEXO.find((a) => a.nome === nome)!.id, texto_ementa: `ementa de ${nome}`,
  });

  it("saem DEPOIS dos capítulos, numerados — e sem dado, numerados mas sem conteúdo", () => {
    const doc = montarEditalCompleto({ cabecalho: CABECALHO_002,
      documento: montarDocumento(),
      porCapitulo: new Map(),
      valores: new Map(),
      quadros: undefined,
    });
    expect(doc.anexos).toEqual([
      { chave: "conteudo_programatico", numero: "I", titulo: "Conteúdos programáticos", conteudo: null, abrangencia: null, pendencia: null },
    ]);
  });

  it("conteúdo: comuns primeiro, depois cada cargo na ordem do Quadro I; cargo de fora vai para o fim, NÃO some", () => {
    const doc = montarEditalCompleto({ cabecalho: CABECALHO_002,
      documento: montarDocumento(),
      porCapitulo: new Map(),
      valores: new Map(),
      quadros: cargos,
      anexos: {
        abrangencia: [],
        ementas: [
          ementa("e1", "c2", "Técnicas"),
          ementa("e2", null, "Português"),
          ementa("e3", "c9", "Desenho"),
          ementa("e4", "c1", "SUS"),
        ],
      },
    });
    const conteudo = doc.anexos.find((a) => a.chave === "conteudo_programatico")!.conteudo!;
    expect(conteudo.map((b) => [b.cargo, b.areas.map((x) => x.nome)])).toEqual([
      [null, ["Português"]],
      ["ENFERMEIRO", ["SUS"]],
      ["TÉCNICO", ["Técnicas"]],
      ["ARTE", ["Desenho"]],
    ]);
  });

  it("🔵 V: dentro do bloco, a ordem é a das ÁREAS no cadastro — não a de inclusão; o nome é o da área", () => {
    const doc = montarEditalCompleto({ cabecalho: CABECALHO_002,
      documento: montarDocumento(),
      porCapitulo: new Map(),
      valores: new Map(),
      quadros: cargos,
      anexos: { abrangencia: [], ementas: [ementa("z1", null, "Técnicas"), ementa("z2", null, "SUS"), ementa("z3", null, "Português")] },
    });
    const conteudo = doc.anexos.find((a) => a.chave === "conteudo_programatico")!.conteudo!;
    expect(conteudo).toEqual([{ cargo: null, areas: [
      { nome: "SUS", ementa: "ementa de SUS" },
      { nome: "Português", ementa: "ementa de Português" },
      { nome: "Técnicas", ementa: "ementa de Técnicas" },
    ] }]);
  });

  it("🔴 anexo sem nenhuma linha vira PENDÊNCIA nomeada, nunca um anexo em branco", () => {
    const doc = montarEditalCompleto({ cabecalho: CABECALHO_002,
      documento: montarDocumento([{ chave: "distribuicao_geografica", incluido: true }]),
      porCapitulo: new Map(),
      valores: new Map(),
      quadros: cargos,
      anexos: { ementas: [], abrangencia: [] },
    });
    expect(doc.anexos.map((a) => [a.numero, a.chave, a.pendencia])).toEqual([
      ["I", "abrangencia", "Nenhum logradouro importado nas áreas de abrangência — o anexo sairia vazio."],
      ["II", "conteudo_programatico", "Nenhuma ementa cadastrada no conteúdo programático — o anexo sairia vazio."],
    ]);
  });

  it("abrangência: unidades na ordem da distribuição de vagas, ruas por bairro; unidade sem vaga vai para o fim", () => {
    const dados: DadosDosQuadros = {
      ...cargos,
      nomesDasUnidades: new Map([["u1", "UBSF Retiro"], ["u2", "UBSF Aterrado"], ["u3", "UBS Açude"]]),
      distribuicao: [
        { id: "v1", edital_cargo_id: "ec1", unidade_lotacao_id: "u2", codigo_inscricao: null, vagas_ampla_concorrencia: 1, vagas_pcd: 0, vagas_negros: 0 },
        { id: "v2", edital_cargo_id: "ec1", unidade_lotacao_id: "u1", codigo_inscricao: null, vagas_ampla_concorrencia: 1, vagas_pcd: 0, vagas_negros: 0 },
      ],
    };
    const linha = (id: string, u: string, ordem: number, bairro: string | null, logradouro: string) =>
      ({ id, unidade_lotacao_id: u, ordem, bairro, logradouro });
    const doc = montarEditalCompleto({ cabecalho: CABECALHO_002,
      documento: montarDocumento([{ chave: "distribuicao_geografica", incluido: true }]),
      porCapitulo: new Map(),
      valores: new Map(),
      quadros: dados,
      anexos: {
        ementas: [],
        abrangencia: [
          linha("l1", "u1", 0, "Retiro", "Rua A"),
          linha("l2", "u1", 1, "Retiro", "Rua B"),
          linha("l3", "u1", 2, null, "Rua C"),
          linha("l4", "u3", 0, null, "Rua D"),
          linha("l5", "u2", 0, "Aterrado", "Rua E"),
        ],
      },
    });
    expect(doc.anexos[0].abrangencia).toEqual([
      { unidade: "UBSF Aterrado", secoes: [{ bairro: "Aterrado", logradouros: ["Rua E"] }] },
      { unidade: "UBSF Retiro", secoes: [{ bairro: "Retiro", logradouros: ["Rua A", "Rua B"] }, { bairro: null, logradouros: ["Rua C"] }] },
      { unidade: "UBS Açude", secoes: [{ bairro: null, logradouros: ["Rua D"] }] },
    ]);
  });

  it("o número do quadro sai mesmo SEM o dado da tabela, e a referência a ele resolve", () => {
    const itens = [
      artigo("quadro_de_cargos", { tipo: "quadro", quadro_fonte: "cargos", texto: "Cargos", ancora: "quadro_cargos" }),
      artigo("prova_objetiva", { tipo: "quadro", quadro_fonte: "disciplinas", texto: "Matriz", ancora: "matriz" }),
      artigo("disposicoes_preliminares", { texto: "conforme Quadro {{quadro:matriz}} e Anexo {{anexo:conteudo_programatico}}" }),
    ];
    const doc = montarEditalCompleto({ cabecalho: CABECALHO_002,
      documento: montarDocumento(),
      porCapitulo: porCapitulo(itens),
      valores: new Map(),
      quadros: undefined,
    });
    const artigos = doc.capitulos.flatMap((c) => c.artigos);
    expect(artigos.filter((a) => a.tipo === "quadro").map((a) => [a.texto, a.numeroDoQuadro])).toEqual([
      ["Cargos", "I"],
      ["Matriz", "II"],
    ]);
    expect(artigos.find((a) => a.tipo === "item")!.texto).toBe("conforme Quadro II e Anexo I");
    expect(artigos.find((a) => a.tipo === "item")!.numeroDoQuadro).toBeNull();
  });
});

describe("🔴 o CABEÇALHO pré-textual (E2) — medido nos publicados", () => {
  it("controle positivo: o Edital 002 sai com as QUATRO linhas do publicado", () => {
    expect(montarCabecalho(CABECALHO_002)).toEqual({
      linhas: [
        "MUNICÍPIO DE VOLTA REDONDA",
        "SECRETARIA MUNICIPAL DE ADMINISTRAÇÃO",
        // ⚠️ "PARA", sem o "A" do publicado — decisão do usuário, 2026-11-20.
        "CONCURSO PÚBLICO PARA SECRETARIA MUNICIPAL DE EDUCAÇÃO",
        "Edital Nº. 002/2026-SMA",
      ],
      pendencias: [],
    });
  });

  it("o município sai com O, não com o ZERO que viajou do 002 para o 003", () => {
    expect(montarCabecalho(CABECALHO_002).linhas[0]).not.toMatch(/V0LTA/);
  });

  it("forma do 003: sigla SEM nome da secretaria → a 2ª linha some, e isso NÃO é pendência", () => {
    const c = montarCabecalho({ ...CABECALHO_002, secretaria_publicadora: "  ", orgao_demandante: "Secretaria Municipal de Saúde" });
    expect(c.linhas).toEqual([
      "MUNICÍPIO DE VOLTA REDONDA",
      "CONCURSO PÚBLICO PARA SECRETARIA MUNICIPAL DE SAÚDE",
      "Edital Nº. 002/2026-SMA",
    ]);
    expect(c.pendencias).toEqual([]);
  });

  it("processo seletivo rende a natureza dele", () => {
    const c = montarCabecalho({ ...CABECALHO_002, natureza_juridica: "PROCESSO_SELETIVO" });
    expect(c.linhas[2]).toBe("PROCESSO SELETIVO PÚBLICO PARA SECRETARIA MUNICIPAL DE EDUCAÇÃO");
  });

  it("🔴 falta de natureza ou órgão: a linha SOME e vira pendência nomeando o que falta", () => {
    const c = montarCabecalho({ ...CABECALHO_002, natureza_juridica: null, orgao_demandante: "" });
    expect(c.linhas).not.toContainEqual(expect.stringContaining("PARA"));
    expect(c.linhas).toHaveLength(3);
    expect(c.pendencias).toEqual([
      "Cabeçalho sem a linha do certame: falta a natureza jurídica e o órgão demandante (preencha no Preâmbulo).",
    ]);
  });

  it("🔴 número sem ano: nada de 'Edital Nº. 002/' — a linha some e vira pendência", () => {
    const c = montarCabecalho({ ...CABECALHO_002, ano: null });
    expect(c.linhas.some((l) => l.startsWith("Edital"))).toBe(false);
    expect(c.pendencias).toEqual(["Cabeçalho sem o número do edital: preencha o número e o ano no Preâmbulo."]);
  });

  it("🔴 número na forma ANTIGA: a pendência diz POR QUÊ, em vez de compor 002/2026-SMA/2026", () => {
    const c = montarCabecalho({ ...CABECALHO_002, numero_edital: "002/2026-SMA" });
    expect(c.linhas.join("|")).not.toContain("2026/2026");
    expect(c.pendencias).toEqual([expect.stringContaining('O número "002/2026-SMA" já traz o ano')]);
  });

  it("o documento montado CARREGA o cabeçalho", () => {
    const doc = montarEditalCompleto({
      cabecalho: CABECALHO_002,
      documento: montarDocumento(),
      porCapitulo: new Map(),
      valores: new Map(),
      quadros: undefined,
    });
    expect(doc.cabecalho.linhas.at(-1)).toBe("Edital Nº. 002/2026-SMA");
  });
});

describe("🔴 os artigos territoriais do MODELO saem sozinhos com o capítulo desligado (E12)", () => {
  // O modelo inteiro, como o banco o guarda depois da 1.2: a marca vem de `soComCapitulo`.
  const itensDoModelo = (comMarca = true): ItemBruto[] =>
    CAPITULOS_DO_MODELO.flatMap((cap) =>
      cap.artigos.map((a, ordem) => ({
        id: `${cap.chave}-${ordem}`,
        capitulo_chave: cap.chave,
        ordem,
        nivel: a.nivel ?? 0,
        tipo: a.tipo,
        texto: a.texto,
        ancora: a.ancora ?? null,
        quadro_fonte: a.quadroFonte ?? null,
        depende_do_capitulo: comMarca ? (a.soComCapitulo ?? null) : null,
      })),
    );
  const montar = (overrides: { chave: string; incluido: boolean }[], comMarca = true) =>
    montarEditalCompleto({
      cabecalho: CABECALHO_002,
      documento: montarDocumento(overrides),
      porCapitulo: porCapitulo(itensDoModelo(comMarca)),
      valores: new Map(),
      quadros: undefined,
    });
  const capitulo = (d: ReturnType<typeof montar>, chave: string) => d.capitulos.find((c) => c.chave === chave)!;

  it("desligado (o padrão): o capítulo 2 sai com o quadro e o vencimento, numerados 2.1 e 2.2", () => {
    const cap2 = capitulo(montar([]), "quadro_de_cargos");
    expect(cap2.artigos.map((a) => a.numero)).toEqual(["2.1", "2.2"]);
    expect(cap2.artigos[1].texto).toMatch(/^O vencimento de cada cargo/);
    // Nenhum texto do documento inteiro sai com o marcador de capítulo que não resolve.
    const tudo = montar([]).capitulos.flatMap((c) => c.artigos.map((a) => a.texto)).join("\n");
    expect(tudo).not.toContain("[?distribuicao_geografica]");
    expect(tudo).not.toMatch(/restrição territorial/);
  });

  it("⭐ CONTROLE POSITIVO: ligado, os quatro voltam — o capítulo 2 numera 2.1 a 2.4, como o 004", () => {
    const d = montar([{ chave: "distribuicao_geografica", incluido: true }]);
    expect(capitulo(d, "quadro_de_cargos").artigos.map((a) => a.numero)).toEqual(["2.1", "2.2", "2.3", "2.4"]);
    const textos = d.capitulos.flatMap((c) => c.artigos.map((a) => a.texto));
    const marcados = CAPITULOS_DO_MODELO.flatMap((c) => c.artigos.filter((a) => a.soComCapitulo));
    expect(marcados).toHaveLength(4);
    // Cada um sai uma vez, com o capítulo resolvido em número (e não no marcador quebrado).
    for (const a of marcados) {
      const inicio = a.texto.slice(0, 40);
      expect(textos.filter((t) => t.startsWith(inicio)), inicio).toHaveLength(1);
    }
    expect(textos.join("\n")).not.toContain("[?distribuicao_geografica]");
  });

  it("o requisito de residência sai e os de baixo SOBEM: a idade vira 4.1.3", () => {
    const req = (d: ReturnType<typeof montar>) =>
      capitulo(d, "requisitos_investidura").artigos.find((a) => a.texto.startsWith("Ter 18"))!.numero;
    expect(req(montar([]))).toMatch(/^\d+\.1\.3$/);
    expect(req(montar([{ chave: "distribuicao_geografica", incluido: true }]))).toMatch(/^\d+\.1\.4$/);
  });

  it("CONTROLE NEGATIVO: sem a marca, o modelo publicaria a referência quebrada — é o que a E12 consertou", () => {
    const tudo = montar([], false).capitulos.flatMap((c) => c.artigos.map((a) => a.texto)).join("\n");
    expect(tudo).toContain("[?distribuicao_geografica]");
  });
});
