/**
 * O formulário do cadastro de cargo (`CargoDialog`): schema, valores iniciais e conversão
 * para o que se grava. Mora fora do componente para os testes o importarem sem o aviso de
 * `react-refresh/only-export-components` (até 2026-12-22 o schema era exportado de lá).
 */
import * as z from "zod";
import type { Cargo, DadosDoCargo, MedidaDaCarga, PeriodoDaCarga } from "@/hooks/useCargos";

/** O domínio de `chk_cargo_carga_horaria_medida`, com o rótulo da tela. */
export const MEDIDAS_DA_CARGA: { valor: MedidaDaCarga; rotulo: string }[] = [
  { valor: "MINUTOS", rotulo: "minutos" },
  { valor: "HORAS", rotulo: "horas" },
  { valor: "HORAS_AULA", rotulo: "horas-aula" },
];

/** O domínio de `chk_cargo_carga_horaria_periodo`, com o rótulo da tela. */
export const PERIODOS_DA_CARGA: { valor: PeriodoDaCarga; rotulo: string }[] = [
  { valor: "SEMANA", rotulo: "por semana" },
  { valor: "MES", rotulo: "por mês" },
];

/** "37,5" e "37.5" valem; vazio é `null`; o resto é `NaN` (e o schema recusa). */
export function numeroDaCarga(texto: string): number | null {
  const t = texto.trim();
  if (t === "") return null;
  return Number(t.replace(",", "."));
}

type CampoDaCarga = "carga_horaria_valor" | "carga_horaria_medida" | "carga_horaria_periodo";

/**
 * 🔴 Espelha FIELMENTE `chk_cargo_carga_horaria_completa` (toda ou nada) e
 * `chk_cargo_carga_horaria_valor` (> 0). É conveniência — quem barra é o banco —, mas aqui a
 * mensagem aponta o CAMPO que falta, e a do banco não sabe fazer isso.
 */
export function faltasDaCarga(entrada: {
  carga_horaria_valor?: string;
  carga_horaria_medida?: MedidaDaCarga | null;
  carga_horaria_periodo?: PeriodoDaCarga | null;
}): { campo: CampoDaCarga; mensagem: string }[] {
  const d = {
    carga_horaria_medida: entrada.carga_horaria_medida ?? null,
    carga_horaria_periodo: entrada.carga_horaria_periodo ?? null,
  };
  const valor = numeroDaCarga(entrada.carga_horaria_valor ?? "");
  const faltas: { campo: CampoDaCarga; mensagem: string }[] = [];
  if (valor !== null && !(valor > 0)) {
    faltas.push({ campo: "carga_horaria_valor", mensagem: "Informe um número maior que zero" });
  }
  const algum = valor !== null || d.carga_horaria_medida !== null || d.carga_horaria_periodo !== null;
  if (!algum) return faltas;
  if (valor === null) faltas.push({ campo: "carga_horaria_valor", mensagem: "Informe o número da carga horária" });
  if (d.carga_horaria_medida === null) {
    faltas.push({ campo: "carga_horaria_medida", mensagem: "Escolha minutos, horas ou horas-aula" });
  }
  if (d.carga_horaria_periodo === null) {
    faltas.push({ campo: "carga_horaria_periodo", mensagem: "Escolha por semana ou por mês" });
  }
  return faltas;
}

/**
 * Só o nome é validado como texto, e o mínimo: o `chk_cargo_nome_preenchido` do banco é a
 * barreira de verdade, e a unicidade (sobre a coluna gerada `nome_chave`) só o banco sabe
 * conferir. Duplicar essas regras no Zod criaria duas fontes que divergem.
 */
export const cargoFormSchema = z.object({
  nome: z.string().trim().min(1, "O nome do cargo é obrigatório"),
  // 🔵 Os dois entraram em 2026-09-17, com a fatia 8. Eles existiam no banco desde
  // 16/09 e eram ÓRFÃOS — nenhuma tela os escrevia e nenhum código os lia, embora o
  // cabeçalho do `QuadroDeCargos` já afirmasse haver uma "trava de conselho de classe".
  //
  // 🔴 `conselho_classe_obrigatorio` é o que torna impossível o defeito do Edital 004
  // (Certidão do COREN exigida de Agente Comunitário de Saúde): sem ele declarado, o
  // checklist de investidura não tem sobre o que decidir. Ver `edital-investidura.ts`.
  //
  // ⚠️ Os dois são OPCIONAIS aqui, e é escolha: quem cadastra um cargo às pressas não
  // deve ser barrado. Quem acusa a falta é o linter do edital, que distingue "não
  // declarado" (nulo) de "declarado: não tem conselho" ('NENHUM').
  escolaridade_minima: z.string().nullable().default(null),
  conselho_classe_obrigatorio: z.string().nullable().default(null),
  // 🔵 2026-12-22 — todos OPCIONAIS (decisão do usuário). Código e grupo são texto livre
  // ("alfanumérico"); o vazio vira `null` no envio, porque a CHECK recusa só espaços.
  codigo: z.string().default(""),
  grupo: z.string().default(""),
  // O número fica como TEXTO no formulário (o campo vazio não é zero) e vira número no envio.
  carga_horaria_valor: z.string().default(""),
  carga_horaria_medida: z.enum(["MINUTOS", "HORAS", "HORAS_AULA"]).nullable().default(null),
  carga_horaria_periodo: z.enum(["SEMANA", "MES"]).nullable().default(null),
}).superRefine((d, ctx) => {
  for (const f of faltasDaCarga(d)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: [f.campo], message: f.mensagem });
  }
});

export type CargoFormData = z.input<typeof cargoFormSchema>;

/**
 * Os valores com que o formulário abre: os do cargo, ou vazios na criação.
 *
 * 🔴 Todo campo do formulário TEM de vir do cargo aqui. Foi um campo esquecido nesta
 * passagem (a lista da tela sem escolaridade e conselho) que fez renomear um cargo APAGAR a
 * declaração dele, em 2026-12-17: o campo abria vazio e o salvar mandava `null`.
 */
export function valoresDoFormulario(cargo: Cargo | null | undefined): CargoFormData {
  if (!cargo) {
    return {
      nome: "", escolaridade_minima: null, conselho_classe_obrigatorio: null,
      codigo: "", grupo: "", carga_horaria_valor: "", carga_horaria_medida: null, carga_horaria_periodo: null,
    };
  }
  return {
    nome: cargo.nome,
    escolaridade_minima: cargo.escolaridade_minima,
    conselho_classe_obrigatorio: cargo.conselho_classe_obrigatorio,
    codigo: cargo.codigo ?? "",
    grupo: cargo.grupo ?? "",
    carga_horaria_valor: cargo.carga_horaria_valor == null ? "" : String(cargo.carga_horaria_valor),
    carga_horaria_medida: cargo.carga_horaria_medida,
    carga_horaria_periodo: cargo.carga_horaria_periodo,
  };
}

/** O formulário validado → o que se grava. Vazio vira `null`; texto é aparado. */
export function dadosDoFormulario(d: z.infer<typeof cargoFormSchema>): DadosDoCargo {
  return {
    nome: d.nome.trim(),
    escolaridade_minima: d.escolaridade_minima,
    conselho_classe_obrigatorio: d.conselho_classe_obrigatorio,
    codigo: d.codigo.trim() || null,
    grupo: d.grupo.trim() || null,
    carga_horaria_valor: numeroDaCarga(d.carga_horaria_valor),
    carga_horaria_medida: d.carga_horaria_medida,
    carga_horaria_periodo: d.carga_horaria_periodo,
  };
}
