/**
 * O .docx do edital (roadmap `analises/concluidos/roadmap-editais-exportar-docx.yaml`).
 *
 * Etapa 1 (2026-12-20): provar que o pacote `docx` gera o arquivo DENTRO do ambiente de
 * teste (Vitest + jsdom) e que dá para relê-lo. Etapa 2 (mesmo dia): o exportador,
 * `src/lib/edital-docx.ts`, lido de volta pelo XML — é o arquivo que o Word abre, e não o
 * objeto do pacote, que diz o que o Word vai MOSTRAR.
 *
 * Relê-lo é o que a etapa 4 vai precisar: o .docx é um zip, e as garantias do edital
 * (número como TEXTO, nenhum `w:numPr`, acentos íntegros) se afirmam no `word/document.xml`.
 * O caminho é o mesmo do navegador — `Packer.toBlob` —, e não o `toBuffer` do Node.
 */
import { describe, it, expect, vi, afterEach, beforeAll } from "vitest";
import { readFileSync } from "node:fs";
import { unzipSync, strFromU8 } from "fflate";
import * as docx from "docx";
import { montarDocumento } from "@/lib/edital-numeracao";
import { artigosDoModelo } from "@/lib/edital-modelo";
import { CAPITULOS_CATALOGO } from "@/lib/edital-capitulos";
import { parsearCapitulo, type ItemBruto } from "@/lib/edital-itens";
import { segmentarNegrito } from "@/lib/edital-texto";
import {
  ehAssinatura, montarEditalCompleto, rotuloDoNumero, type AnexoMontado, type DadosDoCabecalho, type DadosDosQuadros, type ArtigoMontado, type DocumentoMontado, type QuadroMontado,
} from "@/lib/edital-documento";
import {
  blocosDeTexto, documentoEmDocx, linhasDaAbrangencia, logoDoPng, montarDocx, tituloDoCapituloNoDocx, type LogoDoDocx,
} from "@/lib/edital-docx";

/**
 * Os bytes do Blob pelo `FileReader`. ⚠️ O `Blob` do jsdom NÃO tem `arrayBuffer()` (medido
 * aqui em 2026-12-20: "arquivo.arrayBuffer is not a function"). Os testes de planilha
 * redefinem o método no File que eles mesmos montam; aqui o Blob vem do pacote.
 */
function bytes(arquivo: Blob): Promise<Uint8Array> {
  return new Promise((resolver, falhar) => {
    const leitor = new FileReader();
    leitor.onload = () => resolver(new Uint8Array(leitor.result as ArrayBuffer));
    leitor.onerror = () => falhar(leitor.error);
    leitor.readAsArrayBuffer(arquivo);
  });
}

/** Os arquivos de dentro do .docx (ele é um zip). */
async function partes(arquivo: Blob): Promise<Record<string, Uint8Array>> {
  return unzipSync(await bytes(arquivo));
}

/** O XML do corpo de um .docx. */
async function xmlDoCorpo(arquivo: Blob): Promise<string> {
  const zip = await partes(arquivo);
  const corpo = zip["word/document.xml"];
  if (!corpo) throw new Error(`sem word/document.xml; o zip tem: ${Object.keys(zip).join(", ")}`);
  return strFromU8(corpo);
}

