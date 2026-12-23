/**
 * O DOCUMENTO DO EDITAL COMO DADO — montado uma vez, projetado em vários formatos.
 *
 * 🔴 **Por que este arquivo existe (fatia 12, 2026-11-16).** Até aqui o documento só
 * existia DESENHADO: a prévia do `EditalStudio` numerava, resolvia os marcadores e montava
 * os quadros dentro de componentes React, cada quadro buscando o próprio dado. Nada disso
 * era alcançável por um exportador. Fazer o Markdown remontar o documento por conta própria
 * criaria uma SEGUNDA montagem — e duas montagens divergem no dia em que uma for corrigida,
 * que é exatamente como um arquivo exportado sairia com número diferente da prévia.
 *
 * Então a montagem mora aqui, pura, e a prévia e o Markdown são duas projeções dela.
 *
 * ⚠️ **Não reimplemente nada daqui num formato de saída.** Numeração é `numerarItens`, a
 * resolução é `resolverMarcadores`, e cada quadro tem UMA função que o transforma em linhas.
 */
import { expandirArtigosGerados, type DadosDasAtribuicoes } from "@/lib/edital-atribuicoes";
import { RE_REFERENCIA, resolverReferencias, type CapituloResolvido } from "@/lib/edital-numeracao";
import { segmentarNegrito } from "@/lib/edital-texto";
import {
  ancorasDoDocumento,
  mapaDeAncoras,
  itensQueSaem,
  numerarItens,
  ordenarItens,
  RE_REFERENCIA_ITEM,
  resolverReferenciasDeItem,
  type ItemBruto,
  type QuadroFonte,
} from "@/lib/edital-itens";
import {
  camposDoTexto,
  comporNumeroDoEdital,
  formatarNatureza,
  formatarTexto,
  problemaDoNumero,
  RE_A_REDIGIR,
  RE_REFERENCIA_CAMPO,
  resolverARedigir,
  resolverCampos,
} from "@/lib/edital-campos";
import { etapasNaTabela, formatarDatasDaEtapa, type EtapaCronograma } from "@/lib/edital-cronograma";
import { minimoParaAprovacao, totalDaProva, type AreaDoEdital, type DadosDasProvas } from "@/lib/edital-provas";
import type { TituloItem } from "@/lib/edital-titulos";
import { agruparPorBairro, type VagasNaUnidade } from "@/lib/edital-territorialidade";
import type { Ementa } from "@/lib/edital-conteudo";
import {
  anexosDoDocumento,
  mapaDeAnexos,
  mapaDeQuadros,
  quadrosDoDocumento,
  RE_REFERENCIA_ANEXO,
  RE_REFERENCIA_QUADRO,
  resolverReferenciasDeAnexo,
  resolverReferenciasDeQuadro,
  type ChaveDeAnexo,
} from "@/lib/edital-anexos";

// ─────────────────────────────────────────────────────────────────────────────
// A RESOLUÇÃO DOS MARCADORES
// ─────────────────────────────────────────────────────────────────────────────

export interface ContextoDeResolucao {
  documento: readonly CapituloResolvido[];
  ancoras: ReadonlyMap<string, string>;
  /** Chave do anexo → número em romano. Ver `edital-anexos.ts`. */
  anexos: ReadonlyMap<string, string>;
  /** Âncora do artigo de quadro → número em romano. */
  quadros: ReadonlyMap<string, string>;
  /** `undefined` enquanto os valores carregam: cada `{{campo:}}` sai como marcador visível. */
  valores: ReadonlyMap<string, string> | undefined;
}

/**
 * Os SEIS marcadores, em ordem: capítulo → item → anexo → quadro → campo → redigir.
 *
 * 🔴 A ordem não é arbitrária. `{{campo:}}` vem depois das referências porque o VALOR é a
 * única coisa que vem de dado digitado por alguém — um valor contendo `{{` viraria referência
 * se fosse resolvido antes. Resolvendo-o depois, não há esse caminho.
 *
 * 🔵 Extraída do `EditalStudio` em 2026-11-16, sem mudança de comportamento.
 */
export function resolverMarcadores(texto: string, ctx: ContextoDeResolucao): string {
  // As quatro REFERÊNCIAS primeiro (todas números calculados pelo sistema); o valor
  // digitado por alguém, por último. 🔵 Anexo e quadro entraram em 2026-11-16.
  const referencias = resolverReferenciasDeQuadro(
    resolverReferenciasDeAnexo(
      resolverReferenciasDeItem(resolverReferencias(texto, ctx.documento), ctx.ancoras),
      ctx.anexos,
    ),
    ctx.quadros,
  );
  return resolverARedigir(resolverCampos(referencias, ctx.valores ?? new Map()));
}

// ─────────────────────────────────────────────────────────────────────────────
// O TEXTO RESOLVIDO EM TRECHOS — para a tela pintar o que veio de marcador
// ─────────────────────────────────────────────────────────────────────────────
//
// 🔵 2026-12-19. A tela de artigos ganhou o modo "Valores": mostra o artigo como ele sai no
// documento, com o que veio de marcador destacado. `resolverMarcadores` devolve só a string
// final — não sabe dizer de onde veio cada pedaço —, então a tela precisa de uma versão que
// guarde essa origem.
//
// 🔴 **E essa versão NÃO pode virar uma segunda cadeia.** Duas resoluções divergem no dia em
// que uma for corrigida (o cabeçalho deste arquivo). Por isso a marcação abaixo não resolve
// nada por conta própria: cada marcador encontrado é entregue, SOZINHO, ao resolvedor real do
// seu passo, e a saída dele é só embrulhada num par de caracteres de uso privado. No fim, o
// texto sem os embrulhos é comparado com `resolverMarcadores` — e se divergir (um marcador
// montado por concatenação, como `{{item:{{cap:x}}}}`), a tela mostra o texto da cadeia sem
// destaque, em vez de um texto diferente do documento.

/** Como a tela pinta um trecho do artigo resolvido. */
export type TipoDoTrecho = "literal" | "resolvido" | "nao_resolvido" | "redigir";

export interface TrechoResolvido {
  texto: string;
  negrito: boolean;
  tipo: TipoDoTrecho;
}

