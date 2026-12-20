/**
 * A Prova Objetiva nova (2026-12-18): áreas do edital, provas, e cargos/áreas em cada prova.
 * Funções puras — o banco está na migration 20261218215319, o contrato em
 * `editais/00-modulo.md`, "A Prova Objetiva nova".
 *
 * 🔴 "Prova N" é a POSIÇÃO pela `ordem`, nunca um número gravado (decisão F). Depois de
 * excluir a Prova 2, a antiga Prova 3 passa a ser a 2 — no documento e na tela, juntos.
 */
/**
 * O mínimo de acertos para aprovação, a partir do total e do percentual de corte.
 *
 * 🔵 Mudou de `edital-prova.ts` (a matriz por cargo, aposentada na etapa 6, 2026-12-18) para cá.
 *
 * 🔴 ARREDONDA PARA CIMA — decisão do usuário em 2026-12-17 (M13). O edital diz *"atingir o
 * mínimo de X%"*: quem acerta menos que X% do total não atingiu, então o número impresso tem
 * de ser o primeiro inteiro que chega lá. Até 17/12 era `Math.round`, que imprimia 13 para
 * 40% de 33 — e 13 acertos são 39,4%, abaixo do mínimo que o próprio edital declara. Os três
 * editais reais (50% de 50 e de 70) são exatos e não distinguem as duas regras.
 *
 * O teto direto em ponto flutuante foi MEDIDO contra a conta em inteiros (centésimos): total de
 * 1 a 200 × percentual de 0,01 a 100 com duas casas, o domínio da coluna `numeric(5,2)` — 2
 * milhões de pares, nenhuma diferença. Não há resíduo de representação a contornar aqui.
 */
export function minimoParaAprovacao(total: number | null, percentual: number | null): number | null {
  if (!total || !percentual) return null;
  return Math.ceil((total * percentual) / 100);
}

export interface AreaDoEdital { id: string; nome: string; ordem: number }
export interface ProvaDoEdital { id: string; ordem: number }
export interface CargoNaProva { id: string; prova_id: string; edital_cargo_id: string }
export interface AreaNaProva { id: string; prova_id: string; area_id: string; quantidade_questoes: number | null }
export interface RegraDaProvaObjetiva {
  duracao_minutos: number | null;
  tempo_minimo_permanencia_minutos: number | null;
  tempo_minimo_levar_caderno_minutos: number | null;
  nota_corte_percentual: number | null;
  permite_zerar_area: boolean | null;
}

/** Tudo do capítulo, já em ordem. `regra` é null enquanto ninguém preencheu nada. */
export interface DadosDasProvas {
  areas: AreaDoEdital[];
  provas: ProvaDoEdital[];
  cargosNasProvas: CargoNaProva[];
  areasNasProvas: AreaNaProva[];
  regra: RegraDaProvaObjetiva | null;
}

export const porOrdem = <T extends { ordem: number }>(xs: readonly T[]): T[] =>
  [...xs].sort((a, b) => a.ordem - b.ordem);

/** O número publicado da prova: a posição (1, 2, 3…) na ordem. null se não está na lista. */
export function numeroDaProva(provas: readonly ProvaDoEdital[], id: string): number | null {
  const i = porOrdem(provas).findIndex((p) => p.id === id);
  return i < 0 ? null : i + 1;
}

/**
 * O total da prova é a SOMA das áreas (decisão C) — não existe campo de total.
 * Área ainda sem número não entra na soma: conta em `aDefinir`, para a tela dizer que a
 * soma está incompleta em vez de mostrar um total que parece fechado.
 */
export function totalDaProva(areasDaProva: readonly AreaNaProva[]): { soma: number; aDefinir: number } {
  let soma = 0;
  let aDefinir = 0;
  for (const a of areasDaProva) {
    if (a.quantidade_questoes === null) aDefinir++;
    else soma += a.quantidade_questoes;
  }
  return { soma, aDefinir };
}