describe("o pacote docx no ambiente de teste (etapa 1)", () => {
  it("gera o Blob pelo caminho do navegador e o XML relido traz o texto, com acento e negrito", async () => {
    // Import DINÂMICO, como a tela vai fazer: o pacote não entra no chunk principal.
    const { Document, Packer, Paragraph, TextRun } = await import("docx");
    const doc = new Document({
      sections: [{
        children: [
          new Paragraph({ children: [new TextRun({ text: "7 – DAS INSCRIÇÕES", bold: true })] }),
          new Paragraph({ children: [new TextRun("7.2.1 A inscrição é gratuita para o candidato à vaga de Médico.")] }),
        ],
      }],
    });

    const arquivo = await Packer.toBlob(doc);
    expect(arquivo.type).toBe("application/vnd.openxmlformats-officedocument.wordprocessingml.document");

    const xml = await xmlDoCorpo(arquivo);
    expect(xml).toContain("7 – DAS INSCRIÇÕES");
    expect(xml).toContain("7.2.1 A inscrição é gratuita para o candidato à vaga de Médico.");
    expect(xml).toMatch(/<w:b\/>[\s\S]*7 – DAS INSCRIÇÕES/);
    // 🔴 A regra que o exportador vai ter de guardar: número como texto, sem lista automática.
    expect(xml).not.toContain("w:numPr");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// ETAPA 2 — o exportador
// ─────────────────────────────────────────────────────────────────────────────

const art = (p: Partial<ArtigoMontado>): ArtigoMontado => ({
  id: "a", numero: "", nivel: 0, tipo: "item", texto: "texto", quadro: null, numeroDoQuadro: null, ...p,
});

const doc = (artigos: ArtigoMontado[], anexos: AnexoMontado[] = []): DocumentoMontado => ({
  cabecalho: { linhas: [], pendencias: [] },
  capitulos: [{ chave: "inscricao", titulo: "Das inscrições", numero: 7, artigos }],
  anexos,
});

/** O XML do corpo, já como árvore — para afirmar sobre parágrafo, trecho e célula. */
async function corpo(documento: DocumentoMontado, titulo?: string): Promise<Document> {
  const xml = await xmlDoCorpo(await docx.Packer.toBlob(montarDocx(docx, documento, { titulo })));
  return new DOMParser().parseFromString(xml, "application/xml");
}

const todos = (raiz: Document | Element, tag: string) => [...raiz.getElementsByTagName(tag)];
const atributo = (raiz: Element, tag: string, nome: string) => raiz.getElementsByTagName(tag)[0]?.getAttribute(nome) ?? null;

/** O texto de um parágrafo como o Word o mostra: `w:t` em sequência, `w:br` como quebra. */
function textoDo(p: Element): string {
  return todos(p, "*").map((n) => (n.tagName === "w:t" ? n.textContent : n.tagName === "w:br" ? "\n" : "")).join("");
}

/** Os parágrafos do CORPO (fora das tabelas), com o texto de cada um. */
function paragrafosDoCorpo(x: Document): { p: Element; texto: string }[] {
  return todos(x, "w:p").filter((p) => !temAncestral(p, "w:tbl")).map((p) => ({ p, texto: textoDo(p) }));
}
function temAncestral(n: Element, tag: string): boolean {
  for (let a = n.parentElement; a; a = a.parentElement) if (a.tagName === tag) return true;
  return false;
}
function paragrafo(x: Document, comeco: string): Element {
  const achado = paragrafosDoCorpo(x).find((p) => p.texto.startsWith(comeco));
  if (!achado) throw new Error(`nenhum parágrafo começa com "${comeco}"; há: ${paragrafosDoCorpo(x).map((p) => p.texto).join(" | ")}`);
  return achado.p;
}
/** Os trechos (`w:r`) com texto, e se cada um está em negrito. */
const trechosDo = (p: Element) =>
  todos(p, "w:r").filter((r) => r.getElementsByTagName("w:t").length > 0)
    .map((r) => ({ texto: textoDo(r), negrito: r.getElementsByTagName("w:b").length > 0 }));
/**
 * A linha se repete no topo de cada página? ⚠️ Contar o elemento NÃO basta: com
 * `tableHeader: false` o pacote grava `<w:tblHeader w:val="off"/>` (medido em 2026-12-20, e o
 * teste que só contava passou com o cabeçalho desligado).
 */
function repeteCabecalho(linha: Element): boolean {
  const th = linha.getElementsByTagName("w:tblHeader")[0];
  return !!th && !["off", "false", "0"].includes(th.getAttribute("w:val") ?? "on");
}
/** O recuo à esquerda do parágrafo, em twips (0 quando não há). */
const recuo = (p: Element) => Number(atributo(p, "w:ind", "w:left") ?? 0);

describe("etapa 2 — a página e o estilo (B2, B3, B4)", () => {
  it("A4, margens 1,5 cm e 2,0 cm à esquerda, cabeçalho a 0,75 cm; Arial 10 justificado", async () => {
    const x = await corpo(doc([art({ numero: "7.1", texto: "Texto." })]));
    const sect = x.getElementsByTagName("w:sectPr")[0];
    expect(atributo(sect, "w:pgSz", "w:w")).toBe("11906");
    expect(atributo(sect, "w:pgSz", "w:h")).toBe("16838");
    const margem = sect.getElementsByTagName("w:pgMar")[0];
    // Os números do `w:pgMar` da referência ("MINUTA - EDITAL BABY.docx"), medidos em 2026-12-20.
    expect(["w:top", "w:right", "w:bottom", "w:left", "w:header", "w:footer"].map((a) => margem.getAttribute(a)))
      .toEqual(["851", "851", "851", "1134", "425", "431"]);

    const arquivo = await docx.Packer.toBlob(montarDocx(docx, doc([])));
    const estilos = strFromU8(unzipSync(await bytes(arquivo))["word/styles.xml"]);
    const padrao = estilos.slice(estilos.indexOf("<w:docDefaults>"), estilos.indexOf("</w:docDefaults>"));
    expect(padrao).toContain('w:ascii="Arial"');
    expect(padrao).toMatch(/<w:sz w:val="20"\/>/);
    expect(padrao).toMatch(/<w:jc w:val="both"\/>/);
  });
});

describe("etapa 2 — capítulos e artigos", () => {
  it("🔴 D2: o título é '7 – DAS INSCRIÇÕES', em negrito — sem a palavra CAPÍTULO", async () => {
    expect(tituloDoCapituloNoDocx({ numero: 7, titulo: "Das inscrições" })).toBe("7 – DAS INSCRIÇÕES");
    expect(tituloDoCapituloNoDocx({ numero: null, titulo: "Preâmbulo" })).toBe("PREÂMBULO");
    const x = await corpo(doc([]));
    expect(trechosDo(paragrafo(x, "7 – DAS"))).toEqual([{ texto: "7 – DAS INSCRIÇÕES", negrito: true }]);
  });

  it("🔴 o número sai como TEXTO nos três níveis, com recuo CRESCENTE (D1), e nenhum w:numPr", async () => {
    const x = await corpo(doc([
      art({ numero: "7.1", nivel: 0, texto: "Item." }),
      art({ numero: "7.1.1", nivel: 1, texto: "Subitem." }),
      art({ numero: "a", nivel: 2, texto: "alínea;" }),
      art({ tipo: "prosa", texto: "Prosa sem número." }),
    ]));
    const [item, sub, alinea] = ["7.1. Item.", "7.1.1. Subitem.", "a) alínea;"].map((t) => paragrafo(x, t));
    expect([recuo(item), recuo(sub), recuo(alinea)]).toEqual([0, 567, 1134]);
    expect(paragrafo(x, "Prosa sem número.")).toBeTruthy();
    expect(todos(x, "w:numPr")).toHaveLength(0);
  });

  it("negrito no MEIO da frase vira trecho em negrito — o resto não; `**` solto sai literal", async () => {
    const x = await corpo(doc([art({ numero: "7.2", texto: "O valor é **R$ 100,00** por inscrição; ver **nota" })]));
    expect(trechosDo(paragrafo(x, "7.2."))).toEqual([
      { texto: "7.2. ", negrito: false },
      { texto: "O valor é ", negrito: false },
      { texto: "R$ 100,00", negrito: true },
      { texto: " por inscrição; ver **nota", negrito: false },
    ]);
  });

  it("quebra simples é quebra de linha; linha em branco é parágrafo novo; o rótulo só no primeiro", async () => {
    const x = await corpo(doc([art({ numero: "7.3", nivel: 1, texto: "Linha um\nlinha dois\n\n  Segundo parágrafo" })]));
    const textos = paragrafosDoCorpo(x).map((p) => p.texto);
    expect(textos).toContain("7.3. Linha um\nlinha dois");
    expect(textos).toContain("Segundo parágrafo");
    expect(recuo(paragrafo(x, "Segundo parágrafo"))).toBe(567);
  });

  it("artigo sem texto ainda publica o número — não some", async () => {
    const x = await corpo(doc([art({ numero: "7.4", texto: "  " })]));
    expect(paragrafosDoCorpo(x).map((p) => p.texto)).toContain("7.4.");
  });
});

describe("etapa 2 — quadros (D6)", () => {
  const q: QuadroMontado = {
    fonte: "cargos",
    colunas: [{ titulo: "Cargo", numerica: false }, { titulo: "Vagas", numerica: true }],
    linhas: [["Agente **Comunitário**", "10"], ["Médico\nClínico", "2"]],
    pendencia: null,
  };
  const celulas = (linha: Element) => todos(linha, "w:tc").map((tc) => todos(tc, "w:p").map(textoDo));

  it("'Quadro II' em negrito e a tabela nativa: largura total, cabeçalho repetido, número à direita", async () => {
    const x = await corpo(doc([art({ numero: "7.1", tipo: "quadro", texto: "Os cargos:", quadro: q, numeroDoQuadro: "II" })]));
    expect(trechosDo(paragrafo(x, "Quadro II"))).toEqual([{ texto: "Quadro II", negrito: true }]);
    const [tabela] = todos(x, "w:tbl");
    expect(atributo(tabela, "w:tblW", "w:type")).toBe("pct");
    // 5000 cinquentésimos de ponto percentual = 100%: é como o Word grava `pct`.
    expect(atributo(tabela, "w:tblW", "w:w")).toBe("5000");
    const linhas = todos(tabela, "w:tr");
    expect(linhas).toHaveLength(3);
    expect(linhas.map(repeteCabecalho)).toEqual([true, false, false]);
    // Sem a marca de quebra, a quebra perdida vira espaço — como na prévia e no .md.
    expect(linhas.map(celulas)).toEqual([[["Cargo"], ["Vagas"]], [["Agente Comunitário"], ["10"]], [["Médico Clínico"], ["2"]]]);
    const [, vagas] = todos(linhas[1], "w:tc");
    expect(atributo(vagas, "w:jc", "w:val")).toBe("right");
    expect(trechosDo(todos(linhas[1], "w:tc")[0])).toEqual([{ texto: "Agente ", negrito: false }, { texto: "Comunitário", negrito: true }]);
    expect(trechosDo(todos(linhas[0], "w:tc")[0])).toEqual([{ texto: "Cargo", negrito: true }]);
  });

  it("🔵 quadro que DECLARA quebra: cada linha da célula é um parágrafo dela (os cargos da prova)", async () => {
    const x = await corpo(doc([art({ tipo: "quadro", numeroDoQuadro: "I", quadro: { ...q, quebraNaCelula: true } })]));
    expect(celulas(todos(x, "w:tr")[2])).toEqual([["Médico", "Clínico"], ["2"]]);
  });

  it("🔴 quadro com pendência, ou sem dado, sai como PENDÊNCIA destacada (E1) — nunca tabela vazia", async () => {
    const x = await corpo(doc([
      art({ tipo: "quadro", numeroDoQuadro: "I", quadro: { ...q, linhas: [], pendencia: "Nenhum cargo vinculado a este edital." } }),
      art({ tipo: "quadro", numeroDoQuadro: "II", quadro: null }),
    ]));
    expect(todos(x, "w:tbl")).toHaveLength(0);
    const p = paragrafo(x, "PENDÊNCIA: Nenhum cargo");
    expect(trechosDo(p)[0]).toEqual({ texto: "PENDÊNCIA: ", negrito: true });
    expect(atributo(p, "w:shd", "w:fill")).toBe("FFF2CC");
    expect(p.getElementsByTagName("w:pBdr")).toHaveLength(1);
    expect(paragrafo(x, "PENDÊNCIA: O dado deste quadro não foi carregado.")).toBeTruthy();
  });
});

describe("etapa 2 — anexos (D4, D5)", () => {
  const base = { titulo: "Conteúdos programáticos", conteudo: null, abrangencia: null, pendencia: null };
  const ABRANGENCIA = [
    { unidade: "UBSF Centro", secoes: [{ bairro: "Centro", logradouros: ["Rua A", "Rua B"] }, { bairro: "Vila", logradouros: [" Rua C "] }] },
    { unidade: "UBSF Norte", secoes: [{ bairro: null, logradouros: ["Rua D"] }] },
  ];

  it("ruas numeradas por UNIDADE, atravessando bairros; unidade e bairro em toda linha", () => {
    expect(linhasDaAbrangencia(ABRANGENCIA)).toEqual([
      ["UBSF Centro", "Centro", "1", "Rua A"],
      ["UBSF Centro", "Centro", "2", "Rua B"],
      ["UBSF Centro", "Vila", "3", "Rua C"],
      ["UBSF Norte", "", "1", "Rua D"],
    ]);
  });

  it("D4: cada anexo em página nova; D5: abrangência em tabela com o cabeçalho repetido", async () => {
    const x = await corpo(doc([], [
      { ...base, chave: "abrangencia", numero: "I", titulo: "Áreas de abrangência", abrangencia: ABRANGENCIA },
      { ...base, chave: "conteudo_programatico", numero: "II", conteudo: [
        { cargo: null, areas: [{ nome: "Língua Portuguesa", ementa: "1. Fonética\n2. Sintaxe" }] },
        { cargo: "Enfermeiro", areas: [{ nome: "Saúde Pública", ementa: "SUS." }] },
      ] },
    ]));
    for (const t of ["ANEXO I — ÁREAS DE ABRANGÊNCIA", "ANEXO II — CONTEÚDOS PROGRAMÁTICOS"]) {
      const p = paragrafo(x, t);
      expect(p.getElementsByTagName("w:pageBreakBefore")).toHaveLength(1);
      expect(atributo(p, "w:jc", "w:val")).toBe("center");
    }
    expect(paragrafo(x, "7 – DAS").getElementsByTagName("w:pageBreakBefore")).toHaveLength(0);
    const [tabela] = todos(x, "w:tbl");
    expect(todos(tabela, "w:tr")).toHaveLength(5);
    expect(todos(tabela, "w:tr").map(repeteCabecalho)).toEqual([true, false, false, false, false]);
    // Larguras fixas: o logradouro é a coluna mais larga, o número a mais estreita.
    expect(todos(tabela, "w:gridCol").map((c) => Number(c.getAttribute("w:w")))).toEqual([2679, 2183, 694, 4365]); // frações × 9921 twips (11906 − 1134 − 851)
    expect(atributo(tabela, "w:tblLayout", "w:type")).toBe("fixed");

    const textos = paragrafosDoCorpo(x).map((p) => p.texto);
    const i = textos.indexOf("LÍNGUA PORTUGUESA (COMUM A TODOS OS CARGOS)");
    expect(textos.slice(i, i + 4)).toEqual(["LÍNGUA PORTUGUESA (COMUM A TODOS OS CARGOS)", "1. Fonética\n2. Sintaxe", "CARGO: ENFERMEIRO", "SAÚDE PÚBLICA"]);
  });

  it("🔴 anexo com pendência, ou sem dado, sai como PENDÊNCIA — nunca em branco", async () => {
    const x = await corpo(doc([], [
      { ...base, chave: "conteudo_programatico", numero: "I", pendencia: "Nenhuma ementa cadastrada." },
      { ...base, chave: "abrangencia", numero: "II" },
    ]));
    expect(paragrafo(x, "PENDÊNCIA: Nenhuma ementa cadastrada.")).toBeTruthy();
    expect(paragrafo(x, "PENDÊNCIA: O dado deste anexo não foi carregado.")).toBeTruthy();
  });
});

describe("etapa 3 — cabeçalho de página, rodapé e logo (C1, C2, C3)", () => {
  const LOGO_FEVRE = logoDoPng(new Uint8Array(readFileSync("src/assets/fevre-logo.png")));
  const comCabecalho = (pendencias: string[] = []): DocumentoMontado => ({
    ...doc([art({ numero: "7.1", texto: "Texto." })]),
    cabecalho: { linhas: ["MUNICÍPIO DE VOLTA REDONDA", "Edital Nº. 002/2026-SMA"], pendencias },
  });
  /** O XML de uma parte (cabeçalho, rodapé) como árvore, achada pelo começo do nome. */
  async function parte(documento: DocumentoMontado, prefixo: string, logo?: LogoDoDocx) {
    const zip = await partes(await docx.Packer.toBlob(montarDocx(docx, documento, { logo })));
    const nomes = Object.keys(zip).filter((n) => n.startsWith(prefixo));
    expect(nomes).toHaveLength(1);
    return { x: new DOMParser().parseFromString(strFromU8(zip[nomes[0]]), "application/xml"), zip };
  }

  it("o logo: tamanho lido do próprio PNG; o que não é PNG é recusado", () => {
    expect([LOGO_FEVRE.largura, LOGO_FEVRE.altura]).toEqual([319, 351]);
    expect(() => logoDoPng(new TextEncoder().encode("GIF89a — não é PNG, e tem mais de 24 bytes"))).toThrow("não é um PNG");
  });

  it("🔴 C1: as linhas do cabeçalho vão para o cabeçalho de PÁGINA (negrito, centro) e saem do corpo", async () => {
    const { x } = await parte(comCabecalho(), "word/header");
    const [linhas] = todos(x, "w:p").filter((p) => textoDo(p).startsWith("MUNICÍPIO"));
    expect(textoDo(linhas)).toBe("MUNICÍPIO DE VOLTA REDONDA\nEdital Nº. 002/2026-SMA");
    expect(atributo(linhas, "w:jc", "w:val")).toBe("center");
    expect(trechosDo(linhas).every((t) => t.negrito)).toBe(true);
    const textosDoCorpo = paragrafosDoCorpo(await corpo(comCabecalho())).map((p) => p.texto);
    expect(textosDoCorpo.some((t) => t.includes("MUNICÍPIO"))).toBe(false);
  });

  it("🔴 a falta no cabeçalho continua PENDÊNCIA visível no topo do CORPO, antes do 1º capítulo", async () => {
    const textos = paragrafosDoCorpo(await corpo(comCabecalho(["Cabeçalho sem a linha do certame."]), "Concurso SME 2026")).map((p) => p.texto);
    expect(textos.slice(0, 3)).toEqual(["Concurso SME 2026", "PENDÊNCIA: Cabeçalho sem a linha do certame.", "7 – DAS INSCRIÇÕES"]);
  });

  it("C2: com o logo, o cabeçalho traz a imagem ao lado das linhas, numa tabela SEM borda", async () => {
    const { x, zip } = await parte(comCabecalho(), "word/header", LOGO_FEVRE);
    expect(Object.keys(zip).filter((n) => n.startsWith("word/media/"))).toHaveLength(1);
    const [tabela] = todos(x, "w:tbl");
    const celulas = todos(tabela, "w:tc");
    expect(celulas).toHaveLength(2);
    expect(todos(celulas[0], "w:drawing")).toHaveLength(1);
    expect(textoDo(todos(celulas[1], "w:p")[0])).toBe("MUNICÍPIO DE VOLTA REDONDA\nEdital Nº. 002/2026-SMA");
    const bordas = tabela.getElementsByTagName("w:tblBorders")[0];
    expect([...bordas.children].map((b) => b.getAttribute("w:val"))).toEqual(Array(bordas.children.length).fill("none"));
    // A proporção do PNG (319 × 351) mantida na altura de 60 px: 9525 EMU por pixel.
    const ext = celulas[0].getElementsByTagName("wp:extent")[0];
    expect([Number(ext.getAttribute("cx")) / 9525, Number(ext.getAttribute("cy")) / 9525]).toEqual([55, 60]);
  });

  it("C3: o rodapé é SÓ o número da página, centralizado", async () => {
    const { x } = await parte(comCabecalho(), "word/footer");
    const ps = todos(x, "w:p");
    expect(ps).toHaveLength(1);
    expect(atributo(ps[0], "w:jc", "w:val")).toBe("center");
    expect(todos(ps[0], "w:instrText").map((n) => n.textContent?.trim())).toEqual(["PAGE"]);
    expect(todos(ps[0], "w:t")).toHaveLength(0);
  });

  describe("documentoEmDocx carrega o logo da FEVRE", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("com o logo dado, não vai à rede; o arquivo sai com a imagem", async () => {
      const rede = vi.fn();
      vi.stubGlobal("fetch", rede);
      const zip = await partes(await documentoEmDocx(comCabecalho(), { logo: LOGO_FEVRE }));
      expect(rede).not.toHaveBeenCalled();
      expect(Object.keys(zip).filter((n) => n.startsWith("word/media/"))).toHaveLength(1);
    });

    it("sem o logo, busca o da FEVRE pela rede e o põe no cabeçalho", async () => {
      const png = LOGO_FEVRE.dados;
      const rede = vi.fn(async () => ({ ok: true, status: 200, arrayBuffer: async () => png.buffer.slice(png.byteOffset, png.byteOffset + png.byteLength) }));
      vi.stubGlobal("fetch", rede);
      const zip = await partes(await documentoEmDocx(comCabecalho()));
      expect(rede).toHaveBeenCalledTimes(1);
      expect(String((rede.mock.calls[0] as unknown[])[0])).toMatch(/fevre-logo/);
      expect(Object.keys(zip).filter((n) => n.startsWith("word/media/"))).toHaveLength(1);
    });

    it("🔴 o logo que não carrega FALHA ALTO — nunca um .docx sem ele, calado", async () => {
      vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) })));
      await expect(documentoEmDocx(comCabecalho())).rejects.toThrow("logo do cabeçalho (HTTP 404)");
    });
  });
});

