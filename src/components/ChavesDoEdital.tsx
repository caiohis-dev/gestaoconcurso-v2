/**
 * Os dois controles de liga/desliga das telas do edital (2026-12-18).
 *
 * - `SimNao` — para coluna que ACEITA "não respondido" (nula). Dois botões, nenhum marcado
 *   enquanto ninguém respondeu. 🔴 Decisão do usuário: a chave antiga mostrava o nulo como
 *   "não", e para o sistema a resposta não existia — a tela dizia uma coisa e as conferências,
 *   outra.
 * - `ChaveOtimista` — para o que é sempre sim ou não (coluna NOT NULL, ou presença de linha).
 *
 * Os dois viram NA HORA, ficam bloqueados enquanto gravam e voltam se o banco recusar — ver
 * `useValorOtimista`, que explica o defeito do clique duplo que isto fecha.
 */
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useValorOtimista } from "@/hooks/useValorOtimista";
import { cn } from "@/lib/utils";

export function SimNao({ rotulo, valor, gravar, className }: {
  /** O que a pergunta é — nome do grupo para leitor de tela e testes. */
  rotulo: string;
  valor: boolean | null | undefined;
  /** Grava SÓ este campo. Tem de rejeitar no erro (`mutateAsync`). */
  gravar: (v: boolean) => Promise<unknown>;
  className?: string;
}) {
  const { valor: exibido, gravando, mudar } = useValorOtimista<boolean | null>(valor ?? null, (v) => gravar(v as boolean));
  const opcao = (v: boolean, texto: string) => (
    <Button
      type="button"
      size="sm"
      variant={exibido === v ? "default" : "outline"}
      className="h-7 px-3"
      aria-pressed={exibido === v}
      disabled={gravando}
      // Clicar na opção já marcada não grava nada.
      onClick={() => { if (exibido !== v) void mudar(v); }}
    >
      {texto}
    </Button>
  );
  return (
    <div role="group" aria-label={rotulo} aria-busy={gravando} className={cn("inline-flex items-center gap-1", className)}>
      {opcao(true, "Sim")}
      {opcao(false, "Não")}
      {exibido === null && <span className="ml-1 text-xs text-muted-foreground">não respondido</span>}
    </div>
  );
}

export function ChaveOtimista({ rotulo, valor, gravar }: {
  rotulo: string;
  valor: boolean;
  gravar: (v: boolean) => Promise<unknown>;
}) {
  const { valor: exibido, gravando, mudar } = useValorOtimista<boolean>(valor, gravar);
  return (
    <Switch
      checked={exibido}
      disabled={gravando}
      aria-busy={gravando}
      aria-label={rotulo}
      onCheckedChange={(v) => void mudar(v)}
    />
  );
}
