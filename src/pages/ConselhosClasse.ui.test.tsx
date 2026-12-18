/**
 * A página de cadastro de conselhos de classe (`/cargos/conselhos`, 2026-12-17).
 *
 * A recusa de verdade (conselho em uso, sigla inválida) é do banco — ver
 * `docs/bateria-conselhos-classe.sql`. Aqui: a tela lista o que o cadastro tem, mostra o
 * aviso de dado duvidoso, cria/edita a linha certa e mantém o diálogo aberto na recusa.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import type { ReactNode } from "react";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  setTableResult,
  setTableResultSequence,
  resetSupabaseMock,
  erroPostgrest,
  builderQueChamou,
  buildersDaTabela,
} from "@/test/supabase-mock";
import { renderWithProviders } from "@/test/utils";

vi.mock("@/integrations/supabase/client", async () => {
  const { supabaseMock } = await import("@/test/supabase-mock");
  return { supabase: supabaseMock };
});

const { toastMock } = vi.hoisted(() => ({ toastMock: vi.fn() }));
vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: toastMock }),
  toast: toastMock,
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: "u-1", email: "admin@fevre.test", user_metadata: {} },
    session: null,
    loading: false,
    role: "admin",
    roles: ["admin"],
    rolesLoaded: true,
    isAdmin: true,
    isSuperAdmin: false,
    isCoordenador: false,
    isColaborador: false,
    isLoggingOut: false,
    signIn: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
  }),
  AuthProvider: ({ children }: { children: ReactNode }) => children,
}));

import ConselhosClasse from "./ConselhosClasse";

const COREN = {
  sigla: "COREN",
  nome: "Conselho Regional de Enfermagem",
  regional: "COREN-RJ",
  unidade: "Subseção de Volta Redonda",
  endereco: "Largo 9 de Abril, 27, Volta Redonda/RJ",
  telefone: "(24) 3342-7210",
  email: "voltaredonda@coren-rj.org.br",
  site: "https://www.coren-rj.org.br",
  observacao: null,
};
const CRF = {
  ...COREN,
  sigla: "CRF",
  nome: "Conselho Regional de Farmácia",
  regional: "CRF-RJ",
  unidade: "Seccional (Barra Mansa)",
  observacao: "Não há unidade em Volta Redonda; esta é a mais próxima.",
};

const titulos = () => toastMock.mock.calls.map((c) => (c[0] as { title?: string }).title ?? "");

function abrir() {
  renderWithProviders(<ConselhosClasse />, { route: "/cargos/conselhos" });
  return userEvent.setup();
}

describe("Conselhos de classe (interação)", () => {
  beforeEach(() => {
    resetSupabaseMock();
    toastMock.mockClear();
    setTableResult("conselhos_classe", { data: [COREN, CRF], error: null });
  });

  it("lista sigla, unidade, endereço e contato — e o aviso de dado duvidoso fica à vista", async () => {
    abrir();
    const linha = (await screen.findByText("CRF")).closest("tr")!;
    expect(within(linha).getByText("Seccional (Barra Mansa)")).toBeInTheDocument();
    expect(within(linha).getByText(/Não há unidade em Volta Redonda/)).toBeInTheDocument();
    const coren = screen.getByText("COREN").closest("tr")!;
    expect(within(coren).getByText("(24) 3342-7210")).toBeInTheDocument();
    expect(within(coren).getByText("voltaredonda@coren-rj.org.br")).toBeInTheDocument();
  });

  it("⚠️ carregando NÃO mostra 'nenhum conselho cadastrado'", () => {
    abrir();
    expect(screen.queryByText(/Nenhum conselho cadastrado/)).not.toBeInTheDocument();
  });

  it("editar abre preenchido, com a sigla SOMENTE LEITURA, e grava a linha da sigla", async () => {
    const user = abrir();
    await screen.findByText("COREN");
    await user.click(screen.getByRole("button", { name: "Editar COREN" }));

    const sigla = await screen.findByLabelText(/^Sigla/);
    expect(sigla).toHaveValue("COREN");
    expect(sigla).toHaveAttribute("readonly");
    const tel = screen.getByLabelText(/Telefone/);
    expect(tel).toHaveValue("(24) 3342-7210");

    await user.clear(tel);
    await user.type(tel, "(24) 9999-0000");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => {
      const b = builderQueChamou("conselhos_classe", "update");
      expect(b.update).toHaveBeenCalledWith(expect.objectContaining({ sigla: "COREN", telefone: "(24) 9999-0000" }));
      expect(b.eq).toHaveBeenCalledWith("sigla", "COREN");
    });
    await waitFor(() => expect(titulos()).toContain("Conselho atualizado"));
  });

  it("novo conselho é INSERT e diz 'Conselho criado'", async () => {
    const user = abrir();
    await screen.findByText("COREN");
    await user.click(screen.getByRole("button", { name: /Novo conselho/i }));
    const sigla = await screen.findByLabelText(/^Sigla/);
    expect(sigla).toHaveValue("");
    expect(sigla).not.toHaveAttribute("readonly");
    await user.type(sigla, "CAU");
    await user.type(screen.getByLabelText(/^Nome/), "Conselho de Arquitetura e Urbanismo");
    await user.click(screen.getByRole("button", { name: "Criar" }));

    await waitFor(() =>
      expect(builderQueChamou("conselhos_classe", "insert").insert).toHaveBeenCalledWith(
        expect.objectContaining({ sigla: "CAU", nome: "Conselho de Arquitetura e Urbanismo", telefone: null }),
      ),
    );
    await waitFor(() => expect(titulos()).toContain("Conselho criado"));
  });

  it("🔴 sigla repetida: o banco recusa, a tela traduz e o diálogo FICA ABERTO", async () => {
    setTableResultSequence("conselhos_classe", [
      { data: [COREN, CRF], error: null },
      { data: null, error: erroPostgrest("23505", 'duplicate key value violates unique constraint "conselhos_classe_sigla_sem_caixa_key"') },
    ]);
    const user = abrir();
    await screen.findByText("COREN");
    await user.click(screen.getByRole("button", { name: /Novo conselho/i }));
    await user.type(await screen.findByLabelText(/^Sigla/), "coren");
    await user.type(screen.getByLabelText(/^Nome/), "Outro");
    await user.click(screen.getByRole("button", { name: "Criar" }));

    await waitFor(() =>
      expect(toastMock).toHaveBeenCalledWith(
        expect.objectContaining({ description: expect.stringMatching(/já existe um conselho com essa sigla/i) }),
      ),
    );
    expect(titulos()).not.toContain("Conselho criado");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText(/^Sigla/)).toHaveValue("coren");
  });

  it("excluir pede confirmação e só então apaga", async () => {
    const user = abrir();
    await screen.findByText("CRF");
    await user.click(screen.getByRole("button", { name: "Excluir CRF" }));
    const alerta = await screen.findByRole("alertdialog");
    expect(buildersDaTabela("conselhos_classe").some((b) => b.delete.mock.calls.length > 0)).toBe(false);
    await user.click(within(alerta).getByRole("button", { name: "Excluir" }));
    await waitFor(() => expect(builderQueChamou("conselhos_classe", "delete").eq).toHaveBeenCalledWith("sigla", "CRF"));
  });
});
