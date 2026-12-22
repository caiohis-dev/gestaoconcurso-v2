/**
 * O Quadro I do edital — cargos, vagas, remuneração.
 *
 * 🔴 **Este é o primeiro capítulo com PARÂMETRO ESTRUTURADO**, e inaugura o padrão que as
 * fatias seguintes vão repetir: o capítulo deixa de ser texto livre e passa a ser
 * formulário; o texto do edital é GERADO a partir dele.
 *
 * Duas coisas que não são detalhe:
 *
 * 1. **Quem preenche digita o TOTAL de vagas**, e o sistema propõe AC/PCD/CN. Foi assim
 *    que a medição mostrou que os editais fazem — ver `src/lib/edital-cotas.ts`, cuja
 *    regra saiu de 22 valores reais. Inverter (pedir o AC) daria números errados em cargo
 *    grande: no Técnico em Enfermagem daria 11 de PCD onde o edital publica 16.
 *
 * 2. 🔵 **CORRIGIDO em 2026-09-17.** Este item dizia: *"a trava de conselho de classe é o
 *    primeiro anteparo ao erro do Edital 004… aqui ela é conveniência"*. **Não havia trava
 *    nenhuma aqui** — `conselho_classe_obrigatorio` era coluna órfã, sem leitor nem
 *    escritor em todo o código. O comentário afirmava uma proteção inexistente, que é
 *    justamente o padrão do §8 do CLAUDE.md.
 *
 *    Hoje o campo é declarado no CATÁLOGO (`CargoDialog`, no módulo Cargos, em `/cargos`), porque
 *    é propriedade do cargo e não deste edital. O anteparo de verdade está na fatia 8: o
 *    trigger `IN001` em `documentos_investidura`.
 *
 * 4. 🔴 **O NOME DO CARGO É A CÓPIA DO EDITAL, não o catálogo** (decisão do usuário,
 *    2026-12-18). O banco copia nome, escolaridade e conselho quando o cargo entra aqui, e
 *    mudar o cargo na tela de Cargos não mexe neste quadro. O catálogo é lido só para duas
 *    coisas: o seletor de "acrescentar" (o momento da herança) e COMPARAR — quando o
 *    cadastro diverge da cópia, a linha mostra o que mudou e o botão "Puxar do cadastro".
 *
 * 3. 🔵 **Habilitação e carga horária só ganharam campo em 2026-12-16 (E10).** As colunas
 *    existiam desde a fatia 2 e o Quadro I gerado já IMPRIMIA a habilitação — que, sem tela
 *    que a escrevesse, saía "—" em todo edital real. Quem achou foi a montagem do 002 na E3,
 *    e só depois: os dados tinham entrado por SQL, que não passa por aqui.
 */
import { useState } from "react";
import { useCargos } from "@/hooks/useCargos";
import { useEditalCargos, type EditalCargo } from "@/hooks/useEditalCargos";
import { useAtribuicoesDoEdital } from "@/hooks/useAtribuicoesDoEdital";
import { useProvasDoEdital } from "@/hooks/useProvasDoEdital";
import { numeroDaProva } from "@/lib/edital-provas";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAcoesAfirmativas } from "@/hooks/useAcoesAfirmativas";
import { sugerirCotas } from "@/lib/edital-cotas";
import { avisosDeCotasDaLinha, percentuaisDeclarados } from "@/lib/edital-conferencias";
import { UNIDADES_DE_CARGA_HORARIA } from "@/lib/edital-documento";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, AlertTriangle, RefreshCw } from "lucide-react";
import { divergenciaDoCadastro, rotuloDaEscolaridade, rotuloDoConselho } from "@/lib/cargo-no-edital";


/** Rótulo de cada unidade no seletor; o sufixo impresso no Quadro I é o de `UNIDADES_DE_CARGA_HORARIA`. */
const ROTULO_DA_UNIDADE: Record<keyof typeof UNIDADES_DE_CARGA_HORARIA, string> = {
  HORAS_AULA_SEMANAIS: "horas-aula por semana",
  HORAS_SEMANAIS: "horas por semana",
  HORAS_MENSAIS: "horas por mês",
  // 🔵 2026-12-22 — as que a herança do cadastro de cargos pode trazer.
  HORAS_AULA_MENSAIS: "horas-aula por mês",
  MINUTOS_SEMANAIS: "minutos por semana",
  MINUTOS_MENSAIS: "minutos por mês",
};

