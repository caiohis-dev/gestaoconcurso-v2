/**
 * Dois controles do capítulo "Da Prova Objetiva", usados pelo painel (`ProvaObjetiva.tsx`) e
 * pelo quadro de arrasto (`QuadroDasProvas.tsx`). Arquivo à parte para os dois não se
 * importarem mutuamente.
 */
import { useEffect, useState } from "react";
import { moverUmaCasa } from "@/lib/edital-provas";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowDown, ArrowUp } from "lucide-react";

/**
 * Campo que grava AO SAIR, e só se mudou. Se o banco recusar, volta ao valor gravado — o
 * campo não fica mostrando um valor que não existe (o erro chega pelo toast do hook).
 */
export function CampoQueGravaAoSair({ valor, gravar, rotulo, ...props }: {
  valor: string;
  gravar: (texto: string) => Promise<unknown>;
  rotulo: string;
} & Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "onBlur">) {
  const [texto, setTexto] = useState(valor);
  useEffect(() => setTexto(valor), [valor]);
  return (
    <Input
      {...props}
      aria-label={rotulo}
      value={texto}
      onChange={(e) => setTexto(e.target.value)}
      onBlur={async () => {
        if (texto === valor) return;
        try { await gravar(texto); } catch { setTexto(valor); }
      }}
    />
  );
}

export function BotoesDeOrdem({ nome, i, ids, ocupado, reordenar }: {
  nome: string; i: number; ids: string[]; ocupado: boolean; reordenar: (ids: string[]) => void;
}) {
  const subir = moverUmaCasa(ids, i, -1);
  const descer = moverUmaCasa(ids, i, 1);
  return (
    <>
      <Button variant="ghost" size="icon" aria-label={`Subir ${nome}`} disabled={ocupado || !subir}
        onClick={() => subir && reordenar(subir)}>
        <ArrowUp className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" aria-label={`Descer ${nome}`} disabled={ocupado || !descer}
        onClick={() => descer && reordenar(descer)}>
        <ArrowDown className="h-4 w-4" />
      </Button>
    </>
  );
}