// Área de uso privado do Unicode: nenhum edital a digita, e nenhuma regex da cadeia a casa.
const ABRE = "\uE000";
const FECHA = "\uE001";
const TEM_EMBRULHO = /[\uE000\uE001]/;
const TIPO_DO_CODIGO: Record<string, TipoDoTrecho> = { r: "resolvido", n: "nao_resolvido", d: "redigir" };

const embrulhar = (codigo: "r" | "n" | "d", texto: string) => `${ABRE}${codigo}${texto}${FECHA}`;
const desembrulhar = (texto: string) => texto.replace(/\uE000[rnd]/g, "").replace(/\uE001/g, "");

/** Os passos da cadeia, na MESMA ordem de `resolverMarcadores`. */
function passosDaCadeia(ctx: ContextoDeResolucao): { re: RegExp; resolver: (marcador: string) => string }[] {
  return [
    { re: RE_REFERENCIA, resolver: (m) => resolverReferencias(m, ctx.documento) },
    { re: RE_REFERENCIA_ITEM, resolver: (m) => resolverReferenciasDeItem(m, ctx.ancoras) },
    { re: RE_REFERENCIA_ANEXO, resolver: (m) => resolverReferenciasDeAnexo(m, ctx.anexos) },
    { re: RE_REFERENCIA_QUADRO, resolver: (m) => resolverReferenciasDeQuadro(m, ctx.quadros) },
    { re: RE_REFERENCIA_CAMPO, resolver: (m) => resolverCampos(m, ctx.valores ?? new Map()) },
  ];
}

/**
 * O texto resolvido com cada substituição embrulhada, ou `null` se a marcação não reproduz a
 * cadeia. Exportada para o teste afirmar que, no modelo inteiro, ela nunca precisa desistir.
 */
export function marcarResolucao(texto: string, ctx: ContextoDeResolucao): string | null {
  // Texto que já traz um desses caracteres não se marca sem ambiguidade: fica sem destaque.
  if (TEM_EMBRULHO.test(texto)) return null;

  let marcado = texto;
  for (const { re, resolver } of passosDaCadeia(ctx)) {
    marcado = marcado.replace(re, (marcador) => {
      const saida = resolver(marcador);
      // O resolvedor devolve `[?…]` exatamente quando não achou: é o formato de todos os cinco.
      return embrulhar(saida.startsWith("[?") ? "n" : "r", saida);
    });
  }
  // `{{redigir:}}` pode envolver um valor já embrulhado: a instrução é resolvida SEM os
  // embrulhos de dentro, como a cadeia a vê, e o trecho inteiro vira um só.
  marcado = marcado.replace(RE_A_REDIGIR, (marcador) => embrulhar("d", resolverARedigir(desembrulhar(marcador))));

  return desembrulhar(marcado) === resolverMarcadores(texto, ctx) ? marcado : null;
}

/** Junta trechos vizinhos iguais: a tela desenha menos `<span>`, e a comparação fica estável. */
function juntar(trechos: TrechoResolvido[]): TrechoResolvido[] {
  const saida: TrechoResolvido[] = [];
  for (const t of trechos) {
    if (!t.texto) continue;
    const ultimo = saida.at(-1);
    if (ultimo && ultimo.negrito === t.negrito && ultimo.tipo === t.tipo) ultimo.texto += t.texto;
    else saida.push({ ...t });
  }
  return saida;
}

/**
 * O artigo como sai no documento, em trechos: o texto é o de `resolverMarcadores` e o negrito
 * é o que `segmentarNegrito` aplica sobre ele — os mesmos dois passos que a prévia desenha.
 */
export function segmentarResolucao(texto: string, ctx: ContextoDeResolucao): TrechoResolvido[] {
  const marcado = marcarResolucao(texto, ctx);
  const semDestaque = () =>
    juntar(segmentarNegrito(resolverMarcadores(texto, ctx)).map((s) => ({ ...s, tipo: "literal" as const })));
  if (marcado === null) return semDestaque();

  // O negrito é aplicado sobre o texto marcado: os embrulhos não são `*` nem quebra de linha,
  // então não mudam onde um `**…**` começa ou termina. Um embrulho pode atravessar a fronteira
  // de um negrito (valor contendo `**`), e por isso a pilha vive fora do laço dos segmentos.
  const pilha: TipoDoTrecho[] = [];
  const trechos: TrechoResolvido[] = [];
  for (const seg of segmentarNegrito(marcado)) {
    let atual = "";
    const emitir = () => {
      trechos.push({ texto: atual, negrito: seg.negrito, tipo: pilha.at(-1) ?? "literal" });
      atual = "";
    };
    for (let i = 0; i < seg.texto.length; i++) {
      const c = seg.texto[i];
      if (c === ABRE) {
        emitir();
        pilha.push(TIPO_DO_CODIGO[seg.texto[i + 1]]);
        i += 1;
      } else if (c === FECHA) {
        emitir();
        pilha.pop();
      } else {
        atual += c;
      }
    }
    emitir();
  }
  const resultado = juntar(trechos);

  // 🔴 A rede: o que a tela desenha tem de ser, letra por letra e negrito por negrito, o que a
  // prévia desenha. Se não for, perde-se o destaque — nunca a fidelidade.
  const esperado = juntar(semDestaque());
  const obtido = juntar(resultado.map((t) => ({ ...t, tipo: "literal" })));
  const iguais =
    esperado.length === obtido.length &&
    esperado.every((e, i) => e.texto === obtido[i].texto && e.negrito === obtido[i].negrito);
  return iguais ? resultado : esperado;
}

/** Os seis marcadores numa regex só — para achar cada `{{…}}` do texto CRU, sem resolver. */
const RE_QUALQUER_MARCADOR = new RegExp(
  [RE_REFERENCIA, RE_REFERENCIA_ITEM, RE_REFERENCIA_ANEXO, RE_REFERENCIA_QUADRO, RE_REFERENCIA_CAMPO, RE_A_REDIGIR]
    .map((re) => re.source)
    .join("|"),
  "g",
);

/**
 * O texto CRU em trechos, com cada marcador separado — para o destaque do campo em edição.
 *
 * ⚠️ O texto dos trechos é o texto digitado, letra por letra (`**` incluído): é ele que fica
 * atrás do `<textarea>`, e uma letra a mais ou a menos desalinha todo o resto. O tipo de cada
 * marcador sai de resolvê-lo sozinho; sem contexto (carregando), todo marcador é `resolvido`,
 * que é a cor neutra de "isto é marcador" — nunca o vermelho de "não resolve".
 */
