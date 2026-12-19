/**
 * O texto resolvido EM TRECHOS — o modo "Valores" e o destaque da tela de artigos (2026-12-19).
 *
 * O que este arquivo guarda, e por quê:
 * - 🔴 a tela mostra, letra por letra e negrito por negrito, o que a PRÉVIA mostra. Os
 *   trechos não são uma segunda resolução: o teste do modelo inteiro compara com
 *   `resolverMarcadores` + `segmentarNegrito`, que é o que a prévia desenha;
 * - a marcação nunca desiste no modelo real (se desistisse, a tela ficaria sem destaque em
 *   silêncio — fiel, mas sem o que foi pedido);
 * - o contexto que a tela recebe é o MESMO com que a montagem resolve;
 * - a âncora em rascunho entra sem tomar a de outro artigo.
 */
import { describe, expect, it } from "vitest";
import { montarDocumento } from "@/lib/edital-numeracao";
import { CAPITULOS_DO_MODELO } from "@/lib/edital-modelo";
import { camposDoTexto } from "@/lib/edital-campos";
import { segmentarNegrito } from "@/lib/edital-texto";
import type { ItemBruto } from "@/lib/edital-itens";
import {
  contextoDeResolucao,
  marcadoresDoTexto,
  marcarResolucao,
  montarEditalCompleto,
  resolverMarcadores,
  segmentarResolucao,
  sobreporAncorasDoRascunho,
  type ContextoDeResolucao,
  type TrechoResolvido,
} from "@/lib/edital-documento";

const BASE: ContextoDeResolucao = {
  documento: montarDocumento(),
  ancoras: new Map([["laudo", "8.4"]]),
  anexos: new Map([["conteudo_programatico", "II"]]),
  quadros: new Map([["vagas_ubsf", "III"]]),
  valores: new Map([["numero_edital", "002/2026"]]),
};

/** O que a tela escreve, sem a pintura. */
const texto = (t: readonly TrechoResolvido[]) => t.map((x) => x.texto).join("");
/** Só os trechos pintados, para afirmar QUAL pedaço veio de marcador. */
const pintados = (t: readonly TrechoResolvido[]) => t.filter((x) => x.tipo !== "literal").map((x) => [x.tipo, x.texto]);

describe("segmentarResolucao — o artigo como sai, com a origem de cada pedaço", () => {
  it("cada marcador resolvido vira um trecho próprio; o texto em volta fica literal", () => {
    const t = segmentarResolucao("ver {{item:laudo}} do edital {{campo:numero_edital}}.", BASE);
    expect(texto(t)).toBe("ver 8.4 do edital 002/2026.");
    expect(pintados(t)).toEqual([
      ["resolvido", "8.4"],
      ["resolvido", "002/2026"],
    ]);
  });

  it("os seis tipos: capítulo, item, anexo, quadro e campo pintam de azul; redigir, de vermelho", () => {
    const t = segmentarResolucao(
      "{{cap:quadro_de_cargos}} {{item:laudo}} {{anexo:conteudo_programatico}} {{quadro:vagas_ubsf}} " +
        "{{campo:numero_edital}} {{redigir:o objeto}}",
      BASE,
    );
    expect(pintados(t)).toEqual([
      ["resolvido", "2"],
      ["resolvido", "8.4"],
      ["resolvido", "II"],
      ["resolvido", "III"],
      ["resolvido", "002/2026"],
      ["redigir", "[a redigir: o objeto]"],
    ]);
  });

  it("🔴 o que NÃO resolve continua visível, e marcado como tal — nunca some", () => {
    const t = segmentarResolucao("{{item:nada}} e {{campo:numero_edital}}", { ...BASE, valores: undefined });
    expect(pintados(t)).toEqual([
      ["nao_resolvido", "[?item:nada]"],
      ["nao_resolvido", "[?campo:numero_edital]"],
    ]);
  });

  it("negrito em volta do marcador: o valor sai em negrito E pintado", () => {
    const t = segmentarResolucao("entregar ao **{{campo:numero_edital}}** até", BASE);
    expect(t).toEqual([
      { texto: "entregar ao ", negrito: false, tipo: "literal" },
      { texto: "002/2026", negrito: true, tipo: "resolvido" },
      { texto: " até", negrito: false, tipo: "literal" },
    ]);
  });

  it("🔴 um VALOR contendo marcador continua sendo o valor — a ordem da cadeia vale aqui também", () => {
    const ctx = { ...BASE, valores: new Map([["numero_edital", "{{item:laudo}}"]]) };
    const t = segmentarResolucao("{{campo:numero_edital}}", ctx);
    expect(texto(t)).toBe(resolverMarcadores("{{campo:numero_edital}}", ctx));
    expect(pintados(t)).toEqual([["resolvido", "{{item:laudo}}"]]);
  });

  it("um valor com `**` que atravessa a fronteira do negrito não desalinha o texto", () => {
    const ctx = { ...BASE, valores: new Map([["numero_edital", "a**b"]]) };
    const cru = "x {{campo:numero_edital}} c** d";
    const t = segmentarResolucao(cru, ctx);
    const previa = segmentarNegrito(resolverMarcadores(cru, ctx));
    expect(texto(t)).toBe(previa.map((s) => s.texto).join(""));
    expect(t.filter((x) => x.negrito).map((x) => x.texto).join("")).toBe(
      previa.filter((s) => s.negrito).map((s) => s.texto).join(""),
    );
  });

  it("🔴 marcador montado por CONCATENAÇÃO: a tela perde o destaque, nunca a fidelidade", () => {
    // A cadeia resolve o capítulo (2) e DEPOIS acha `{{item:2}}`. A marcação não reproduz isso,
    // então desiste — e a tela mostra o texto da cadeia, sem pintura.
    const ctx = { ...BASE, ancoras: new Map([["2", "9.9"]]) };
    const cru = "ver {{item:{{cap:quadro_de_cargos}}}}";
    expect(resolverMarcadores(cru, ctx)).toBe("ver 9.9");
    expect(marcarResolucao(cru, ctx)).toBeNull();
    const t = segmentarResolucao(cru, ctx);
    expect(texto(t)).toBe("ver 9.9");
    expect(pintados(t)).toEqual([]);
  });

  it("controle positivo da rede: sem concatenação, a marcação NÃO desiste", () => {
    expect(marcarResolucao("ver {{item:laudo}}", BASE)).not.toBeNull();
  });
});

