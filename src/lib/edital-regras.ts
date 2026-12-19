/**
 * As REGRAS do edital: respostas Sim/Não que decidem se um artigo sai no documento (2026-12-18,
 * modelo 1.4).
 *
 * 🔴 **Por que existe.** Até aqui, 15 das 16 chaves das telas do edital não mudavam nada no
 * documento: o texto do modelo era literal. Quem desligava "Exige rubrica em todas as folhas"
 * via a chave desligada e o edital publicado seguia exigindo a rubrica. A tela dizia uma coisa e
 * o documento, outra.
 *
 * **O mecanismo é o da E12, estendido.** O artigo leva `depende_da_regra` (no modelo,
 * `soComRegra`), uma expressão de uma ou mais regras separadas por vírgula, cada uma podendo
 * vir negada por `!`. Exemplos: `pcd_rubrica_todas_folhas`, `!prorrogavel`,
 * `isencao_doador,!isencao_redome_ano_vigente`. Quando a FRASE muda conforme a resposta, o
 * modelo traz dois artigos alternativos, um para cada resposta, e só um sai.
 *
 * Três estados, e cada um contra uma perda calada:
 *  - todos os termos verdadeiros → o artigo SAI;
 *  - algum termo falso → o artigo e os filhos SAEM DO DOCUMENTO, sem ocupar número;
 *  - algum termo NÃO RESPONDIDO (e nenhum falso) → o artigo FICA, e o portão acusa
 *    `regra-nao-declarada` como erro. 🔴 Decisão do usuário (2026-12-18): o artigo fica e
 *    aparece como pendência. Tirá-lo seria decidir pelo autor; e, com os dois alternativos
 *    no documento, o erro impede publicar um edital que diz as duas coisas.
 *
 * Regra DESCONHECIDA não tira artigo nenhum (o linter acusa `depende-de-regra-desconhecida`),
 * pelo mesmo motivo da E12: um erro de digitação o tiraria para sempre.
 *
 * Os valores viajam no mapa de `{{campo:}}` (`useCamposDoEdital`), com a chave `regra:<nome>` e
 * o valor `sim` ou `nao`. Assim chegam à montagem, ao portão e à exportação pelo mesmo caminho,
 * sem um argumento novo em cada um.
 */

export interface RegraDoEdital {
  chave: string;
  /** A pergunta como a tela a mostra. */
  rotulo: string;
  /** Onde se responde — para a mensagem do portão mandar o autor ao lugar certo. */
  ondeSeResponde: string;
}

export const REGRAS_DO_EDITAL: readonly RegraDoEdital[] = [
  { chave: "prorrogavel", rotulo: "Prorrogável por igual período", ondeSeResponde: "Dados do edital → Validade" },
  { chave: "pcd_laudo_indeterminado", rotulo: "Aceita laudo com validade indeterminada", ondeSeResponde: "Das Vagas Reservadas às Pessoas com Deficiência" },
  { chave: "pcd_rubrica_todas_folhas", rotulo: "Exige rubrica em todas as folhas do envelope", ondeSeResponde: "Das Vagas Reservadas às Pessoas com Deficiência" },
  { chave: "cotas_autodeclaracao_datada", rotulo: "Exige autodeclaração original, datada e assinada", ondeSeResponde: "Das Vagas Reservadas aos Negros" },
  { chave: "lactante_compensacao", rotulo: "Compensa o tempo de amamentação", ondeSeResponde: "Das Condições Especiais para a Prova" },
  { chave: "lactante_acompanhante", rotulo: "Exige acompanhante maior de idade para a guarda da criança", ondeSeResponde: "Das Condições Especiais para a Prova" },
  { chave: "isencao_cadunico", rotulo: "Isenção pelo CadÚnico", ondeSeResponde: "Da Isenção da Taxa de Inscrição" },
  { chave: "isencao_doador", rotulo: "Isenção para doador de sangue ou medula", ondeSeResponde: "Da Isenção da Taxa de Inscrição" },
  { chave: "isencao_eleitoral", rotulo: "Isenção por serviço eleitoral", ondeSeResponde: "Da Isenção da Taxa de Inscrição" },
  { chave: "isencao_redome_ano_vigente", rotulo: "REDOME exige carteira do ano vigente", ondeSeResponde: "Da Isenção da Taxa de Inscrição" },
  { chave: "isencao_documentacao_um_cargo", rotulo: "A documentação vale para um cargo apenas", ondeSeResponde: "Da Isenção da Taxa de Inscrição" },
  { chave: "titulos_apenas_classificatorio", rotulo: "Apenas classificatório", ondeSeResponde: "Da Prova de Títulos" },
  { chave: "titulos_historico_escolar", rotulo: "Exige histórico escolar", ondeSeResponde: "Da Prova de Títulos" },
  { chave: "titulos_reconhecimento_mec", rotulo: "Exige reconhecimento MEC/CNE", ondeSeResponde: "Da Prova de Títulos" },
  { chave: "titulos_traducao_juramentada", rotulo: "Exige tradução juramentada", ondeSeResponde: "Da Prova de Títulos" },
  { chave: "titulos_revalidacao_diploma", rotulo: "Exige revalidação de diploma estrangeiro", ondeSeResponde: "Da Prova de Títulos" },
  // 🔵 Modelo 1.6 (2026-12-18): a regra geral da Prova Objetiva nova.
  { chave: "prova_permite_zerar_area", rotulo: "Pode zerar uma área", ondeSeResponde: "Da Prova Objetiva → Regra geral do concurso" },
];

