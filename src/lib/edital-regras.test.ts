/**
 * As regras Sim/Não que decidem o texto (modelo 1.4, 2026-12-18) — ver `edital-regras.ts`.
 *
 * 🔴 O defeito que isto fecha: 15 das 16 chaves das telas do edital não mudavam nada no
 * documento. O teste mais importante é o "cada regra MUDA o documento", que roda o MODELO DE
 * VERDADE com "Sim" e com "Não" e exige texto diferente — é ele que impede uma chave nova de
 * nascer sem efeito de novo.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  avaliarRegra, chaveNoMapa, FORMATO_DA_EXPRESSAO, paresDasRegras, REGRA_POR_CHAVE, REGRAS_DO_EDITAL,
  termosDaExpressao, type DadosDasRegras,
} from "@/lib/edital-regras";
import { foraDoDocumento, itensQueSaem, PREFIXO_REGRA, RE_REFERENCIA_ITEM, type ItemBruto } from "@/lib/edital-itens";
import { analisarEdital } from "@/lib/edital-linter";
import { montarDocumento } from "@/lib/edital-numeracao";
import { CAPITULOS_DO_MODELO } from "@/lib/edital-modelo";

const valores = (pares: Record<string, "sim" | "nao">) =>
  new Map(Object.entries(pares).map(([k, v]) => [chaveNoMapa(k), v])) as ReadonlyMap<string, string>;

const item = (id: string, nivel: number, regra?: string): ItemBruto => ({
  id, capitulo_chave: "disposicoes_gerais", ordem: Number(id.replace(/\D/g, "")) || 0, nivel, tipo: "item",
  texto: id, ancora: null, quadro_fonte: null, depende_da_regra: regra ?? null,
});

describe("avaliarRegra", () => {
  it("Sim tira o '!', Não tira o positivo", () => {
    expect(avaliarRegra("prorrogavel", valores({ prorrogavel: "sim" })).estado).toBe("sai");
    expect(avaliarRegra("prorrogavel", valores({ prorrogavel: "nao" })).estado).toBe("fora");
    expect(avaliarRegra("!prorrogavel", valores({ prorrogavel: "nao" })).estado).toBe("sai");
    expect(avaliarRegra("!prorrogavel", valores({ prorrogavel: "sim" })).estado).toBe("fora");
  });

  it("🔴 sem resposta NÃO tira o artigo — fica e é pendência (decisão do usuário)", () => {
    expect(avaliarRegra("prorrogavel", valores({})).estado).toBe("nao_declarada");
    expect(avaliarRegra("!prorrogavel", valores({})).estado).toBe("nao_declarada");
  });

  it("E: um termo falso basta para tirar, mesmo com outro sem resposta", () => {
    const v = valores({ isencao_doador: "nao" });
    expect(avaliarRegra("isencao_doador,!isencao_redome_ano_vigente", v).estado).toBe("fora");
    const v2 = valores({ isencao_doador: "sim" });
    expect(avaliarRegra("isencao_doador,!isencao_redome_ano_vigente", v2).estado).toBe("nao_declarada");
  });

  it("🔴 regra desconhecida não tira o artigo", () => {
    expect(avaliarRegra("nao_existe", valores({})).estado).toBe("desconhecida");
  });
});

describe("paresDasRegras", () => {
  const vazio: DadosDasRegras = {
    edital: null, pcd: null, cotas: null, lactantes: null, criterios: [], configDeInscricao: null, titulos: null,
  };

  it("🔴 nulo NÃO vira 'nao' — fica fora do mapa", () => {
    const m = new Map(paresDasRegras({ ...vazio, edital: { prorrogavel: null }, pcd: { obriga_rubrica_todas_folhas: false } }));
    expect(m.has(chaveNoMapa("prorrogavel"))).toBe(false);
    expect(m.get(chaveNoMapa("pcd_rubrica_todas_folhas"))).toBe("nao");
  });

  it("🔴 nenhum critério de isenção marcado = os três SEM resposta, não 'não'", () => {
    const m = new Map(paresDasRegras(vazio));
    expect(m.has(chaveNoMapa("isencao_cadunico"))).toBe(false);
    expect(m.has(chaveNoMapa("isencao_doador"))).toBe(false);
  });

  it("controle: com um critério marcado, os outros são 'não' de verdade", () => {
    const m = new Map(paresDasRegras({ ...vazio, criterios: [{ tipo_criterio: "CADUNICO" }] }));
    expect(m.get(chaveNoMapa("isencao_cadunico"))).toBe("sim");
    expect(m.get(chaveNoMapa("isencao_doador"))).toBe("nao");
    expect(m.get(chaveNoMapa("isencao_eleitoral"))).toBe("nao");
  });

  it("🔵 1.6: 'Pode zerar uma área?' vem da regra geral da prova — Sim, Não e sem resposta", () => {
    const zerar = chaveNoMapa("prova_permite_zerar_area");
    expect(new Map(paresDasRegras({ ...vazio, provaObjetiva: { permite_zerar_area: true } })).get(zerar)).toBe("sim");
    expect(new Map(paresDasRegras({ ...vazio, provaObjetiva: { permite_zerar_area: false } })).get(zerar)).toBe("nao");
    // Sem regra salva, ou com a resposta nula: fica FORA do mapa — as duas variantes saem e é pendência.
    expect(new Map(paresDasRegras({ ...vazio, provaObjetiva: null })).has(zerar)).toBe(false);
    expect(new Map(paresDasRegras({ ...vazio, provaObjetiva: { permite_zerar_area: null } })).has(zerar)).toBe(false);
  });
});

describe("foraDoDocumento com regras", () => {
  it("o artigo respondido contra sai, e o filho vai junto", () => {
    const itens = [item("a0", 0, "pcd_rubrica_todas_folhas"), item("a1", 1), item("a2", 0)];
    const fora = foraDoDocumento(itens, new Map(), valores({ pcd_rubrica_todas_folhas: "nao" }));
    expect(fora).toEqual([`${PREFIXO_REGRA}pcd_rubrica_todas_folhas`, `${PREFIXO_REGRA}pcd_rubrica_todas_folhas`, null]);
  });

  it("par alternativo: só o da resposta sai", () => {
    const itens = [item("a0", 1, "prorrogavel"), item("a1", 1, "!prorrogavel")];
    expect(itensQueSaem(itens, new Map(), valores({ prorrogavel: "sim" })).map((i) => i.id)).toEqual(["a0"]);
    expect(itensQueSaem(itens, new Map(), valores({ prorrogavel: "nao" })).map((i) => i.id)).toEqual(["a1"]);
  });

  it("sem os valores (carregando) nada sai do documento", () => {
    const itens = [item("a0", 1, "prorrogavel"), item("a1", 1, "!prorrogavel")];
    expect(itensQueSaem(itens, new Map(), undefined)).toHaveLength(2);
  });
});

describe("portão (linter)", () => {
  const documento = montarDocumento([]);
  const itens = [item("a0", 1, "prorrogavel"), item("a1", 1, "!prorrogavel"), item("a2", 0, "regra_inventada")];
  const regras = (v?: ReadonlyMap<string, string>) =>
    analisarEdital({ documento, itens, valoresDeCampo: v }).filter((a) => a.regra.includes("regra"));

  it("🔴 sem resposta: UM erro por regra, nomeando onde se responde", () => {
    const achados = regras(valores({})).filter((a) => a.regra === "regra-nao-declarada");
    expect(achados).toHaveLength(1);
    expect(achados[0].severidade).toBe("erro");
    expect(achados[0].mensagem).toContain("Prorrogável por igual período");
    expect(achados[0].mensagem).toContain("Dados do edital");
  });

  it("controle: respondida, a pendência some", () => {
    expect(regras(valores({ prorrogavel: "nao" })).filter((a) => a.regra === "regra-nao-declarada")).toEqual([]);
  });

  it("regra desconhecida é erro", () => {
    expect(regras(valores({})).map((a) => a.regra)).toContain("depende-de-regra-desconhecida");
  });

  it("ainda carregando: nada de 'regra não declarada'", () => {
    expect(regras(undefined).filter((a) => a.regra === "regra-nao-declarada")).toEqual([]);
  });
});

// ── O modelo de verdade ──────────────────────────────────────────────────────────────────

const marcasDoModelo = CAPITULOS_DO_MODELO.flatMap((cap) =>
  cap.artigos.map((a, ordem) => ({ cap: cap.chave, ordem, artigo: a })).filter((x) => x.artigo.soComRegra),
);

/** O texto que SAI de um capítulo do modelo, com as respostas dadas. */
function textoQueSai(chave: string, v: ReadonlyMap<string, string>): string[] {
  const cap = CAPITULOS_DO_MODELO.find((c) => c.chave === chave)!;
  const itens = cap.artigos.map((a, i) => ({
    tipo: a.tipo, nivel: a.nivel ?? 0, texto: a.texto, depende_da_regra: a.soComRegra ?? null,
    depende_do_capitulo: a.soComCapitulo ?? null, i,
  }));
  return itensQueSaem(itens, new Map(), v).map((x) => x.texto);
}