export function marcadoresDoTexto(
  texto: string,
  ctx: ContextoDeResolucao | undefined,
): { texto: string; tipo: TipoDoTrecho }[] {
  const trechos: { texto: string; tipo: TipoDoTrecho }[] = [];
  let fim = 0;
  for (const m of texto.matchAll(RE_QUALQUER_MARCADOR)) {
    if (m.index > fim) trechos.push({ texto: texto.slice(fim, m.index), tipo: "literal" });
    let tipo: TipoDoTrecho = "resolvido";
    if (m[0].startsWith("{{redigir:")) tipo = "redigir";
    else if (ctx && resolverMarcadores(m[0], ctx).startsWith("[?")) tipo = "nao_resolvido";
    trechos.push({ texto: m[0], tipo });
    fim = m.index + m[0].length;
  }
  if (fim < texto.length) trechos.push({ texto: texto.slice(fim), tipo: "literal" });
  return trechos;
}

/**
 * O contexto do documento com as âncoras que o capítulo aberto tem em RASCUNHO.
 *
 * O contexto vem do que está gravado; a âncora digitada e ainda não salva não está nele, e
 * `{{item:nova}}` sairia `[?item:nova]` até o "Salvar capítulo". Só os artigos cuja âncora
 * MUDOU são tocados: a âncora gravada sai, a nova entra com o número que a tela calcula. As
 * que não mudaram ficam com o número do documento — é ele que vale.
 *
 * ⚠️ A âncora nova não toma a de outro artigo: o índice único a recusaria ao salvar, e aqui a
 * primeira vence, como em `mapaDeAncoras`.
 */
export function sobreporAncorasDoRascunho(
  ctx: ContextoDeResolucao,
  artigos: readonly { ancoraGravada: string; ancoraAtual: string; numero: string; quadro: boolean }[],
  capituloIncluido: boolean,
): ContextoDeResolucao {
  const mudados = artigos.filter((a) => a.ancoraGravada !== a.ancoraAtual);
  if (mudados.length === 0) return ctx;

  const ancoras = new Map(ctx.ancoras);
  const quadros = new Map(ctx.quadros);
  const romanos = new Map<string, string | undefined>();
  for (const a of mudados) {
    if (!a.ancoraGravada) continue;
    romanos.set(a.ancoraAtual, quadros.get(a.ancoraGravada));
    ancoras.delete(a.ancoraGravada);
    quadros.delete(a.ancoraGravada);
  }
  if (capituloIncluido) {
    for (const a of mudados) {
      if (!a.ancoraAtual) continue;
      if (a.numero && !ancoras.has(a.ancoraAtual)) ancoras.set(a.ancoraAtual, a.numero);
      const romano = romanos.get(a.ancoraAtual);
      if (a.quadro && romano && !quadros.has(a.ancoraAtual)) quadros.set(a.ancoraAtual, romano);
    }
  }
  return { ...ctx, ancoras, quadros };
}

// ─────────────────────────────────────────────────────────────────────────────
// OS QUADROS
// ─────────────────────────────────────────────────────────────────────────────

export interface ColunaDoQuadro {
  titulo: string;
  /** Alinha à direita, com algarismos tabulares. */
  numerica: boolean;
}

/**
 * Uma tabela gerada, pronta para qualquer saída.
 *
 * As células são TEXTO, e podem levar `**negrito**` — a mesma marcação dos artigos, que
 * `segmentarNegrito` sabe ler. É o único recurso de formatação do edital (medido: 265
 * marcadores no Edital 004 e nenhum outro).
 *
 * 🔴 `pendencia` preenchida = o quadro NÃO tem linha. Toda saída tem de mostrá-la; nunca
 * um espaço em branco, que é indistinguível de um quadro que não existe.
 */
export interface QuadroMontado {
  fonte: string;
  colunas: ColunaDoQuadro[];
  linhas: string[][];
  pendencia: string | null;
  /**
   * 🔵 1.6: a célula traz `\n` DE PROPÓSITO (os cargos de cada prova, um por linha — decisão D).
   * A prévia quebra a linha e o Markdown sai em tabela em GRADE (decisão R). Sem a marca, uma
   * quebra perdida numa célula continua virando espaço, como sempre.
   */
  quebraNaCelula?: boolean;
}

/** Os dados crus de que os cinco quadros precisam — o que os hooks devolvem. */
export interface DadosDosQuadros {
  cargosDoEdital: readonly {
    id: string;
    cargo_id: string;
    codigo_inscricao: string | null;
    habilitacao: string | null;
    carga_horaria_valor: number | null;
    carga_horaria_unidade: string | null;
    vagas_total: number | null;
    vagas_ampla_concorrencia: number | null;
    vagas_pcd: number | null;
    vagas_negros: number | null;
    vencimento_base: number | null;
  }[];
  /**
   * `cargos.id` → o nome que o EDITAL guarda (`edital_cargos.cargo_nome`). 🔴 Desde
   * 2026-12-18 NÃO é o catálogo: renomear um cargo fora do edital não muda o documento.
   */
  nomesDosCargos: ReadonlyMap<string, string>;
  /**
   * 🔵 1.6: áreas, provas, vínculos e regra geral (`useProvasDoEdital`) — o Quadro II, e desde a
   * etapa 6 (2026-12-18) também o nome e a ordem das áreas no Anexo I. 🔵 Até ali havia também
   * `disciplinas` (`provas_disciplinas`, a matriz por cargo), que saiu com a tabela.
   */
  provas: DadosDasProvas;
  titulos: readonly (TituloItem & { id: string; edital_cargo_id: string })[];
  distribuicao: readonly (VagasNaUnidade & { id: string; edital_cargo_id: string })[];
  /** `unidades_lotacao.id` → nome. */
  nomesDasUnidades: ReadonlyMap<string, string>;
  etapas: readonly (Pick<EtapaCronograma, "nome_evento" | "tipo" | "datas" | "exibir_data"> & { id: string })[];
  /**
   * 🔵 Modelo 1.5 (2026-12-18). A cópia da descrição e das atribuições de cada cargo, que o
   * artigo gerado do capítulo de atribuições vira na montagem. Ver `edital-atribuicoes.ts`.
   */
  atribuicoes: DadosDasAtribuicoes;
}

