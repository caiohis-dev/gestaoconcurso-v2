import { describe, it, expect } from "vitest";
import { cepDigitos, cepRecusado } from "@/lib/cep";

/**
 * O espelho do trigger `check_colab_cep_oito_digitos` (CE001). A regra no banco é coberta
 * por `docs/bateria-cep-colaborador.sql`; aqui só se afirma que a tela pensa igual.
 */
describe("cepDigitos", () => {
  it("tira a máscara e mantém o zero à esquerda", () => {
    expect(cepDigitos("27255-000")).toBe("27255000");
    expect(cepDigitos("01310-100")).toBe("01310100");
    expect(cepDigitos(27255000)).toBe("27255000");
  });

  it("vazio vira null, e NÃO completa com zero", () => {
    expect(cepDigitos("")).toBeNull();
    expect(cepDigitos("  - ")).toBeNull();
    expect(cepDigitos(null)).toBeNull();
    expect(cepDigitos(undefined)).toBeNull();
    expect(cepDigitos(2727356)).toBe("2727356");
  });
});

describe("cepRecusado — o mesmo que o banco faz", () => {
  it("cadastro novo: 8 dígitos passa, outro tamanho é recusado, vazio passa", () => {
    expect(cepRecusado("27255000")).toBe(false);
    expect(cepRecusado("01310100")).toBe(false);
    expect(cepRecusado(null)).toBe(false);
    expect(cepRecusado("2727356")).toBe(true);
    expect(cepRecusado("272723510")).toBe(true);
  });

  it("⭐ edição: o CEP torto que NÃO mudou passa (o colaborador corrige depois)", () => {
    expect(cepRecusado("2727356", "2727356")).toBe(false);
  });

  it("edição: trocar por outro torto é recusado; corrigir passa", () => {
    expect(cepRecusado("2725", "2727356")).toBe(true);
    expect(cepRecusado("27273560", "2727356")).toBe(false);
    expect(cepRecusado("123", null)).toBe(true);
  });
});
