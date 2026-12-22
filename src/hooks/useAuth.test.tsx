import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { supabaseMock, setTableResult, resetSupabaseMock } from "@/test/supabase-mock";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});

import { AuthProvider, useAuth } from "@/hooks/useAuth";

type Papel = "superadmin" | "admin" | "coordenador" | "user" | "colaborador";

const wrapper = ({ children }: { children: ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

const SESSAO = {
  user: { id: "u1", email: "pessoa@fevre.test" },
  access_token: "t",
} as never;

/** Prepara a sessão e os papéis que o provider vai encontrar ao montar. */
function comSessao(papeis: Papel[] | null) {
  if (papeis === null) {
    supabaseMock.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    return;
  }
  supabaseMock.auth.getSession.mockResolvedValue({ data: { session: SESSAO }, error: null });
  setTableResult("user_roles", { data: papeis.map((role) => ({ role })), error: null });
}

/** Monta o provider e espera os papéis resolverem. */
async function montar() {
  const hook = renderHook(() => useAuth(), { wrapper });
  await waitFor(() => expect(hook.result.current.rolesLoaded).toBe(true));
  return hook;
}

describe("useAuth", () => {
  let locationOriginal: Location;

  beforeEach(() => {
    resetSupabaseMock();
    supabaseMock.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    supabaseMock.auth.onAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    });

    // signOut faz `window.location.href = '/auth'`, que no jsdom emite "Not
    // implemented: navigation". Substituímos por um objeto observável.
    locationOriginal = window.location;
    Object.defineProperty(window, "location", {
      configurable: true,
      writable: true,
      value: { ...locationOriginal, href: "http://localhost/", origin: "http://localhost" },
    });
  });

  afterEach(() => {
    Object.defineProperty(window, "location", {
      configurable: true,
      writable: true,
      value: locationOriginal,
    });
  });

  it("exige estar dentro do AuthProvider", () => {
    // O erro é proposital: sem provider o hook devolveria undefined e a falha
    // apareceria longe da causa.
    expect(() => renderHook(() => useAuth())).toThrow(
      "useAuth must be used within an AuthProvider",
    );
  });

  describe("sem sessão", () => {
    it("resolve para deslogado e libera o roteamento", async () => {
      comSessao(null);
      const { result } = await montar();

      expect(result.current.user).toBeNull();
      expect(result.current.role).toBeNull();
      expect(result.current.roles).toEqual([]);
      expect(result.current.loading).toBe(false);
      // rolesLoaded true mesmo sem usuário: quem espera por ele para navegar não
      // pode ficar preso na tela de carregamento do login.
      expect(result.current.rolesLoaded).toBe(true);
    });

    it("não consulta user_roles", async () => {
      comSessao(null);
      await montar();
      expect(supabaseMock.from).not.toHaveBeenCalled();
    });
  });

  /**
   * `role` é a ESCADA de gestão: superadmin > admin > coordenador > user.
   * `colaborador` NÃO entra nela — é dimensão paralela, exposta como isColaborador.
   * O motivo é concreto: das 53 contas com papel `colaborador` (medido em 2026-09-18),
   * 13 têm gestão — 11 coordenadores e 2 admins. Espremer tudo num papel único
   * rebaixaria a gestão desses 13.
   */
  describe("hierarquia de papéis", () => {
    it("superadmin ganha também isAdmin", async () => {
      comSessao(["superadmin"]);
      const { result } = await montar();

      expect(result.current.role).toBe("superadmin");
      expect(result.current.isSuperAdmin).toBe(true);
      expect(result.current.isAdmin).toBe(true);
      expect(result.current.isCoordenador).toBe(false);
    });

    it("admin não vira superadmin", async () => {
      comSessao(["admin"]);
      const { result } = await montar();

      expect(result.current.role).toBe("admin");
      expect(result.current.isAdmin).toBe(true);
      expect(result.current.isSuperAdmin).toBe(false);
    });

    it("escolhe o degrau mais alto quando há vários papéis", async () => {
      comSessao(["user", "coordenador", "admin"]);
      const { result } = await montar();
      expect(result.current.role).toBe("admin");
    });

    it("respeita a ordem superadmin > admin", async () => {
      comSessao(["admin", "superadmin"]);
      const { result } = await montar();
      expect(result.current.role).toBe("superadmin");
    });

    it("coordenador é o degrau abaixo de admin", async () => {
      comSessao(["coordenador"]);
      const { result } = await montar();
      expect(result.current.role).toBe("coordenador");
      expect(result.current.isCoordenador).toBe(true);
      expect(result.current.isAdmin).toBe(false);
    });

    it("conta sem papel nenhum fica com role null", async () => {
      comSessao([]);
      const { result } = await montar();
      expect(result.current.role).toBeNull();
      expect(result.current.roles).toEqual([]);
    });
  });

  describe("`colaborador` é dimensão paralela, não degrau", () => {
    it("colaborador sem papel nenhum tem role NULL e isColaboradorSemGestao true", async () => {
      // ⚠️ Estado INALCANÇÁVEL em produção: o trigger `handle_new_user` concede `'user'`
      // a toda conta nova. Fica como prova de que a regra de destino não depende do
      // trigger — se ele mudar, este caso continua descrevendo o certo.
      comSessao(["colaborador"]);
      const { result } = await montar();

      expect(result.current.role).toBeNull();
      expect(result.current.isColaborador).toBe(true);
      expect(result.current.isColaboradorSemGestao).toBe(true);
      expect(result.current.isAdmin).toBe(false);
      expect(result.current.isCoordenador).toBe(false);
    });

    it("coordenador + colaborador mantém a gestão (o caso dos 11)", async () => {
      comSessao(["coordenador", "colaborador"]);
      const { result } = await montar();

      expect(result.current.role).toBe("coordenador");
      expect(result.current.isColaborador).toBe(true);
      // Coordenador abre o módulo Aplicação de Provas: tem hub, e o destino não muda.
      expect(result.current.isColaboradorSemGestao).toBe(false);
    });

    it("user + colaborador mantém `role = 'user'` — mas é colaborador SEM gestão", async () => {
      // 🔵 O caso mais comum do sistema: 40 das 53 contas com papel `colaborador`,
      // medido em 2026-09-18. `role` segue `'user'` (a escada não mudou), mas o DESTINO
      // mudou em 18/09: até então ela caía no hub, que para `user` é o estado vazio
      // ("fale com a administração") — ou seja, o sistema mandava a maior fatia das
      // contas para uma tela sem saída, e o portal do colaborador ficava inalcançável
      // porque `role === null` nunca acontece.
      comSessao(["user", "colaborador"]);
      const { result } = await montar();

      expect(result.current.role).toBe("user");
      expect(result.current.isColaborador).toBe(true);
      expect(result.current.isColaboradorSemGestao).toBe(true);
    });

    it("`user` puro NÃO é colaborador sem gestão — o controle positivo", async () => {
      // 3 contas. Também sem módulo, também vendo o hub vazio — mas não há para onde
      // mandá-las: não têm cadastro de colaborador. Um predicado escrito sem o
      // `isColaborador &&` as jogaria num portal que não existe para elas.
      comSessao(["user"]);
      const { result } = await montar();

      expect(result.current.role).toBe("user");
      expect(result.current.isColaborador).toBe(false);
      expect(result.current.isColaboradorSemGestao).toBe(false);
    });

    it("admin + colaborador mantém admin", async () => {
      comSessao(["admin", "colaborador"]);
      const { result } = await montar();

      expect(result.current.role).toBe("admin");
      expect(result.current.isAdmin).toBe(true);
      expect(result.current.isColaborador).toBe(true);
    });

    it("expõe o array completo de papéis, não só o resolvido", async () => {
      // O array existe justamente porque uma pessoa acumula gestão + colaborador.
      comSessao(["coordenador", "colaborador"]);
      const { result } = await montar();
      expect(result.current.roles).toEqual(["coordenador", "colaborador"]);
    });
  });

  /**
   * A janela do rolesLoaded: entre `setUser` e o fim do fetch, o usuário já existe e
   * os papéis ainda não. Quem decide para onde navegar sem esperar decide sobre um
   * conjunto VAZIO — e manda um admin para o lugar errado.
   */
  describe("rolesLoaded", () => {
    it("começa false e só vira true depois dos papéis chegarem", async () => {
      comSessao(["admin"]);
      const { result } = renderHook(() => useAuth(), { wrapper });

      expect(result.current.rolesLoaded).toBe(false);

      await waitFor(() => expect(result.current.rolesLoaded).toBe(true));
      expect(result.current.role).toBe("admin");
    });

    it("vira true mesmo se a consulta de papéis falhar — não trava a navegação", async () => {
      // Se ficasse false, a tela de login nunca navegaria e a pessoa ficaria presa
      // sem mensagem de erro. Foi exatamente o sintoma do bug de GRANT de 2026-07-12.
      supabaseMock.auth.getSession.mockResolvedValue({ data: { session: SESSAO }, error: null });
      setTableResult("user_roles", {
        data: null,
        error: { code: "42501", message: "permission denied", details: "", hint: "" },
      });

      const { result } = await montar();

      expect(result.current.rolesLoaded).toBe(true);
      expect(result.current.role).toBeNull();
      expect(result.current.roles).toEqual([]);
      expect(result.current.loading).toBe(false);
    });

    it("consulta os papéis pelo id do usuário da sessão", async () => {
      comSessao(["admin"]);
      await montar();

      expect(supabaseMock.from).toHaveBeenCalledWith("user_roles");
      const builder = supabaseMock.from.mock.results[0].value;
      expect(builder.eq).toHaveBeenCalledWith("user_id", "u1");
    });
  });

  /**
   * 🔴 2026-12-22. O Supabase reanuncia a sessão ao voltar para a aba (SIGNED_IN) e a
   * cada refresh de token. Se isso reabrisse a janela do `rolesLoaded`, o
   * `RequireAcesso` trocaria a página pelo spinner e a DESMONTARIA: o Studio de Editais
   * voltava ao primeiro capítulo e perdia rascunho. Registra-se aqui cada valor que
   * `rolesLoaded` assumiu, porque um `false` de um render só já desmonta a página.
   */
  describe("reanúncio da sessão", () => {
    /** Monta, guarda o callback do onAuthStateChange e o histórico de `rolesLoaded`. */
    async function montarComEventos() {
      const historico: boolean[] = [];
      const hook = renderHook(
        () => {
          const auth = useAuth();
          historico.push(auth.rolesLoaded);
          return auth;
        },
        { wrapper },
      );
      await waitFor(() => expect(hook.result.current.rolesLoaded).toBe(true));
      const chamadas = supabaseMock.auth.onAuthStateChange.mock.calls as unknown as unknown[][];
      const callback = chamadas[0][0] as (
        evento: string,
        sessao: unknown,
      ) => void;
      historico.length = 0;
      return { ...hook, historico, emitir: (evento: string, sessao: unknown) => act(async () => callback(evento, sessao)) };
    }

    it("a mesma pessoa: rolesLoaded NUNCA volta a false", async () => {
      comSessao(["admin"]);
      const { result, historico, emitir } = await montarComEventos();
      const consultasAntes = supabaseMock.from.mock.calls.length;

      await emitir("SIGNED_IN", SESSAO);
      await emitir("TOKEN_REFRESHED", SESSAO);

      expect(historico).not.toContain(false);
      expect(result.current.role).toBe("admin");
      // Reconsulta em silêncio — não deixa de consultar.
      expect(supabaseMock.from.mock.calls.length).toBe(consultasAntes + 2);
    });

    it("a mesma pessoa com papel revogado: a reconsulta silenciosa atualiza", async () => {
      comSessao(["admin"]);
      const { result, emitir } = await montarComEventos();

      setTableResult("user_roles", { data: [{ role: "colaborador" }], error: null });
      await emitir("SIGNED_IN", SESSAO);

      await waitFor(() => expect(result.current.isAdmin).toBe(false));
      expect(result.current.roles).toEqual(["colaborador"]);
    });

    it("a mesma pessoa com a reconsulta FALHANDO: mantém os papéis (falha não é revogação)", async () => {
      comSessao(["admin"]);
      const { result, emitir } = await montarComEventos();

      setTableResult("user_roles", {
        data: null,
        error: { code: "08006", message: "connection failure", details: "", hint: "" },
      });
      await emitir("SIGNED_IN", SESSAO);

      expect(result.current.role).toBe("admin");
      expect(result.current.rolesLoaded).toBe(true);
    });

    it("controle: OUTRA pessoa reabre a janela e troca os papéis", async () => {
      comSessao(["admin"]);
      const { result, historico, emitir } = await montarComEventos();

      setTableResult("user_roles", { data: [{ role: "coordenador" }], error: null });
      await emitir("SIGNED_IN", { user: { id: "u2", email: "outra@fevre.test" }, access_token: "t2" });

      expect(historico).toContain(false);
      expect(result.current.rolesLoaded).toBe(true);
      expect(result.current.role).toBe("coordenador");
    });

    it("controle: saiu e entrou de novo — a volta reabre a janela", async () => {
      comSessao(["admin"]);
      const { historico, emitir } = await montarComEventos();

      await emitir("SIGNED_OUT", null);
      historico.length = 0;
      await emitir("SIGNED_IN", SESSAO);

      expect(historico).toContain(false);
    });
  });

  describe("signIn", () => {
    it("delega ao Supabase Auth e devolve o erro sem interpretar", async () => {
      comSessao(null);
      const { result } = await montar();

      supabaseMock.auth.signInWithPassword.mockResolvedValueOnce({
        data: { user: null, session: null },
        error: new Error("Invalid login credentials"),
      });

      const { error } = await result.current.signIn("a@b.com", "senha");

      expect(supabaseMock.auth.signInWithPassword).toHaveBeenCalledWith({
        email: "a@b.com",
        password: "senha",
      });
      expect(error?.message).toBe("Invalid login credentials");
    });
  });

  describe("signOut", () => {
    it("limpa as chaves do Supabase no localStorage e vai para a porta única", async () => {
      localStorage.setItem("sb-projeto-auth-token", "x");
      localStorage.setItem("supabase.auth.token", "y");
      localStorage.setItem("preferencia-do-usuario", "manter");

      comSessao(["admin"]);
      const { result } = await montar();

      await act(async () => {
        await result.current.signOut();
      });

      expect(localStorage.getItem("sb-projeto-auth-token")).toBeNull();
      expect(localStorage.getItem("supabase.auth.token")).toBeNull();
      // Só as chaves do Supabase saem — o resto do localStorage é preservado.
      expect(localStorage.getItem("preferencia-do-usuario")).toBe("manter");
    });

    it("desloga em escopo global, não só nesta aba", async () => {
      comSessao(["admin"]);
      const { result } = await montar();

      await act(async () => {
        await result.current.signOut();
      });

      expect(supabaseMock.auth.signOut).toHaveBeenCalledWith({ scope: "global" });
    });

    // Saída por INATIVIDADE (ControleInatividade, 2026-11-03): só este navegador — uma aba
    // esquecida em casa não pode derrubar a pessoa no trabalho — e o motivo vai na URL,
    // porque o reload duro apaga toast e state.
    it("🔴 por inatividade: desloga em escopo LOCAL, não em todos os aparelhos", async () => {
      comSessao(["admin"]);
      const { result } = await montar();

      await act(async () => {
        await result.current.signOut({ motivo: "inatividade" });
      });

      expect(supabaseMock.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
    });

    it("🔴 por inatividade: recarrega em /auth levando o motivo na URL", async () => {
      comSessao(["admin"]);
      const { result } = await montar();

      await act(async () => {
        await result.current.signOut({ motivo: "inatividade" });
      });

      expect(window.location.href).toBe("/auth?sessao=inatividade");
    });

    it("força recarga em /auth, a porta única", async () => {
      // O reload duro existe para não deixar estado React fantasma. Efeito colateral
      // herdado: ele destrói qualquer navigate(..., { state }) chamado logo depois.
      comSessao(["admin"]);
      const { result } = await montar();

      await act(async () => {
        await result.current.signOut();
      });

      expect(window.location.href).toBe("/auth");
    });

    it("navega mesmo se o signOut do Supabase falhar", async () => {
      // O hook loga o erro por design; silenciamos para não poluir a saída com um
      // erro que o próprio teste provocou.
      const consoleErro = vi.spyOn(console, "error").mockImplementation(() => {});
      comSessao(["admin"]);
      const { result } = await montar();
      supabaseMock.auth.signOut.mockRejectedValueOnce(new Error("rede caiu"));

      await act(async () => {
        await result.current.signOut();
      });

      // Deixar a pessoa presa numa sessão que ela pediu para encerrar seria pior
      // que sair sem confirmar do servidor.
      expect(window.location.href).toBe("/auth");
      expect(consoleErro).toHaveBeenCalled();
      consoleErro.mockRestore();
    });
  });
});
