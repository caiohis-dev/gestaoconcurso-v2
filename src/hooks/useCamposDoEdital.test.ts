/**
 * O elo entre o CATÁLOGO de campos e as colunas de `editais` (2026-12-16, M5).
 *
 * O catálogo (`edital-campos.ts`) diz que `{{campo:x}}` sai de `editais.x`; quem de fato monta
 * o valor é `paresDoEdital`. Faltando o par, o campo existe, o linter não o acusa de
 * desconhecido, o Preâmbulo tem input — e o documento imprime `[?campo:x]` para sempre, com o
 * valor preenchido na tela. Nenhum teste pegava isso: medido tirando um par na M5.
 */
import { describe, expect, it, vi } from "vitest";
import { CAMPOS_CATALOGO } from "@/lib/edital-campos";
import { CAMPOS_EDITAL, type EditalMetadados } from "@/hooks/useEdital";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});

import { paresDoEdital } from "@/hooks/useCamposDoEdital";

/** Os campos de TEXTO que saem de UMA coluna de `editais`, sem transformação. */
const CAMPOS_DE_COLUNA = CAMPOS_CATALOGO.filter(
  (c) => c.formato === "texto" && /^editais\.\w+$/.test(c.fonte),
);

/** Um edital com TODAS as colunas de texto preenchidas pelo próprio nome. */
function editalPreenchido(): EditalMetadados {
  const base: Record<string, unknown> = { id: "e1", nome: "Edital de teste", eh_modelo: false };
  for (const c of CAMPOS_DE_COLUNA) base[c.fonte.slice("editais.".length)] = `valor de ${c.chave}`;
  return base as unknown as EditalMetadados;
}

describe("paresDoEdital × catálogo", () => {
  it("⭐ CONTROLE: o filtro alcança os campos de coluna, inclusive os três da M5", () => {
    const chaves = CAMPOS_DE_COLUNA.map((c) => c.chave);
    expect(chaves).toEqual(
      expect.arrayContaining([
        "site_oficial",
        "executora_endereco",
        "local_atendimento_candidato",
        "email_impugnacao",
        "orgao_oficial_publicacao",
      ]),
    );
  });

  it("🔴 todo campo de coluna de `editais` sai com o valor da coluna", () => {
    const pares = new Map(paresDoEdital(editalPreenchido()));
    for (const c of CAMPOS_DE_COLUNA) {
      expect(pares.get(c.chave), `"${c.chave}" está no catálogo e não sai de paresDoEdital`).toBe(
        `valor de ${c.chave}`,
      );
    }
  });

  it("🔴 e toda coluna desses campos está no SELECT de `useEdital`", () => {
    // O irmão do caso acima: coluna fora de CAMPOS_EDITAL chega à tela como `undefined`, sem
    // erro, e o par acima fica vazio do mesmo jeito.
    const selecionadas = new Set(CAMPOS_EDITAL.split(",").map((s) => s.trim()));
    for (const c of CAMPOS_DE_COLUNA) {
      const coluna = c.fonte.slice("editais.".length);
      expect(selecionadas.has(coluna), `"${coluna}" não está no SELECT de useEdital`).toBe(true);
    }
  });
});
