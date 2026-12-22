/**
 * Bateria dos hooks de CARGOS.
 *
 * O que esta bateria guarda, e por que cada caso está aqui:
 *
 *  - **A assimetria dos dois upserts.** `criarCargo` usa `ignoreDuplicates: true` e
 *    `salvarApelidos` usa o padrão (`merge-duplicates`). Não é inconsistência: medido
 *    contra o banco real, um upsert com `merge` em `cargos` **RENOMEIA o cargo existente**
 *    quando o usuário digita outra grafia — criar viraria renomear, em silêncio, para
 *    milhares de inscritos. Em `cargo_apelidos`, sobrescrever é justamente o desejado.
 *    Se alguém "uniformizar" as duas chamadas, os testes daqui caem.
 *  - **As strings de `onConflict`.** São o que faz o banco casar com o índice certo. Uma
 *    string errada não dá erro de compilação e só aparece como dado duplicado.
 *  - **`isLoading` distinguível de lista vazia.** O padrão de defeito mais repetido deste
 *    repo (3 ocorrências em 26/07). Aqui a consequência seria o usuário criar duplicata do
 *    cargo que já existe, porque a tela mostrou o catálogo como vazio enquanto carregava.
 *
 * Ler `my_rules/estrutura/transversais/testes.md` (as 7 armadilhas) antes de estender.
 * Contrato da feature: `my_rules/estrutura/modulos/cargos/00-modulo.md`.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { act, waitFor } from "@testing-library/react";
import {
  supabaseMock,
  setTableResult,
  setTableResultSequence,
  resetSupabaseMock,
  erroPostgrest,
  builderQueChamou,
  buildersDaTabela,
  setRpcResult,
} from "@/test/supabase-mock";
import { renderHookWithProviders, createTestQueryClient } from "@/test/utils";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});

const { toastMock } = vi.hoisted(() => ({ toastMock: vi.fn() }));
vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: toastMock }),
}));

import {
  useCargos,
  useCargosComUso,
  useCargoApelidos,
  useCriarCargo,
  useCadastrarCargo,
  useAtualizarCargo,
  useExcluirCargo,
  useSalvarApelidos,
  useDescricaoDoCargo,
  mensagemErroCargo,
  type Cargo,
} from "@/hooks/useCargos";

const ID_DOCENTE = "aaaaaaaa-0000-0000-0000-000000000001";
const ID_ARTE = "aaaaaaaa-0000-0000-0000-000000000002";

const cargo = (id: string, nome: string): Cargo => ({
  id,
  nome,
  nome_chave: nome.trim().toLowerCase(),
  // 🔵 Entraram em 2026-09-17 com a fatia 8. `null` aqui é "não declarado", que é o
  // estado em que todo cargo do banco está hoje — e é justamente o que o linter do
  // edital acusa, para que a regra do conselho não degrade em silêncio.
  escolaridade_minima: null,
  conselho_classe_obrigatorio: null,
  descricao_sumaria: null,
  codigo: null,
  grupo: null,
  carga_horaria_valor: null,
  carga_horaria_medida: null,
  carga_horaria_periodo: null,
  ativo: true,
  created_at: "2026-07-27T00:00:00Z",
  updated_at: "2026-07-27T00:00:00Z",
});

beforeEach(() => {
  resetSupabaseMock();
  toastMock.mockClear();
});

describe("useCargos", () => {
  it("lista o catálogo ordenado por nome", async () => {
    setTableResult("cargos", {
      data: [cargo(ID_ARTE, "ARTE"), cargo(ID_DOCENTE, "DOCENTE II")],
      error: null,
    });
    const { result } = renderHookWithProviders(() => useCargos());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.cargos.map((c) => c.nome)).toEqual(["ARTE", "DOCENTE II"]);

    const builder = builderQueChamou("cargos", "select");
    expect(builder.order).toHaveBeenCalledWith("nome", { ascending: true });
  });

  it("⚠️ isLoading é distinguível de catálogo vazio", async () => {
    // O defeito que este teste impede: a tela do passo 3 tratar "carregando" como "não há
    // cargos", mostrar tudo como não-associado e o usuário criar duplicata do que existe.
    setTableResult("cargos", { data: [], error: null });
    const { result } = renderHookWithProviders(() => useCargos());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.cargos).toEqual([]);

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.cargos).toEqual([]);
  });

  it("NÃO filtra por ativo — cargo inativo continua listado", async () => {
    // Filtrar aqui esconderia o cargo de inscritos já gravados. A coluna `ativo` existe
    // para uma futura tela de gestão (etapa 7) e não tem consumidor hoje.
    setTableResult("cargos", {
      data: [{ ...cargo(ID_ARTE, "ARTE"), ativo: false }],
      error: null,
    });
    const { result } = renderHookWithProviders(() => useCargos());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.cargos).toHaveLength(1);
    expect(builderQueChamou("cargos", "select").eq).not.toHaveBeenCalledWith("ativo", true);
  });

  it("erro do banco chega ao consumidor", async () => {
    setTableResult("cargos", {
      data: null,
      error: erroPostgrest("42501", "permission denied for table cargos"),
    });
    const { result } = renderHookWithProviders(() => useCargos());

    await waitFor(() => expect(result.current.error).toBeTruthy());
    expect(result.current.cargos).toEqual([]);
  });
});

describe("useCargoApelidos", () => {
  it("devolve o mapa texto_chave → cargo_id, pronto para o pré-preenchimento", async () => {
    setTableResult("cargo_apelidos", {
      data: [
        { texto_origem: "DOCENTE I ¿ HISTÓRIA", texto_chave: "docente i ¿ história", cargo_id: ID_DOCENTE },
        { texto_origem: "ARTE", texto_chave: "arte", cargo_id: ID_ARTE },
      ],
      error: null,
    });
    const { result } = renderHookWithProviders(() => useCargoApelidos());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.apelidos.get("docente i ¿ história")).toBe(ID_DOCENTE);
    expect(result.current.apelidos.get("arte")).toBe(ID_ARTE);
  });

  it("⭐ a chave do mapa casa com a normalização de cargosDaPlanilha", async () => {
    // Se as duas divergirem, o cargo aparece como não-associado mesmo já tendo sido
    // resolvido numa importação anterior — e o usuário refaz trabalho sem entender por quê.
    // `cargosDaPlanilha` normaliza com `.trim().toLowerCase()`; o banco, com lower(btrim()).
    setTableResult("cargo_apelidos", {
      data: [{ texto_origem: "  DOCENTE II  ", texto_chave: "docente ii", cargo_id: ID_DOCENTE }],
      error: null,
    });
    const { result } = renderHookWithProviders(() => useCargoApelidos());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.apelidos.get("  DOCENTE II  ".trim().toLowerCase())).toBe(ID_DOCENTE);
  });

  it("⚠️ isLoading é distinguível de 'nenhum apelido guardado'", async () => {
    setTableResult("cargo_apelidos", { data: [], error: null });
    const { result } = renderHookWithProviders(() => useCargoApelidos());

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.apelidos.size).toBe(0);
  });
});

describe("useCriarCargo", () => {
  it("⭐ usa ignoreDuplicates — criar NÃO pode renomear o cargo existente", async () => {
    // Medido contra o banco real em 2026-07-27: com `merge-duplicates`, criar "docente ii"
    // quando existe "DOCENTE II" faz o ON CONFLICT DO UPDATE trocar o nome da linha, e o
    // catálogo inteiro passa a exibir a grafia nova. É a asserção mais importante do
    // arquivo — se alguém trocar para `false`, o efeito é invisível na tela de criação e
    // só aparece depois, como cargo renomeado.
    setTableResult("cargos", { data: [cargo(ID_DOCENTE, "DOCENTE II")], error: null });
    const { result } = renderHookWithProviders(() => useCriarCargo());

    await act(async () => {
      await result.current.criarCargo("DOCENTE II");
    });

    expect(builderQueChamou("cargos", "upsert").upsert).toHaveBeenCalledWith(
      expect.objectContaining({ nome: "DOCENTE II" }),
      { onConflict: "nome_chave", ignoreDuplicates: true },
    );
  });

  it("devolve o cargo recém-criado quando o nome é inédito", async () => {
    setTableResult("cargos", { data: [cargo(ID_ARTE, "ARTE")], error: null });
    const { result } = renderHookWithProviders(() => useCriarCargo());

    let criado: Cargo | undefined;
    await act(async () => {
      criado = await result.current.criarCargo("ARTE");
    });

    expect(criado?.id).toBe(ID_ARTE);
    expect(criado?.nome).toBe("ARTE");
  });

  it("⭐ nome que já existe devolve o id EXISTENTE, sem erro (D10)", async () => {
    // Dois caminhos chegam aqui: o usuário digita um nome que já está no catálogo sem ver,
    // ou dois admins importam ao mesmo tempo e ambos tentam criar. Nos dois casos a
    // intenção é "quero ESTE cargo" — devolver 'duplicate key' trataria intenção certa
    // como erro. O upsert com DO NOTHING volta `[]`; daí a busca pelo dono do nome.
    setTableResultSequence("cargos", [
      { data: [], error: null }, // o upsert não inseriu: já existia
      { data: cargo(ID_DOCENTE, "DOCENTE II"), error: null }, // a busca pelo nome_chave
    ]);
    const { result } = renderHookWithProviders(() => useCriarCargo());

    let obtido: Cargo | undefined;
    await act(async () => {
      obtido = await result.current.criarCargo("docente ii");
    });

    expect(obtido?.id).toBe(ID_DOCENTE);
    // E o nome devolvido é o CANÔNICO já cadastrado, não o que o usuário acabou de digitar.
    expect(obtido?.nome).toBe("DOCENTE II");
    expect(toastMock).not.toHaveBeenCalled();
  });

  it("busca o existente pela chave normalizada", async () => {
    setTableResultSequence("cargos", [
      { data: [], error: null },
      { data: cargo(ID_DOCENTE, "DOCENTE II"), error: null },
    ]);
    const { result } = renderHookWithProviders(() => useCriarCargo());

    await act(async () => {
      await result.current.criarCargo("  Docente II  ");
    });

    const busca = buildersDaTabela("cargos").find(
      (b) => (b.eq as ReturnType<typeof vi.fn>).mock.calls.length > 0,
    );
    expect(busca?.eq).toHaveBeenCalledWith("nome_chave", "docente ii");
  });

  it("tira espaços das pontas antes de gravar", async () => {
    setTableResult("cargos", { data: [cargo(ID_ARTE, "ARTE")], error: null });
    const { result } = renderHookWithProviders(() => useCriarCargo());

    await act(async () => {
      await result.current.criarCargo("   ARTE   ");
    });

    expect(builderQueChamou("cargos", "upsert").upsert).toHaveBeenCalledWith(
      expect.objectContaining({ nome: "ARTE" }),
      expect.anything(),
    );
  });

  it("carimba created_by com o usuário da sessão", async () => {
    setTableResult("cargos", { data: [cargo(ID_ARTE, "ARTE")], error: null });
    const { result } = renderHookWithProviders(() => useCriarCargo());

    await act(async () => {
      await result.current.criarCargo("ARTE");
    });

    expect(builderQueChamou("cargos", "upsert").upsert).toHaveBeenCalledWith(
      expect.objectContaining({ created_by: "user-teste-1" }),
      expect.anything(),
    );
  });

  it("invalida ['cargos'] — senão o Select não mostra o recém-criado", async () => {
    setTableResult("cargos", { data: [cargo(ID_ARTE, "ARTE")], error: null });
    const { result } = renderHookWithProviders(() => useCriarCargo());

    const antes = supabaseMock.from.mock.calls.length;
    await act(async () => {
      await result.current.criarCargo("ARTE");
    });

    await waitFor(() => expect(supabaseMock.from.mock.calls.length).toBeGreaterThan(antes));
  });

  it("erro do banco chega à UI com a MENSAGEM DO BANCO, não com texto genérico", async () => {
    // Regra que este repo já teve de aprender duas vezes: mensagem de banco passa adiante.
    setTableResult("cargos", {
      data: null,
      error: erroPostgrest("42501", "new row violates row-level security policy"),
    });
    const { result } = renderHookWithProviders(() => useCriarCargo());

    await act(async () => {
      await result.current.criarCargo("ARTE").catch(() => undefined);
    });

    expect(toastMock).toHaveBeenCalledWith(
      expect.objectContaining({ description: expect.stringMatching(/administrador/i) }),
    );
  });

  it("acusa em vez de devolver undefined quando não cria nem acha", async () => {
    // Estado que não deveria existir (o upsert não inseriu, logo havia conflito). Falhar
    // com mensagem é melhor do que devolver undefined e quebrar a tela mais adiante.
    setTableResultSequence("cargos", [
      { data: [], error: null },
      { data: null, error: null },
    ]);
    const { result } = renderHookWithProviders(() => useCriarCargo());

    await expect(
      act(async () => {
        await result.current.criarCargo("FANTASMA");
      }),
    ).rejects.toThrow(/FANTASMA/);
  });
});

describe("useSalvarApelidos", () => {
  it("⭐ usa merge-duplicates — reassociar uma grafia ATUALIZA, não duplica", async () => {
    // A assimetria deliberada com `criarCargo`: lá sobrescrever apagaria o nome canônico;
    // aqui sobrescrever é o desejado, porque a decisão NOVA do usuário vence a antiga.
    setTableResult("cargo_apelidos", { data: null, error: null });
    const { result } = renderHookWithProviders(() => useSalvarApelidos());

    await act(async () => {
      await result.current.salvarApelidos([
        { texto_origem: "DOCENTE I ¿ HISTÓRIA", cargo_id: ID_DOCENTE },
      ]);
    });

    const chamada = builderQueChamou("cargo_apelidos", "upsert").upsert;
    expect(chamada).toHaveBeenCalledWith(expect.any(Array), { onConflict: "texto_chave" });
    // Sem `ignoreDuplicates: true` — é o que permite a atualização.
    expect(chamada).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ ignoreDuplicates: true }),
    );
  });

  it("manda todos os pares num lote só", async () => {
    setTableResult("cargo_apelidos", { data: null, error: null });
    const { result } = renderHookWithProviders(() => useSalvarApelidos());

    await act(async () => {
      await result.current.salvarApelidos([
        { texto_origem: "DOCENTE II", cargo_id: ID_DOCENTE },
        { texto_origem: "ARTE", cargo_id: ID_ARTE },
      ]);
    });

    const linhas = builderQueChamou("cargo_apelidos", "upsert").upsert.mock.calls[0][0];
    expect(linhas).toHaveLength(2);
    expect(linhas[0]).toMatchObject({ texto_origem: "DOCENTE II", cargo_id: ID_DOCENTE });
    expect(linhas[1]).toMatchObject({ texto_origem: "ARTE", cargo_id: ID_ARTE });
  });

  it("preserva o texto de origem como veio, só tirando espaço das pontas", async () => {
    // O '¿' NÃO pode ser limpo aqui: é justamente ele que precisa casar com a planilha
    // na próxima importação.
    setTableResult("cargo_apelidos", { data: null, error: null });
    const { result } = renderHookWithProviders(() => useSalvarApelidos());

    await act(async () => {
      await result.current.salvarApelidos([
        { texto_origem: "  DOCENTE I ¿ HISTÓRIA  ", cargo_id: ID_DOCENTE },
      ]);
    });

    const linhas = builderQueChamou("cargo_apelidos", "upsert").upsert.mock.calls[0][0];
    expect(linhas[0].texto_origem).toBe("DOCENTE I ¿ HISTÓRIA");
  });

  it("lote vazio não chama o banco", async () => {
    const { result } = renderHookWithProviders(() => useSalvarApelidos());

    await act(async () => {
      await result.current.salvarApelidos([]);
    });

    expect(supabaseMock.from).not.toHaveBeenCalledWith("cargo_apelidos");
  });

  it("erro do banco vira toast com a mensagem do banco", async () => {
    setTableResult("cargo_apelidos", {
      data: null,
      error: erroPostgrest("42501", "permission denied for table cargo_apelidos"),
    });
    const { result } = renderHookWithProviders(() => useSalvarApelidos());

    await act(async () => {
      await result.current
        .salvarApelidos([{ texto_origem: "ARTE", cargo_id: ID_ARTE }])
        .catch(() => undefined);
    });

    expect(toastMock).toHaveBeenCalledWith(
      expect.objectContaining({ description: expect.stringMatching(/administrador/i) }),
    );
  });
});

describe("useCadastrarCargo — a criação pela TELA DE GESTÃO", () => {
  it("⭐ é um INSERT simples, com os três campos numa gravação só — NÃO o upsert da importação", async () => {
    // O upsert com ignoreDuplicates (useCriarCargo) devolve o cargo existente como
    // sucesso, que é o certo na importação e era o defeito na tela: nome repetido virava
    // "Cargo criado" e a declaração do formulário sobrescrevia a do cargo existente.
    setTableResult("cargos", { data: cargo(ID_ARTE, "ENFERMEIRO"), error: null });
    const { result } = renderHookWithProviders(() => useCadastrarCargo());

    await act(async () => {
      await result.current.cadastrarCargo({
        nome: "  ENFERMEIRO  ",
        escolaridade_minima: "SUPERIOR",
        conselho_classe_obrigatorio: "COREN",
        codigo: "ENF-1",
        grupo: "SAÚDE",
        carga_horaria_valor: 30,
        carga_horaria_medida: "HORAS",
        carga_horaria_periodo: "SEMANA",
      });
    });

    // 🔵 2026-12-22: código, grupo e carga vão na MESMA gravação — um 2º passo que falhasse
    // deixaria o cargo criado sem eles.
    expect(builderQueChamou("cargos", "insert").insert).toHaveBeenCalledWith(
      expect.objectContaining({
        nome: "ENFERMEIRO",
        escolaridade_minima: "SUPERIOR",
        conselho_classe_obrigatorio: "COREN",
        codigo: "ENF-1",
        grupo: "SAÚDE",
        carga_horaria_valor: 30,
        carga_horaria_medida: "HORAS",
        carga_horaria_periodo: "SEMANA",
      }),
    );
    expect(buildersDaTabela("cargos").some((b) => b.upsert.mock.calls.length > 0)).toBe(false);
  });

  it("🔴 nome repetido é RECUSADO e a mensagem diz por quê", async () => {
    // A recusa é do índice único `cargos_nome_chave_key` — provada no banco local com
    // caixa e espaços diferentes ('  enfermeiro teste dup '). Aqui se prova que ela chega
    // ao usuário traduzida e que a promessa REJEITA (a tela mantém o diálogo aberto).
    setTableResult("cargos", {
      data: null,
      error: erroPostgrest(
        "23505",
        'duplicate key value violates unique constraint "cargos_nome_chave_key"',
      ),
    });
    const { result } = renderHookWithProviders(() => useCadastrarCargo());

    let rejeitou = false;
    await act(async () => {
      await result.current
        .cadastrarCargo({
          nome: "DOCENTE II", escolaridade_minima: null, conselho_classe_obrigatorio: null,
          codigo: null, grupo: null, carga_horaria_valor: null, carga_horaria_medida: null, carga_horaria_periodo: null,
        })
        .catch(() => { rejeitou = true; });
    });

    expect(rejeitou).toBe(true);
    expect(toastMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Erro ao criar cargo",
        description: expect.stringMatching(/já existe um cargo/i),
      }),
    );
  });
});

describe("useCargosComUso", () => {
  it("⭐ traz as contagens numa requisição só, pelo embed de agregação", () => {
    // Uma requisição, não uma por cargo. Se alguém trocar isto por N counts, a página
    // continua funcionando e fica lenta em silêncio — daí a asserção na string do select.
    setTableResult("cargos", { data: [], error: null });
    renderHookWithProviders(() => useCargosComUso());

    const select = builderQueChamou("cargos", "select").select.mock.calls[0][0] as string;
    expect(select).toContain("candidatos(count)");
    expect(select).toContain("cargo_apelidos(count)");
  });

  it("🔴 editais = DISTINTOS somando as MESMAS quatro tabelas da RPC excluir_cargo", async () => {
    // A tela antecipa a CA013. Se contasse só `edital_cargos`, ofereceria Excluir para um cargo
    // que só aparece no conteúdo programático de um edital — e o banco recusaria.
    setTableResult("cargos", {
      data: [
        {
          id: "c1", nome: "A", nome_chave: "a", ativo: true, escolaridade_minima: null,
          conselho_classe_obrigatorio: null, created_at: null, updated_at: null,
          candidatos: [{ count: 0 }], cargo_apelidos: [{ count: 0 }], cargo_atribuicoes: [{ count: 4 }],
          edital_cargos: [{ edital_id: "e1" }],
          conteudo_programatico: [{ edital_id: "e1" }, { edital_id: "e2" }],
          criterios_desempate: [],
          documentos_investidura: [{ edital_id: "e3" }],
        },
        {
          id: "c2", nome: "B", nome_chave: "b", ativo: true, escolaridade_minima: null,
          conselho_classe_obrigatorio: null, created_at: null, updated_at: null,
          candidatos: [{ count: 0 }], cargo_apelidos: [{ count: 0 }], cargo_atribuicoes: [{ count: 0 }],
          // ⭐ o caso que a contagem ingênua erraria: fora de edital_cargos, mas no desempate
          edital_cargos: [], conteudo_programatico: [], criterios_desempate: [{ edital_id: "e9" }],
          documentos_investidura: [],
        },
      ],
      error: null,
    });
    const { result } = renderHookWithProviders(() => useCargosComUso());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.cargos.map((c) => [c.nome, c.editais, c.atribuicoes])).toEqual([["A", 3, 4], ["B", 1, 0]]);
    const select = builderQueChamou("cargos", "select").select.mock.calls[0][0] as string;
    for (const t of ["edital_cargos(edital_id)", "conteudo_programatico(edital_id)", "criterios_desempate(edital_id)", "documentos_investidura(edital_id)", "cargo_atribuicoes(count)"]) {
      expect(select).toContain(t);
    }
  });

  it("🔴 traz escolaridade e conselho — sem eles, renomear apagava a declaração", async () => {
    // Defeito de 2026-12-17: este SELECT tinha lista própria, sem as duas colunas, e o
    // diálogo de renomear (que lê DESTA query) mandava `null` de volta ao salvar.
    setTableResult("cargos", {
      data: [
        {
          id: "c1", nome: "ENFERMEIRO", nome_chave: "enfermeiro", ativo: true,
          escolaridade_minima: "SUPERIOR", conselho_classe_obrigatorio: "COREN",
          created_at: null, updated_at: null,
          candidatos: [{ count: 0 }], cargo_apelidos: [{ count: 0 }],
        },
      ],
      error: null,
    });
    const { result } = renderHookWithProviders(() => useCargosComUso());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const select = builderQueChamou("cargos", "select").select.mock.calls[0][0] as string;
    expect(select).toContain("escolaridade_minima");
    expect(select).toContain("conselho_classe_obrigatorio");
    expect(result.current.cargos[0]).toMatchObject({
      escolaridade_minima: "SUPERIOR",
      conselho_classe_obrigatorio: "COREN",
    });
  });

  it("desembrulha o count do array que o PostgREST devolve", async () => {
    setTableResult("cargos", {
      data: [
        {
          id: "c1",
          nome: "DOCENTE II",
          nome_chave: "docente ii",
          ativo: true,
          created_at: null,
          updated_at: null,
          candidatos: [{ count: 3 }],
          cargo_apelidos: [{ count: 2 }],
        },
      ],
      error: null,
    });

    const { result } = renderHookWithProviders(() => useCargosComUso());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.cargos[0].candidatos).toBe(3);
    expect(result.current.cargos[0].apelidos).toBe(2);
  });

  it("⚠️ cargo sem uso vira 0, venha `[{count:0}]` ou array vazio", async () => {
    // Medido em 30/07: o PostgREST devolve `[{count: 0}]`. O `?? 0` cobre também o array
    // vazio, para o hook não depender dessa observação continuar valendo.
    setTableResult("cargos", {
      data: [
        { id: "a", nome: "A", nome_chave: "a", ativo: true, created_at: null, updated_at: null, candidatos: [{ count: 0 }], cargo_apelidos: [] },
        { id: "b", nome: "B", nome_chave: "b", ativo: true, created_at: null, updated_at: null, candidatos: null, cargo_apelidos: null },
      ],
      error: null,
    });

    const { result } = renderHookWithProviders(() => useCargosComUso());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.cargos.map((c) => [c.candidatos, c.apelidos])).toEqual([
      [0, 0],
      [0, 0],
    ]);
  });
});

describe("useAtualizarCargo", () => {
  it("manda só o nome, aparado — `nome_chave` é GERADA e o banco a recalcula", async () => {
    setTableResult("cargos", { data: null, error: null });
    const { result } = renderHookWithProviders(() => useAtualizarCargo());

    await act(async () => {
      await result.current.atualizarCargo({ id: "c1", nome: "  DOCENTE I — ARTE  " });
    });

    const builder = builderQueChamou("cargos", "update");
    expect(builder.update).toHaveBeenCalledWith({ nome: "DOCENTE I — ARTE" });
    expect(builder.eq).toHaveBeenCalledWith("id", "c1");
  });

  it("🔵 código, grupo e carga: `undefined` não mexe, `null` apaga", async () => {
    // A mesma distinção que protege o conselho (editar só o nome não pode apagá-lo) vale
    // para os campos de 2026-12-22.
    setTableResult("cargos", { data: null, error: null });
    const { result } = renderHookWithProviders(() => useAtualizarCargo());

    await act(async () => {
      await result.current.atualizarCargo({
        id: "c1", nome: "X", codigo: "C2", grupo: null,
        carga_horaria_valor: 40, carga_horaria_medida: "HORAS_AULA", carga_horaria_periodo: "MES",
      });
    });

    expect(builderQueChamou("cargos", "update").update).toHaveBeenCalledWith({
      nome: "X", codigo: "C2", grupo: null,
      carga_horaria_valor: 40, carga_horaria_medida: "HORAS_AULA", carga_horaria_periodo: "MES",
    });
  });

  it("🔴 invalida TAMBÉM `candidatos` — senão o nome novo não aparece na lista", async () => {
    // ⭐ O teste que guarda o ganho da etapa 6. A listagem de candidatos exibe
    // `cargos.nome` por join embutido; sem esta invalidação o usuário renomeia, volta para
    // a lista, vê o nome ANTIGO e conclui que a operação falhou.
    setTableResult("cargos", { data: null, error: null });
    const queryClient = createTestQueryClient();
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    const { result } = renderHookWithProviders(() => useAtualizarCargo(), { queryClient });

    await act(async () => {
      await result.current.atualizarCargo({ id: "c1", nome: "NOVO" });
    });

    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["cargos"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["candidatos"] });
  });

  it("traduz a colisão de nome em vez de mostrar o erro do índice", async () => {
    setTableResult("cargos", {
      data: null,
      error: erroPostgrest(
        "23505",
        'duplicate key value violates unique constraint "cargos_nome_chave_key"',
      ),
    });
    const { result } = renderHookWithProviders(() => useAtualizarCargo());

    await act(async () => {
      await result.current.atualizarCargo({ id: "c1", nome: "DOCENTE II" }).catch(() => undefined);
    });

    expect(toastMock).toHaveBeenCalledWith(
      expect.objectContaining({ description: expect.stringMatching(/já existe um cargo/i) }),
    );
  });
});

describe("useDescricaoDoCargo — a descrição sumária (2026-12-18)", () => {
  it("lê a descrição do banco pelo id do cargo, não da foto da listagem", async () => {
    setTableResult("cargos", { data: { descricao_sumaria: "Executa serviços." }, error: null });
    const { result } = renderHookWithProviders(() => useDescricaoDoCargo("c1"));

    await waitFor(() => expect(result.current.descricao).toBe("Executa serviços."));
    const builder = builderQueChamou("cargos", "select");
    expect(builder.select).toHaveBeenCalledWith("descricao_sumaria");
    expect(builder.eq).toHaveBeenCalledWith("id", "c1");
  });

  it("E13: grava SÓ a descrição, aparada", async () => {
    setTableResultSequence("cargos", [
      { data: { descricao_sumaria: null }, error: null },
      { data: [{ id: "c1" }], error: null },
    ]);
    const { result } = renderHookWithProviders(() => useDescricaoDoCargo("c1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.salvar("  Executa serviços.  ");
    });

    const builder = builderQueChamou("cargos", "update");
    expect(builder.update).toHaveBeenCalledWith({ descricao_sumaria: "Executa serviços." });
    expect(builder.eq).toHaveBeenCalledWith("id", "c1");
  });

  it("esvaziar grava NULL — nunca '' nem espaços, que a CHECK recusaria", async () => {
    setTableResultSequence("cargos", [
      { data: { descricao_sumaria: "Antiga." }, error: null },
      { data: [{ id: "c1" }], error: null },
    ]);
    const { result } = renderHookWithProviders(() => useDescricaoDoCargo("c1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.salvar("   ");
    });

    expect(builderQueChamou("cargos", "update").update).toHaveBeenCalledWith({ descricao_sumaria: null });
  });

  it("🔴 UPDATE que não alcança linha nenhuma (RLS de não-admin) é ERRO, não sucesso", async () => {
    setTableResultSequence("cargos", [
      { data: { descricao_sumaria: null }, error: null },
      { data: [], error: null },
    ]);
    const { result } = renderHookWithProviders(() => useDescricaoDoCargo("c1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let falhou = false;
    await act(async () => {
      await result.current.salvar("Texto.").catch(() => { falhou = true; });
    });

    expect(falhou).toBe(true);
    expect(toastMock).toHaveBeenCalledWith(
      expect.objectContaining({ description: expect.stringMatching(/sem permissão/i) }),
    );
  });

  it("controle: gravação aceita NÃO chama o toast de erro, e invalida `cargos` por prefixo", async () => {
    setTableResultSequence("cargos", [
      { data: { descricao_sumaria: null }, error: null },
      { data: [{ id: "c1" }], error: null },
    ]);
    const queryClient = createTestQueryClient();
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    const { result } = renderHookWithProviders(() => useDescricaoDoCargo("c1"), { queryClient });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.salvar("Texto.");
    });

    expect(toastMock).not.toHaveBeenCalled();
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["cargos"] });
  });
});

describe("useExcluirCargo", () => {
  // 🔵 Desde 2026-12-17 exclui pela RPC `excluir_cargo` (senha conferida no banco pelo `amr`);
  // o DELETE direto foi revogado. Até então era `.from("cargos").delete()`.
  it("exclui pela RPC, com o id", async () => {
    setRpcResult("excluir_cargo", { data: null, error: null });
    const { result } = renderHookWithProviders(() => useExcluirCargo());

    await act(async () => {
      await result.current.excluirCargo("c1");
    });

    expect(supabaseMock.rpc).toHaveBeenCalledWith("excluir_cargo", { p_cargo_id: "c1" });
    // e NÃO tenta o caminho fechado
    expect(buildersDaTabela("cargos").some((b) => b.delete.mock.calls.length > 0)).toBe(false);
  });

  it("⭐ a recusa do banco vira Error com a mensagem dele — sem toast (o diálogo de senha a mostra)", async () => {
    const msg = 'O cargo "ARTE" está associado ao(s) edital(is) Edital 001/2026 SMA, e não pode ser excluído. Tire-o desses editais antes.';
    setRpcResult("excluir_cargo", { data: null, error: erroPostgrest("CA013", msg) });
    const { result } = renderHookWithProviders(() => useExcluirCargo());

    let erro: unknown;
    await act(async () => {
      await result.current.excluirCargo("c1").catch((e) => { erro = e; });
    });

    expect(erro).toBeInstanceOf(Error);
    expect((erro as Error).message).toBe(msg);
    expect(toastMock).not.toHaveBeenCalledWith(expect.objectContaining({ variant: "destructive" }));
  });

  it("a FK de candidatos, se chegar crua (rede), ainda vira frase", async () => {
    setRpcResult("excluir_cargo", {
      data: null,
      error: erroPostgrest("23503", 'update or delete on table "cargos" violates foreign key constraint "candidatos_cargo_id_fkey"'),
    });
    const { result } = renderHookWithProviders(() => useExcluirCargo());
    let erro: unknown;
    await act(async () => {
      await result.current.excluirCargo("c1").catch((e) => { erro = e; });
    });
    expect((erro as Error).message).toMatch(/em uso por candidatos/i);
  });

  it("invalida apelidos e atribuições junto — os dois foram por CASCADE", async () => {
    setRpcResult("excluir_cargo", { data: null, error: null });
    const queryClient = createTestQueryClient();
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    const { result } = renderHookWithProviders(() => useExcluirCargo(), { queryClient });

    await act(async () => {
      await result.current.excluirCargo("c1");
    });

    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["cargo_apelidos"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["cargo_atribuicoes"] });
  });
});


describe("mensagemErroCargo", () => {
  it("🔵 traduz as CHECKs de código, grupo e carga horária (2026-12-22)", () => {
    const m = (c: string) => mensagemErroCargo(`new row for relation "cargos" violates check constraint "${c}"`);
    expect(m("chk_cargo_codigo")).toMatch(/código não pode ser só espaços/);
    expect(m("chk_cargo_grupo")).toMatch(/grupo não pode ser só espaços/);
    expect(m("chk_cargo_carga_horaria_completa")).toMatch(/incompleta.*número.*medida.*período/);
    expect(m("chk_cargo_carga_horaria_valor")).toMatch(/maior que zero/);
  });

  it("🔵 traduz o código repetido (índice único, 2026-12-22)", () => {
    expect(
      mensagemErroCargo('duplicate key value violates unique constraint "cargos_codigo_sem_caixa_key"'),
    ).toMatch(/Já existe um cargo com esse código/);
  });

  it("traduz a CHECK da descrição sumária", () => {
    expect(
      mensagemErroCargo('new row for relation "cargos" violates check constraint "chk_cargo_descricao_sumaria"'),
    ).toMatch(/não pode ser só espaços/);
  });

  it("nomeia o obstáculo quando o cargo está em uso", () => {
    // Como `mensagemErroExclusaoFuncao`: dizer QUAL uso bloqueia, porque cada um pede uma
    // providência diferente.
    expect(
      mensagemErroCargo(
        'update or delete on table "cargos" violates foreign key constraint "candidatos_cargo_id_fkey"',
      ),
    ).toMatch(/em uso por candidatos/i);
  });

  it("explica o bloqueio de permissão em vez de repetir 'RLS'", () => {
    expect(mensagemErroCargo("new row violates row-level security policy")).toMatch(
      /administrador/i,
    );
    expect(mensagemErroCargo("permission denied for table cargos")).toMatch(/administrador/i);
  });

  it("traduz o CHECK de nome em branco", () => {
    expect(
      mensagemErroCargo('violates check constraint "chk_cargo_nome_preenchido"'),
    ).toMatch(/branco/i);
  });

  it("⭐ traduz a violação de nome único — o RENOMEAR a destravou", () => {
    // ⚠️ ESTE TESTE AFIRMAVA O CONTRÁRIO até 2026-07-30, e o motivo era bom: quem criava
    // era só o `criarCargo`, que transforma o conflito em sucesso (D10), então a violação
    // nunca chegava à UI. A página de gestão mudou a premissa — RENOMEAR para um nome que
    // já existe viola o mesmo índice e não tem para onde escapar. Sem o ramo, a tela
    // mostraria "duplicate key value violates unique constraint..." cru.
    expect(
      mensagemErroCargo('duplicate key value violates unique constraint "cargos_nome_chave_key"'),
    ).toMatch(/já existe um cargo com esse nome/i);
  });

  it("a mensagem de nome duplicado explica POR QUE dois textos diferentes colidem", () => {
    // A unicidade é sobre a coluna GERADA (lower + btrim). Sem dizer isso, o usuário olha
    // "Docente II" e " docente ii " na tela e conclui que o sistema está errado.
    expect(
      mensagemErroCargo('duplicate key value violates unique constraint "cargos_nome_chave_key"'),
    ).toMatch(/mai[úu]sculas e espa[çc]os/i);
  });

  it("🔴 passa inteira a recusa do trigger CG001 — ela já traz nome e contagem", () => {
    // Desde 2026-08-01 cargo com INSCRITO é imutável. A mensagem do banco nomeia o cargo e
    // diz quantos inscritos o prendem — trocá-la por um texto genérico tiraria justamente
    // a informação que o usuário precisa.
    //
    // ⚠️ O texto abaixo é o do `RAISE EXCEPTION` da migration `20260801103940`, e o casa
    // por substring. Se a mensagem do trigger mudar sem este teste mudar junto, o erro
    // chega CRU na tela e a suíte continua verde — é a armadilha 8 esperando.
    const doTrigger =
      'O cargo "DOCENTE II" tem 3756 inscrito(s) em algum edital e não pode ser alterado. Só cargo sem nenhum inscrito é editável.';
    expect(mensagemErroCargo(doTrigger)).toBe(doTrigger);
  });

  it("⚠️ NÃO traduz a FK dos apelidos — desde 01/08 ela é CASCADE e nunca recusa", () => {
    // 🔴 ESTE TESTE AFIRMAVA O CONTRÁRIO entre 31/07 e 01/08, quando a FK era RESTRICT e
    // havia um ramo próprio para ela. Com CASCADE o apelido é APAGADO junto, não barra —
    // um ramo aqui seria guarda que não pode disparar, e este caso é o que impede alguém
    // de "restaurar" a tradução por parecer faltando.
    //
    // Quem avisa sobre a perda dos apelidos é o diálogo de `Cargos.tsx`, ANTES do DELETE.
    const daFkDeApelidos = 'violates foreign key constraint "cargo_apelidos_cargo_id_fkey"';
    expect(mensagemErroCargo(daFkDeApelidos)).toBe(daFkDeApelidos);

    // CONTROLE POSITIVO: a FK que de fato barra continua traduzida.
    expect(
      mensagemErroCargo('violates foreign key constraint "candidatos_cargo_id_fkey"'),
    ).toMatch(/em uso por candidatos/i);
  });

  it("devolve a mensagem original quando não conhece o erro", () => {
    expect(mensagemErroCargo("erro esquisito")).toBe("erro esquisito");
  });
});
