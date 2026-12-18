/**
 * 🔴 O EDITAL NÃO LÊ O CATÁLOGO DE CARGOS (decisão do usuário, 2026-12-18).
 *
 * Nome, escolaridade e conselho do cargo são COPIADOS para `edital_cargos` quando o cargo
 * entra no edital (migration `20261218101146`), e o edital mostra e publica só a cópia. Até
 * então 11 lugares do módulo Editais liam `cargos` ao vivo — renomear um cargo na tela de
 * Cargos mudava o texto de editais já publicados, sem ninguém abrir o edital.
 *
 * A regra deste teste: **quem usa `useEditalCargos` não usa `useCargos`**. A única exceção é
 * o `QuadroDeCargos`, que precisa do catálogo para o seletor de "acrescentar" (o momento da
 * herança) e para COMPARAR com a cópia (o aviso de "Puxar do cadastro") — nunca para mostrar.
 *
 * Leitura de fonte, como o teste do ScrollArea: o defeito é de ESTRUTURA (de onde vem o
 * nome), e um teste de tela só pegaria o componente que alguém lembrasse de testar.
 */
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const fontes = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return fontes(p);
    return /\.tsx?$/.test(n) && !/\.test\.tsx?$/.test(n) ? [p] : [];
  });

const EXCECOES = new Set(["src/components/QuadroDeCargos.tsx"]);
const usaEditalCargos = /from "@\/hooks\/useEditalCargos"/;
const usaCatalogo = /\buseCargos\s*\(/;

describe("o edital lê a CÓPIA do cargo, não o catálogo", () => {
  it("controle: os padrões casam o que devem", () => {
    expect(usaEditalCargos.test('import { useEditalCargos } from "@/hooks/useEditalCargos";')).toBe(true);
    expect(usaCatalogo.test("const { cargos } = useCargos();")).toBe(true);
    expect(usaCatalogo.test("const x = useCargosComUso();")).toBe(false);
  });

  it("controle: a exceção existe e é a única que lê os dois", () => {
    const quadro = readFileSync(join(process.cwd(), "src/components/QuadroDeCargos.tsx"), "utf8");
    expect(usaEditalCargos.test(quadro) && usaCatalogo.test(quadro)).toBe(true);
  });

  it("🔴 nenhum outro arquivo que usa useEditalCargos chama useCargos", () => {
    const raiz = process.cwd();
    const achados = fontes(join(raiz, "src"))
      .map((f) => relative(raiz, f))
      .filter((f) => !EXCECOES.has(f))
      .filter((f) => {
        const s = readFileSync(join(raiz, f), "utf8");
        return usaEditalCargos.test(s) && usaCatalogo.test(s);
      });
    expect(achados).toEqual([]);
  });
});
