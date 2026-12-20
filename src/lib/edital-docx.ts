/**
 * O edital em .docx — a QUARTA projeção do `DocumentoMontado`, ao lado da prévia e do .md
 * (roadmap `analises/concluidos/roadmap-editais-exportar-docx.yaml`, etapa 2, 2026-12-20).
 *
 * 🔴 **Não numera nem resolve nada.** Número de capítulo, de item, de quadro e de anexo, os
 * marcadores, a caixa alta do cabeçalho e as pendências vêm de `edital-documento.ts`. Este
 * módulo só DESENHA. Se o .docx precisar de um dado que o documento montado não tem, o dado
 * entra no documento montado (e a prévia e o .md ganham junto), nunca só aqui.
 *
 * 🔴 **NUNCA a numeração automática do Word (`w:numPr`).** O número sai como TEXTO, no começo
 * do parágrafo. Lista automática se renumera quando alguém insere um parágrafo no Word, e o
 * número publicado deixa de ser o calculado. ⚠️ A referência enviada pelo usuário faz o
 * contrário (178 `w:numPr`): dela se copiou só fonte, tamanho e margens.
 *
 * A única diferença DELIBERADA para o .md é o título do capítulo: "7 – DAS INSCRIÇÕES"
 * (decisão D2), contra "7. DAS INSCRIÇÕES" no .md e na prévia.
 *
 * 🔴 **O pacote `docx` entra só por `await import`.** Medido na etapa 1: ele pesa 306 kB, e
 * um `import` estático em qualquer módulo o puxaria para o chunk principal do site. Aqui só há
 * `import type`, que some na compilação; quem desenha recebe o módulo carregado (`d`).
 */
import type * as Docx from "docx";
import fevreLogo from "@/assets/fevre-logo.png";
import { segmentarNegrito } from "@/lib/edital-texto";
import {
  rotuloDoNumero,
  type AnexoMontado,
  type ArtigoMontado,
  type CabecalhoMontado,
  type CapituloMontado,
  type DocumentoMontado,
  type QuadroMontado,
} from "@/lib/edital-documento";

type ModuloDocx = typeof Docx;
type Bloco = Docx.Paragraph | Docx.Table;

/** Medido na referência (B2 e B3): Arial 10, A4, margens de 1,5 cm e 2,0 cm à esquerda. */
export const PAGINA_DO_EDITAL = {
  fonte: "Arial",
  /** Em meios-pontos, como o Word grava (`w:sz`): 20 = 10 pt. */
  tamanho: 20,
  /**
   * Em twips, COPIADOS do `w:pgMar` da referência (B3), não convertidos de centímetros: o Word
   * grava 1,5 cm como 851, e a conversão exata dá 850 (medido em 2026-12-20). Equivalem a
   * 1,5 cm acima, à direita e abaixo, 2,0 cm à esquerda, cabeçalho a 0,75 cm e rodapé a 0,76 cm.
   */
  margensTwips: { superior: 851, direita: 851, inferior: 851, esquerda: 1134, cabecalho: 425, rodape: 431 },
  /** A4, também copiado do `w:pgSz` da referência. */
  papelTwips: { largura: 11906, altura: 16838 },
} as const;

/**
 * O recuo de cada nível (D1: crescente, a alínea mais para dentro que o subitem). Em mm.
 * 🔴 O usuário anotou que a referência NÃO serve de modelo para recuo "em nenhum aspecto":
 * o valor é escolha nossa, e se ajusta aqui.
 */
export const RECUO_POR_NIVEL_MM = [0, 10, 20] as const;

/** Espaço depois de cada parágrafo, em twips (120 = 6 pt). Escolha nossa, não da referência. */
const ESPACO_DEPOIS = 120;

const caixaAlta = (t: string) => t.toLocaleUpperCase("pt-BR");

/**
 * Milímetros em twips (1/1440 de polegada), ARREDONDADO. ⚠️ Não usar o
 * `convertMillimetersToTwip` do pacote: ele arredonda para BAIXO (20 mm → 1133, quando
 * o certo é 1134; 10 mm → 566), medido nos testes em 2026-12-20.
 */
export const twips = (mm: number) => Math.round((mm * 1440) / 25.4);