/**
 * A lista de ids depois de mover o item `i` uma casa para cima (-1) ou para baixo (+1).
 * Fora dos limites devolve null — o botão fica desabilitado, e nada vai ao banco.
 */
export function moverUmaCasa(ids: readonly string[], i: number, direcao: -1 | 1): string[] | null {
  const j = i + direcao;
  if (i < 0 || i >= ids.length || j < 0 || j >= ids.length) return null;
  const novo = [...ids];
  [novo[i], novo[j]] = [novo[j], novo[i]];
  return novo;
}

/**
 * Traduz as recusas do banco. As mensagens com código próprio (PO003 área em uso, PO004 e
 * PO005 na reordenação) já chegam escritas para o usuário e passam como vieram.
 */
export function mensagemErroProva(mensagem: string): string {
  const regras: [RegExp, string][] = [
    [/edital_areas_prova_nome_key/, "Já existe uma área com esse nome neste edital."],
    [/chk_edital_area_prova_nome/, "O nome da área não pode ficar em branco."],
    [/chk_edital_prova_area_questoes/, "A quantidade de questões tem de ser maior que zero."],
    [/edital_prova_cargos_cargo_key/, "Esse cargo já está em outra prova. Um cargo fica em uma prova só."],
    [/edital_prova_areas_prova_area_key/, "Essa área já está nesta prova."],
    [/chk_regra_prova_permanencia_dentro_da_duracao/, "A permanência mínima não pode passar da duração da prova."],
    [/chk_regra_prova_caderno_dentro_da_duracao/, "O tempo para levar o caderno não pode passar da duração da prova."],
    [/chk_regra_prova_duracao/, "A duração tem de ser maior que zero."],
    [/chk_regra_prova_(permanencia|caderno)\b/, "O tempo não pode ser negativo."],
    [/chk_regra_prova_corte/, "A nota de corte tem de ser maior que 0 e no máximo 100."],
    // 🔵 Etapa 6 (2026-12-18): a ementa e o critério de desempate apontam para a área (RESTRICT).
    [/conteudo_programatico_area_fkey/, "Essa área tem ementa no Conteúdo Programático (Anexo I). Apague ou troque a área da ementa antes de excluí-la."],
    [/criterios_desempate_area_fkey/, "Essa área é critério de desempate. Tire o critério ou troque a área dele antes de excluí-la."],
    [/permission denied|row-level security|Só um administrador/i, "Sem permissão: só um administrador altera a prova objetiva."],
  ];
  for (const [re, texto] of regras) if (re.test(mensagem)) return texto;
  return mensagem;
}

// ── O arrasto (etapa 4, 2026-12-18) ─────────────────────────────────────────────

/** O que se arrasta. `vinculoId`/`provaId` existem quando a peça já está numa prova. */
export type PecaArrastada =
  | { tipo: "cargo"; editalCargoId: string; vinculoId: string | null; provaId: string | null }
  | { tipo: "area"; areaId: string; vinculoId: string | null; provaId: string | null };

/** Onde se solta: um cartão de prova, ou a coluna das peças (= tirar da prova). */
export type Destino = { tipo: "prova"; provaId: string } | { tipo: "pecas" };

/** O que o arrasto grava. "nada" não vai ao banco. */
export type AcaoDoArrasto =
  | { tipo: "nada" }
  | { tipo: "vincularCargo"; provaId: string; editalCargoId: string }
  | { tipo: "moverCargo"; vinculoId: string; provaId: string }
  | { tipo: "tirarCargo"; vinculoId: string }
  | { tipo: "acrescentarArea"; provaId: string; areaId: string }
  | { tipo: "moverArea"; vinculoId: string; provaId: string }
  | { tipo: "tirarArea"; vinculoId: string };

const NADA: AcaoDoArrasto = { tipo: "nada" };

