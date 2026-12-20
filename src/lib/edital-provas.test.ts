/**
 * As contas da Prova Objetiva nova (etapa 3, 2026-12-18): o número da prova é a POSIÇÃO, o
 * total é a SOMA (área sem número não entra, e é contada à parte), e mover uma casa não sai
 * da lista.
 */
import { describe, it, expect } from "vitest";
import {
  VINCULO_EM_CURSO, cargosSemProva, comAcaoEmCurso, conferirProvas, mensagemErroProva, minimoParaAprovacao, moverUmaCasa, numeroDaProva, resultadoDoArrasto,
  totalDaProva,
} from "@/lib/edital-provas";

describe("numeroDaProva", () => {
  it("🔴 é a posição pela ordem — o buraco deixado por uma exclusão não aparece", () => {
    const provas = [{ id: "c", ordem: 7 }, { id: "a", ordem: 0 }, { id: "b", ordem: 3 }];
    expect(["a", "b", "c"].map((id) => numeroDaProva(provas, id))).toEqual([1, 2, 3]);
    expect(numeroDaProva(provas, "x")).toBeNull();
  });
});

describe("totalDaProva", () => {
  const area = (q: number | null, id = String(q)) => ({ id, prova_id: "p", area_id: id, quantidade_questoes: q });
  it("soma as áreas com número e conta à parte as que estão a definir", () => {
    expect(totalDaProva([area(10), area(null, "n"), area(15)])).toEqual({ soma: 25, aDefinir: 1 });
  });
  it("prova sem área: zero, nada a definir", () => {
    expect(totalDaProva([])).toEqual({ soma: 0, aDefinir: 0 });
  });
});

