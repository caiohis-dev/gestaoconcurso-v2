/**
 * O FORMULÁRIO de datas do edital (2026-12-17): todas as etapas sugeridas listadas de uma vez,
 * em vez de acrescentar uma por uma e digitar `AAAA-MM-DD` como texto.
 *
 * 🔴 **O rascunho só vira gravação quando cabe na CHECK.** `chk_cronograma_cardinalidade`
 * aceita vazio, DATA_UNICA com 1, INTERVALO com 2 e ALTERNATIVAS com 1 ou mais; e
 * `chk_cronograma_intervalo_ordenado` exige início ≤ fim. Um intervalo com só o início
 * preenchido é estado NORMAL de quem está digitando — mandá-lo ao banco daria erro a cada
 * Tab. Então ele fica na tela como "incompleto, não salvo", e só vai quando fecha. Esta função
 * reimplementa a CHECK, e por isso traduz as duas regras como estão no banco (CLAUDE.md §8:
 * a tela que antecipa recusa reimplementa FIELMENTE ou não reimplementa).
 */
import { ETAPAS_SUGERIDAS, type EtapaCronograma, type TipoDeData } from "@/lib/edital-cronograma";

export type SituacaoDoRascunho =
  | { tipo: "vazio" }
  | { tipo: "completo"; datas: string[] }
  | { tipo: "incompleto"; motivo: string }
  | { tipo: "invertido"; motivo: string };

const ehData = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

/** O que o rascunho de uma etapa permite gravar. `datas` são os valores dos campos, vazios inclusos. */
export function situacaoDoRascunho(tipo: TipoDeData, datas: readonly string[]): SituacaoDoRascunho {
  const preenchidas = datas.map((d) => d.trim()).filter(ehData);
  if (preenchidas.length === 0) return { tipo: "vazio" };

  if (tipo === "DATA_UNICA") return { tipo: "completo", datas: [preenchidas[0]] };

  if (tipo === "INTERVALO") {
    const [inicio, fim] = [datas[0]?.trim() ?? "", datas[1]?.trim() ?? ""];
    if (!ehData(inicio)) return { tipo: "incompleto", motivo: "falta a data de início" };
    if (!ehData(fim)) return { tipo: "incompleto", motivo: "falta a data de fim" };
    // ISO compara como texto na mesma ordem do calendário — é o `datas[1] <= datas[2]` da CHECK.
    if (fim < inicio) return { tipo: "invertido", motivo: "o intervalo termina antes de começar" };
    return { tipo: "completo", datas: [inicio, fim] };
  }

  // ALTERNATIVAS: os dias oferecidos, em ordem e sem repetição.
  return { tipo: "completo", datas: [...new Set(preenchidas)].sort() };
}

/**
 * Os campos que a forma pede, aproveitando o que já foi digitado.
 *
 * ⚠️ Trocar a forma NÃO apaga o que o banco tem: o rascunho convertido só é gravado se
 * ficar completo (ver `situacaoDoRascunho`). De datas alternativas para data única fica o
 * primeiro dia — e os outros somem DA TELA, à vista de quem trocou.
 */
export function camposDaForma(tipo: TipoDeData, datas: readonly string[]): string[] {
  const d = [...datas];
  if (tipo === "DATA_UNICA") return [d.find((x) => x.trim()) ?? ""];
  if (tipo === "INTERVALO") {
    const cheias = d.filter((x) => x.trim());
    return [cheias[0] ?? "", cheias[1] ?? ""];
  }
  const cheias = d.filter((x) => x.trim());
  return cheias.length ? cheias : [""];
}

export interface LinhaDoFormulario<E extends EtapaCronograma> {
  /** Chave estável para o React: a da etapa sugerida, ou o id da etapa própria. */
  chaveDaLinha: string;
  nome: string;
  tipoSugerido: TipoDeData;
  /** Posição na ordem do certame — vira `ordem` quando a etapa é criada. */
  ordem: number;
  chave: string | null;
  gravada: E | null;
}

/**
 * As 22 etapas sugeridas, na ordem do certame, cada uma com a linha gravada se houver; depois
 * as etapas gravadas que não são sugeridas (chave própria ou nula), para não sumirem da tela.
 *
 * ⚠️ Se o banco tiver DUAS linhas da mesma chave (nada no banco impede hoje), a primeira fica
 * na linha da sugerida e a segunda aparece embaixo, como etapa à parte — visível, e não
 * escondida atrás da primeira.
 */
export function linhasDoFormulario<E extends EtapaCronograma & { id: string }>(etapas: readonly E[]): LinhaDoFormulario<E>[] {
  const usadas = new Set<string>();
  const sugeridas = ETAPAS_SUGERIDAS.map((s, i) => {
    const gravada = etapas.find((e) => e.chave === s.chave) ?? null;
    if (gravada) usadas.add(gravada.id);
    return { chaveDaLinha: s.chave, nome: s.nome, tipoSugerido: s.tipo, ordem: i, chave: s.chave, gravada };
  });
  const proprias = etapas
    .filter((e) => !usadas.has(e.id))
    .map((e) => ({
      chaveDaLinha: e.id, nome: e.nome_evento, tipoSugerido: e.tipo, ordem: e.ordem,
      chave: e.chave, gravada: e,
    }));
  return [...sugeridas, ...proprias];
}
