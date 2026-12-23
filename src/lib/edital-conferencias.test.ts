/**
 * As dez conferências de painel no portão da exportação.
 *
 * O que se guarda:
 * - cada conferência chega ao portão no CAPÍTULO do painel que a mostra — incluindo as
 *   duas que motivaram isto: `canal-sem-endereco` (erro) e o e-mail da vista fora dos
 *   canais (a dívida que o backlog previa "virar erro visível na exportação");
 * - capítulo DESLIGADO não é conferido (controle: ligado, é);
 * - os painéis compartilhados (inscrição em dois capítulos, ações afirmativas em três)
 *   conferem cada regra uma vez, no capítulo dono dela;
 * - as entradas extraídas dos painéis reproduzem o que o JSX fazia.
 */
import { describe, expect, it } from "vitest";
import { montarDocumento } from "@/lib/edital-numeracao";
import { CAPITULOS_CATALOGO } from "@/lib/edital-capitulos";
import {
  avisosDeCotasDaLinha,
  CARGO_FORA_DO_EDITAL,
  nomeDoCargo,
  cargosComTaxa,
  cargosParaInvestidura,
  conferenciasDoEdital,
  entradaDasAcoes,
  entradaDoDesempate,
  type DadosDasConferencias,
} from "@/lib/edital-conferencias";
import { pendenciasDaExportacao } from "@/lib/edital-exportacao";

const ligados = (...chaves: string[]) =>
  montarDocumento(CAPITULOS_CATALOGO.map((c) => ({ chave: c.chave, incluido: chaves.includes(c.chave) })));
const TODOS = CAPITULOS_CATALOGO.map((c) => c.chave);

// 🔴 Desde 2026-12-18 o cargo do edital traz a CÓPIA (nome, escolaridade, conselho), e não
// há catálogo nas entradas: o edital não lê `cargos`.
const EC = {
  id: "ec1",
  cargo_id: "c1",
  cargo_nome: "ENFERMEIRO",
  cargo_escolaridade_minima: "SUPERIOR" as string | null,
  cargo_conselho_classe_obrigatorio: "COREN" as string | null,
  taxa_inscricao: 80,
  vagas_total: 10,
  vagas_ampla_concorrencia: 7,
  vagas_pcd: 1,
  vagas_negros: 2,
};

const dados = (p: Partial<DadosDasConferencias> = {}): DadosDasConferencias => ({
  cargosDoEdital: [EC],
  etapas: [],
  // Uma prova coerente: o ENFERMEIRO numa prova com uma área e a regra geral completa.
  provas: {
    areas: [{ id: "ar1", nome: "Português", ordem: 0 }],
    provas: [{ id: "p1", ordem: 0 }],
    cargosNasProvas: [{ id: "v1", prova_id: "p1", edital_cargo_id: "ec1" }],
    areasNasProvas: [{ id: "x1", prova_id: "p1", area_id: "ar1", quantidade_questoes: 40 }],
    regra: {
      duracao_minutos: 180, tempo_minimo_permanencia_minutos: 60, tempo_minimo_levar_caderno_minutos: 120,
      nota_corte_percentual: 50, permite_zerar_area: false,
    },
  },
  titulos: { config: null, itens: [] },
  distribuicao: [],
  documentosDeInvestidura: [],
  conselhos: [{ sigla: "COREN", nome: "Conselho Regional de Enfermagem" }],
  inscricao: { criterios: [], canais: [], emailDaVistaDeProva: null },
  criteriosDeDesempate: [],
  acoes: { pcd: null, cotas: null, lactantes: null },
  ementas: [],
  ...p,
});

const regras = (caps: ReturnType<typeof ligados>, d: DadosDasConferencias) =>
  conferenciasDoEdital(caps, d).map((a) => [a.capitulo, a.regra]);