describe("etapa 3 — o fecho e a assinatura (E2)", () => {
  /** O capítulo de anexos do jeito que o MODELO o escreve, montado de verdade. */
  const montado = (fecho: string) => montarEditalCompleto({
    documento: montarDocumento([{ chave: "anexos", incluido: true }]),
    porCapitulo: new Map([["anexos", [
      { id: "f1", capitulo_chave: "anexos", ordem: 1, nivel: 0, tipo: "prosa", texto: "Volta Redonda, {{campo:data_publicacao}}.", ancora: null, quadro_fonte: null },
      { id: "f2", capitulo_chave: "anexos", ordem: 2, nivel: 0, tipo: "prosa", texto: fecho, ancora: null, quadro_fonte: null },
    ]]]),
    valores: new Map([["data_publicacao", "20 de dezembro de 2026"], ["signatario_nome", "Cláudio dos Santos Franco"], ["signatario_cargo", "Secretário Municipal de Administração"]]),
    quadros: undefined,
    cabecalho: { numero_edital: "002", ano: 2026, secretaria_sigla: "SMA", secretaria_publicadora: null, natureza_juridica: "CONCURSO_PUBLICO", orgao_demandante: "Secretaria Municipal de Educação" },
  });

  /** Os artigos do capítulo de anexos — `montarDocumento` traz o catálogo inteiro, vazio. */
  const doFecho = (m: DocumentoMontado) => m.capitulos.find((c) => c.chave === "anexos")!.artigos;

  it("🔴 a montagem marca a assinatura pelos MARCADORES do texto cru — e só ela", () => {
    const [local, assina] = doFecho(montado("**{{campo:signatario_nome}}**\n{{campo:signatario_cargo}}"));
    expect(assina.assinatura).toBe(true);
    expect(assina.texto).toBe("**Cláudio dos Santos Franco**\nSecretário Municipal de Administração");
    expect(local.assinatura).toBeUndefined();
    // ⭐ CONTROLE: o MESMO texto já resolvido (sem marcador) não é assinatura — nada se adivinha pelo resultado.
    const controle = doFecho(montado("**Cláudio dos Santos Franco**\nSecretário"));
    expect(controle).toHaveLength(2);
    expect(controle[1].assinatura).toBeUndefined();
  });

  it("🔴 CITAR o signatário no meio da frase NÃO é assinatura — o Preâmbulo saiu como assinatura assim", () => {
    expect(ehAssinatura("O MUNICÍPIO, através do {{campo:signatario_cargo}}, no uso de suas atribuições")).toBe(false);
    expect(ehAssinatura("**{{campo:signatario_nome}}**\n{{campo:signatario_cargo}}\nem exercício")).toBe(false);
    expect(ehAssinatura("{{campo:signatario_nome}} — {{campo:data_publicacao}}")).toBe(false);
    expect(ehAssinatura("  **{{campo:signatario_nome}}**  \n\n{{campo:signatario_cargo}} ")).toBe(true);
    expect(ehAssinatura("{{campo:signatario_cargo}}")).toBe(true);
  });

  it("⭐ no MODELO inteiro, exatamente UM artigo é assinatura: o último de 'anexos'", () => {
    const marcados = artigosDoModelo().filter(({ artigo }) => ehAssinatura(artigo.texto));
    expect(marcados.map(({ capituloChave }) => capituloChave)).toEqual(["anexos"]);
    // E o Preâmbulo, que cita o cargo do signatário, segue texto comum.
    const preambulo = artigosDoModelo().filter(({ capituloChave }) => capituloChave === "preambulo");
    expect(preambulo.some(({ artigo }) => artigo.texto.includes("{{campo:signatario_cargo}}"))).toBe(true);
  });

  it("a assinatura sai centralizada, com a LINHA acima, estreita, e o nome em negrito", async () => {
    const x = await corpo(montado("**{{campo:signatario_nome}}**\n{{campo:signatario_cargo}}"));
    const p = paragrafo(x, "Cláudio");
    expect(textoDo(p)).toBe("Cláudio dos Santos Franco\nSecretário Municipal de Administração");
    expect(atributo(p, "w:jc", "w:val")).toBe("center");
    expect(atributo(p, "w:top", "w:val")).toBe("single");
    expect(p.getElementsByTagName("w:pBdr")[0].children).toHaveLength(1);
    // 50 mm de cada lado: a linha tem o tamanho de uma assinatura, não da página.
    expect([atributo(p, "w:ind", "w:left"), atributo(p, "w:ind", "w:right")]).toEqual(["2835", "2835"]);
    expect(trechosDo(p)).toEqual([
      { texto: "Cláudio dos Santos Franco", negrito: true },
      { texto: "Secretário Municipal de Administração", negrito: false },
    ]);
    // O local e a data seguem como texto comum, justificados pelo padrão do documento.
    const local = paragrafo(x, "Volta Redonda, 20 de dezembro de 2026.");
    expect(local.getElementsByTagName("w:pBdr")).toHaveLength(0);
    expect(atributo(local, "w:jc", "w:val")).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// ETAPA 4 — os controles positivos: o modelo inteiro e o capítulo 6 do Edital 002
// ─────────────────────────────────────────────────────────────────────────────

/** O cabeçalho do Edital 002/2026 como publicado — completo, então não gera pendência. */
const CABECALHO_002: DadosDoCabecalho = {
  numero_edital: "002",
  ano: 2026,
  secretaria_sigla: "SMA",
  secretaria_publicadora: "Secretaria Municipal de Administração",
  natureza_juridica: "CONCURSO_PUBLICO",
  orgao_demandante: "Secretaria Municipal de Educação",
};

const QUADROS_VAZIOS: DadosDosQuadros = {
  cargosDoEdital: [],
  nomesDosCargos: new Map(),
  provas: { areas: [], provas: [], cargosNasProvas: [], areasNasProvas: [], regra: null },
  titulos: [],
  distribuicao: [],
  nomesDasUnidades: new Map(),
  etapas: [],
  atribuicoes: { cargos: [], atribuicoes: [] },
};

/** `xs` aparece em `ys` NA ORDEM (não precisa ser contíguo). Devolve o primeiro que faltou. */
function faltaNaOrdem(xs: readonly string[], ys: readonly string[]): string | null {
  let j = 0;
  for (const x of xs) {
    while (j < ys.length && ys[j] !== x) j++;
    if (j === ys.length) return x;
    j++;
  }
  return null;
}

describe("⭐ etapa 4 — o EDITAL MODELO INTEIRO (controle positivo)", () => {
  // Todos os capítulos ligados — inclusive os condicionais — para exercitar o modelo todo.
  const itens: ItemBruto[] = artigosDoModelo().map(({ capituloChave, ordem, artigo }, i) => ({
    id: `m${i}`, capitulo_chave: capituloChave, ordem, nivel: artigo.nivel ?? 0, tipo: artigo.tipo,
    texto: artigo.texto, ancora: artigo.ancora ?? null, quadro_fonte: artigo.quadroFonte ?? null,
  }));
  const porCapitulo = new Map<string, ItemBruto[]>();
  for (const i of itens) porCapitulo.set(i.capitulo_chave, [...(porCapitulo.get(i.capitulo_chave) ?? []), i]);
  const montado = montarEditalCompleto({
    cabecalho: CABECALHO_002,
    documento: montarDocumento(CAPITULOS_CATALOGO.map((c) => ({ chave: c.chave, incluido: true }))),
    porCapitulo,
    valores: new Map([
      ["data_publicacao", "20 de dezembro de 2026"],
      ["signatario_nome", "Cláudio dos Santos Franco"],
      ["signatario_cargo", "Secretário Municipal de Administração"],
    ]),
    quadros: QUADROS_VAZIOS,
    anexos: { ementas: [], abrangencia: [] },
  });
  const artigos = montado.capitulos.flatMap((c) => c.artigos);

  let x: Document;
  let textos: string[];
  let cabecalhoXml: string;
  beforeAll(async () => {
    const zip = await partes(await docx.Packer.toBlob(montarDocx(docx, montado)));
    x = new DOMParser().parseFromString(strFromU8(zip["word/document.xml"]), "application/xml");
    textos = paragrafosDoCorpo(x).map((p) => p.texto);
    cabecalhoXml = Object.keys(zip).filter((n) => n.startsWith("word/header")).map((n) => strFromU8(zip[n])).join("");
  });

  it("o modelo é o que se espera (sanidade da fixture)", () => {
    expect(montado.capitulos).toHaveLength(19);
    expect(itens.length).toBeGreaterThanOrEqual(377);
    expect(artigos.filter((a) => a.numero).length).toBeGreaterThan(300);
  });

  it("🔴 NENHUMA lista automática do Word no documento inteiro", () => {
    expect(todos(x, "w:numPr")).toHaveLength(0);
  });

  it("🔴 todo artigo numerado abre parágrafo com o MESMO número e o mesmo texto do documento montado, na ordem", () => {
    // O esperado sai do DOCUMENTO MONTADO (número + primeira linha de texto, sem a marcação de
    // negrito), não do exportador: a pergunta é se o Word mostra o que a pessoa conferiu.
    const semMarcacao = (t: string) => segmentarNegrito(t).map((s) => s.texto).join("");
    const esperado = artigos
      .filter((a) => a.numero && !a.assinatura)
      .map((a) => {
        const [primeiro = []] = blocosDeTexto(a.texto);
        return (rotuloDoNumero(a) + semMarcacao(primeiro.join("\n"))).trimEnd();
      });
    expect(esperado.length).toBeGreaterThan(300);
    expect(faltaNaOrdem(esperado, textos)).toBeNull();
  });

  it("um título por capítulo incluído, na forma '7 – DAS …', na ordem; cada anexo em página nova", () => {
    expect(faltaNaOrdem(montado.capitulos.map(tituloDoCapituloNoDocx), textos)).toBeNull();
    for (const a of montado.anexos) {
      const p = paragrafo(x, `ANEXO ${a.numero} — `);
      expect(p.getElementsByTagName("w:pageBreakBefore")).toHaveLength(1);
    }
  });

  it("🔴 todo trecho em negrito do texto sai em negrito no Word, na ordem — nenhum some", () => {
    const negritosEsperados = artigos.filter((a) => !a.assinatura)
      .flatMap((a) => blocosDeTexto(a.texto).flat().flatMap((l) => segmentarNegrito(l).filter((s) => s.negrito).map((s) => s.texto)));
    expect(negritosEsperados.length).toBeGreaterThan(100);
    const negritosNoWord = paragrafosDoCorpo(x).flatMap(({ p }) => trechosDo(p).filter((t) => t.negrito).map((t) => t.texto));
    expect(faltaNaOrdem(negritosEsperados, negritosNoWord)).toBeNull();
  });

  it("acentos íntegros, em NFC, e o número do 002 no cabeçalho de página", () => {
    const tudo = textos.join("\n");
    expect(tudo).toContain("ISENÇÃO");
    expect(tudo).toBe(tudo.normalize("NFC"));
    expect(cabecalhoXml).toContain("Edital Nº. 002/2026-SMA");
    expect(cabecalhoXml).toContain("SECRETARIA MUNICIPAL DE ADMINISTRAÇÃO");
  });

  it("os quadros sem dado saem como PENDÊNCIA destacada, um por artigo de quadro; e UMA assinatura", () => {
    const deQuadro = artigos.filter((a) => a.tipo === "quadro");
    expect(faltaNaOrdem(deQuadro.map((a) => `Quadro ${a.numeroDoQuadro}`), textos)).toBeNull();
    const pendencias = paragrafosDoCorpo(x).filter(({ texto }) => texto.startsWith("PENDÊNCIA: "));
    expect(pendencias.length).toBeGreaterThanOrEqual(deQuadro.length);
    expect(pendencias.every(({ p }) => atributo(p, "w:shd", "w:fill") === "FFF2CC")).toBe(true);
    // A pendência é CAIXA (quatro bordas); a assinatura é a única com SÓ a linha de cima.
    const soLinhaAcima = (p: Element) => {
      const bordas = p.getElementsByTagName("w:pBdr")[0];
      return !!bordas && [...bordas.children].map((b) => b.tagName).join() === "w:top";
    };
    const comLinhaAcima = paragrafosDoCorpo(x).filter(({ p }) => soLinhaAcima(p));
    expect(comLinhaAcima.map((p) => p.texto)).toEqual(["Cláudio dos Santos Franco\nSecretário Municipal de Administração"]);
  });
});

/**
 * ⭐ CONTROLE COM DADO REAL — o capítulo 6 do Edital 002/2026, publicado (a mesma colagem de
 * `edital-itens.test.ts`). Exercita os três tipos de linha de uma vez: 17 itens, alíneas
 * penduradas direto no item (sob o 6.1 e o 6.6) e um parágrafo SEM número entre o 6.6 e o 6.7.
 * O esperado abaixo é escrito à mão, a partir do publicado — não sai do exportador.
 */
describe("⭐ etapa 4 — o capítulo 6 do Edital 002/2026 (controle com dado real)", () => {
  const CAPITULO_6 = [
    "- O candidato poderá requerer a Isenção da Taxa de Inscrição, desde que atenda a um dos requisitos:",
    "    - Estar inscrito no CadÚnico e for membro de família de baixa renda;",
    "    - Nos termos da Lei Municipal 5.989/2022, seja doador regular de sangue;",
    "    - Nos termos da Lei Municipal nº 6.359/2024, tenha prestado serviço eleitoral.",
    "- O candidato interessado em obter isenção deverá imprimir o Formulário do Requerimento.",
    "- Preenchido o Formulário, o candidato deverá anexar a ele a folha resumo do CadÚnico.",
    "- O candidato interessado em usar o requisito da letra B deverá imprimir o formulário próprio.",
    "- O candidato interessado em usar o requisito da letra C deverá imprimir o formulário próprio.",
    "- {#entrega_envelope} O Formulário de Isenção deverá ser entregue em envelope lacrado, contendo na parte de fora:",
    "    - Concurso Público para a Secretaria Municipal de Educação;",
    "    - Referência: ISENÇÃO DE TAXA;",
    "    - Nome completo;",
    "    - Cargo para o qual o candidato está concorrendo;",
    "O envelope deverá ser entregue na Fundação Educacional de Volta Redonda – FEVRE.",
    "- O limite de entrega, conforme {{item:entrega_envelope}}, é de dois envelopes no total.",
    "- O candidato que desejar isenção deverá aguardar o resultado da análise.",
    "- Cada pedido de Isenção será analisado e julgado.",
    "- O resultado da análise será divulgado no endereço eletrônico.",
    "- Os candidatos com isenção concedida terão, ao lado do seu nome, a expressão DEFERIDO.",
    "- A não apresentação de qualquer documento implicará o indeferimento.",
    "- O candidato que tiver o pedido indeferido deverá efetivar sua inscrição.",
    "- Comprovada fraude, o candidato será eliminado.",
    "- Não caberá recurso da decisão pelo indeferimento.",
    "- Não será aceita entrega condicional ou complementação de documentos.",
    "- Não serão aceitos documentos postados eletronicamente, via Correios ou via e-mail.",
  ].join("\n");
  const itens: ItemBruto[] = parsearCapitulo(CAPITULO_6).map((l, i) => ({
    id: `i${i}`, capitulo_chave: "isencao_taxa", ordem: i, nivel: l.nivel, tipo: l.tipo, texto: l.texto, ancora: l.ancora, quadro_fonte: null,
  }));
  // Os capítulos que vêm ANTES da isenção no 002 publicado — é o que faz dela o capítulo 6.
  const ANTES = ["preambulo", "disposicoes_preliminares", "quadro_de_cargos", "requisitos_investidura", "inscricao_e_pagamento", "atribuicoes_dos_cargos"];
  const montado = montarEditalCompleto({
    cabecalho: CABECALHO_002,
    documento: montarDocumento(CAPITULOS_CATALOGO.map((c) => ({ chave: c.chave, incluido: c.chave === "isencao_taxa" || ANTES.includes(c.chave) }))),
    porCapitulo: new Map([["isencao_taxa", itens]]),
    valores: new Map(),
    quadros: QUADROS_VAZIOS,
  });

  /** O rótulo (ou "—" para prosa) e o recuo de cada parágrafo do capítulo, depois do título. */
  async function capitulo6() {
    const x = await corpo(montado);
    const ps = paragrafosDoCorpo(x);
    const i = ps.findIndex((p) => /^6 – /.test(p.texto));
    expect(i).toBeGreaterThanOrEqual(0);
    return ps.slice(i + 1).filter((p) => p.texto !== "");
  }

  it("a isenção é o capítulo 6, como no publicado (sanidade da fixture)", () => {
    expect(montado.capitulos.find((c) => c.chave === "isencao_taxa")!.numero).toBe(6);
  });

  it("🔴 a sequência inteira de rótulos e recuos é a do publicado: 6.1, a–c, 6.2…6.6, a–d, prosa, 6.7…6.17", async () => {
    const itensDe = (de: number, ate: number) => Array.from({ length: ate - de + 1 }, (_, k) => [`6.${de + k}.`, 0] as const);
    const alineas = (n: number) => Array.from({ length: n }, (_, k) => [`${"abcd"[k]})`, 1134] as const);
    const esperado = [
      ...itensDe(1, 1), ...alineas(3),
      ...itensDe(2, 6), ...alineas(4),
      ["—", 0] as const,
      ...itensDe(7, 17),
    ];
    const ps = await capitulo6();
    expect(ps.map(({ p, texto }) => [/^(6\.\d+\.|[a-d]\))/.exec(texto)?.[1] ?? "—", recuo(p)])).toEqual(esperado.map(([r, n]) => [r, n]));
  });

  it("os textos com dado real: acento, a referência ao 6.6 resolvida, e o parágrafo sem número intacto", async () => {
    const textos = (await capitulo6()).map((p) => p.texto);
    expect(textos[0]).toBe("6.1. O candidato poderá requerer a Isenção da Taxa de Inscrição, desde que atenda a um dos requisitos:");
    expect(textos[3]).toBe("c) Nos termos da Lei Municipal nº 6.359/2024, tenha prestado serviço eleitoral.");
    expect(textos).toContain("O envelope deverá ser entregue na Fundação Educacional de Volta Redonda – FEVRE.");
    expect(textos).toContain("6.7. O limite de entrega, conforme 6.6, é de dois envelopes no total.");
    expect(textos[textos.length - 1]).toBe("6.17. Não serão aceitos documentos postados eletronicamente, via Correios ou via e-mail.");
  });
});
