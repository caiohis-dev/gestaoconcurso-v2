/**
 * 🔴 `max-h-*` em <ScrollArea> NÃO rola (2026-12-17).
 *
 * No Radix o `className` vai para a raiz (`overflow-hidden`), e quem rola é o viewport, com
 * `h-full`: sob um teto de `max-h` a raiz não tem altura definida, o viewport cresce com o
 * conteúdo e o excesso é CORTADO, sem barra. Foi assim que a lista de pendências do diálogo
 * Exportar e o popover de achados do Studio esconderam itens. Altura FIXA (`h-[60vh]`,
 * `h-full` dentro de pai com altura) funciona; teto variável pede div com `overflow-y-auto`.
 * Leitura de fonte, como o teste de diálogos: o jsdom não mede layout.
 */
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const fontes = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return fontes(p);
    return /\.tsx$/.test(n) && !/\.test\.tsx$/.test(n) ? [p] : [];
  });

describe("ScrollArea", () => {
  it("controle: o padrão casa o defeito e não casa a altura fixa", () => {
    const padrao = /<ScrollArea\b[^>]*className="[^"]*\bmax-h-/;
    expect(padrao.test('<ScrollArea className="max-h-[50vh] rounded-md border">')).toBe(true);
    expect(padrao.test('<ScrollArea className="h-[60vh]">')).toBe(false);
  });

  it("🔴 nenhum <ScrollArea> com max-h em src/", () => {
    const padrao = /<ScrollArea\b[^>]*className="[^"]*\bmax-h-/;
    const achados = fontes(join(process.cwd(), "src")).filter((f) => padrao.test(readFileSync(f, "utf8")));
    expect(achados).toEqual([]);
  });
});