/**
 * Decide o que um arrasto faz (decisões M, N e O): soltar na prova vincula, ou MUDA de prova
 * direto; soltar na coluna das peças tira da prova; soltar no mesmo lugar não faz nada.
 *
 * 🔴 Área que já está na prova de destino → "nada". É a UNIQUE(prova_id, area_id) do banco
 * traduzida FIELMENTE (mesma chave, mesma condição), e só serve para o cartão não acender e o
 * arrasto não gerar uma recusa à toa — quem garante continua sendo o banco.
 * Cargo não precisa disso: um cargo só tem um vínculo, então "já está na prova de destino" é
 * o caso "mesmo lugar".
 */
export function resultadoDoArrasto(
  peca: PecaArrastada | null,
  destino: Destino | null,
  areasNasProvas: readonly AreaNaProva[],
): AcaoDoArrasto {
  if (!peca || !destino) return NADA;
  if (destino.tipo === "pecas") {
    if (!peca.vinculoId) return NADA;
    return peca.tipo === "cargo" ? { tipo: "tirarCargo", vinculoId: peca.vinculoId } : { tipo: "tirarArea", vinculoId: peca.vinculoId };
  }
  if (peca.provaId === destino.provaId) return NADA;
  if (peca.tipo === "cargo") {
    return peca.vinculoId
      ? { tipo: "moverCargo", vinculoId: peca.vinculoId, provaId: destino.provaId }
      : { tipo: "vincularCargo", provaId: destino.provaId, editalCargoId: peca.editalCargoId };
  }
  const jaEsta = areasNasProvas.some((a) => a.prova_id === destino.provaId && a.area_id === peca.areaId);
  if (jaEsta) return NADA;
  return peca.vinculoId
    ? { tipo: "moverArea", vinculoId: peca.vinculoId, provaId: destino.provaId }
    : { tipo: "acrescentarArea", provaId: destino.provaId, areaId: peca.areaId };
}

/** Os cargos do Quadro I que não estão em prova nenhuma — a coluna "Cargos sem prova". */
export function cargosSemProva<T extends { id: string }>(cargos: readonly T[], vinculos: readonly CargoNaProva[]): T[] {
  const comProva = new Set(vinculos.map((v) => v.edital_cargo_id));
  return cargos.filter((c) => !comProva.has(c.id));
}

/** O id do vínculo que ainda NÃO existe no banco (soltura de peça nova, gravação em curso). */
export const VINCULO_EM_CURSO = "em-curso";

/**
 * O quadro como fica DEPOIS da ação que está gravando, e qual vínculo está em trânsito
 * (`emCurso`: o id do vínculo movido, `VINCULO_EM_CURSO` para peça nova, null para "tirar").
 *
 * 🔴 Existe porque o quadro desenhava só o que foi LIDO: entre a soltura e a releitura, a
 * peça voltava para a origem e só depois saltava para a prova — parecia que não tinha ido
 * (2026-12-20). Isto NÃO é gravação otimista: o cache não é tocado. A projeção vive só
 * enquanto a mutação corre; se o banco recusar, ela some e o quadro volta ao que foi lido.
 */
export function comAcaoEmCurso(
  dados: DadosDasProvas,
  acao: AcaoDoArrasto,
): { dados: DadosDasProvas; emCurso: string | null } {
  const { cargosNasProvas: cargos, areasNasProvas: areas } = dados;
  switch (acao.tipo) {
    case "nada":
      return { dados, emCurso: null };
    case "vincularCargo":
      return {
        dados: { ...dados, cargosNasProvas: [...cargos, { id: VINCULO_EM_CURSO, prova_id: acao.provaId, edital_cargo_id: acao.editalCargoId }] },
        emCurso: VINCULO_EM_CURSO,
      };
    case "moverCargo":
      return {
        dados: { ...dados, cargosNasProvas: cargos.map((c) => (c.id === acao.vinculoId ? { ...c, prova_id: acao.provaId } : c)) },
        emCurso: acao.vinculoId,
      };
    case "tirarCargo":
      return { dados: { ...dados, cargosNasProvas: cargos.filter((c) => c.id !== acao.vinculoId) }, emCurso: null };
    case "acrescentarArea":
      return {
        dados: {
          ...dados,
          areasNasProvas: [...areas, { id: VINCULO_EM_CURSO, prova_id: acao.provaId, area_id: acao.areaId, quantidade_questoes: null }],
        },
        emCurso: VINCULO_EM_CURSO,
      };
    case "moverArea":
      return {
        dados: { ...dados, areasNasProvas: areas.map((a) => (a.id === acao.vinculoId ? { ...a, prova_id: acao.provaId } : a)) },
        emCurso: acao.vinculoId,
      };
    case "tirarArea":
      return { dados: { ...dados, areasNasProvas: areas.filter((a) => a.id !== acao.vinculoId) }, emCurso: null };
  }
}