describe("conferenciasDoEdital", () => {
  it("controle positivo: edital coerente, nada acusado", () => {
    expect(conferenciasDoEdital(ligados(...TODOS), dados())).toEqual([]);
  });

  it("🔴 canal sem endereço (ERRO) chega ao portão, no capítulo da inscrição", () => {
    const d = dados({ inscricao: { criterios: [], canais: [{ id: "k", tipo_canal: "EMAIL", rotulo: "SAC", endereco: null }], emailDaVistaDeProva: null } });
    const a = conferenciasDoEdital(ligados("inscricao_e_pagamento"), d);
    expect(a).toMatchObject([{ capitulo: "inscricao_e_pagamento", severidade: "erro", regra: "canal-sem-endereco" }]);
  });

  it("🔴 o e-mail da vista fora dos canais — a dívida do backlog — chega ao portão", () => {
    const d = dados({
      inscricao: {
        criterios: [],
        canais: [{ id: "k", tipo_canal: "EMAIL", rotulo: "SAC", endereco: "sac@fevre.org" }],
        emailDaVistaDeProva: "vista@fevre.org",
      },
    });
    expect(regras(ligados("inscricao_e_pagamento"), d)).toEqual([["inscricao_e_pagamento", "email-da-vista-fora-dos-canais"]]);
  });

  it("🔴 inscrição e isenção: cada capítulo confere o que ELE publica, e só ligado", () => {
    // 🔵 Até 2026-12-17 um painel só servia aos dois e conferia TUDO "no primeiro ligado":
    // com só a isenção ligada, o canal sem endereço acusava NA ISENÇÃO, que não publica canal.
    const d = dados({
      inscricao: {
        criterios: [{ tipo_criterio: "CADUNICO", lei_referencia: null, minimo_doacoes_sangue_12m: null, redome_exige_ano_vigente: null }],
        canais: [{ id: "k", tipo_canal: "EMAIL", rotulo: "SAC", endereco: null }],
        emailDaVistaDeProva: null,
      },
    });
    expect(regras(ligados("inscricao_e_pagamento", "isencao_taxa"), d)).toEqual([
      ["inscricao_e_pagamento", "canal-sem-endereco"],
      ["isencao_taxa", "criterio-sem-lei"],
    ]);
    // a isenção desligada não acusa critério; a inscrição desligada não acusa canal
    expect(regras(ligados("inscricao_e_pagamento"), d)).toEqual([["inscricao_e_pagamento", "canal-sem-endereco"]]);
    expect(regras(ligados("isencao_taxa"), d)).toEqual([["isencao_taxa", "criterio-sem-lei"]]);
    expect(regras(ligados(), d)).toEqual([]);
  });

  it("🔴 capítulo DESLIGADO não é conferido; ligado, é (títulos sem teto)", () => {
    const d = dados({
      titulos: {
        config: null,
        itens: [{ edital_cargo_id: "ec1", nivel: "DOUTORADO", descricao: "Doutorado", area_exigida: null, carga_horaria_minima_horas: null, pontos_minimo: 4, pontos_maximo: 4 }],
      },
    });
    expect(regras(ligados(), d)).toEqual([]);
    const a = conferenciasDoEdital(ligados("prova_de_titulos"), d);
    expect(a).toMatchObject([{ capitulo: "prova_de_titulos", regra: "titulos-sem-teto", severidade: "erro" }]);
    expect(a[0].mensagem.startsWith("ENFERMEIRO: ")).toBe(true);
  });

  it("cotas: soma que não fecha é ERRO, reserva abaixo é AVISO — os dois com o nome do cargo", () => {
    const d = dados({ cargosDoEdital: [{ ...EC, vagas_ampla_concorrencia: 9, vagas_pcd: 0, vagas_negros: 0 }] });
    const a = conferenciasDoEdital(ligados("quadro_de_cargos"), d);
    expect(a.map((x) => [x.severidade, x.regra])).toEqual([
      ["erro", "soma-nao-fecha"],
      ["aviso", "abaixo-do-minimo"],
      ["aviso", "abaixo-do-minimo"],
    ]);
    for (const x of a) expect(x.mensagem.startsWith("ENFERMEIRO: ")).toBe(true);
  });

  it("🔵 prova objetiva (1.6): conferida do EDITAL inteiro pelas tabelas novas, não mais por cargo", () => {
    // ENFERMEIRO no Quadro I e nenhuma área, prova ou regra.
    const vazio = { areas: [], provas: [], cargosNasProvas: [], areasNasProvas: [], regra: null };
    const a = conferenciasDoEdital(ligados("prova_objetiva"), dados({ provas: vazio }));
    expect(a.map((x) => [x.capitulo, x.regra])).toEqual([
      ["prova_objetiva", "prova-sem-areas"],
      ["prova_objetiva", "prova-sem-provas"],
      ["prova_objetiva", "cargo-sem-prova"],
      ["prova_objetiva", "regra-geral-incompleta"],
    ]);
  });

  it("controle: capítulo da prova desligado não confere nada", () => {
    const vazio = { areas: [], provas: [], cargosNasProvas: [], areasNasProvas: [], regra: null };
    expect(conferenciasDoEdital(ligados(), dados({ provas: vazio })).filter((x) => x.capitulo === "prova_objetiva")).toEqual([]);
  });

  it("🔴 ações afirmativas: a regra da LACTANTE é de condições especiais; a do LAUDO, de vagas PCD", () => {
    const d = dados({
      acoes: {
        pcd: { percentual_reserva: 10, aceita_laudo_indeterminado: false, validade_meses_laudo_temporario: 12 },
        cotas: null,
        lactantes: { idade_maxima_lactente_meses: 24, permite_compensacao_tempo: true, tempo_maximo_compensacao_minutos: 30 },
      },
    });
    expect(regras(ligados("vagas_pcd"), d)).toEqual([["vagas_pcd", "laudo-sem-validade-indeterminada"]]);
    expect(regras(ligados("condicoes_especiais_prova"), d)).toEqual([
      ["condicoes_especiais_prova", "corte-lactante-sem-data-da-prova"],
    ]);
    // controle: com a data da prova no cronograma, o corte da lactante deixa de ser erro
    const comData = { ...d, etapas: [{ chave: "prova_objetiva", nome_evento: "Prova", tipo: "DATA_UNICA" as const, datas: ["2026-09-20"], ordem: 0, exibir_data: true }] };
    expect(regras(ligados("condicoes_especiais_prova"), comData)).toEqual([]);
  });

  it("cronograma e conteúdo saem no capítulo de ANEXOS", () => {
    const d = dados({ etapas: [{ chave: "inscricoes", nome_evento: "Inscrições", tipo: "INTERVALO", datas: [], ordem: 0, exibir_data: true }] });
    expect(regras(ligados("anexos"), d)).toEqual([["anexos", "etapa-sem-data"]]);
  });

  it("a lista sai na ORDEM DO DOCUMENTO, não intercalada por cargo", () => {
    // Dois cargos, cada um com aviso em DOIS capítulos: o laço é por cargo, então sem a
    // ordenação a lista sairia cotas(1), títulos(1), cotas(2), títulos(2).
    const titulo = (ec: string) => ({ edital_cargo_id: ec, nivel: "DOUTORADO" as const, descricao: "D", area_exigida: null, carga_horaria_minima_horas: null, pontos_minimo: 4, pontos_maximo: 4 });
    const d = dados({
      cargosDoEdital: [{ ...EC, vagas_ampla_concorrencia: 0 }, { ...EC, id: "ec2", vagas_ampla_concorrencia: 0 }],
      titulos: { config: null, itens: [titulo("ec1"), titulo("ec2")] },
    });
    const caps = ligados("quadro_de_cargos", "prova_de_titulos");
    const sequencia = conferenciasDoEdital(caps, d).map((a) => a.capitulo);
    const primeiroTitulo = sequencia.indexOf("prova_de_titulos");
    expect(primeiroTitulo).toBeGreaterThan(0);
    expect(sequencia.slice(primeiroTitulo).every((c) => c === "prova_de_titulos")).toBe(true);
  });
});

