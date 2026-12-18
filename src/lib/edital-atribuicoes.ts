/**
 * O capítulo "Das Atribuições dos Cargos" GERADO (modelo 1.5, 2026-12-18).
 *
 * Pedido do usuário: *"ao inserir os cargos, o sistema importe as atribuições no formato que o
 * edital padrão prevê"*. O edital guarda a própria CÓPIA da descrição sumária e das atribuições
 * de cada cargo (migration 20261218155620 — importada do cadastro na inclusão, editável no
 * edital, sem ligação com o cadastro depois). Este módulo transforma o artigo `tipo = 'gerado'`
 * em artigos comuns, um bloco por cargo do Quadro I, no formato do molde que o modelo trazia
 * até a 1.4:
 *
 *     3.1. **NOME DO CARGO**                  item, nível 0
 *          Descrição sumária.                 prosa
 *          3.1.1. Atribuições:                item, nível 1
 *                 a) primeira atribuição      alínea, nível 2
 *
 * 🔴 A expansão roda ANTES da numeração (em `montarEditalCompleto`), e por isso número, letra,
 * âncora, quadro e exportação não precisam saber que o artigo foi gerado: para eles, são
 * artigos como os outros.
 *
 * Cargo sem descrição: o parágrafo não sai. Cargo sem atribuição: "Atribuições:" não sai. O
 * portão acusa os dois pelo nome (`pendenciasDasAtribuicoes`), e um Quadro I vazio também.
 *
 * ⚠️ A ORDEM dos blocos é a dos cargos recebidos, que é a do Quadro I — alfabética pelo nome
 * (decisão do usuário, 18/12), aplicada em `useEditalCargos` por `cargosEmOrdem`. Um lugar só
 * ordena, para o Quadro I e os blocos nunca divergirem.
 */
import type { ItemBruto } from "@/lib/edital-itens";

/** A fonte do único artigo gerado que existe hoje (`chk_edital_item_gerado_de`). */
export const GERADO_DE_ATRIBUICOES = "atribuicoes_dos_cargos";

/** O que o edital guarda de cada cargo e interessa ao bloco. */
export interface CargoDoBloco {
  /** `edital_cargos.id` */
  id: string;
  cargo_nome: string;
  descricao_sumaria: string | null;
}

/** Uma linha de `edital_cargo_atribuicoes`. */
export interface AtribuicaoDoEdital {
  id: string;
  edital_cargo_id: string;
  texto: string;
  ordem: number;
}

export interface DadosDasAtribuicoes {
  /** Na ordem do Quadro I. */
  cargos: readonly CargoDoBloco[];
  atribuicoes: readonly AtribuicaoDoEdital[];
}

/**
 * A ordem do Quadro I e dos blocos: alfabética pelo nome que o edital guarda, em pt-BR (acento
 * não joga "Álgebra" para o fim). O `id` desempata dois nomes iguais, para a ordem ser estável.
 *
 * 🔵 Até 2026-12-18 não havia ordem nenhuma: a consulta vinha sem `ORDER BY`, e o Postgres não
 * garante ordem — salvar uma vaga podia embaralhar o Quadro I do documento.
 */
export function cargosEmOrdem<T extends { id: string; cargo_nome: string }>(cargos: readonly T[]): T[] {
  return [...cargos].sort(
    (a, b) => a.cargo_nome.localeCompare(b.cargo_nome, "pt-BR", { sensitivity: "base" }) || a.id.localeCompare(b.id),
  );
}

/** As atribuições de um cargo, em ordem. */
function atribuicoesDo(dados: DadosDasAtribuicoes, editalCargoId: string): AtribuicaoDoEdital[] {
  return dados.atribuicoes
    .filter((a) => a.edital_cargo_id === editalCargoId)
    .sort((a, b) => a.ordem - b.ordem || a.id.localeCompare(b.id));
}

/** Os artigos que UM artigo gerado vira. Os ids são derivados, estáveis entre montagens. */
function blocosDoArtigo<T extends ItemBruto>(gerado: T, dados: DadosDasAtribuicoes): ItemBruto[] {
  const artigo = (sufixo: string, tipo: "item" | "prosa", nivel: number, texto: string): ItemBruto => ({
    id: `${gerado.id}:${sufixo}`,
    capitulo_chave: gerado.capitulo_chave,
    ordem: gerado.ordem,
    nivel,
    tipo,
    texto,
    ancora: null,
    quadro_fonte: null,
    created_at: gerado.created_at,
  });
  return dados.cargos.flatMap((cargo) => {
    const lista = atribuicoesDo(dados, cargo.id);
    return [
      artigo(`${cargo.id}:nome`, "item", 0, `**${cargo.cargo_nome}**`),
      ...(cargo.descricao_sumaria ? [artigo(`${cargo.id}:descricao`, "prosa", 0, cargo.descricao_sumaria)] : []),
      ...(lista.length > 0 ? [artigo(`${cargo.id}:rotulo`, "item", 1, "Atribuições:")] : []),
      ...lista.map((a) => artigo(`${cargo.id}:${a.id}`, "item", 2, a.texto)),
    ];
  });
}

/**
 * Troca cada artigo gerado pelos blocos dele, mantendo a posição. Espera a lista JÁ ordenada
 * e já filtrada (`itensQueSaem`): os blocos herdam a `ordem` do artigo gerado, e reordenar
 * depois os embaralharia.
 *
 * Sem `dados` (ainda carregando, ou montagem sem o dado dos quadros), o artigo gerado não
 * vira nada — ele não tem texto que se publique, e a legenda não pode vazar para o documento.
 */
export function expandirArtigosGerados<T extends ItemBruto>(
  itens: readonly T[],
  dados: DadosDasAtribuicoes | undefined,
): (T | ItemBruto)[] {
  return itens.flatMap((item) => {
    if (item.tipo !== "gerado") return [item];
    if (!dados || item.gerado_de !== GERADO_DE_ATRIBUICOES) return [];
    return blocosDoArtigo(item, dados);
  });
}

export interface PendenciaDasAtribuicoes {
  regra: "atribuicoes-sem-cargo" | "cargo-sem-descricao" | "cargo-sem-atribuicao";
  mensagem: string;
}

/**
 * O que falta para o capítulo gerado sair completo. As três são ERRO no portão: o bloco
 * incompleto sairia publicado sem ninguém notar, como um `{{redigir:}}` esquecido.
 */
export function pendenciasDasAtribuicoes(tituloDoCapitulo: string, dados: DadosDasAtribuicoes): PendenciaDasAtribuicoes[] {
  if (dados.cargos.length === 0) {
    return [{
      regra: "atribuicoes-sem-cargo",
      mensagem: `Em "${tituloDoCapitulo}", os blocos são gerados a partir do Quadro de Cargos, e ele não tem nenhum cargo — o capítulo sairia vazio.`,
    }];
  }
  return dados.cargos.flatMap((cargo): PendenciaDasAtribuicoes[] => [
    ...(cargo.descricao_sumaria
      ? []
      : [{
          regra: "cargo-sem-descricao" as const,
          mensagem: `Em "${tituloDoCapitulo}", o cargo "${cargo.cargo_nome}" está sem descrição sumária neste edital — o bloco dele sairia sem o parágrafo de abertura.`,
        }]),
    ...(atribuicoesDo(dados, cargo.id).length > 0
      ? []
      : [{
          regra: "cargo-sem-atribuicao" as const,
          mensagem: `Em "${tituloDoCapitulo}", o cargo "${cargo.cargo_nome}" não tem nenhuma atribuição neste edital — o bloco dele sairia sem a lista.`,
        }]),
  ]);
}
