/**
 * As atribuições de um cargo: uma linha por atribuição, em ordem (2026-12-17).
 *
 * - Editar: o texto grava ao sair do campo, e só se mudou. Esvaziar NÃO apaga — o banco
 *   recusaria (`chk_cargo_atribuicao_texto`) e o texto volta, com o aviso de usar "Excluir".
 * - Ordem: subir/descer mandam a lista inteira à RPC `reordenar_atribuicoes`. A tela NÃO troca
 *   as linhas antes de o banco confirmar — a ordem mostrada é sempre a gravada.
 * - Excluir: confirmação NA LINHA, e não um AlertDialog por cima deste Dialog (empilhar
 *   camadas do Radix já custou um defeito neste repo).
 */
import { useState } from "react";
import { useCargoAtribuicoes, idsComTroca, type Atribuicao } from "@/hooks/useCargoAtribuicoes";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ArrowDown, ArrowUp, Loader2, Plus, Trash2 } from "lucide-react";

function LinhaDaAtribuicao({
  atribuicao, posicao, total, ocupado, editar, excluir, mover,
}: {
  atribuicao: Atribuicao;
  posicao: number;
  total: number;
  ocupado: boolean;
  editar: (texto: string) => void;
  excluir: () => void;
  mover: (direcao: -1 | 1) => void;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [avisoVazio, setAvisoVazio] = useState(false);
  const n = posicao + 1;

  return (
    <li className="flex items-start gap-2 border-b py-2 last:border-0">
      <span className="w-6 pt-2 text-right text-sm text-muted-foreground">{n}.</span>
      <div className="flex-1 space-y-1">
        <Textarea
          defaultValue={atribuicao.texto}
          rows={2}
          aria-label={`Atribuição ${n}`}
          onBlur={(e) => {
            const v = e.target.value.trim();
            if (!v) {
              e.target.value = atribuicao.texto;
              setAvisoVazio(true);
              return;
            }
            setAvisoVazio(false);
            if (v !== atribuicao.texto) editar(v);
          }}
        />
        {avisoVazio && (
          <p className="text-xs text-destructive">
            A atribuição não pode ficar em branco — o texto voltou. Para tirá-la, use Excluir.
          </p>
        )}
        {confirmando && (
          <div className="flex items-center gap-2 text-sm">
            <span>Excluir esta atribuição?</span>
            <Button size="sm" variant="destructive" onClick={() => { setConfirmando(false); excluir(); }}>
              Excluir
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirmando(false)}>Cancelar</Button>
          </div>
        )}
      </div>
      <div className="flex flex-col">
        <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Subir a atribuição ${n}`}
          disabled={posicao === 0 || ocupado} onClick={() => mover(-1)}>
          <ArrowUp className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Descer a atribuição ${n}`}
          disabled={posicao === total - 1 || ocupado} onClick={() => mover(1)}>
          <ArrowDown className="h-4 w-4" />
        </Button>
      </div>
      <Button variant="ghost" size="icon" aria-label={`Excluir a atribuição ${n}`} onClick={() => setConfirmando(true)}>
        <Trash2 className="h-4 w-4 text-destructive" />
      </Button>
    </li>
  );
}

export function AtribuicoesDialog({
  cargo, onOpenChange,
}: {
  /** O cargo aberto; `null` fecha o diálogo. */
  cargo: { id: string; nome: string } | null;
  onOpenChange: (aberto: boolean) => void;
}) {
  const { atribuicoes, isLoading, error, acrescentar, isAcrescentando, editar, excluir, reordenar, isReordenando } =
    useCargoAtribuicoes(cargo?.id);
  const [nova, setNova] = useState("");

  const enviarNova = async () => {
    if (!nova.trim()) return;
    try {
      await acrescentar(nova);
      setNova("");
    } catch {
      // o hook já avisou; o texto fica no campo para corrigir
    }
  };

  return (
    <Dialog open={cargo !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Atribuições — {cargo?.nome}</DialogTitle>
          <DialogDescription>
            Uma atribuição por linha, na ordem em que devem aparecer. O texto grava ao sair do campo.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : error ? (
          // ⚠️ Falha NÃO é lista vazia: dizer "nenhuma atribuição" aqui convidaria a recadastrar.
          <p className="text-sm text-destructive">Não foi possível carregar as atribuições. Feche e abra de novo.</p>
        ) : (
          <div className="max-h-[55vh] overflow-y-auto">
            {atribuicoes.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">Nenhuma atribuição cadastrada para este cargo.</p>
            ) : (
              <ol>
                {atribuicoes.map((a, i) => (
                  <LinhaDaAtribuicao
                    // A chave inclui o texto: se outra edição mudar a linha, o campo relê.
                    key={`${a.id}-${a.texto}`}
                    atribuicao={a}
                    posicao={i}
                    total={atribuicoes.length}
                    ocupado={isReordenando}
                    editar={(texto) => editar({ id: a.id, texto })}
                    excluir={() => excluir(a.id)}
                    mover={(d) => {
                      const ids = idsComTroca(atribuicoes, a.id, d);
                      if (ids) reordenar(ids);
                    }}
                  />
                ))}
              </ol>
            )}
          </div>
        )}

        {!isLoading && !error && (
          <div className="flex items-end gap-2 border-t pt-3">
            <Textarea
              value={nova}
              rows={2}
              onChange={(e) => setNova(e.target.value)}
              placeholder="Nova atribuição"
              aria-label="Nova atribuição"
            />
            <Button className="gap-2" disabled={!nova.trim() || isAcrescentando} onClick={enviarNova}>
              <Plus className="h-4 w-4" />
              Acrescentar
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