function numeroOuNulo(v: string): number | null {
  if (v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function QuadroDeCargos({ editalId }: { editalId: string }) {
  const { cargos } = useCargos();
  const { cargosDoEdital, isLoading, salvar, isSalvando, remover, puxarDoCadastro, isPuxando } = useEditalCargos(editalId);
  // 🔴 O percentual vem do capítulo Das Vagas, não de constante. Até 2026-09-16 o cálculo
  // usava 10%/20% fixos enquanto o capítulo [8] podia declarar outra coisa — o edital
  // sairia com o texto dizendo um percentual e a tabela com números de outro.
  const { pcd: regrasPcd, cotas: regrasCotas } = useAcoesAfirmativas(editalId);
  const declarados = percentuaisDeclarados(regrasPcd, regrasCotas);
  const [novoCargoId, setNovoCargoId] = useState("");
  /**
   * 🔴 Remover pede confirmação desde 2026-12-18 (decisão F do usuário). A remoção leva em
   * CASCADE a cópia da descrição e das atribuições — editada no edital ou não —, e incluir de
   * novo importa o cadastro de AGORA, não o que havia aqui. Até então era um clique só.
   */
  const [removendo, setRemovendo] = useState<EditalCargo | null>(null);
  const { atribuicoes } = useAtribuicoesDoEdital(editalId);
  // Decisão P da Prova Objetiva nova: remover o cargo o tira da prova (CASCADE, decisão H),
  // e o aviso diz de qual. Enquanto as provas carregam, o aviso não afirma que não há prova.
  const { dados: dadosDasProvas } = useProvasDoEdital(editalId);
  const provaDe = (linha: EditalCargo): "carregando" | number | null => {
    if (!dadosDasProvas) return "carregando";
    const v = dadosDasProvas.cargosNasProvas.find((c) => c.edital_cargo_id === linha.id);
    return v ? numeroDaProva(dadosDasProvas.provas, v.prova_id) : null;
  };
  /** `null` enquanto não se sabe (carregando ou falha): aí o diálogo não diz número — nunca "0". */
  const atribuicoesDe = (linha: EditalCargo): number | null =>
    atribuicoes === undefined ? null : atribuicoes.filter((a) => a.edital_cargo_id === linha.id).length;

  // 🔴 O nome é o que o EDITAL guarda (`cargo_nome`), nunca o do catálogo.
  const nomeDoCargo = (linha: EditalCargo) => linha.cargo_nome;
  const jaNoQuadro = new Set(cargosDoEdital.map((c) => c.cargo_id));
  const disponiveis = cargos.filter((c) => !jaNoQuadro.has(c.id));

  /**
   * 🔴 Toda gravação manda SÓ a coluna mexida (mais a chave `cargo_id`), nunca `...linha`.
   * Até 2026-12-16 mandava a linha inteira como estava na ÚLTIMA LEITURA: escolher a unidade
   * da carga logo depois de digitar o número regravava o número antigo por cima, calado —
   * provado no navegador (E10). O upsert do PostgREST só atualiza as colunas do payload.
   *
   * Mudar o TOTAL recalcula a sugestão das três colunas. ⚠️ Sobrescreve o que o usuário
   * tenha editado à mão — é o comportamento certo: ele acabou de mudar a base do cálculo.
   * Editar AC/PCD/CN depois disso não mexe no total.
   */
  const aoMudarTotal = (linha: EditalCargo, valor: string) => {
    const total = numeroOuNulo(valor);
    if (total === null) {
      salvar({ cargo_id: linha.cargo_id, vagas_total: null });
      return;
    }
    const s = sugerirCotas(total, declarados);
    salvar({
      cargo_id: linha.cargo_id,
      vagas_total: s.total,
      vagas_ampla_concorrencia: s.amplaConcorrencia,
      vagas_pcd: s.pcd,
      vagas_negros: s.negros,
    });
  };

  if (isLoading) return <p className="text-sm text-muted-foreground">Carregando o quadro…</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <label className="text-xs text-muted-foreground">Acrescentar cargo do catálogo</label>
          <Select value={novoCargoId} onValueChange={setNovoCargoId}>
            <SelectTrigger>
              <SelectValue placeholder={disponiveis.length ? "Selecione um cargo" : "Todos os cargos do catálogo já estão no quadro"} />
            </SelectTrigger>
            <SelectContent>
              {disponiveis.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          className="gap-2"
          disabled={!novoCargoId || isSalvando}
          onClick={() => {
            salvar({ cargo_id: novoCargoId });
            setNovoCargoId("");
          }}
        >
          <Plus className="h-4 w-4" />
          Acrescentar
        </Button>
      </div>

      {cargosDoEdital.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum cargo no Quadro I. Cargo novo se cadastra no módulo <strong>Cargos</strong>.
          Ao entrar no quadro, o edital guarda uma cópia do nome, da escolaridade e do
          conselho: mudanças posteriores no cadastro não alteram este edital.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cargo</TableHead>
                {/*
                  ⚠️ As colunas numéricas foram alargadas em 2026-09-16: com `w-16` o
                  campo cabia o número e não cabia o SPINNER do `type="number"`, que o
                  navegador desenha por dentro. Resultado: 3 dígitos já roçavam a seta, e
                  os 155 do Técnico em Enfermagem ficavam ilegíveis ao focar.
                */}
                <TableHead className="w-28">Código</TableHead>
                <TableHead className="w-28">Total</TableHead>
                <TableHead className="w-24">AC</TableHead>
                <TableHead className="w-24">PCD</TableHead>
                <TableHead className="w-24">CN</TableHead>
                <TableHead className="min-w-[16rem]">Habilitação</TableHead>
                <TableHead className="w-64">Carga horária</TableHead>
                <TableHead className="w-36">Vencimento</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cargosDoEdital.map((linha) => {
                // A MESMA conta que o portão da exportação faz — ver `edital-conferencias.ts`.
                const avisos = avisosDeCotasDaLinha(linha, declarados);
                return (
                  <TableRow key={linha.id}>
                    <TableCell>
                      <div className="font-medium">{nomeDoCargo(linha)}</div>
                      <div className="text-xs text-muted-foreground">
                        {rotuloDaEscolaridade(linha.cargo_escolaridade_minima)} · {rotuloDoConselho(linha.cargo_conselho_classe_obrigatorio)}
                      </div>
                      {(() => {
                        const mudou = divergenciaDoCadastro(linha, cargos.find((c) => c.id === linha.cargo_id));
                        if (!mudou) return null;
                        return (
                          <div className="mt-1 space-y-1 rounded border border-amber-300 bg-amber-50 p-1.5 text-xs text-amber-800">
                            <p>O cadastro mudou depois que o cargo entrou neste edital: {mudou}.</p>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 gap-1"
                              disabled={isPuxando}
                              onClick={() => puxarDoCadastro(linha.id)}
                            >
                              <RefreshCw className="h-3 w-3" />
                              Puxar do cadastro
                            </Button>
                          </div>
                        );
                      })()}
                    </TableCell>
                    <TableCell>
                      <Input
                        defaultValue={linha.codigo_inscricao ?? ""}
                        placeholder="MT 22"
                        className="min-w-[5.5rem]"
                        onBlur={(e) => salvar({ cargo_id: linha.cargo_id, codigo_inscricao: e.target.value || null })}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min={0}
                        className="min-w-[5rem] text-right tabular-nums"
                        defaultValue={linha.vagas_total ?? ""}
                        onBlur={(e) => aoMudarTotal(linha, e.target.value)}
                        aria-label={`Total de vagas de ${nomeDoCargo(linha)}`}
                      />
                    </TableCell>
                    <TableCell>
                      <Input type="number" min={0} className="min-w-[4.5rem] text-right tabular-nums" defaultValue={linha.vagas_ampla_concorrencia ?? ""}
                        onBlur={(e) => salvar({ cargo_id: linha.cargo_id, vagas_ampla_concorrencia: numeroOuNulo(e.target.value) })} />
                    </TableCell>
                    <TableCell>
                      <Input type="number" min={0} className="min-w-[4.5rem] text-right tabular-nums" defaultValue={linha.vagas_pcd ?? ""}
                        onBlur={(e) => salvar({ cargo_id: linha.cargo_id, vagas_pcd: numeroOuNulo(e.target.value) })} />
                    </TableCell>
                    <TableCell>
                      <Input type="number" min={0} className="min-w-[4.5rem] text-right tabular-nums" defaultValue={linha.vagas_negros ?? ""}
                        onBlur={(e) => salvar({ cargo_id: linha.cargo_id, vagas_negros: numeroOuNulo(e.target.value) })} />
                    </TableCell>
                    <TableCell>
                      <Input
                        defaultValue={linha.habilitacao ?? ""}
                        placeholder="Licenciatura Plena em Matemática"
                        aria-label={`Habilitação de ${nomeDoCargo(linha)}`}
                        onBlur={(e) => salvar({ cargo_id: linha.cargo_id, habilitacao: e.target.value.trim() || null })}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Input type="number" step="0.5" min={0} className="w-20 text-right tabular-nums"
                          defaultValue={linha.carga_horaria_valor ?? ""}
                          aria-label={`Carga horária de ${nomeDoCargo(linha)}`}
                          onBlur={(e) => salvar({ cargo_id: linha.cargo_id, carga_horaria_valor: numeroOuNulo(e.target.value) })} />
                        <Select
                          value={linha.carga_horaria_unidade ?? undefined}
                          onValueChange={(u) => salvar({ cargo_id: linha.cargo_id, carga_horaria_unidade: u })}
                        >
                          <SelectTrigger className="w-44" aria-label={`Unidade da carga horária de ${nomeDoCargo(linha)}`}>
                            <SelectValue placeholder="unidade" />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(ROTULO_DA_UNIDADE).map(([u, rotulo]) => (
                              <SelectItem key={u} value={u}>{rotulo}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Input type="number" step="0.01" min={0} className="min-w-[8rem] text-right tabular-nums" defaultValue={linha.vencimento_base ?? ""}
                        onBlur={(e) => salvar({ cargo_id: linha.cargo_id, vencimento_base: numeroOuNulo(e.target.value) })} />
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" aria-label={`Remover ${nomeDoCargo(linha)} do quadro`}
                        onClick={() => setRemovendo(linha)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                    {avisos.length > 0 && (
                      <TableCell colSpan={10} className="pt-0">
                        <ul className="space-y-0.5 text-xs text-amber-700">
                          {avisos.map((a, i) => (
                            <li key={i} className="flex items-center gap-1">
                              <AlertTriangle className="h-3 w-3 shrink-0" />
                              {a.mensagem}
                            </li>
                          ))}
                        </ul>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <AlertDialog open={removendo !== null} onOpenChange={(aberto) => { if (!aberto) setRemovendo(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover {removendo?.cargo_nome} do Quadro I?</AlertDialogTitle>
            <AlertDialogDescription>
              {(() => {
                if (!removendo) return null;
                const n = atribuicoesDe(removendo);
                const quais =
                  n === null ? "todas as atribuições" : n === 1 ? "a 1 atribuição" : `as ${n} atribuições`;
                return (
                  <>
                    Vão junto as vagas, a descrição e {quais} deste cargo neste edital, inclusive o que
                    foi editado aqui. Incluir o cargo de novo importa o que o cadastro tiver agora.
                    {(() => {
                      const prova = provaDe(removendo);
                      if (prova === "carregando") return " Se ele estiver numa prova objetiva, sai dela também.";
                      return prova === null ? null : ` Ele sai também da Prova ${prova}.`;
                    })()}
                  </>
                );
              })()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (removendo) remover(removendo.id);
                setRemovendo(null);
              }}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <p className="text-xs text-muted-foreground">
        Digite o <strong>total</strong> de vagas: o sistema propõe a reserva com os percentuais
        declarados nos capítulos <strong>Das Vagas Reservadas</strong> (
        {declarados.pcd ?? 10}% de PCD e {declarados.negros ?? 20}% de cotas raciais), com
        arredondamento comum — a regra medida nos Editais 002 e 003. Você pode sobrescrever
        qualquer coluna; a soma tem de fechar com o total.
      </p>
    </div>
  );
}