/** O título do capítulo, na forma da decisão D2: número, travessão, título em caixa alta. */
export function tituloDoCapituloNoDocx(c: Pick<CapituloMontado, "numero" | "titulo">): string {
  return caixaAlta(c.numero !== null ? `${c.numero} – ${c.titulo}` : c.titulo);
}

// ─────────────────────────────────────────────────────────────────────────────
// TEXTO
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Uma linha com `**negrito**` em trechos do Word. O negrito é lido por `segmentarNegrito` —
 * o mesmo que o .md e a prévia usam —, nunca reinterpretado aqui. Marcador solto (`**` sem
 * fechar) sai literal, visível, como nas outras projeções.
 */
function trechos(d: ModuloDocx, linha: string, extra: { bold?: boolean } = {}): Docx.TextRun[] {
  return segmentarNegrito(linha).map((s) => new d.TextRun({ text: s.texto, bold: s.negrito || extra.bold }));
}

/** Linhas empilhadas num parágrafo só, separadas por quebra de linha (a quebra dura do .md). */
function linhasComQuebra(d: ModuloDocx, linhas: string[], extra: { bold?: boolean } = {}): Docx.TextRun[] {
  return linhas.flatMap((l, i) => [...(i > 0 ? [new d.TextRun({ break: 1 })] : []), ...trechos(d, l, extra)]);
}

/**
 * Um texto de várias linhas em parágrafos do Word, com a mesma leitura do .md: linha em branco
 * separa PARÁGRAFO; quebra simples é quebra de linha dentro dele; o espaço à esquerda sai.
 * O rótulo (`7.1. `, `a) `) entra só no primeiro parágrafo, como texto.
 *
 * Artigo sem texto ainda publica o número: um parágrafo só com o rótulo.
 */
export function blocosDeTexto(texto: string): string[][] {
  const blocos: string[][] = [[]];
  for (const bruta of texto.split(/\r?\n/)) {
    const linha = bruta.trim();
    if (linha === "") {
      if (blocos[blocos.length - 1].length > 0) blocos.push([]);
      continue;
    }
    blocos[blocos.length - 1].push(linha);
  }
  return blocos.filter((b) => b.length > 0);
}