describe("o modelo 1.4", () => {
  it("toda marca tem o formato da CHECK e só usa regra do catálogo", () => {
    expect(marcasDoModelo.length).toBeGreaterThan(0);
    for (const { cap, ordem, artigo } of marcasDoModelo) {
      expect(artigo.soComRegra, `${cap}#${ordem}`).toMatch(FORMATO_DA_EXPRESSAO);
      for (const t of termosDaExpressao(artigo.soComRegra!)) {
        expect(REGRA_POR_CHAVE.has(t.regra), `${cap}#${ordem}: "${t.regra}"`).toBe(true);
      }
    }
  });

  it("⭐ o formato do TS é o MESMO da CHECK do banco", () => {
    const sql = readdirSync(join(process.cwd(), "supabase", "migrations"))
      .filter((f) => f.includes("depende_da_regra"))
      .map((f) => readFileSync(join(process.cwd(), "supabase", "migrations", f), "utf-8"))
      .join("\n");
    expect(sql).toContain(`'${FORMATO_DA_EXPRESSAO.source}'`);
  });

  it("🔴 toda marca do TS está numa migration modelo_edital_* (texto + regra na mesma linha)", () => {
    const sql = readdirSync(join(process.cwd(), "supabase", "migrations"))
      .filter((f) => f.includes("modelo_edital_"))
      .map((f) => readFileSync(join(process.cwd(), "supabase", "migrations", f), "utf-8"))
      .join("\n");
    for (const { cap, ordem, artigo } of marcasDoModelo) {
      const lit = (v: string | undefined) => (v === undefined ? "NULL" : `'${v.replace(/'/g, "''")}'`);
      const cauda = `${lit(artigo.texto)}, ${lit(artigo.ancora)}, ${lit(artigo.quadroFonte)}, ${lit(artigo.soComCapitulo)}, ${lit(artigo.soComRegra)})`;
      // 🔵 Desde a 1.5 o gerador escreve `gerado_de` entre o quadro e as marcas (coluna de
      // 20261218160843); a 1.4 não a tinha. A 1.6 foi a primeira troca com marca nesse formato.
      const caudaDesde15 =
        `${lit(artigo.texto)}, ${lit(artigo.ancora)}, ${lit(artigo.quadroFonte)}, ${lit(artigo.geradoDe)}, ` +
        `${lit(artigo.soComCapitulo)}, ${lit(artigo.soComRegra)})`;
      expect(sql.includes(cauda) || sql.includes(caudaDesde15), `${cap}#${ordem} não está numa migration com a marca`).toBe(true);
    }
  });

  it("🔴 todo '!x' tem o seu 'x' no mesmo capítulo — a variante do Não não existe sozinha", () => {
    for (const { cap, artigo } of marcasDoModelo) {
      for (const t of termosDaExpressao(artigo.soComRegra!).filter((t) => t.negada)) {
        const temPositivo = marcasDoModelo.some(
          (m) => m.cap === cap && termosDaExpressao(m.artigo.soComRegra!).some((u) => u.regra === t.regra && !u.negada),
        );
        expect(temPositivo, `${cap}: "!${t.regra}" sem o par`).toBe(true);
      }
    }
  });

  it("🔴 nenhuma referência {{item:}} fica sem número: a âncora citada sai sempre que a citação sai", () => {
    // A regra de uma âncora (dela ou herdada do pai) tem de estar contida na de quem a cita.
    for (const cap of CAPITULOS_DO_MODELO) {
      const efetivas: Set<string>[] = [];
      cap.artigos.forEach((a, i) => {
        const proprias = new Set(a.soComRegra ? a.soComRegra.split(",") : []);
        for (let j = i - 1; j >= 0; j--) {
          if ((cap.artigos[j].nivel ?? 0) < (a.nivel ?? 0) && a.tipo === "item") {
            efetivas[j].forEach((t) => proprias.add(t));
            break;
          }
        }
        efetivas.push(proprias);
      });
      const regraDaAncora = new Map<string, Set<string>>();
      cap.artigos.forEach((a, i) => { if (a.ancora) regraDaAncora.set(a.ancora, efetivas[i]); });
      cap.artigos.forEach((a, i) => {
        for (const [, ancora] of a.texto.matchAll(RE_REFERENCIA_ITEM)) {
          const alvo = regraDaAncora.get(ancora);
          if (!alvo) continue; // âncora de outro capítulo: nenhuma delas tem regra (medido)
          for (const t of alvo) {
            expect(efetivas[i].has(t), `${cap.chave}#${i} cita "${ancora}", que depende de "${t}"`).toBe(true);
          }
        }
      });
    }
  });

  it("🔴 nenhuma âncora citada de OUTRO capítulo mora em artigo com regra", () => {
    const citadas = new Map<string, string>();
    for (const cap of CAPITULOS_DO_MODELO) {
      for (const a of cap.artigos) for (const [, an] of a.texto.matchAll(RE_REFERENCIA_ITEM)) citadas.set(an, cap.chave);
    }
    for (const cap of CAPITULOS_DO_MODELO) {
      for (const a of cap.artigos) {
        if (a.ancora && a.soComRegra && citadas.has(a.ancora)) {
          expect(citadas.get(a.ancora), `âncora "${a.ancora}" com regra, citada de fora`).toBe(cap.chave);
        }
      }
    }
  });

  // ⭐ O teste que impede o defeito de voltar: CADA regra do catálogo muda o documento.
  describe("⭐ cada regra MUDA o documento — Sim e Não dão textos diferentes", () => {
    for (const regra of REGRAS_DO_EDITAL) {
      it(regra.chave, () => {
        const capitulos = [...new Set(marcasDoModelo
          .filter((m) => termosDaExpressao(m.artigo.soComRegra!).some((t) => t.regra === regra.chave))
          .map((m) => m.cap))];
        expect(capitulos.length, `nenhum artigo do modelo depende de "${regra.chave}"`).toBeGreaterThan(0);
        // As outras regras respondidas "sim" — para isolar o efeito desta.
        const base = Object.fromEntries(REGRAS_DO_EDITAL.map((r) => [r.chave, "sim" as const]));
        for (const cap of capitulos) {
          const sim = textoQueSai(cap, valores({ ...base, [regra.chave]: "sim" }));
          const nao = textoQueSai(cap, valores({ ...base, [regra.chave]: "nao" }));
          expect(sim, `${cap}: "${regra.chave}" não muda nada`).not.toEqual(nao);
        }
      });
    }
  });

  it("⭐ CONTROLE: com tudo respondido, nenhum par alternativo sai inteiro", () => {
    for (const resposta of ["sim", "nao"] as const) {
      const v = valores(Object.fromEntries(REGRAS_DO_EDITAL.map((r) => [r.chave, resposta])));
      for (const cap of new Set(marcasDoModelo.map((m) => m.cap))) {
        const textos = textoQueSai(cap, v);
        const capitulo = CAPITULOS_DO_MODELO.find((c) => c.chave === cap)!;
        for (const a of capitulo.artigos.filter((x) => x.soComRegra)) {
          const termos = termosDaExpressao(a.soComRegra!);
          const deveSair = termos.every((t) => (resposta === "sim") !== t.negada);
          if (!deveSair) expect(textos, `${cap}: saiu com ${resposta} o que dependia de ${a.soComRegra}`).not.toContain(a.texto);
        }
      }
    }
  });
});
