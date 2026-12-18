/**
 * O painel do capítulo "Das Atribuições dos Cargos" — a cópia que o EDITAL guarda de cada cargo
 * (etapa 5 de "as atribuições entram no edital", 2026-12-18; decisão H do usuário: o lugar é
 * o capítulo, e não o Quadro I).
 *
 * - Um cartão por cargo, na ordem do Quadro I (alfabética — `cargosEmOrdem`, em
 *   `useEditalCargos`), que é a ordem dos blocos no documento.
 * - Cada cartão edita a descrição e as atribuições com o MESMO editor do cadastro
 *   (`EditorDeAtribuicoes.tsx`). Mexer aqui não toca o cadastro, e vice-versa: a cópia
 *   perdeu a ligação no momento da inclusão (decisões A e B).
 * - O selo âmbar repete as pendências que o portão da exportação acusa
 *   (`pendenciasDasAtribuicoes`) — a MESMA função, para a tela não prometer outra coisa.
 * - Acordeão de UM aberto por vez: os campos de cada cargo têm os mesmos rótulos
 *   ("Atribuição 1"…), e o cartão fechado não monta os campos.
 *
 * 🔴 Carregando NÃO é vazio, e falha também não: as duas consultas (Quadro I e atribuições)
 * têm de ter chegado antes de dizer "sem atribuição" ou "nenhum cargo".
 *
 * Decisão I (2026-12-18): o painel aparece em todo edital. Os editais dos modelos 1.0–1.4 vão
 * ser apagados pelo usuário, então não há tratamento para eles.
 */
import { useEditalCargos } from "@/hooks/useEditalCargos";
import { useAtribuicoesDoEdital, useEdicaoDasAtribuicoesDoEdital } from "@/hooks/useAtribuicoesDoEdital";
import { pendenciasDasAtribuicoes, type AtribuicaoDoEdital } from "@/lib/edital-atribuicoes";
import { CampoDaDescricao, ListaDeAtribuicoes } from "@/components/EditorDeAtribuicoes";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Loader2 } from "lucide-react";

const ROTULO_DA_PENDENCIA: Record<string, string> = {
  "cargo-sem-descricao": "sem descrição",
  "cargo-sem-atribuicao": "sem atribuição",
};

export function AtribuicoesDosCargos({ editalId }: { editalId: string }) {
  const { cargosDoEdital, isLoading: carregandoCargos, error: erroCargos } = useEditalCargos(editalId);
  const { atribuicoes, isLoading: carregandoAtribuicoes, error: erroAtribuicoes } = useAtribuicoesDoEdital(editalId);
  const edicao = useEdicaoDasAtribuicoesDoEdital(editalId);

  if (carregandoCargos || carregandoAtribuicoes) {
    return <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>;
  }
  if (erroCargos || erroAtribuicoes || atribuicoes === undefined) {
    return (
      <p className="text-sm text-destructive">
        Não foi possível carregar as atribuições dos cargos. Recarregue a página.
      </p>
    );
  }
  if (cargosDoEdital.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Inclua cargos no <strong>Quadro I</strong>: cada um traz a descrição e as atribuições do cadastro,
        e aqui elas podem ser ajustadas para este edital.
      </p>
    );
  }

  const porCargo = new Map<string, AtribuicaoDoEdital[]>();
  for (const a of atribuicoes) porCargo.set(a.edital_cargo_id, [...(porCargo.get(a.edital_cargo_id) ?? []), a]);

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        A cópia que este edital guarda de cada cargo, importada do cadastro quando o cargo entrou no
        Quadro I. Mudar aqui não altera o cadastro, e mudar o cadastro não altera este edital.
      </p>
      <Accordion type="single" collapsible className="rounded-md border">
        {cargosDoEdital.map((cargo) => {
          const lista = (porCargo.get(cargo.id) ?? []).sort((x, y) => x.ordem - y.ordem);
          const pendencias = pendenciasDasAtribuicoes("", {
            cargos: [{ id: cargo.id, cargo_nome: cargo.cargo_nome, descricao_sumaria: cargo.descricao_sumaria }],
            atribuicoes: lista,
          });
          return (
            <AccordionItem key={cargo.id} value={cargo.id} className="px-3 last:border-b-0">
              <AccordionTrigger className="py-3 hover:no-underline">
                <span className="flex flex-wrap items-baseline gap-x-2 text-left">
                  <span className="font-medium">{cargo.cargo_nome}</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {lista.length === 1 ? "1 atribuição" : `${lista.length} atribuições`}
                  </span>
                  {pendencias.map((p) => (
                    <span key={p.regra} className="text-xs font-normal text-amber-700">
                      · {ROTULO_DA_PENDENCIA[p.regra] ?? p.regra}
                    </span>
                  ))}
                </span>
              </AccordionTrigger>
              <AccordionContent className="space-y-3">
                <CampoDaDescricao
                  descricao={cargo.descricao_sumaria}
                  isLoading={false}
                  error={null}
                  salvar={(texto) => edicao.salvarDescricao({ editalCargoId: cargo.id, texto })}
                  isSalvando={edicao.isSalvandoDescricao}
                  ajuda="Sai no documento logo abaixo do nome do cargo."
                />
                <ListaDeAtribuicoes
                  atribuicoes={lista}
                  isLoading={false}
                  error={null}
                  acrescentar={(texto) => edicao.acrescentar({ editalCargoId: cargo.id, texto })}
                  isAcrescentando={edicao.isAcrescentando}
                  editar={(id, texto) => edicao.editar({ id, texto })}
                  excluir={edicao.excluir}
                  reordenar={(ids) => edicao.reordenar({ editalCargoId: cargo.id, ids })}
                  isReordenando={edicao.isReordenando}
                  textoDaListaVazia="Nenhuma atribuição neste edital para este cargo — o documento sairá só com o nome e a descrição, e a exportação acusa a falta."
                />
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    </div>
  );
}