describe("as entradas extraídas dos painéis", () => {
  it("🔴 nome e escolaridade da taxa são a CÓPIA do edital", () => {
    expect(cargosComTaxa([EC])[0]).toEqual({
      edital_cargo_id: "ec1", nome: "ENFERMEIRO", escolaridade_minima: "SUPERIOR", taxa_inscricao: 80,
    });
  });

  it("🔴 conselho NÃO declarado continua null — não vira 'nenhum'", () => {
    expect(cargosParaInvestidura([{ ...EC, cargo_conselho_classe_obrigatorio: null }])[0].conselho_classe_obrigatorio).toBeNull();
    // controle positivo: declarado chega declarado
    expect(cargosParaInvestidura([EC])[0].conselho_classe_obrigatorio).toBe("COREN");
  });

  it("nomeDoCargo lê o EDITAL; cargo que o edital não tem vira o marcador, não some", () => {
    expect(nomeDoCargo([EC], "c1")).toBe("ENFERMEIRO");
    expect(nomeDoCargo([EC], "outro")).toBe(CARGO_FORA_DO_EDITAL);
  });

  it("a data da prova é a PRIMEIRA data da etapa prova_objetiva", () => {
    const e = entradaDasAcoes({
      pcd: null,
      lactantes: null,
      etapas: [{ chave: "prova_objetiva", nome_evento: "Prova", tipo: "INTERVALO", datas: ["2026-09-20", "2026-09-21"], ordem: 0, exibir_data: true }],
    });
    expect(e.dataDaProva).toBe("2026-09-20");
  });

  it("desempate: as áreas do edital e as usadas por prova, sem repetição; título conta como prova de títulos", () => {
    const e = entradaDoDesempate({
      criterios: [],
      provas: {
        areas: [{ id: "a1", nome: "SUS", ordem: 0 }, { id: "a2", nome: "Inglês", ordem: 1 }],
        areasNasProvas: [
          { id: "x1", prova_id: "p1", area_id: "a1", quantidade_questoes: 5 },
          { id: "x2", prova_id: "p2", area_id: "a1", quantidade_questoes: 5 },
        ],
      },
      titulos: [{}],
    });
    expect(e).toEqual({
      criterios: [],
      areas: [{ id: "a1", nome: "SUS", ordem: 0 }, { id: "a2", nome: "Inglês", ordem: 1 }],
      areasEmProva: ["a1"],
      temProvaDeTitulos: true,
    });
  });

  it("🔵 etapa 6: o Anexo I e o desempate são conferidos pelas ÁREAS das provas, no portão", () => {
    const d = dados({
      ementas: [{ id: "e1", cargo_id: null, aplica_a_todos_os_cargos: true, area_id: "ar-x", texto_ementa: "T." }],
      provas: { ...dados().provas, areas: [...dados().provas.areas, { id: "ar-x", nome: "Inglês", ordem: 1 }] },
      criteriosDeDesempate: [
        { id: "c1", lista: "GERAL", ordem_prioridade: 1, criterio_tipo: "PONTUACAO_DISCIPLINA", area_id: "ar-x", cargo_id: null, aplica_a_todos_os_cargos: true },
        { id: "c2", lista: "GERAL", ordem_prioridade: 2, criterio_tipo: "MAIOR_IDADE", area_id: null, cargo_id: null, aplica_a_todos_os_cargos: true },
      ],
    });
    expect(regras(ligados("anexos", "desempate_e_resultado"), d)).toEqual([
      ["desempate_e_resultado", "area-sem-prova"],
      ["anexos", "area-sem-ementa"],
      ["anexos", "ementa-comum-sem-prova"],
    ]);
  });

  it("cotas sem total declarado: nada a conferir", () => {
    expect(avisosDeCotasDaLinha({ ...EC, vagas_total: null }, { pcd: null, negros: null })).toEqual([]);
  });
});

describe("no portão", () => {
  it("🔴 o aviso de painel vira pendência com o TÍTULO do capítulo na frente", () => {
    const caps = ligados("inscricao_e_pagamento");
    const p = pendenciasDaExportacao({
      capitulos: caps,
      itens: [],
      valores: new Map(),
      documento: { cabecalho: { linhas: [], pendencias: [] }, capitulos: [], anexos: [] },
      atribuicoes: { cargos: [], atribuicoes: [] },
      conferencias: [{ capitulo: "inscricao_e_pagamento", severidade: "erro", regra: "canal-sem-endereco", mensagem: "Sem endereço." }],
    });
    const titulo = caps.find((c) => c.chave === "inscricao_e_pagamento")!.titulo;
    expect(p.filter((x) => x.origem === "painel")).toMatchObject([
      { capitulo: "inscricao_e_pagamento", severidade: "erro", texto: `${titulo} — Sem endereço.` },
    ]);
  });
});
