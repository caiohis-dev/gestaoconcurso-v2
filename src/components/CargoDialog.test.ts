import { describe, it, expect } from "vitest";
import { cargoFormSchema, dadosDoFormulario } from "@/lib/cargo-formulario";

/**
 * Contrato de validação do cadastro de Cargo.
 *
 * ⭐ O que este schema deliberadamente NÃO valida, e por quê: a **unicidade do nome**. Ela
 * é do banco — índice único sobre a coluna GERADA `nome_chave` (`lower(btrim(nome))`) — e
 * só o banco pode conferi-la. Reproduzi-la aqui criaria duas fontes de verdade que
 * divergem, e a do cliente perderia sempre (ela não vê os outros cargos).
 *
 * Quem traduz a recusa é `mensagemErroCargo`, testada em `useCargos.test.tsx`.
 */
describe("cargoFormSchema do CargoDialog", () => {
  it("aceita um nome comum", () => {
    expect(cargoFormSchema.safeParse({ nome: "DOCENTE I — HISTÓRIA" }).success).toBe(true);
  });

  it("exige o nome, com a mensagem que aparece na tela", () => {
    const r = cargoFormSchema.safeParse({ nome: "" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe("O nome do cargo é obrigatório");
  });

  it("⭐ recusa nome só de espaços — o `.trim()` vem ANTES do `.min(1)`", () => {
    // A ordem importa: `z.string().min(1).trim()` aceitaria "   ", porque mediria antes
    // de aparar. É o mesmo caso que o `chk_cargo_nome_preenchido` do banco cobre com
    // `btrim(nome) <> ''` — aqui a barreira é só antecipação, não substituta.
    expect(cargoFormSchema.safeParse({ nome: "   " }).success).toBe(false);
  });

  it("apara as pontas, para o nome gravado não depender de digitação", () => {
    const r = cargoFormSchema.safeParse({ nome: "  DOCENTE II  " });
    expect(r.success).toBe(true);
    expect(r.data?.nome).toBe("DOCENTE II");
  });

  it("rejeita nome ausente e de tipo errado", () => {
    expect(cargoFormSchema.safeParse({}).success).toBe(false);
    expect(cargoFormSchema.safeParse({ nome: 123 }).success).toBe(false);
  });

  it("⚠️ NÃO recusa nome que já existe — isso é do banco", () => {
    // Documenta a lacuna de propósito: o schema não conhece o catálogo. Se um dia alguém
    // acrescentar unicidade aqui, vai precisar do catálogo inteiro no cliente e a regra
    // vai divergir da do banco no primeiro cargo criado em outra aba.
    expect(cargoFormSchema.safeParse({ nome: "docente ii" }).success).toBe(true);
  });
});

/**
 * 🔵 2026-12-22 — código, grupo e carga horária. A carga espelha FIELMENTE as CHECKs
 * `chk_cargo_carga_horaria_completa` (toda ou nada) e `chk_cargo_carga_horaria_valor` (> 0);
 * a prova de que o banco recusa está em `docs/bateria-cargo-carga-horaria.sql`.
 */
describe("cargoFormSchema — código, grupo e carga horária", () => {
  const carga = (valor: string, medida: string | null, periodo: string | null) =>
    cargoFormSchema.safeParse({
      nome: "X", carga_horaria_valor: valor, carga_horaria_medida: medida, carga_horaria_periodo: periodo,
    });
  const caminhos = (r: ReturnType<typeof carga>) =>
    r.success ? [] : r.error.issues.map((i) => i.path.join("."));

  it("controle: tudo vazio passa (os campos são opcionais)", () => {
    expect(carga("", null, null).success).toBe(true);
  });

  it("controle: completa passa, com vírgula ou ponto", () => {
    expect(carga("37,5", "HORAS", "SEMANA").success).toBe(true);
    expect(carga("37.5", "MINUTOS", "MES").success).toBe(true);
  });

  it("toda ou nada: cada parte que falta é apontada no SEU campo", () => {
    expect(caminhos(carga("40", null, null))).toEqual(["carga_horaria_medida", "carga_horaria_periodo"]);
    expect(caminhos(carga("", "HORAS", null))).toEqual(["carga_horaria_valor", "carga_horaria_periodo"]);
    expect(caminhos(carga("", null, "MES"))).toEqual(["carga_horaria_valor", "carga_horaria_medida"]);
  });

  it("zero, negativo e texto não são carga", () => {
    for (const v of ["0", "-5", "abc"]) {
      expect(caminhos(carga(v, "HORAS", "SEMANA"))).toEqual(["carga_horaria_valor"]);
    }
  });

  it("medida e período fora do domínio são recusados", () => {
    expect(carga("40", "DIAS", "SEMANA").success).toBe(false);
    expect(carga("40", "HORAS", "ANO").success).toBe(false);
  });

  it("dadosDoFormulario: vazio vira null, texto é aparado, número vira número", () => {
    const d = cargoFormSchema.parse({
      nome: " X ", codigo: "  ", grupo: " G1 ",
      carga_horaria_valor: "16,5", carga_horaria_medida: "HORAS_AULA", carga_horaria_periodo: "MES",
    });
    expect(dadosDoFormulario(d)).toEqual({
      nome: "X", escolaridade_minima: null, conselho_classe_obrigatorio: null,
      codigo: null, grupo: "G1",
      carga_horaria_valor: 16.5, carga_horaria_medida: "HORAS_AULA", carga_horaria_periodo: "MES",
    });
  });
});
