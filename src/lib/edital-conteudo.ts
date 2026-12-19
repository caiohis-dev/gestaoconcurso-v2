/**
 * O conteúdo programático — as ementas do Anexo, e o cruzamento com as provas.
 *
 * 🎯 **O defeito que esta fatia detectava está publicado.** No Edital 003/2026:
 *
 * | onde | como está escrito | ocorrências |
 * |---|---|---|
 * | corpo (itens 11.2, 11.3, 13.5.1) | `Legislação do SUS` | 3 |
 * | Anexo I | `LESGISLAÇÃO DO SUS` | 2 |
 *
 * A prova cobrava uma disciplina e o anexo descrevia outra, de nome diferente.
 *
 * 🔵 **Desde a etapa 6 da Prova Objetiva nova (2026-12-18) esse defeito é IMPOSSÍVEL**: a ementa
 * aponta para a ÁREA de prova por FK (`conteudo_programatico.area_id`, migration 20261218232939),
 * e o nome que sai no anexo é o da área — o mesmo das colunas do Quadro II. Até ali o nome era
 * digitado, e o cruzamento por nome sem acento era a única defesa.
 *
 * O que sobra para conferir é a COBERTURA, nas duas direções, por cargo: cada área da prova do
 * cargo tem ementa (comum ou dele), e nenhuma ementa descreve área que a prova não cobra.
 */
import type { DadosDasProvas } from "@/lib/edital-provas";

export interface Ementa {
  id: string;
  cargo_id: string | null;
  aplica_a_todos_os_cargos: boolean;
  area_id: string;
  texto_ementa: string;
}

/** Um cargo do Quadro I, com as áreas da prova dele (vazio se não está em prova). */
export interface CargoNaProva {
  cargo_id: string;
  nomeDoCargo: string;
  /** Ids das áreas da prova do cargo, na ordem do cadastro. Vazio = cargo sem prova. */
  areas: string[];
}

export interface AvisoConteudo {
  severidade: "erro" | "aviso";
  regra: string;
  mensagem: string;
}

/** O que a conferência precisa: as ementas, as provas do edital e os cargos do Quadro I. */
export interface EntradaDoConteudo {
  ementas: readonly Ementa[];
  provas: DadosDasProvas;
  cargosDoEdital: readonly { id: string; cargo_id: string; cargo_nome: string }[];
}

/** Cada cargo do Quadro I com as áreas da prova dele. A ementa pende do cargo do CATÁLOGO. */
export function cargosNasProvas(
  provas: DadosDasProvas,
  cargosDoEdital: EntradaDoConteudo["cargosDoEdital"],
): CargoNaProva[] {
  const ordemDaArea = new Map(provas.areas.map((a) => [a.id, a.ordem]));
  return cargosDoEdital.map((ec) => {
    const prova = provas.cargosNasProvas.find((v) => v.edital_cargo_id === ec.id)?.prova_id;
    const areas = prova === undefined ? [] : provas.areasNasProvas
      .filter((x) => x.prova_id === prova)
      .map((x) => x.area_id)
      .sort((a, b) => (ordemDaArea.get(a) ?? 0) - (ordemDaArea.get(b) ?? 0));
    return { cargo_id: ec.cargo_id, nomeDoCargo: ec.cargo_nome, areas };
  });
}

/** As ementas que valem para um cargo: as comuns mais as dele. */
export const ementasDoCargo = (ementas: readonly Ementa[], cargoId: string) =>
  ementas.filter((e) => e.aplica_a_todos_os_cargos || e.cargo_id === cargoId);

/**
 * A cobertura por cargo: quais áreas da prova do cargo já têm ementa e quais não — o que
 * impede o anexo sair incompleto. Cargo sem prova não entra (quem acusa é o portão da prova).
 */
export function coberturaPorCargo(
  cargos: readonly CargoNaProva[],
  ementas: readonly Ementa[],
  nomeDaArea: (id: string) => string,
): { cargo_id: string; nomeDoCargo: string; comEmenta: string[]; semEmenta: string[] }[] {
  return cargos.filter((c) => c.areas.length > 0).map((c) => {
    const comEmentaIds = new Set(ementasDoCargo(ementas, c.cargo_id).map((e) => e.area_id));
    return {
      cargo_id: c.cargo_id,
      nomeDoCargo: c.nomeDoCargo,
      comEmenta: c.areas.filter((a) => comEmentaIds.has(a)).map(nomeDaArea),
      semEmenta: c.areas.filter((a) => !comEmentaIds.has(a)).map(nomeDaArea),
    };
  });
}