describe("⭐ o MODELO INTEIRO: a tela mostra o que a prévia mostra", () => {
  const itensDoModelo: ItemBruto[] = CAPITULOS_DO_MODELO.flatMap((cap) =>
    cap.artigos.map((a, ordem) => ({
      id: `${cap.chave}-${ordem}`,
      capitulo_chave: cap.chave,
      ordem,
      nivel: a.nivel ?? 0,
      tipo: a.tipo,
      texto: a.texto,
      ancora: a.ancora ?? null,
      quadro_fonte: a.quadroFonte ?? null,
      depende_do_capitulo: a.soComCapitulo ?? null,
    })),
  );
  const porCapitulo = new Map<string, ItemBruto[]>();
  for (const i of itensDoModelo) porCapitulo.set(i.capitulo_chave, [...(porCapitulo.get(i.capitulo_chave) ?? []), i]);

  // Um valor para TODO campo citado — com acento, vírgula e parêntese, como os reais.
  const chaves = new Set(itensDoModelo.flatMap((i) => camposDoTexto(i.texto ?? "").map((c) => c.chave)));
  const cheio = new Map([...chaves].map((c) => [c, `Valor (${c}), São João`]));

  const documento = montarDocumento();
  const casos: [string, ReadonlyMap<string, string> | undefined][] = [
    ["com todos os valores", cheio],
    ["com os valores ainda carregando", undefined],
  ];

  it.each(casos)("%s: texto e negrito idênticos aos da prévia, artigo por artigo", (_nome, valores) => {
    const ctx = contextoDeResolucao({ documento, porCapitulo, valores, quadros: undefined });
    for (const i of itensDoModelo) {
      const cru = i.texto ?? "";
      const t = segmentarResolucao(cru, ctx);
      const previa = segmentarNegrito(resolverMarcadores(cru, ctx));
      expect(texto(t), i.id).toBe(previa.map((s) => s.texto).join(""));
      expect(t.filter((x) => x.negrito).map((x) => x.texto), i.id).toEqual(
        previa.filter((s) => s.negrito).map((s) => s.texto),
      );
    }
  });

  it("🔴 e a marcação NUNCA desiste no modelo — senão a tela perderia o destaque calada", () => {
    const ctx = contextoDeResolucao({ documento, porCapitulo, valores: cheio, quadros: undefined });
    const comMarcador = itensDoModelo.filter((i) => (i.texto ?? "").includes("{{"));
    // Ordem de grandeza, para o teste não passar por vácuo se o fixture mudar.
    expect(comMarcador.length).toBeGreaterThan(100);
    for (const i of comMarcador) {
      expect(marcarResolucao(i.texto ?? "", ctx), i.id).not.toBeNull();
      expect(pintados(segmentarResolucao(i.texto ?? "", ctx)).length, i.id).toBeGreaterThan(0);
    }
  });

  it("🔴 o contexto da tela É o da montagem: resolvido com ele, todo artigo sai como no documento", () => {
    const ctx = contextoDeResolucao({ documento, porCapitulo, valores: cheio, quadros: undefined });
    const doc = montarEditalCompleto({
      documento,
      porCapitulo,
      valores: cheio,
      quadros: undefined,
      cabecalho: {
        numero_edital: "002",
        ano: 2026,
        secretaria_sigla: "SMA",
        secretaria_publicadora: null,
        natureza_juridica: "CONCURSO_PUBLICO",
        orgao_demandante: "Secretaria",
      },
    });
    const cruPorId = new Map(itensDoModelo.map((i) => [i.id, i.texto ?? ""]));
    let conferidos = 0;
    for (const cap of doc.capitulos) {
      for (const a of cap.artigos) {
        const cru = cruPorId.get(a.id);
        if (cru === undefined) continue; // bloco gerado: não tem texto cru próprio
        expect(resolverMarcadores(cru, ctx), a.id).toBe(a.texto);
        conferidos += 1;
      }
    }
    expect(conferidos).toBeGreaterThan(300);
  });
});