// ── O portão (etapa 5, 2026-12-18) ───────────────────────────────────────────────

export interface AvisoDasProvas { severidade: "erro" | "aviso"; regra: string; mensagem: string }

const CAMPOS_DA_REGRA: [keyof RegraDaProvaObjetiva, string][] = [
  ["duracao_minutos", "duração"],
  ["tempo_minimo_permanencia_minutos", "permanência mínima"],
  ["tempo_minimo_levar_caderno_minutos", "tempo para levar o caderno"],
  ["nota_corte_percentual", "nota de corte"],
];

/**
 * O que o portão acusa no capítulo "Da Prova Objetiva" — tudo ERRO: cada item sai errado ou
 * vazio no documento. Substitui `conferirProva` (das tabelas antigas, por cargo).
 *
 * - "Pode zerar uma área?" sem resposta NÃO está aqui: é regra Sim/Não do modelo 1.6, e quem
 *   acusa é o linter (`regra-nao-declarada`), como todas as outras.
 * - 🔴 Área que nenhuma prova usa é ERRO (decisão S): sairia uma coluna inteira de "—".
 * - Cargo sem prova é acusado aqui e não no quadro, que sai certo para o que tem.
 */
export function conferirProvas(
  dados: DadosDasProvas,
  cargos: readonly { id: string; cargo_nome: string }[],
): AvisoDasProvas[] {
  const avisos: AvisoDasProvas[] = [];
  const erro = (regra: string, mensagem: string) => avisos.push({ severidade: "erro", regra, mensagem });
  const nomeDaArea = new Map(dados.areas.map((a) => [a.id, a.nome]));

  if (dados.areas.length === 0) erro("prova-sem-areas", "Nenhuma área de prova cadastrada.");
  if (dados.provas.length === 0) erro("prova-sem-provas", "Nenhuma prova criada.");

  const semProva = cargosSemProva(cargos, dados.cargosNasProvas).map((c) => c.cargo_nome).sort((a, b) => a.localeCompare(b, "pt-BR"));
  if (semProva.length > 0) erro("cargo-sem-prova", `Cargo sem prova: ${semProva.join(", ")}.`);

  porOrdem(dados.provas).forEach((p, i) => {
    const titulo = `Prova ${i + 1}`;
    const areas = dados.areasNasProvas.filter((a) => a.prova_id === p.id);
    if (!dados.cargosNasProvas.some((c) => c.prova_id === p.id)) erro("prova-sem-cargo", `${titulo} sem cargo.`);
    if (areas.length === 0) erro("prova-sem-area", `${titulo} sem área.`);
    const aDefinir = areas.filter((a) => a.quantidade_questoes === null).map((a) => nomeDaArea.get(a.area_id) ?? "(área)");
    if (aDefinir.length > 0) erro("questoes-a-definir", `${titulo}: questões a definir em ${aDefinir.join(", ")}.`);
  });

  for (const a of dados.areas) {
    if (!dados.areasNasProvas.some((x) => x.area_id === a.id)) {
      erro("area-sem-prova", `A área ${a.nome} não está em nenhuma prova — sairia uma coluna inteira de "—" no quadro.`);
    }
  }

  const faltam = CAMPOS_DA_REGRA.filter(([campo]) => dados.regra?.[campo] == null).map(([, nome]) => nome);
  if (faltam.length > 0) erro("regra-geral-incompleta", `Regra geral do concurso: falta ${faltam.join(", ")}.`);
  return avisos;
}