/** Área da prova do cargo sem ementa no anexo — o anexo incompleto. */
function conferirCobertura(cargos: readonly CargoNaProva[], ementas: readonly Ementa[], nomeDaArea: (id: string) => string): AvisoConteudo[] {
  return coberturaPorCargo(cargos, ementas, nomeDaArea).flatMap((c) =>
    c.semEmenta.length === 0 ? [] : [{
      severidade: "erro" as const,
      regra: "area-sem-ementa",
      mensagem: `${c.nomeDoCargo}: ${c.semEmenta.join(", ")} — está na prova do cargo e não tem ementa no anexo. O candidato é cobrado em algo que o edital não descreve.`,
    }],
  );
}

/**
 * Ementa que descreve área que a prova não cobra: a de cargo, numa área fora da prova DELE (ou
 * de cargo sem prova, ou fora do Quadro I); a comum, numa área que NENHUMA prova usa.
 */
function conferirEmentasForaDaProva(
  ementas: readonly Ementa[],
  cargos: readonly CargoNaProva[],
  provas: DadosDasProvas,
  nomeDaArea: (id: string) => string,
): AvisoConteudo[] {
  const usadas = new Set(provas.areasNasProvas.map((x) => x.area_id));
  // ⭐ Nenhuma prova com área ainda: não há o que cruzar. Acusar toda ementa de "fora da prova"
  // seria acusar a ordem em que o usuário decidiu trabalhar (era a mesma escolha com a matriz).
  if (usadas.size === 0) return [];
  return ementas.flatMap((e) => {
    const area = nomeDaArea(e.area_id);
    if (e.aplica_a_todos_os_cargos) {
      return usadas.has(e.area_id) ? [] : [{
        severidade: "erro" as const,
        regra: "ementa-comum-sem-prova",
        mensagem: `"${area}" tem ementa comum a todos os cargos e não está em nenhuma prova. O anexo descreveria uma área que ninguém faz.`,
      }];
    }
    const cargo = cargos.find((c) => c.cargo_id === e.cargo_id);
    if (cargo?.areas.includes(e.area_id)) return [];
    const onde = !cargo
      ? "um cargo que não está no Quadro de Cargos"
      : cargo.areas.length === 0
        ? `${cargo.nomeDoCargo}, que não está em nenhuma prova`
        : `${cargo.nomeDoCargo}, e a prova desse cargo não tem essa área`;
    return [{
      severidade: "erro" as const,
      regra: "ementa-fora-da-prova",
      mensagem: `"${area}" tem ementa para ${onde}.`,
    }];
  });
}

/**
 * Ementa comum DUPLICADA como específica, com o mesmo texto.
 *
 * ⚠️ AVISO, não erro: o Edital 003 faz isso (Português idêntico byte a byte nos dois
 * cargos), e é redundância do documento, não incoerência. Mas é ela que propaga erro de
 * digitação — o `LESGISLAÇÃO` aparece duas vezes exatamente por isso.
 */
function conferirRepeticoes(ementas: readonly Ementa[], nomeDaArea: (id: string) => string): AvisoConteudo[] {
  const comuns = new Map(ementas.filter((e) => e.aplica_a_todos_os_cargos).map((e) => [e.area_id, e]));
  return ementas.flatMap((e) => {
    if (e.aplica_a_todos_os_cargos) return [];
    const comum = comuns.get(e.area_id);
    if (!comum || comum.texto_ementa.trim() !== e.texto_ementa.trim()) return [];
    return [{
      severidade: "aviso" as const,
      regra: "ementa-repetida-identica",
      mensagem: `"${nomeDaArea(e.area_id)}" está como ementa comum e repetida por cargo, com o texto idêntico. Duas cópias do mesmo texto divergem na primeira correção feita só numa delas.`,
    }];
  });
}

export function conferirConteudo(entrada: EntradaDoConteudo): AvisoConteudo[] {
  const { ementas, provas } = entrada;
  // 🔴 Nada a conferir num anexo que ainda não começou. Acusar aqui encheria o painel
  // desde o primeiro minuto de um edital novo, e quem o vê aprende a ignorá-lo.
  if (ementas.length === 0) return [];

  const nomes = new Map(provas.areas.map((a) => [a.id, a.nome]));
  const nomeDaArea = (id: string) => nomes.get(id) ?? "(área removida)";
  const cargos = cargosNasProvas(provas, entrada.cargosDoEdital);
  return [
    ...conferirCobertura(cargos, ementas, nomeDaArea),
    ...conferirEmentasForaDaProva(ementas, cargos, provas, nomeDaArea),
    ...conferirRepeticoes(ementas, nomeDaArea),
  ];
}