const col = (titulo: string, numerica = false): ColunaDoQuadro => ({ titulo, numerica });
const ouTraco = (v: string | number | null | undefined) => (v === null || v === undefined ? "—" : String(v));

/** Número em pt-BR, sem casas fixas: 1 → "1", 2.5 → "2,5", 1807.29 → "1.807,29". */
const numeroBR = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

/**
 * A unidade da carga horária, como sufixo da célula. 🔵 E10, 2026-12-16 — medido: o 002 imprime
 * "18h/aula" e "27 horas" sob "Carga Horária Semanal", o 003 "220 horas" sob "Mensal", o 004
 * "40h/semana" sob "Carga Horária". Cada edital escreve de um jeito, e o cabeçalho é o que diz
 * a periodicidade; aqui o cabeçalho é um só, então a célula carrega a unidade (forma do 004).
 */
export const UNIDADES_DE_CARGA_HORARIA = {
  HORAS_AULA_SEMANAIS: "h-aula/semana",
  HORAS_SEMANAIS: "h/semana",
  HORAS_MENSAIS: "h/mês",
  // 🔵 2026-12-22 (migration 20261222225813): o cadastro de cargos passou a ter medida
  // (minutos · horas · horas-aula) × período (semana · mês), e o edital herda a carga na
  // inclusão do cargo — então as 6 combinações têm de caber aqui e em
  // `chk_edital_cargo_carga_unidade`.
  HORAS_AULA_MENSAIS: "h-aula/mês",
  MINUTOS_SEMANAIS: "min/semana",
  MINUTOS_MENSAIS: "min/mês",
} as const;

/** "18h-aula/semana". Sem unidade declarada sai só "18h" — o número não some. */
export function cargaHoraria(valor: number | null, unidade: string | null): string {
  if (valor === null) return "—";
  const sufixo = UNIDADES_DE_CARGA_HORARIA[unidade as keyof typeof UNIDADES_DE_CARGA_HORARIA] ?? "h";
  return `${numeroBR(valor)}${sufixo}`;
}

function pendente(fonte: string, colunas: ColunaDoQuadro[], motivo: string): QuadroMontado {
  return { fonte, colunas, linhas: [], pendencia: motivo };
}

export function quadroDeCargos(d: DadosDosQuadros): QuadroMontado {
  // 🔵 E10 (2026-12-16): Código e Carga horária entraram, e a Habilitação foi para depois das
  // vagas — a ordem dos três publicados (Código · Cargo · vagas · Habilitação · Carga ·
  // Vencimento). Até então o código e a carga eram digitados/gravados e não saíam no documento.
  const colunas = [
    col("Código"), col("Cargo"), col("Vagas", true), col("AC", true), col("PcD", true),
    col("Negros", true), col("Habilitação"), col("Carga horária"), col("Vencimento", true),
  ];
  if (d.cargosDoEdital.length === 0) {
    return pendente("cargos", colunas, "Nenhum cargo no Quadro de Cargos — a tabela sairia vazia.");
  }
  return {
    fonte: "cargos",
    colunas,
    pendencia: null,
    linhas: d.cargosDoEdital.map((c) => [
      ouTraco(c.codigo_inscricao),
      d.nomesDosCargos.get(c.cargo_id) ?? "(cargo fora do edital)",
      ouTraco(c.vagas_total),
      ouTraco(c.vagas_ampla_concorrencia),
      ouTraco(c.vagas_pcd),
      ouTraco(c.vagas_negros),
      ouTraco(c.habilitacao),
      cargaHoraria(c.carga_horaria_valor, c.carga_horaria_unidade),
      c.vencimento_base === null
        ? "—"
        : c.vencimento_base.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
    ]),
  };
}

/**
 * O Quadro II — 🔵 desde a 1.6 (2026-12-18), das tabelas da Prova Objetiva nova.
 *
 * Decisões do usuário: UMA LINHA POR PROVA (D), os cargos dela numa célula só, **um por linha**
 * (`\n` na célula: a prévia quebra a linha e o Markdown sai em tabela em grade, decisão R);
 * uma coluna por ÁREA do edital, na ordem do cadastro, com "—" onde a prova não a usa; o total
 * é a SOMA (C) e o mínimo, arredondado para cima, como desde a M13.
 *
 * 🔴 Pendente, nomeando o que falta, quando a linha sairia errada ou vazia: nenhuma prova,
 * prova sem cargo, prova sem área, área "a definir", nota de corte em branco. Cargo do Quadro I
 * sem prova e área que nenhuma prova usa NÃO tornam o quadro pendente — o quadro sai certo
 * para o que tem —, e quem os acusa é o portão (`conferirProvas`).
 *
 * Até a 1.5 era uma linha por cargo × disciplina, de `provas_disciplinas` +
 * `provas_objetivas_config`.
 */
export function matrizDaProva(d: DadosDosQuadros): QuadroMontado {
  const { areas, provas, cargosNasProvas, areasNasProvas, regra } = d.provas;
  const colunas = [
    col("Prova"), col("Cargos"), ...areas.map((a) => col(a.nome, true)),
    col("Total de questões", true), col("Mínimo para aprovação", true),
  ];
  if (provas.length === 0) return pendente("disciplinas", colunas, "Nenhuma prova criada — a tabela sairia vazia.");

  const nomeDoCargo = new Map(d.cargosDoEdital.map((ec) => [ec.id, d.nomesDosCargos.get(ec.cargo_id) ?? "(cargo)"]));
  const nomeDaArea = new Map(areas.map((a) => [a.id, a.nome]));
  const corte = regra?.nota_corte_percentual ?? null;

  const faltas: string[] = [];
  const linhas = provas.map((p, i) => {
    const titulo = `Prova ${i + 1}`;
    const cargos = cargosNasProvas.filter((c) => c.prova_id === p.id)
      .map((c) => nomeDoCargo.get(c.edital_cargo_id) ?? "(cargo)")
      .sort((a, b) => a.localeCompare(b, "pt-BR"));
    const daProva = areasNasProvas.filter((a) => a.prova_id === p.id);
    const aDefinir = daProva.filter((a) => a.quantidade_questoes === null).map((a) => nomeDaArea.get(a.area_id) ?? "(área)");
    if (cargos.length === 0) faltas.push(`${titulo} sem cargo`);
    if (daProva.length === 0) faltas.push(`${titulo} sem área`);
    if (aDefinir.length > 0) faltas.push(`${titulo}: questões a definir em ${aDefinir.join(", ")}`);
    const { soma } = totalDaProva(daProva);
    return [
      String(i + 1),
      cargos.join("\n"),
      ...areas.map((a) => {
        const v = daProva.find((x) => x.area_id === a.id);
        return v?.quantidade_questoes == null ? "—" : String(v.quantidade_questoes);
      }),
      String(soma),
      corte === null ? "—" : `${minimoParaAprovacao(soma, corte)} (${numeroBR(corte)}%)`,
    ];
  });
  if (corte === null) faltas.push("sem nota de corte na regra geral do concurso — o mínimo para aprovação sairia \"—\"");
  if (faltas.length > 0) return pendente("disciplinas", colunas, `${faltas.join("; ")}.`.replace(/^./, (c) => c.toUpperCase()));
  return { fonte: "disciplinas", colunas, pendencia: null, linhas, quebraNaCelula: true };
}

