/**
 * A descrição sumária e as atribuições de um cargo do CADASTRO (2026-12-17; a descrição desde
 * 2026-12-18).
 *
 * O diálogo mostra o BLOCO do cargo como o capítulo de atribuições do edital vai mostrá-lo:
 * a descrição (um parágrafo) e, abaixo, a lista. O edital copia os dois na inclusão do cargo.
 *
 * 🔵 A tela em si mora em `EditorDeAtribuicoes.tsx` desde 2026-12-18 — é a MESMA que edita a
 * cópia do edital. As regras de gravar ao sair, esvaziar e confirmar estão descritas lá.
 */
import { useCargoAtribuicoes } from "@/hooks/useCargoAtribuicoes";
import { useDescricaoDoCargo } from "@/hooks/useCargos";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { CampoDaDescricao, ListaDeAtribuicoes } from "@/components/EditorDeAtribuicoes";

function DescricaoDoCargo({ cargoId }: { cargoId: string }) {
  const { descricao, isLoading, error, salvar, isSalvando } = useDescricaoDoCargo(cargoId);
  return (
    <CampoDaDescricao
      descricao={descricao}
      isLoading={isLoading}
      error={error}
      salvar={salvar}
      isSalvando={isSalvando}
      ajuda="Abre o bloco deste cargo no capítulo de atribuições do edital."
    />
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

  return (
    <Dialog open={cargo !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Descrição e atribuições — {cargo?.nome}</DialogTitle>
          <DialogDescription>
            Uma atribuição por linha, na ordem em que devem aparecer. O texto grava ao sair do campo.
          </DialogDescription>
        </DialogHeader>

        {cargo && <DescricaoDoCargo cargoId={cargo.id} />}

        <ListaDeAtribuicoes
          atribuicoes={atribuicoes}
          isLoading={isLoading}
          error={error}
          acrescentar={acrescentar}
          isAcrescentando={isAcrescentando}
          editar={(id, texto) => editar({ id, texto })}
          excluir={excluir}
          reordenar={reordenar}
          isReordenando={isReordenando}
        />
      </DialogContent>
    </Dialog>
  );
}