describe("marcadoresDoTexto — o texto CRU, para a camada atrás do campo", () => {
  it("🔴 devolve o texto digitado letra por letra (`**` incluído): é o que alinha a camada", () => {
    const cru = "**Até** {{item:laudo}}, {{campo:x}}\ne {{redigir:algo}} fim ";
    expect(marcadoresDoTexto(cru, BASE).map((t) => t.texto).join("")).toBe(cru);
  });

  it("separa cada marcador e diz se resolve", () => {
    const t = marcadoresDoTexto("a {{item:laudo}} b {{item:nada}} c {{redigir:x}}", BASE);
    expect(t.filter((x) => x.tipo !== "literal")).toEqual([
      { texto: "{{item:laudo}}", tipo: "resolvido" },
      { texto: "{{item:nada}}", tipo: "nao_resolvido" },
      { texto: "{{redigir:x}}", tipo: "redigir" },
    ]);
  });

  it("sem contexto (carregando): todo marcador é a cor neutra, nunca o vermelho de 'não resolve'", () => {
    const t = marcadoresDoTexto("{{item:nada}} {{campo:numero_edital}}", undefined);
    expect(t.filter((x) => x.tipo !== "literal").map((x) => x.tipo)).toEqual(["resolvido", "resolvido"]);
  });

  it("texto sem marcador: um trecho só, literal", () => {
    expect(marcadoresDoTexto("só texto {{incompleto", BASE)).toEqual([{ texto: "só texto {{incompleto", tipo: "literal" }]);
  });
});

describe("sobreporAncorasDoRascunho — a âncora ainda não salva", () => {
  const ctx: ContextoDeResolucao = { ...BASE, ancoras: new Map([["laudo", "8.4"], ["outra", "8.5"]]), quadros: new Map([["q1", "II"]]) };

  it("sem mudança, devolve o MESMO contexto", () => {
    expect(sobreporAncorasDoRascunho(ctx, [{ ancoraGravada: "laudo", ancoraAtual: "laudo", numero: "8.4", quadro: false }], true)).toBe(ctx);
  });

  it("âncora nova entra com o número da tela; a renomeada sai com o nome antigo", () => {
    const r = sobreporAncorasDoRascunho(
      ctx,
      [
        { ancoraGravada: "", ancoraAtual: "nova", numero: "8.1", quadro: false },
        { ancoraGravada: "laudo", ancoraAtual: "laudo_pcd", numero: "8.4", quadro: false },
      ],
      true,
    );
    expect(r.ancoras.get("nova")).toBe("8.1");
    expect(r.ancoras.get("laudo_pcd")).toBe("8.4");
    expect(r.ancoras.has("laudo")).toBe(false);
    // o contexto original não foi tocado
    expect(ctx.ancoras.has("laudo")).toBe(true);
  });

  it("a âncora nova NÃO toma a de outro artigo", () => {
    const r = sobreporAncorasDoRascunho(ctx, [{ ancoraGravada: "", ancoraAtual: "outra", numero: "8.1", quadro: false }], true);
    expect(r.ancoras.get("outra")).toBe("8.5");
  });

  it("capítulo desligado: a âncora renomeada sai e a nova não entra — o documento não a tem", () => {
    const r = sobreporAncorasDoRascunho(ctx, [{ ancoraGravada: "laudo", ancoraAtual: "x", numero: "8.4", quadro: false }], false);
    expect(r.ancoras.has("laudo")).toBe(false);
    expect(r.ancoras.has("x")).toBe(false);
  });

  it("artigo de quadro renomeado leva o número romano junto", () => {
    const r = sobreporAncorasDoRascunho(ctx, [{ ancoraGravada: "q1", ancoraAtual: "q_novo", numero: "", quadro: true }], true);
    expect(r.quadros.get("q_novo")).toBe("II");
    expect(r.quadros.has("q1")).toBe(false);
  });
});
