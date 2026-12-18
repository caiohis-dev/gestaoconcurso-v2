/**
 * O cargo DENTRO do edital: a cópia de nome, escolaridade e conselho que o banco grava em
 * `edital_cargos` na inclusão (migration `20261218101146`, decisão do usuário 2026-12-18).
 *
 * Mudar o cargo no catálogo NÃO muda o edital. Estas funções servem ao Quadro de Cargos para
 * MOSTRAR a cópia e para COMPARAR com o cadastro — a comparação é o que acende o botão
 * "Puxar do cadastro". O catálogo nunca é usado como o nome do edital.
 */
import type { Cargo } from "@/hooks/useCargos";
import type { EditalCargo } from "@/hooks/useEditalCargos";

const ROTULO_DA_ESCOLARIDADE: Record<string, string> = {
  FUNDAMENTAL: "Ensino Fundamental",
  MEDIO: "Ensino Médio",
  TECNICO: "Técnico",
  SUPERIOR: "Superior",
};

export function rotuloDaEscolaridade(v: string | null): string {
  return v === null ? "escolaridade não declarada" : (ROTULO_DA_ESCOLARIDADE[v] ?? v);
}

export function rotuloDoConselho(v: string | null): string {
  if (v === null) return "conselho não declarado";
  return v === "NENHUM" ? "não exige conselho" : v;
}

/**
 * O que mudou no cadastro desde que o cargo entrou no edital — `null` se nada. É ela que
 * decide se o botão "Puxar do cadastro" aparece.
 */
export function divergenciaDoCadastro(
  linha: Pick<EditalCargo, "cargo_nome" | "cargo_escolaridade_minima" | "cargo_conselho_classe_obrigatorio">,
  cadastro: Pick<Cargo, "nome" | "escolaridade_minima" | "conselho_classe_obrigatorio"> | undefined,
): string | null {
  // Cargo fora do catálogo (não acontece: a FK é RESTRICT) não tem de onde puxar.
  if (!cadastro) return null;
  const partes: string[] = [];
  // `?? null` nos dois lados: ausente e nulo são o mesmo "não declarado" — sem isso um
  // campo que não veio na leitura acusaria divergência que não existe.
  const esc = cadastro.escolaridade_minima ?? null;
  const con = cadastro.conselho_classe_obrigatorio ?? null;
  if (cadastro.nome !== linha.cargo_nome) partes.push(`nome "${cadastro.nome}"`);
  if (esc !== (linha.cargo_escolaridade_minima ?? null)) partes.push(rotuloDaEscolaridade(esc));
  if (con !== (linha.cargo_conselho_classe_obrigatorio ?? null)) partes.push(rotuloDoConselho(con));
  return partes.length ? partes.join(" · ") : null;
}