/**
 * Os Quadros III e IV, de `titulos_itens`.
 *
 * ⚠️ **UMA LINHA POR CARGO, e isso diverge do publicado por ESCOLHA.** O Quadro III do
 * Edital 002 junta os 8 cargos de Docente I numa linha só. Perguntado em 2026-09-16, o
 * usuário decidiu não agrupar. Não é descuido — está registrado no doc do módulo.
 */
export function quadroDeTitulos(d: DadosDosQuadros): QuadroMontado {
  const colunas = [col("Cargos"), col("Títulos aferíveis"), col("Pontuação mínima", true), col("Pontuação máxima", true)];
  if (d.titulos.length === 0) {
    return pendente("titulos", colunas, "Nenhum título parametrizado — a tabela sairia vazia.");
  }
  return {
    fonte: "titulos",
    colunas,
    pendencia: null,
    linhas: d.cargosDoEdital.flatMap((ec) =>
      d.titulos
        .filter((t) => t.edital_cargo_id === ec.id)
        .map((t) => [
          d.nomesDosCargos.get(ec.cargo_id) ?? "(cargo)",
          t.descricao +
            (t.area_exigida ? ` — **${t.area_exigida}**` : "") +
            (t.carga_horaria_minima_horas ? `, carga horária mínima de ${t.carga_horaria_minima_horas} horas` : ""),
          String(t.pontos_minimo),
          String(t.pontos_maximo),
        ]),
    ),
  };
}

/**
 * O Quadro II do Edital 004: vagas por unidade, de `edital_cargo_unidades`.
 *
 * ⚠️ Uma linha por (cargo, unidade), como o documento. O cargo só entra no rótulo quando o
 * edital tem mais de um — e as vagas reservadas saem em BRANCO quando zero, como no publicado.
 */
export function vagasPorArea(d: DadosDosQuadros): QuadroMontado {
  const colunas = [col("Unidade"), col("Código da inscrição"), col("Vagas AC", true), col("Vagas PD", true), col("Vagas CN", true)];
  if (d.distribuicao.length === 0) {
    return pendente("vagas_por_area", colunas, "Nenhuma vaga distribuída por unidade — a tabela sairia vazia.");
  }
  const variosCargos = d.cargosDoEdital.length > 1;
  return {
    fonte: "vagas_por_area",
    colunas,
    pendencia: null,
    linhas: d.cargosDoEdital.flatMap((ec) =>
      d.distribuicao
        .filter((v) => v.edital_cargo_id === ec.id)
        .map((v) => [
          (d.nomesDasUnidades.get(v.unidade_lotacao_id) ?? "(unidade)") +
            (variosCargos ? ` — ${d.nomesDosCargos.get(ec.cargo_id) ?? "(cargo)"}` : ""),
          ouTraco(v.codigo_inscricao),
          String(v.vagas_ampla_concorrencia),
          v.vagas_pcd ? String(v.vagas_pcd) : "",
          v.vagas_negros ? String(v.vagas_negros) : "",
        ]),
    ),
  };
}

/**
 * O cronograma. A forma da data sai de `formatarDatasDaEtapa` — a MESMA que o marcador
 * `{{campo:cronograma_*}}` usa: duas implementações da mesma forma divergem no dia em que
 * uma for corrigida (aconteceu em 18/09, com o dia da semana saindo como índice).
 */
export function quadroDoCronograma(d: DadosDosQuadros): QuadroMontado {
  const colunas = [col("Etapa"), col("Data")];
  if (d.etapas.length === 0) {
    return pendente("cronograma", colunas, "Cronograma sem nenhuma etapa — a tabela sairia vazia.");
  }
  const naTabela = etapasNaTabela(d.etapas);
  if (naTabela.length === 0) {
    return pendente("cronograma", colunas, "Nenhuma etapa do cronograma está com \"Exibir data\" ligado — a tabela sairia vazia.");
  }
  return {
    fonte: "cronograma",
    colunas,
    pendencia: null,
    linhas: naTabela.map((e) => [
      e.nome_evento,
      formatarDatasDaEtapa(e, { comDiaDaSemana: true }) || "— sem data",
    ]),
  };
}

/**
 * Escolhe o quadro pela fonte.
 *
 * Fonte fora das cinco só acontece se alguém acrescentar um valor à CHECK
 * `chk_edital_item_quadro_fonte` sem renderizá-lo — e aí a pendência DIZ isso.
 */