export const REGRA_POR_CHAVE = new Map(REGRAS_DO_EDITAL.map((r) => [r.chave, r]));

/** A chave da regra no mapa de valores de campo. */
export const chaveNoMapa = (regra: string) => `regra:${regra}`;

/** O formato que a CHECK do banco aceita — o mesmo, para o teste conferir os dois. */
export const FORMATO_DA_EXPRESSAO = /^!?[a-z0-9_]+(,!?[a-z0-9_]+)*$/;

export interface TermoDaRegra {
  regra: string;
  negada: boolean;
}

export function termosDaExpressao(expr: string): TermoDaRegra[] {
  return expr.split(",").map((t) => (t.startsWith("!") ? { regra: t.slice(1), negada: true } : { regra: t, negada: false }));
}

export type Avaliacao =
  | { estado: "sai" }
  | { estado: "fora"; termo: TermoDaRegra }
  | { estado: "nao_declarada"; termos: TermoDaRegra[] }
  | { estado: "desconhecida"; termos: TermoDaRegra[] };

/**
 * Avalia a expressão contra o mapa de valores. `valores` ausente (ainda carregando) = nada
 * declarado: o artigo fica, e quem chama não acusa nada antes de ter os dados.
 *
 * Ordem: regra desconhecida vence (o artigo fica, é defeito do modelo); depois o termo FALSO
 * (tira o artigo, mesmo que outro termo esteja sem resposta — falso em um basta); por fim o não
 * respondido.
 */
export function avaliarRegra(expr: string, valores: ReadonlyMap<string, string> | undefined): Avaliacao {
  const termos = termosDaExpressao(expr);
  const desconhecidas = termos.filter((t) => !REGRA_POR_CHAVE.has(t.regra));
  if (desconhecidas.length > 0) return { estado: "desconhecida", termos: desconhecidas };
  const semResposta: TermoDaRegra[] = [];
  for (const t of termos) {
    const v = valores?.get(chaveNoMapa(t.regra));
    if (v !== "sim" && v !== "nao") { semResposta.push(t); continue; }
    if ((v === "sim") === t.negada) return { estado: "fora", termo: t };
  }
  return semResposta.length > 0 ? { estado: "nao_declarada", termos: semResposta } : { estado: "sai" };
}

/** "Exige rubrica… = Não" — para a tela e o portão nomearem o motivo. */
export function descreverTermo(t: TermoDaRegra): string {
  const rotulo = REGRA_POR_CHAVE.get(t.regra)?.rotulo ?? t.regra;
  return `${rotulo} = ${t.negada ? "Não" : "Sim"}`;
}

export function descreverExpressao(expr: string): string {
  return termosDaExpressao(expr).map(descreverTermo).join(" e ");
}

// ── De onde vêm os valores ────────────────────────────────────────────────────────────────