describe("moverUmaCasa", () => {
  it("troca com a vizinha", () => {
    expect(moverUmaCasa(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"]);
    expect(moverUmaCasa(["a", "b", "c"], 1, 1)).toEqual(["a", "c", "b"]);
  });
  it("nas pontas devolve null (o botão fica desabilitado, nada vai ao banco)", () => {
    expect(moverUmaCasa(["a", "b"], 0, -1)).toBeNull();
    expect(moverUmaCasa(["a", "b"], 1, 1)).toBeNull();
  });
});

describe("minimoParaAprovacao (veio de edital-prova.ts na etapa 6)", () => {
  it("50% de 50 é 25 e de 70 é 35 — os dois exatos nos editais reais", () => {
    expect(minimoParaAprovacao(50, 50)).toBe(25);
    expect(minimoParaAprovacao(70, 50)).toBe(35);
  });

  it("🔴 arredonda para CIMA: 40% de 33 é 13,2 e o mínimo é 14 — 13 acertos não atingem 40% (M13)", () => {
    // Decisão do usuário em 2026-12-17. Com `Math.round` saía 13, e 13/33 = 39,4%: o quadro
    // aprovaria abaixo do percentual que o próprio edital declara. É o caso que separa as duas
    // regras — 50% de 45 (22,5) dá 23 nas duas e não serve de prova.
    expect(minimoParaAprovacao(33, 40)).toBe(14);
    expect(minimoParaAprovacao(45, 50)).toBe(23);
    expect(minimoParaAprovacao(33, 60)).toBe(20); // 19,8
    expect(minimoParaAprovacao(70, 57.15)).toBe(41); // 40,005: percentual com duas casas também sobe
  });

  it("⭐ CONTROLE: o mínimo exato NÃO sobe um acerto — 50% de 50 é 25, não 26", () => {
    expect(minimoParaAprovacao(50, 50)).toBe(25);
    expect(minimoParaAprovacao(40, 25)).toBe(10);
  });

  it("sem total ou sem percentual devolve null, não zero", () => {
    expect(minimoParaAprovacao(null, 50)).toBeNull();
    expect(minimoParaAprovacao(50, null)).toBeNull();
  });
});

describe("mensagemErroProva", () => {
  it("traduz as constraints pelo nome", () => {
    expect(mensagemErroProva('duplicate key value violates unique constraint "edital_areas_prova_nome_key"'))
      .toBe("Já existe uma área com esse nome neste edital.");
    expect(mensagemErroProva('new row for relation "edital_regra_prova_objetiva" violates check constraint "chk_regra_prova_permanencia_dentro_da_duracao"'))
      .toBe("A permanência mínima não pode passar da duração da prova.");
    expect(mensagemErroProva('violates check constraint "chk_regra_prova_permanencia"')).toBe("O tempo não pode ser negativo.");
    expect(mensagemErroProva('violates check constraint "chk_regra_prova_corte"')).toMatch(/maior que 0 e no máximo 100/);
    expect(mensagemErroProva("permission denied")).toMatch(/só um administrador/);
  });
  it("a frase da área em uso (PO003) passa como veio", () => {
    const m = 'A área "Matemática" está nas Provas 1 e 3. Tire-a das provas antes de excluí-la.';
    expect(mensagemErroProva(m)).toBe(m);
  });
  it("🔵 etapa 6: a área com ementa ou com critério de desempate diz ONDE está em uso", () => {
    // A FK é RESTRICT (decisão J): sem a tradução, o usuário leria o texto cru do Postgres e
    // não saberia que o que segura a área é o Anexo I ou o desempate, e não uma prova.
    expect(mensagemErroProva('update or delete on table "edital_areas_prova" violates foreign key constraint "conteudo_programatico_area_fkey" on table "conteudo_programatico"'))
      .toBe("Essa área tem ementa no Conteúdo Programático (Anexo I). Apague ou troque a área da ementa antes de excluí-la.");
    expect(mensagemErroProva('update or delete on table "edital_areas_prova" violates foreign key constraint "criterios_desempate_area_fkey" on table "criterios_desempate"'))
      .toBe("Essa área é critério de desempate. Tire o critério ou troque a área dele antes de excluí-la.");
  });
});

describe("resultadoDoArrasto (decisões M, N, O)", () => {
  const nas = [{ id: "v-pa", prova_id: "p1", area_id: "ar-port", quantidade_questoes: 10 }];
  const cargoSolto = { tipo: "cargo" as const, editalCargoId: "ec1", vinculoId: null, provaId: null };
  const cargoNaP1 = { tipo: "cargo" as const, editalCargoId: "ec1", vinculoId: "v1", provaId: "p1" };
  const areaSolta = (areaId: string) => ({ tipo: "area" as const, areaId, vinculoId: null, provaId: null });
  const areaNaP1 = { tipo: "area" as const, areaId: "ar-port", vinculoId: "v-pa", provaId: "p1" };
  const prova = (provaId: string) => ({ tipo: "prova" as const, provaId });
  const pecas = { tipo: "pecas" as const };

  it("cargo solto na prova: vincula", () => {
    expect(resultadoDoArrasto(cargoSolto, prova("p2"), nas)).toEqual({ tipo: "vincularCargo", provaId: "p2", editalCargoId: "ec1" });
  });
  it("🔴 O: cargo de uma prova para outra MUDA direto", () => {
    expect(resultadoDoArrasto(cargoNaP1, prova("p2"), nas)).toEqual({ tipo: "moverCargo", vinculoId: "v1", provaId: "p2" });
  });
  it("N: de volta à coluna das peças tira da prova", () => {
    expect(resultadoDoArrasto(cargoNaP1, pecas, nas)).toEqual({ tipo: "tirarCargo", vinculoId: "v1" });
    expect(resultadoDoArrasto(areaNaP1, pecas, nas)).toEqual({ tipo: "tirarArea", vinculoId: "v-pa" });
  });
  it("área da coluna: acrescenta, e pode ir para várias provas", () => {
    expect(resultadoDoArrasto(areaSolta("ar-port"), prova("p2"), nas)).toEqual({ tipo: "acrescentarArea", provaId: "p2", areaId: "ar-port" });
  });
  it("área de uma prova para outra muda (com as questões)", () => {
    expect(resultadoDoArrasto(areaNaP1, prova("p2"), nas)).toEqual({ tipo: "moverArea", vinculoId: "v-pa", provaId: "p2" });
  });
  it("🔴 área que JÁ está na prova de destino: nada (a UNIQUE do banco, fielmente)", () => {
    expect(resultadoDoArrasto(areaSolta("ar-port"), prova("p1"), nas)).toEqual({ tipo: "nada" });
    // controle: outra área na mesma prova entra
    expect(resultadoDoArrasto(areaSolta("ar-mat"), prova("p1"), nas).tipo).toBe("acrescentarArea");
  });
  it("mesmo lugar, peça solta de volta na coluna, ou fora de tudo: nada", () => {
    expect(resultadoDoArrasto(cargoNaP1, prova("p1"), nas)).toEqual({ tipo: "nada" });
    expect(resultadoDoArrasto(areaNaP1, prova("p1"), nas)).toEqual({ tipo: "nada" });
    expect(resultadoDoArrasto(cargoSolto, pecas, nas)).toEqual({ tipo: "nada" });
    expect(resultadoDoArrasto(areaSolta("ar-port"), pecas, nas)).toEqual({ tipo: "nada" });
    expect(resultadoDoArrasto(cargoSolto, null, nas)).toEqual({ tipo: "nada" });
  });
});

describe("cargosSemProva", () => {
  it("só os que não têm vínculo", () => {
    const cargos = [{ id: "a" }, { id: "b" }, { id: "c" }];
    expect(cargosSemProva(cargos, [{ id: "v", prova_id: "p", edital_cargo_id: "b" }])).toEqual([{ id: "a" }, { id: "c" }]);
  });
});

describe("conferirProvas — o portão do capítulo (etapa 5)", () => {
  const regra = {
    duracao_minutos: 180, tempo_minimo_permanencia_minutos: 60, tempo_minimo_levar_caderno_minutos: 120,
    nota_corte_percentual: 50, permite_zerar_area: null,
  };
  const completo = {
    areas: [{ id: "ar1", nome: "Português", ordem: 0 }],
    provas: [{ id: "p1", ordem: 0 }],
    cargosNasProvas: [{ id: "v1", prova_id: "p1", edital_cargo_id: "ec1" }],
    areasNasProvas: [{ id: "x1", prova_id: "p1", area_id: "ar1", quantidade_questoes: 40 }],
    regra,
  };
  const cargos = [{ id: "ec1", cargo_nome: "Vigia" }];

  it("⭐ CONTROLE POSITIVO: tudo preenchido, nada a acusar ('pode zerar' sem resposta é do linter, não daqui)", () => {
    expect(conferirProvas(completo, cargos)).toEqual([]);
  });

  it("edital vazio: sem áreas, sem provas, cargo sem prova, regra incompleta — tudo erro", () => {
    const a = conferirProvas({ areas: [], provas: [], cargosNasProvas: [], areasNasProvas: [], regra: null }, cargos);
    expect(a.map((x) => x.severidade)).toEqual(["erro", "erro", "erro", "erro"]);
    expect(a.map((x) => x.mensagem)).toEqual([
      "Nenhuma área de prova cadastrada.",
      "Nenhuma prova criada.",
      "Cargo sem prova: Vigia.",
      "Regra geral do concurso: falta duração, permanência mínima, tempo para levar o caderno, nota de corte.",
    ]);
  });

  it("prova sem cargo, prova sem área, questões a definir — nomeando a prova pela posição", () => {
    const a = conferirProvas({
      ...completo,
      provas: [{ id: "p1", ordem: 0 }, { id: "p2", ordem: 7 }],
      areasNasProvas: [{ id: "x1", prova_id: "p1", area_id: "ar1", quantidade_questoes: null }],
    }, cargos);
    expect(a.map((x) => x.mensagem)).toEqual([
      "Prova 1: questões a definir em Português.",
      "Prova 2 sem cargo.",
      "Prova 2 sem área.",
    ]);
  });

  it("🔴 S: área que nenhuma prova usa é ERRO (sairia uma coluna inteira de '—')", () => {
    const a = conferirProvas({ ...completo, areas: [...completo.areas, { id: "ar2", nome: "Inglês", ordem: 1 }] }, cargos);
    expect(a).toEqual([{
      severidade: "erro", regra: "area-sem-prova",
      mensagem: 'A área Inglês não está em nenhuma prova — sairia uma coluna inteira de "—" no quadro.',
    }]);
  });

  it("regra geral: só o campo que falta; permanência ZERO não é falta", () => {
    const a = conferirProvas({ ...completo, regra: { ...regra, tempo_minimo_permanencia_minutos: 0, nota_corte_percentual: null } }, cargos);
    expect(a.map((x) => x.mensagem)).toEqual(["Regra geral do concurso: falta nota de corte."]);
  });
});

describe("comAcaoEmCurso — o quadro enquanto a soltura grava (2026-12-20)", () => {
  const base = {
    areas: [{ id: "a1", nome: "Português", ordem: 0 }],
    provas: [{ id: "p1", ordem: 0 }, { id: "p2", ordem: 1 }],
    cargosNasProvas: [{ id: "v1", prova_id: "p1", edital_cargo_id: "c1" }],
    areasNasProvas: [{ id: "w1", prova_id: "p1", area_id: "a1", quantidade_questoes: 20 }],
    regra: null,
  };

  it("🔴 cargo sem prova solto na prova: aparece NELA já, e sai da coluna 'Cargos sem prova'", () => {
    const { dados, emCurso } = comAcaoEmCurso(base, { tipo: "vincularCargo", provaId: "p2", editalCargoId: "c2" });
    expect(dados.cargosNasProvas).toContainEqual({ id: VINCULO_EM_CURSO, prova_id: "p2", edital_cargo_id: "c2" });
    expect(cargosSemProva([{ id: "c1" }, { id: "c2" }], dados.cargosNasProvas)).toEqual([]);
    expect(emCurso).toBe(VINCULO_EM_CURSO);
  });

  it("mudar de prova troca SÓ o prova_id do vínculo movido, e as questões vão junto", () => {
    const c = comAcaoEmCurso(base, { tipo: "moverCargo", vinculoId: "v1", provaId: "p2" });
    expect(c.dados.cargosNasProvas).toEqual([{ id: "v1", prova_id: "p2", edital_cargo_id: "c1" }]);
    expect(c.emCurso).toBe("v1");
    const a = comAcaoEmCurso(base, { tipo: "moverArea", vinculoId: "w1", provaId: "p2" });
    expect(a.dados.areasNasProvas).toEqual([{ id: "w1", prova_id: "p2", area_id: "a1", quantidade_questoes: 20 }]);
  });

  it("área nova entra 'a definir'; tirar some da prova e o cargo volta para a coluna", () => {
    const a = comAcaoEmCurso(base, { tipo: "acrescentarArea", provaId: "p2", areaId: "a1" });
    expect(a.dados.areasNasProvas).toHaveLength(2);
    expect(a.dados.areasNasProvas[1]).toEqual({ id: VINCULO_EM_CURSO, prova_id: "p2", area_id: "a1", quantidade_questoes: null });
    const t = comAcaoEmCurso(base, { tipo: "tirarCargo", vinculoId: "v1" });
    expect(cargosSemProva([{ id: "c1" }], t.dados.cargosNasProvas)).toEqual([{ id: "c1" }]);
    expect(t.emCurso).toBeNull();
    expect(comAcaoEmCurso(base, { tipo: "tirarArea", vinculoId: "w1" }).dados.areasNasProvas).toEqual([]);
  });

  it("⭐ CONTROLE POSITIVO: não mexe no lido (o cache) — 'nada' devolve o mesmo objeto", () => {
    const antes = JSON.stringify(base);
    comAcaoEmCurso(base, { tipo: "moverCargo", vinculoId: "v1", provaId: "p2" });
    comAcaoEmCurso(base, { tipo: "tirarArea", vinculoId: "w1" });
    expect(JSON.stringify(base)).toBe(antes);
    expect(comAcaoEmCurso(base, { tipo: "nada" })).toEqual({ dados: base, emCurso: null });
  });
});