export function montarQuadro(fonte: string, d: DadosDosQuadros): QuadroMontado {
  switch (fonte as QuadroFonte) {
    case "cargos": return quadroDeCargos(d);
    case "disciplinas": return matrizDaProva(d);
    case "titulos": return quadroDeTitulos(d);
    case "vagas_por_area": return vagasPorArea(d);
    case "cronograma": return quadroDoCronograma(d);
    default: return pendente(fonte, [], `Fonte de quadro desconhecida: ${fonte}.`);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// O DOCUMENTO
// ─────────────────────────────────────────────────────────────────────────────

export interface ArtigoMontado {
  id: string;
  /** `""` para `prosa` e para artigo de capítulo não numerado. */
  numero: string;
  nivel: number;
  tipo: string;
  /** Já com os quatro marcadores resolvidos. Pode ter `**negrito**`. */
  texto: string;
  /** Só em `tipo = 'quadro'`. `null` também quando o dado dos quadros não foi passado. */
  quadro: QuadroMontado | null;
  /**
   * O número do quadro no documento, em romano (`I`, `II`), em todo artigo `quadro` —
   * mesmo sem o dado da tabela: a numeração depende só da posição. `null` nos demais.
   */
  numeroDoQuadro: string | null;
  /**
   * 🔵 2026-12-20 (.docx, etapa 3) — o artigo é o bloco de ASSINATURA do fecho: o texto CRU é
   * SÓ `{{campo:signatario_nome}}` e/ou `{{campo:signatario_cargo}}` (com negrito e quebras).
   * Depois de resolvido, o texto não diz mais isso, e o .docx o desenha centralizado com a linha
   * acima (decisão E2). Lido dos marcadores e não da posição: o fecho é artigo editável, e a
   * pessoa pode movê-lo. Opcional: ausente = não é assinatura. A prévia e o .md ainda não o usam.
   * ⚠️ "Usa um campo do signatário" NÃO basta: o Preâmbulo diz "através do
   * {{campo:signatario_cargo}}, no uso de suas atribuições…" e saiu desenhado como assinatura
   * (pego ao olhar o PDF, 2026-12-20).
   */
  assinatura?: boolean;
}

/** Os campos que fazem de um artigo o bloco de assinatura (ver `ArtigoMontado.assinatura`). */
const CAMPOS_DA_ASSINATURA = new Set(["signatario_nome", "signatario_cargo"]);
/**
 * O texto cru é SÓ o signatário: tirados os seus marcadores, sobram apenas `*` e espaço. Um
 * artigo que CITA o signatário no meio de uma frase não é assinatura. Na dúvida, não é — e sai
 * como texto comum, que é a falha segura.
 */
export function ehAssinatura(textoCru: string): boolean {
  const campos = camposDoTexto(textoCru);
  if (campos.length === 0 || !campos.every((c) => CAMPOS_DA_ASSINATURA.has(c.chave))) return false;
  return textoCru.replace(RE_REFERENCIA_CAMPO, "").replace(/[*\s]/g, "") === "";
}

export interface CapituloMontado {
  chave: string;
  titulo: string;
  numero: number | null;
  artigos: ArtigoMontado[];
}

/** Os dados crus dos dois anexos. */
export interface DadosDosAnexos {
  ementas: readonly Ementa[];
  abrangencia: readonly { id: string; unidade_lotacao_id: string; bairro: string | null; logradouro: string; ordem: number }[];
}

/** Um bloco do conteúdo programático: as comuns (`cargo: null`) ou as de um cargo. */
export interface BlocoDeConteudo {
  cargo: string | null;
  /** 🔵 Até 2026-12-18 chamava-se `disciplinas`; o nome é o da ÁREA de prova. */
  areas: { nome: string; ementa: string }[];
}

/** Uma unidade do anexo de abrangência, com as ruas agrupadas por bairro. */
export interface UnidadeDeAbrangencia {
  unidade: string;
  secoes: { bairro: string | null; logradouros: string[] }[];
}

export interface AnexoMontado {
  chave: ChaveDeAnexo;
  /** Em romano. */
  numero: string;
  titulo: string;
  /** `null` quando o dado não foi passado; preenchido quando passado (pode ser vazio). */
  conteudo: BlocoDeConteudo[] | null;
  abrangencia: UnidadeDeAbrangencia[] | null;
  /** 🔴 Preenchida quando o anexo não tem nenhuma linha — nunca um anexo em branco. */
  pendencia: string | null;
}

/**
 * O que o cabeçalho lê de `editais` — as colunas CRUAS, não o mapa de valores: a 2ª linha
 * (`secretaria_publicadora`) não é marcador, e o porquê de um número não compor
 * (`problemaDoNumero`) precisa do valor gravado.
 */
export interface DadosDoCabecalho {
  numero_edital: string | null;
  ano: number | null;
  secretaria_sigla: string | null;
  secretaria_publicadora: string | null;
  natureza_juridica: string | null;
  orgao_demandante: string | null;
}

export interface CabecalhoMontado {
  /** As linhas que SAEM, na ordem, já na forma impressa. */
  linhas: string[];
  /** O que falta para o cabeçalho sair inteiro — cada uma nomeia onde preencher. */
  pendencias: string[];
}

/** Literal, como no parágrafo de abertura: o município é o mesmo em todo certame desta banca. */
export const MUNICIPIO_DO_CABECALHO = "MUNICÍPIO DE VOLTA REDONDA";

/**
 * O cabeçalho pré-textual (E2, 2026-11-20) — DERIVADO, nunca digitado.
 *
 * Medido nos publicados (`my_rules/modulo_editais/`):
 *
 * | linha | 002 | 003 | daqui |
 * |---|---|---|---|
 * | `MUNICÍPIO DE VOLTA REDONDA` | ✅ | ✅ | literal (e sem o zero no lugar do O que os dois têm) |
 * | `SECRETARIA MUNICIPAL DE ADMINISTRAÇÃO` | ✅ | — | `secretaria_publicadora`, só se preenchida |
 * | `CONCURSO PÚBLICO PARA A SECRETARIA …` | ✅ | ✅ | natureza + **`PARA`** + órgão demandante |
 * | `Edital Nº. 002/2026-SMA` | ✅ | ✅ | `comporNumeroDoEdital` |
 *
 * ⚠️ **Divergência deliberada: `PARA`, sem o artigo `A`** (decisão do usuário, 2026-11-20).
 * O artigo depende do gênero do órgão, e o modelo já erra isso entre capítulos ("para a
 * {órgão}" no comprovante, "a critério do {órgão}" nas disposições gerais).
 *
 * As três primeiras saem em CAIXA ALTA, como nos publicados — é tipografia desta posição, o
 * mesmo campo que o parágrafo de abertura escreve em forma de título. A do número não: o
 * publicado escreve "Edital Nº.".
 *
 * Linha que falta NÃO vira linha em branco: some, e entra em `pendencias`, que o portão
 * cobra e a prévia/o Markdown mostram. A da secretaria é a exceção — ela é opcional (o 003
 * não a tem), então ausência é forma válida, não pendência.
 */
export function montarCabecalho(d: DadosDoCabecalho): CabecalhoMontado {
  const caixaAlta = (t: string) => t.toLocaleUpperCase("pt-BR");
  const linhas = [MUNICIPIO_DO_CABECALHO];
  const pendencias: string[] = [];

  const secretaria = formatarTexto(d.secretaria_publicadora);
  if (secretaria) linhas.push(caixaAlta(secretaria));

  const natureza = formatarNatureza(d.natureza_juridica);
  const orgao = formatarTexto(d.orgao_demandante);
  if (natureza && orgao) linhas.push(caixaAlta(`${natureza} para ${orgao}`));
  else {
    const falta = [!natureza && "a natureza jurídica", !orgao && "o órgão demandante"].filter(Boolean).join(" e ");
    pendencias.push(`Cabeçalho sem a linha do certame: falta ${falta} (preencha no Preâmbulo).`);
  }

  const numero = comporNumeroDoEdital({ numero: d.numero_edital, ano: d.ano, sigla: d.secretaria_sigla });
  if (numero) linhas.push(`Edital Nº. ${numero}`);
  else {
    pendencias.push(
      `Cabeçalho sem o número do edital: ${
        problemaDoNumero(d.numero_edital) ?? "preencha o número e o ano no Preâmbulo."
      }`,
    );
  }
  return { linhas, pendencias };
}

export interface DocumentoMontado {
  /** O cabeçalho pré-textual, antes do primeiro capítulo. */
  cabecalho: CabecalhoMontado;
  /** Só os capítulos INCLUÍDOS, na ordem do documento. */
  capitulos: CapituloMontado[];
  /** Os anexos que entram, numerados, na ordem em que saem — depois do último capítulo. */
  anexos: AnexoMontado[];
}

/**
 * A ordem das ementas (decisão V, 2026-12-18): pela ÁREA, na ordem do cadastro — a mesma das
 * colunas do Quadro II —; na mesma área, a comum antes, depois os cargos em ordem alfabética.
 * 🔵 Até a etapa 6 era a coluna `conteudo_programatico.ordem`, que só guardava a ordem de
 * inclusão (a tela nunca reordenou ementa) e saiu.
 */
export function ordenarEmentas<E extends Ementa>(
  ementas: readonly E[],
  areas: readonly AreaDoEdital[],
  nomeDoCargo: (cargoId: string) => string,
): E[] {
  const ordem = new Map(areas.map((a) => [a.id, a.ordem]));
  const posicao = (e: E) => ordem.get(e.area_id) ?? Number.MAX_SAFE_INTEGER;
  return [...ementas].sort((x, y) =>
    posicao(x) - posicao(y) ||
    Number(x.aplica_a_todos_os_cargos === false) - Number(y.aplica_a_todos_os_cargos === false) ||
    (x.cargo_id ? nomeDoCargo(x.cargo_id) : "").localeCompare(y.cargo_id ? nomeDoCargo(y.cargo_id) : "", "pt-BR") ||
    x.id.localeCompare(y.id));
}

/**
 * O conteúdo programático: primeiro as ementas COMUNS, depois as de cada cargo, na ordem
 * do Quadro de Cargos. Dentro de cada bloco, a ordem das áreas (`ordenarEmentas`).
 *
 * Medido: o Edital 002 abre com *"LÍNGUA PORTUGUESA (COMUM A TODOS OS CARGOS)"* e depois
 * lista por cargo; o 004 agrupa sob *"CARGO: AGENTE COMUNITÁRIO DE SAÚDE"*.
 *
 * ⚠️ Ementa de cargo que NÃO está no Quadro de Cargos deste edital não some: entra no fim,
 * pelo nome do cargo. Descartá-la seria perda silenciosa; quem acusa a sobra é o painel do
 * conteúdo programático (`conferirConteudo`).
 */
export function blocosDoConteudo(d: DadosDosQuadros, a: DadosDosAnexos): BlocoDeConteudo[] {
  const nomeDoCargo = (id: string) => d.nomesDosCargos.get(id) ?? "";
  const ordenadas = ordenarEmentas(a.ementas, d.provas.areas, nomeDoCargo);
  const nomes = new Map(d.provas.areas.map((x) => [x.id, x.nome]));
  const areas = (es: typeof ordenadas) =>
    es.map((e) => ({ nome: nomes.get(e.area_id) ?? "(área removida)", ementa: e.texto_ementa }));

  const blocos: BlocoDeConteudo[] = [];
  const comuns = ordenadas.filter((e) => e.aplica_a_todos_os_cargos);
  if (comuns.length > 0) blocos.push({ cargo: null, areas: areas(comuns) });

  const doEdital = d.cargosDoEdital.map((ec) => ec.cargo_id);
  const outros = [...new Set(ordenadas.filter((e) => !e.aplica_a_todos_os_cargos && e.cargo_id).map((e) => e.cargo_id!))]
    .filter((id) => !doEdital.includes(id))
    .sort((x, y) => nomeDoCargo(x).localeCompare(nomeDoCargo(y), "pt-BR"));

  for (const cargoId of [...new Set(doEdital), ...outros]) {
    const doCargo = ordenadas.filter((e) => !e.aplica_a_todos_os_cargos && e.cargo_id === cargoId);
    if (doCargo.length > 0) {
      blocos.push({ cargo: d.nomesDosCargos.get(cargoId) ?? "(cargo fora do edital)", areas: areas(doCargo) });
    }
  }
  return blocos;
}

/**
 * A abrangência: uma seção por unidade, as ruas agrupadas por bairro na ordem publicada.
 *
 * As unidades saem na ordem do Quadro de vagas por área (a do cargo, e dentro dele a da
 * distribuição) — é a ordem em que o candidato as viu ao escolher. Unidade com rua e sem
 * vaga distribuída vai para o fim, pelo nome: não some.
 */
export function unidadesDaAbrangencia(d: DadosDosQuadros, a: DadosDosAnexos): UnidadeDeAbrangencia[] {
  const porUnidade = new Map<string, DadosDosAnexos["abrangencia"][number][]>();
  for (const l of a.abrangencia) porUnidade.set(l.unidade_lotacao_id, [...(porUnidade.get(l.unidade_lotacao_id) ?? []), l]);

  const nome = (id: string) => d.nomesDasUnidades.get(id) ?? "(unidade)";
  const naDistribuicao = [
    ...new Set(
      d.cargosDoEdital.flatMap((ec) =>
        d.distribuicao.filter((v) => v.edital_cargo_id === ec.id).map((v) => v.unidade_lotacao_id),
      ),
    ),
  ].filter((id) => porUnidade.has(id));
  const resto = [...porUnidade.keys()]
    .filter((id) => !naDistribuicao.includes(id))
    .sort((x, y) => nome(x).localeCompare(nome(y), "pt-BR"));

  return [...naDistribuicao, ...resto].map((id) => ({
    unidade: nome(id),
    secoes: agruparPorBairro(porUnidade.get(id)!).map((s) => ({
      bairro: s.bairro,
      logradouros: s.logradouros.map((l) => l.logradouro),
    })),
  }));
}

/** Como o número do artigo é escrito: `7.1. `, `7.1.2. `, alínea `a) `. Prosa não tem. */
export function rotuloDoNumero(artigo: Pick<ArtigoMontado, "numero" | "nivel">): string {
  if (!artigo.numero) return "";
  return artigo.nivel === 2 ? `${artigo.numero}) ` : `${artigo.numero}. `;
}

/** O que a montagem e a tela de artigos resolvem com: a MESMA fonte para as duas. */
interface EntradaDaResolucao {
  documento: readonly CapituloResolvido[];
  porCapitulo: ReadonlyMap<string, readonly ItemBruto[]>;
  valores: ReadonlyMap<string, string> | undefined;
  quadros: DadosDosQuadros | undefined;
}

function prepararResolucao(entrada: EntradaDaResolucao) {
  const { documento, porCapitulo, valores, quadros } = entrada;
  // 🔴 E12: o artigo que depende de capítulo desligado sai AQUI, antes de qualquer número,
  // âncora ou quadro ser calculado — senão ele ocuparia número sem sair impresso.
  const incluidos = new Map(documento.map((c) => [c.chave, c.incluido]));
  // 🔵 Modelo 1.4: e o artigo cuja REGRA Sim/Não foi respondida contra ele também — `valores`
  // carrega as respostas (`regra:<nome>`).
  // 🔵 Modelo 1.5: e o artigo GERADO vira os blocos dele aqui, antes do número — para a
  // numeração, a âncora e a exportação ele é uma sequência de artigos comuns.
  const itensDe = (chave: string) =>
    expandirArtigosGerados(
      itensQueSaem(ordenarItens([...(porCapitulo.get(chave) ?? [])]), incluidos, valores),
      quadros?.atribuicoes,
    );
  const comItens = documento.map((c) => ({ chave: c.chave, numero: c.numero, incluido: c.incluido, itens: itensDe(c.chave) }));

  const ancoras = mapaDeAncoras(ancorasDoDocumento(comItens));
  const numerosDeQuadro = quadrosDoDocumento(comItens);
  const quadroDoItem = new Map(numerosDeQuadro.map((q) => [q.itemId, q.numero]));
  const anexosNumerados = anexosDoDocumento(documento);
  const ctx: ContextoDeResolucao = {
    documento,
    ancoras,
    anexos: mapaDeAnexos(anexosNumerados),
    quadros: mapaDeQuadros(numerosDeQuadro),
    valores,
  };

  return { itensDe, quadroDoItem, anexosNumerados, ctx };
}

/**
 * 🔵 2026-12-19. O contexto com que `montarEditalCompleto` resolve os marcadores — para a tela
 * de artigos mostrar o texto com os mesmos números e valores da prévia. Até aqui ele nascia e
 * morria dentro da montagem; calculá-lo de novo noutro lugar seria a segunda montagem que o
 * cabeçalho deste arquivo proíbe.
 */
export function contextoDeResolucao(entrada: EntradaDaResolucao): ContextoDeResolucao {
  return prepararResolucao(entrada).ctx;
}

/**
 * Monta o documento inteiro.
 *
 * `quadros` é `undefined` quando o dado dos quadros não importa (ou ainda não chegou):
 * aí os artigos `quadro` saem com `quadro: null`, e quem desenha decide o que fazer.
 */
export function montarEditalCompleto(entrada: {
  documento: readonly CapituloResolvido[];
  porCapitulo: ReadonlyMap<string, readonly ItemBruto[]>;
  valores: ReadonlyMap<string, string> | undefined;
  quadros: DadosDosQuadros | undefined;
  /** Os dois anexos. `undefined` → os anexos saem numerados, mas sem conteúdo (`null`). */
  anexos?: DadosDosAnexos;
  /**
   * As colunas do cabeçalho. OBRIGATÓRIO, sem padrão: um cabeçalho implícito vazio seria a
   * E2 voltando — o documento saindo sem ele e sem ninguém notar.
   */
  cabecalho: DadosDoCabecalho;
}): DocumentoMontado {
  const { documento, quadros } = entrada;
  const { itensDe, quadroDoItem, anexosNumerados, ctx } = prepararResolucao(entrada);

  const anexos: AnexoMontado[] = anexosNumerados.map((a) => {
    const dados = quadros && entrada.anexos ? { q: quadros, a: entrada.anexos } : null;
    const conteudo = a.chave === "conteudo_programatico" && dados ? blocosDoConteudo(dados.q, dados.a) : null;
    const abrangencia = a.chave === "abrangencia" && dados ? unidadesDaAbrangencia(dados.q, dados.a) : null;
    const vazio = (conteudo !== null && conteudo.length === 0) || (abrangencia !== null && abrangencia.length === 0);
    return {
      ...a,
      conteudo,
      abrangencia,
      pendencia: !vazio
        ? null
        : a.chave === "conteudo_programatico"
          ? "Nenhuma ementa cadastrada no conteúdo programático — o anexo sairia vazio."
          : "Nenhum logradouro importado nas áreas de abrangência — o anexo sairia vazio.",
    };
  });

  return {
    cabecalho: montarCabecalho(entrada.cabecalho),
    anexos,
    capitulos: documento
      .filter((c) => c.incluido)
      .map((c) => ({
        chave: c.chave,
        titulo: c.titulo,
        numero: c.numero,
        artigos: numerarItens(itensDe(c.chave), c.numero).map((i) => ({
          id: i.id,
          numero: i.numero,
          nivel: i.nivel,
          tipo: i.tipo,
          texto: resolverMarcadores(i.texto ?? "", ctx),
          quadro: i.tipo === "quadro" && quadros ? montarQuadro(i.quadro_fonte ?? "", quadros) : null,
          numeroDoQuadro: quadroDoItem.get(i.id) ?? null,
          ...(ehAssinatura(i.texto ?? "") ? { assinatura: true } : {}),
        })),
      })),
  };
}
