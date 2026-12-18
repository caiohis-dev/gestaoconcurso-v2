import type { AvisoInscricao } from "@/lib/edital-inscricao";
import { AlertTriangle, CircleAlert } from "lucide-react";

/** Os avisos de um painel — a mesma lista que o portão da exportação mostra. */
export function AvisosDoPainel({ avisos }: { avisos: readonly AvisoInscricao[] }) {
  if (avisos.length === 0) return null;
  return (
    <ul className="space-y-1 text-xs">
      {avisos.map((a, i) => (
        <li key={i} className={`flex items-start gap-1 ${a.severidade === "erro" ? "text-destructive" : "text-amber-700"}`}>
          {a.severidade === "erro"
            ? <CircleAlert className="mt-0.5 h-3 w-3 shrink-0" />
            : <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />}
          {a.mensagem}
        </li>
      ))}
    </ul>
  );
}
