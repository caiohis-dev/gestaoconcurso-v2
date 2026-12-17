/**
 * 🔴 E13 (2026-12-17) — edição grava SÓ a coluna que mudou.
 *
 * Os editores do módulo Editais salvam campo a campo, no `onBlur` ou no clique. Até aqui
 * cada um mandava a linha inteira (`salvar({ ...linha, campo })`), montada com o que a
 * tela leu por último. Se o segundo campo sai antes de o primeiro voltar do banco, o
 * segundo envio carrega o valor ANTIGO do primeiro e o desfaz — sem erro, sem aviso.
 * O gesto é o mais comum de todos: digitar e apertar Tab duas vezes, ou digitar e clicar
 * num interruptor da mesma linha. Medido no navegador em 9 telas: perdia em todas.
 *
 * O PostgREST só escreve as colunas presentes no corpo, então mandar `{ id, coluna }`
 * basta para que duas gravações seguidas não se pisem. É o mesmo desenho do
 * `QuadroDeCargos` (E10).
 *
 * `Edicao<T>` é o formato de uma edição; o formato da criação fica a cargo de cada hook,
 * porque só ele sabe quais colunas o banco exige numa linha nova.
 */
export type Edicao<T> = Partial<T> & { id: string };

/** Distingue edição (tem `id`) de criação. É um type guard: no `else` sobra a criação. */
export const ehEdicao = (linha: { id?: string | null }): linha is { id: string } =>
  typeof linha.id === "string" && linha.id !== "";
