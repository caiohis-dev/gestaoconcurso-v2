/**
 * CEP do colaborador — `colaboradores.colab_cep` é `text` desde 2026-11-28 (migration
 * `20261128233944`). Antes era `bigint`, que apagava o zero à esquerda de um CEP como
 * 01310-100.
 *
 * 🔴 **Quem decide é o banco:** o trigger `check_colab_cep_oito_digitos` (SQLSTATE `CE001`)
 * recusa CEP com outro tamanho que não 8 dígitos — mas SÓ quando o CEP é NOVO ou MUDOU. Os
 * 25 CEPs tortos que já existiam (todos começando com 27, faltando ou sobrando um dígito)
 * ficam até o próprio colaborador corrigi-los, e não travam a edição dos outros campos.
 *
 * `cepRecusado` é o ESPELHO FIEL dessa regra, para a tela avisar no campo antes de ir ao
 * banco (CLAUDE.md §8: se a tela antecipa a recusa, reimplementa a regra inteira — aqui,
 * inclusive a exceção do CEP que não mudou).
 *
 * ⚠️ Nunca complete com zero: `2727356` (Volta Redonda, faltando um dígito) viraria
 * `02727356`, um CEP de São Paulo — calado.
 */

export const MENSAGEM_CEP_INVALIDO = "CEP inválido: informe os 8 dígitos, só números (ex.: 27255000).";

/** Só os dígitos do que veio (texto, número de planilha, máscara); vazio vira `null`. */
export function cepDigitos(valor: unknown): string | null {
  if (valor === null || valor === undefined) return null;
  const digitos = String(valor).replace(/\D/g, "");
  return digitos === "" ? null : digitos;
}

/**
 * `true` quando o banco vai recusar este CEP.
 *
 * @param novo o CEP a gravar, já em dígitos (`null` = vazio)
 * @param anterior o CEP gravado hoje; `undefined` = cadastro novo
 */
export function cepRecusado(novo: string | null, anterior?: string | null): boolean {
  if (novo === null) return false;
  if (anterior !== undefined && novo === anterior) return false;
  return !/^\d{8}$/.test(novo);
}