const simNao = (v: boolean | null | undefined): string | undefined => (v === true ? "sim" : v === false ? "nao" : undefined);

export interface DadosDasRegras {
  edital: { prorrogavel?: boolean | null } | null | undefined;
  pcd: { aceita_laudo_indeterminado?: boolean | null; obriga_rubrica_todas_folhas?: boolean | null } | null | undefined;
  cotas: { exige_autodeclaracao_datada_assinada?: boolean | null } | null | undefined;
  lactantes: { permite_compensacao_tempo?: boolean | null; exige_acompanhante_maior?: boolean | null } | null | undefined;
  criterios: readonly { tipo_criterio: string; redome_exige_ano_vigente?: boolean | null }[];
  configDeInscricao: { documentacao_isencao_vale_para_um_cargo?: boolean | null } | null | undefined;
  titulos: {
    carater_classificatorio?: boolean | null;
    exige_historico_escolar?: boolean | null;
    exige_reconhecimento_mec_cne?: boolean | null;
    exige_traducao_juramentada?: boolean | null;
    exige_revalidacao_diploma_estrangeiro?: boolean | null;
  } | null | undefined;
  /** 🔵 1.6: `edital_regra_prova_objetiva` (uma linha por edital; null = ninguém preencheu). */
  provaObjetiva?: { permite_zerar_area?: boolean | null } | null;
}

/**
 * Os pares `regra:<nome>` → `sim`/`nao` deste edital. Regra sem resposta NÃO entra no mapa.
 *
 * ⚠️ Os critérios de isenção são PRESENÇA de linha, não coluna: com nenhum critério marcado, os
 * três ficam SEM RESPOSTA (e não "não"). Senão, um edital recém-criado tiraria do documento
 * todos os requisitos de isenção e deixaria o caput "atenda a um dos requisitos abaixo:" sem
 * nada abaixo — calado. Com pelo menos um marcado, os desmarcados são "não" de verdade.
 */
export function paresDasRegras(d: DadosDasRegras): [string, string][] {
  const temCriterio = d.criterios.length > 0;
  const criterio = (tipo: string) => (temCriterio ? (d.criterios.some((c) => c.tipo_criterio === tipo) ? "sim" : "nao") : undefined);
  const doador = d.criterios.find((c) => c.tipo_criterio === "DOADOR_SANGUE_OU_MEDULA");
  const pares: [string, string | undefined][] = [
    ["prorrogavel", simNao(d.edital?.prorrogavel)],
    ["pcd_laudo_indeterminado", simNao(d.pcd?.aceita_laudo_indeterminado)],
    ["pcd_rubrica_todas_folhas", simNao(d.pcd?.obriga_rubrica_todas_folhas)],
    ["cotas_autodeclaracao_datada", simNao(d.cotas?.exige_autodeclaracao_datada_assinada)],
    ["lactante_compensacao", simNao(d.lactantes?.permite_compensacao_tempo)],
    ["lactante_acompanhante", simNao(d.lactantes?.exige_acompanhante_maior)],
    ["isencao_cadunico", criterio("CADUNICO")],
    ["isencao_doador", criterio("DOADOR_SANGUE_OU_MEDULA")],
    ["isencao_eleitoral", criterio("SERVICO_ELEITORAL")],
    ["isencao_redome_ano_vigente", simNao(doador?.redome_exige_ano_vigente)],
    ["isencao_documentacao_um_cargo", simNao(d.configDeInscricao?.documentacao_isencao_vale_para_um_cargo)],
    ["titulos_apenas_classificatorio", simNao(d.titulos?.carater_classificatorio)],
    ["titulos_historico_escolar", simNao(d.titulos?.exige_historico_escolar)],
    ["titulos_reconhecimento_mec", simNao(d.titulos?.exige_reconhecimento_mec_cne)],
    ["titulos_traducao_juramentada", simNao(d.titulos?.exige_traducao_juramentada)],
    ["titulos_revalidacao_diploma", simNao(d.titulos?.exige_revalidacao_diploma_estrangeiro)],
    ["prova_permite_zerar_area", simNao(d.provaObjetiva?.permite_zerar_area)],
  ];
  return pares.flatMap(([k, v]) => (v ? [[chaveNoMapa(k), v] as [string, string]] : []));
}