function paragrafosDoTexto(
  d: ModuloDocx,
  texto: string,
  opcoes: { rotulo?: string; recuoMm?: number } = {},
): Docx.Paragraph[] {
  const { rotulo = "", recuoMm = 0 } = opcoes;
  const recuo = recuoMm > 0 ? { indent: { left: twips(recuoMm) } } : {};
  const blocos = blocosDeTexto(texto);
  if (blocos.length === 0) {
    return rotulo ? [new d.Paragraph({ ...recuo, children: [new d.TextRun(rotulo.trimEnd())] })] : [];
  }
  return blocos.map((linhas, i) =>
    new d.Paragraph({
      ...recuo,
      children: [...(i === 0 && rotulo ? [new d.TextRun(rotulo)] : []), ...linhasComQuebra(d, linhas)],
    }),
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// BLOCOS
// ─────────────────────────────────────────────────────────────────────────────

/** Amarelo da pendência (E1): fundo e borda, para não ir ao Diário sem que alguém veja. */
const AMARELO = { fundo: "FFF2CC", borda: "BF9000" } as const;

/**
 * Pendência VISÍVEL (E1): "PENDÊNCIA:" em negrito, fundo amarelo e caixa. O portão só deixa
 * exportar com ela confirmada pelo nome — confirmar não a resolve, e ela não pode sair calada.
 */
function pendencia(d: ModuloDocx, motivo: string): Docx.Paragraph {
  const borda = { style: d.BorderStyle.SINGLE, size: 6, color: AMARELO.borda, space: 4 };
  return new d.Paragraph({
    shading: { type: d.ShadingType.CLEAR, fill: AMARELO.fundo, color: "auto" },
    border: { top: borda, bottom: borda, left: borda, right: borda },
    children: [new d.TextRun({ text: "PENDÊNCIA: ", bold: true }), ...trechos(d, motivo)],
  });
}

/** Título em negrito: capítulo (à esquerda) ou anexo (centralizado, em página nova — D4). */
function titulo(
  d: ModuloDocx,
  texto: string,
  opcoes: { centralizado?: boolean; paginaNova?: boolean } = {},
): Docx.Paragraph {
  return new d.Paragraph({
    alignment: opcoes.centralizado ? d.AlignmentType.CENTER : d.AlignmentType.LEFT,
    pageBreakBefore: opcoes.paginaNova,
    keepNext: true,
    spacing: { before: 240, after: ESPACO_DEPOIS },
    children: trechos(d, texto, { bold: true }),
  });
}

/**
 * A célula do quadro. Com `quebraNaCelula` (os cargos de cada prova, decisão D da 1.6), cada
 * linha é um PARÁGRAFO da célula — como a prévia (`whitespace-pre-line`) e a grade do .md. Sem
 * a marca, uma quebra perdida vira espaço, como nas outras projeções.
 */
function celula(
  d: ModuloDocx,
  texto: string,
  opcoes: { numerica: boolean; quebra: boolean; cabecalho?: boolean },
): Docx.TableCell {
  const linhas = opcoes.quebra
    ? texto.split(/\r?\n/).map((l) => l.trim())
    : [texto.replace(/\s*\r?\n\s*/g, " ").trim()];
  return new d.TableCell({
    children: linhas.map((l) =>
      new d.Paragraph({
        // Justificado numa coluna estreita abre buracos entre as palavras: célula é à esquerda.
        alignment: opcoes.numerica ? d.AlignmentType.RIGHT : d.AlignmentType.LEFT,
        spacing: { after: 0 },
        children: trechos(d, l, { bold: opcoes.cabecalho }),
      }),
    ),
  });
}

/** A largura útil da página (papel menos as margens), em twips. */
const LARGURA_UTIL =
  PAGINA_DO_EDITAL.papelTwips.largura - PAGINA_DO_EDITAL.margensTwips.esquerda - PAGINA_DO_EDITAL.margensTwips.direita;

/**
 * Uma tabela nativa na largura da página (D6: mesma fonte do texto), com a linha de cabeçalho
 * REPETIDA a cada página (`tableHeader`). Coluna numérica à direita, como na prévia.
 *
 * `fracoes` fixa a largura das colunas (somam 1). Sem ela, a largura é a automática do Word —
 * o certo para os quadros, cujas colunas variam. ⚠️ O LibreOffice mostra a automática como
 * colunas IGUAIS (conferido em 2026-12-20); o Word ajusta ao conteúdo.
 */
function tabelaNativa(
  d: ModuloDocx,
  colunas: { titulo: string; numerica: boolean }[],
  linhas: string[][],
  opcoes: { quebra?: boolean; fracoes?: readonly number[] } = {},
): Docx.Table {
  const { quebra = false, fracoes } = opcoes;
  return new d.Table({
    width: { size: 100, type: d.WidthType.PERCENTAGE },
    ...(fracoes
      ? { columnWidths: fracoes.map((f) => Math.round(f * LARGURA_UTIL)), layout: d.TableLayoutType.FIXED }
      : {}),
    rows: [
      new d.TableRow({
        tableHeader: true,
        children: colunas.map((c) => celula(d, c.titulo, { numerica: c.numerica, quebra, cabecalho: true })),
      }),
      ...linhas.map((l) =>
        new d.TableRow({
          children: colunas.map((c, j) => celula(d, l[j] ?? "", { numerica: c.numerica, quebra })),
        }),
      ),
    ],
  });
}

export function quadroNoDocx(d: ModuloDocx, quadro: QuadroMontado): Bloco {
  if (quadro.pendencia) return pendencia(d, quadro.pendencia);
  return tabelaNativa(d, quadro.colunas, quadro.linhas, { quebra: quadro.quebraNaCelula === true });
}

/**
 * O bloco de assinatura (decisão E2, lida como (a)): centralizado, com a LINHA ACIMA — a borda
 * superior de um parágrafo estreitado pelos recuos, para a linha ter o tamanho de uma assinatura
 * e não da página. Espaço antes, para caber a assinatura de próprio punho.
 *
 * Quem é assinatura vem do documento montado (`ArtigoMontado.assinatura`, lida dos marcadores
 * do texto cru), nunca adivinhada aqui pelo texto resolvido.
 */
const RECUO_DA_ASSINATURA_MM = 50;
function assinatura(d: ModuloDocx, a: ArtigoMontado): Docx.Paragraph[] {
  const linha = { style: d.BorderStyle.SINGLE, size: 6, color: "000000", space: 4 };
  return blocosDeTexto(a.texto).map((linhas, i) =>
    new d.Paragraph({
      alignment: d.AlignmentType.CENTER,
      // Sem `keepNext`: depois da assinatura vem o anexo, em página nova, e "manter com o
      // próximo" arrastava o fecho para uma página sozinho (visto no PDF, 2026-12-20).
      keepLines: true,
      indent: { left: twips(RECUO_DA_ASSINATURA_MM), right: twips(RECUO_DA_ASSINATURA_MM) },
      ...(i === 0 ? { spacing: { before: 960, after: ESPACO_DEPOIS }, border: { top: linha } } : {}),
      children: linhasComQuebra(d, linhas),
    }),
  );
}

function artigo(d: ModuloDocx, a: ArtigoMontado): Bloco[] {
  if (a.assinatura) return assinatura(d, a);
  const saida: Bloco[] = paragrafosDoTexto(d, a.texto, {
    rotulo: rotuloDoNumero(a),
    recuoMm: RECUO_POR_NIVEL_MM[a.nivel] ?? RECUO_POR_NIVEL_MM[RECUO_POR_NIVEL_MM.length - 1],
  });
  if (a.tipo === "quadro") {
    saida.push(new d.Paragraph({ keepNext: true, children: [new d.TextRun({ text: `Quadro ${a.numeroDoQuadro ?? "?"}`, bold: true })] }));
    // `quadro: null` só acontece se o documento foi montado SEM o dado dos quadros. Sair em
    // branco seria o buraco que as projeções existem para não deixar.
    saida.push(a.quadro ? quadroNoDocx(d, a.quadro) : pendencia(d, "O dado deste quadro não foi carregado."));
    // Tabela colada no parágrafo seguinte fica sem respiro no Word.
    saida.push(new d.Paragraph({ children: [] }));
  }
  return saida;
}

function capitulo(d: ModuloDocx, c: CapituloMontado): Bloco[] {
  return [titulo(d, tituloDoCapituloNoDocx(c)), ...c.artigos.flatMap((a) => artigo(d, a))];
}

/** As colunas do anexo de abrangência (D5: tabela unidade × logradouro). */
export const COLUNAS_DA_ABRANGENCIA = [
  { titulo: "Unidade", numerica: false },
  { titulo: "Bairro", numerica: false },
  { titulo: "Nº", numerica: true },
  { titulo: "Logradouro", numerica: false },
];
/** A largura de cada coluna: o logradouro é o texto mais longo, e o número cabe em 4 dígitos. */
const FRACOES_DA_ABRANGENCIA = [0.27, 0.22, 0.07, 0.44] as const;

/**
 * As linhas da tabela de abrangência. A numeração das ruas é POR UNIDADE e atravessa os
 * bairros — como na prévia, no .md e no Anexo I do Edital 004. Unidade e bairro se repetem em
 * toda linha: a tabela passa de página (843 ruas no 004), e numa página do meio a rua tem de
 * dizer de que unidade é sem depender da anterior.
 */
export function linhasDaAbrangencia(abrangencia: NonNullable<AnexoMontado["abrangencia"]>): string[][] {
  return abrangencia.flatMap((u) => {
    let n = 0;
    return u.secoes.flatMap((s) => s.logradouros.map((l) => [u.unidade, s.bairro ?? "", String(++n), l.trim()]));
  });
}

function anexo(d: ModuloDocx, a: AnexoMontado): Bloco[] {
  const saida: Bloco[] = [titulo(d, caixaAlta(`Anexo ${a.numero} — ${a.titulo}`), { centralizado: true, paginaNova: true })];
  if (a.pendencia) return [...saida, pendencia(d, a.pendencia)];

  if (a.conteudo) {
    for (const bloco of a.conteudo) {
      if (bloco.cargo) saida.push(titulo(d, caixaAlta(`Cargo: ${bloco.cargo}`)));
      for (const area of bloco.areas) {
        const nome = bloco.cargo === null ? `${area.nome} (comum a todos os cargos)` : area.nome;
        saida.push(new d.Paragraph({ keepNext: true, children: trechos(d, caixaAlta(nome), { bold: true }) }));
        saida.push(...paragrafosDoTexto(d, area.ementa));
      }
    }
  } else if (a.abrangencia) {
    saida.push(tabelaNativa(d, COLUNAS_DA_ABRANGENCIA, linhasDaAbrangencia(a.abrangencia), { fracoes: FRACOES_DA_ABRANGENCIA }));
  } else {
    // Anexo montado sem o dado: numerado, mas sem conteúdo. Nunca em branco.
    saida.push(pendencia(d, "O dado deste anexo não foi carregado."));
  }
  return saida;
}

/**
 * As pendências do cabeçalho, no topo do CORPO. As linhas dele vão para o cabeçalho de página
 * (`cabecalhoDePagina`); o que falta nelas não pode ir para lá — repetido em toda página, mas
 * fora do fluxo, quem lê o corpo não a veria como pendência.
 */
function pendenciasDoCabecalho(d: ModuloDocx, c: CabecalhoMontado): Bloco[] {
  return c.pendencias.map((p) => pendencia(d, p));
}

/** O logo: os bytes do PNG e o tamanho em pixels, lido do próprio arquivo. */
export interface LogoDoDocx {
  dados: Uint8Array;
  largura: number;
  altura: number;
}

/**
 * Lê largura e altura do cabeçalho `IHDR` do PNG (bytes 16 a 23, big-endian). Recusa o que não
 * for PNG: imagem errada no cabeçalho de TODA página é defeito visível no Diário.
 */
export function logoDoPng(dados: Uint8Array): LogoDoDocx {
  const assinaturaPng = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (dados.length < 24 || assinaturaPng.some((b, i) => dados[i] !== b)) {
    throw new Error("O logo do cabeçalho não é um PNG.");
  }
  const v = new DataView(dados.buffer, dados.byteOffset, dados.byteLength);
  return { dados, largura: v.getUint32(16), altura: v.getUint32(20) };
}

/** Altura do logo no cabeçalho, em pixels a 96 por polegada (60 px ≈ 1,6 cm). */
const ALTURA_DO_LOGO_PX = 60;
/** A coluna do logo no cabeçalho, em twips (≈ 2,3 cm). */
const COLUNA_DO_LOGO = 1300;

/**
 * O cabeçalho de PÁGINA (C1, C2): o logo da FEVRE à esquerda e as linhas institucionais
 * centralizadas, em negrito — as MESMAS do `CabecalhoMontado`, que vêm dos campos do edital.
 * Numa tabela sem bordas: é o jeito de pôr imagem e texto lado a lado sem caixa flutuante.
 * Sem logo (só nos testes), as linhas saem sozinhas.
 */
function cabecalhoDePagina(d: ModuloDocx, c: CabecalhoMontado, logo: LogoDoDocx | undefined): Docx.Header {
  const linhas = new d.Paragraph({
    alignment: d.AlignmentType.CENTER,
    spacing: { after: 0 },
    children: linhasComQuebra(d, c.linhas, { bold: true }),
  });
  if (!logo) return new d.Header({ children: [linhas] });
  const largura = Math.round((logo.largura / logo.altura) * ALTURA_DO_LOGO_PX);
  const semBorda = d.TableBorders.NONE;
  return new d.Header({
    children: [
      new d.Table({
        width: { size: 100, type: d.WidthType.PERCENTAGE },
        columnWidths: [COLUNA_DO_LOGO, LARGURA_UTIL - COLUNA_DO_LOGO],
        layout: d.TableLayoutType.FIXED,
        borders: semBorda,
        rows: [
          new d.TableRow({
            children: [
              new d.TableCell({
                verticalAlign: d.VerticalAlignTable.CENTER,
                children: [new d.Paragraph({
                  alignment: d.AlignmentType.LEFT,
                  spacing: { after: 0 },
                  children: [new d.ImageRun({
                    type: "png",
                    data: logo.dados,
                    transformation: { width: largura, height: ALTURA_DO_LOGO_PX },
                    altText: { name: "Logo da FEVRE", description: "Logo da FEVRE", title: "FEVRE" },
                  })],
                })],
              }),
              new d.TableCell({ verticalAlign: d.VerticalAlignTable.CENTER, children: [linhas] }),
            ],
          }),
        ],
      }),
      // Respiro entre o cabeçalho e o corpo.
      new d.Paragraph({ spacing: { after: 0 }, children: [] }),
    ],
  });
}

/** O rodapé (C3): só o número da página, centralizado — como a referência (um campo PAGE). */
function rodape(d: ModuloDocx): Docx.Footer {
  return new d.Footer({
    children: [new d.Paragraph({ alignment: d.AlignmentType.CENTER, children: [new d.TextRun({ children: [d.PageNumber.CURRENT] })] })],
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// O DOCUMENTO
// ─────────────────────────────────────────────────────────────────────────────

export interface OpcoesDoDocx {
  /** O nome do edital, no topo — opcional porque o documento montado não o carrega (como no .md). */
  titulo?: string;
  /** O logo do cabeçalho (C2). `documentoEmDocx` carrega o da FEVRE; sem ele, o cabeçalho sai só com as linhas. */
  logo?: LogoDoDocx;
}

/**
 * O `Document` do pacote, com o módulo já carregado (`d`). Separado do `Packer` para os testes
 * e para o import dinâmico: quem chama decide quando o pacote é baixado.
 */
export function montarDocx(d: ModuloDocx, documento: DocumentoMontado, opcoes: OpcoesDoDocx = {}): Docx.Document {
  const m = PAGINA_DO_EDITAL.margensTwips;
  const corpo: Bloco[] = [
    ...(opcoes.titulo ? [titulo(d, opcoes.titulo, { centralizado: true })] : []),
    ...pendenciasDoCabecalho(d, documento.cabecalho),
    ...documento.capitulos.flatMap((c) => capitulo(d, c)),
    ...documento.anexos.flatMap((a) => anexo(d, a)),
  ];
  return new d.Document({
    styles: {
      default: {
        document: {
          run: { font: PAGINA_DO_EDITAL.fonte, size: PAGINA_DO_EDITAL.tamanho },
          paragraph: { alignment: d.AlignmentType.JUSTIFIED, spacing: { line: 240, after: ESPACO_DEPOIS } },
        },
      },
    },
    sections: [{
      properties: {
        page: {
          size: {
            width: PAGINA_DO_EDITAL.papelTwips.largura,
            height: PAGINA_DO_EDITAL.papelTwips.altura,
            orientation: d.PageOrientation.PORTRAIT,
          },
          margin: {
            top: m.superior, right: m.direita, bottom: m.inferior, left: m.esquerda,
            header: m.cabecalho, footer: m.rodape,
          },
        },
      },
      headers: { default: cabecalhoDePagina(d, documento.cabecalho, opcoes.logo) },
      footers: { default: rodape(d) },
      children: corpo,
    }],
  });
}

/**
 * O logo da FEVRE (`src/assets/fevre-logo.png`, decisão C2), lido pela rede como o timbre do PDF
 * faz. ⚠️ Falha ALTO: o cabeçalho com logo foi decidido, e um .docx sem ele sairia "certo" sem
 * ninguém notar.
 */
async function carregarLogoDaFevre(): Promise<LogoDoDocx> {
  const resposta = await fetch(fevreLogo);
  if (!resposta.ok) throw new Error(`Não foi possível carregar o logo do cabeçalho (HTTP ${resposta.status}).`);
  return logoDoPng(new Uint8Array(await resposta.arrayBuffer()));
}

/** O .docx pronto para baixar. Carrega o pacote AGORA — só no clique, nunca no carregamento do site. */
export async function documentoEmDocx(documento: DocumentoMontado, opcoes: OpcoesDoDocx = {}): Promise<Blob> {
  const [d, logo] = await Promise.all([import("docx"), opcoes.logo ?? carregarLogoDaFevre()]);
  return d.Packer.toBlob(montarDocx(d, documento, { ...opcoes, logo }));
}
