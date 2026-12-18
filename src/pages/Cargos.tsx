import { useState } from "react";
import {
  useCargosComUso,
  useCadastrarCargo,
  useAtualizarCargo,
  useExcluirCargo,
  cargoTemInscritos,
  Cargo,
  CargoComUso,
} from "@/hooks/useCargos";
import Layout from "@/components/Layout";
import { useToast } from "@/hooks/use-toast";
import { CargoDialog } from "@/components/CargoDialog";
import { AtribuicoesDialog } from "@/components/AtribuicoesDialog";
import { PasswordConfirmDialog } from "@/components/PasswordConfirmDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Plus, Pencil, Trash2, Loader2, Briefcase, Lock, ListOrdered } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Ação de linha SÓ COM ÍCONE, como no módulo Aplicação de Provas (pedido do usuário,
 * 2026-12-18). O nome vai no `aria-label` (leitor de tela e testes) e na dica ao passar o
 * mouse — ícone sem nome nenhum deixaria o usuário adivinhando.
 */
function AcaoDaLinha({ dica, rotulo, onClick, destrutiva, children }: {
  dica: string; rotulo: string; onClick: () => void; destrutiva?: boolean; children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={`h-8 w-8 ${destrutiva ? "text-destructive hover:text-destructive" : ""}`}
          onClick={onClick}
          aria-label={rotulo}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{dica}</TooltipContent>
    </Tooltip>
  );
}

/**
 * O lugar de uma ação que NÃO está disponível: cadeado com o MOTIVO na dica. O motivo também
 * fica no texto (oculto à vista, lido pelo leitor de tela) — botão mudo deixa o usuário
 * procurando o que fazer, e é a lição de 01/08 que esta tela já carregava em texto.
 */
function Bloqueio({ motivo }: { motivo: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex h-8 w-8 items-center justify-center text-muted-foreground" tabIndex={0}>
          <Lock className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">{motivo}</span>
        </span>
      </TooltipTrigger>
      <TooltipContent>{motivo}</TooltipContent>
    </Tooltip>
  );
}

/**
 * Gestão do catálogo de cargos.
 *
 * ⭐ POR QUE ESTA PÁGINA EXISTE. Até 2026-07-30 o catálogo só era gerenciável DENTRO do
 * assistente de importação (passo 3), e a decisão D7 do roadmap de Cargos recomendava
 * deixar assim. O usuário pediu a tela; ela executa a "etapa 7" daquele roadmap, reduzida
 * ao CRUD.
 *
 * 🔵 Desde 2026-12-17 é o MÓDULO Cargos (card próprio no hub, rota `/cargos`). Até então
 * era um link dentro de Candidatos, em `/candidatos/cargos`, e tinha um botão "Voltar
 * para Candidatos" — que saiu junto: num módulo próprio, voltar é o hub.
 *
 * ⚠️ O QUE ELA DELIBERADAMENTE NÃO FAZ, e não é esquecimento:
 *
 *   - **Desativar (`cargos.ativo`)**: a coluna existe desde a etapa 1 e não tem consumidor
 *     nenhum. Para "inativo" significar algo, o passo Cargos do assistente teria de parar
 *     de oferecer os inativos — ou seja, mexer no fluxo de importação. Fica fora até
 *     alguém decidir esse comportamento.
 *   - **Fundir cargos duplicados**: reapontar candidatos e apelidos e só então apagar é
 *     operação de dados em três tabelas, e exige RPC transacional. Três chamadas soltas do
 *     cliente deixariam estado pela metade. Está desenhada na etapa 7 do roadmap.
 */
export default function Cargos() {
  const { cargos, isLoading } = useCargosComUso();
  const { cadastrarCargo, isCadastrando } = useCadastrarCargo();
  const { atualizarCargo, isAtualizando } = useAtualizarCargo();
  const { excluirCargo } = useExcluirCargo();
  const { toast } = useToast();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [cargoEmEdicao, setCargoEmEdicao] = useState<Cargo | null>(null);
  const [editaisDoCargo, setEditaisDoCargo] = useState(0);
  const [cargoParaExcluir, setCargoParaExcluir] = useState<CargoComUso | null>(null);
  const [cargoDasAtribuicoes, setCargoDasAtribuicoes] = useState<CargoComUso | null>(null);

  const abrirCriacao = () => {
    setCargoEmEdicao(null);
    setDialogOpen(true);
  };

  const abrirEdicao = (cargo: CargoComUso) => {
    setCargoEmEdicao(cargo);
    setEditaisDoCargo(cargo.editais);
    setDialogOpen(true);
  };

  // Um diálogo só: a presença de `cargoEmEdicao` é que decide criar vs. editar. Dois
  // diálogos separados duplicariam o formulário e as regras de validação.
  const salvar = async (d: {
    nome: string;
    escolaridade_minima: string | null;
    conselho_classe_obrigatorio: string | null;
  }) => {
    try {
      if (cargoEmEdicao) {
        await atualizarCargo({ id: cargoEmEdicao.id, ...d });
        // "atualizado", não "renomeado": o diálogo também grava escolaridade e conselho, e
        // dá para salvar sem mexer no nome.
        toast({ title: "Cargo atualizado" });
      } else {
        // 🔵 Desde 2026-12-17 a criação é UM `INSERT` com os três campos, e nome repetido
        // é RECUSADO pelo índice único. Até então ela usava o `criarCargo` da importação,
        // que devolve o cargo existente como sucesso: a tela dizia "Cargo criado" (antes
        // ainda, "Cargo renomeado") e a escolaridade e o conselho do formulário
        // sobrescreviam os do cargo que já existia. Ver `useCadastrarCargo`.
        await cadastrarCargo(d);
        toast({ title: "Cargo criado" });
      }
    } catch {
      // O hook já mostrou o erro traduzido. O diálogo FICA ABERTO, com o que foi digitado,
      // para o usuário corrigir o nome — fechá-lo jogaria fora o formulário.
      return;
    }
    setDialogOpen(false);
    setCargoEmEdicao(null);
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Cargos</h1>
            <p className="text-muted-foreground">
              O catálogo é global: vale para todos os editais. ⚠️ <strong>Cargo que já
              tem inscritos não pode ser alterado nem excluído</strong>, e cargo associado a
              edital não pode ser excluído. A janela para corrigir um nome é antes da primeira
              importação que o use — textos memorizados não impedem. Excluir pede a sua senha.
              Ao entrar num edital, o cargo deixa lá uma cópia do nome, da escolaridade e do
              conselho: <strong>mudar o cargo aqui não altera editais existentes</strong>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button className="gap-2" onClick={abrirCriacao}>
              <Plus className="h-4 w-4" />
              Novo cargo
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : cargos.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
              <Briefcase className="h-10 w-10 text-muted-foreground" />
              <h2 className="text-lg font-medium">Nenhum cargo cadastrado</h2>
              <p className="max-w-md text-sm text-muted-foreground">
                Use <strong>Novo cargo</strong> para criar o primeiro, ou deixe que a importação
                de candidatos os crie — o passo Cargos do assistente também cadastra.
              </p>
            </CardContent>
          </Card>
        ) : (
          // Provider próprio, como em `FuncoesColaboradores`: a tela não depende do que o App
          // monta em volta (e os testes renderizam a página sozinha).
          <TooltipProvider>
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Cargo</TableHead>
                      <TableHead className="text-right">Inscritos</TableHead>
                      <TableHead className="text-right">Editais</TableHead>
                      <TableHead className="text-right">Textos memorizados</TableHead>
                      <TableHead className="text-right">Atribuições</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cargos.map((cargo) => {
                      // ⚠️ ANTECIPA a barreira do banco; não a substitui. Quem recusa é o
                      // trigger CG001 e a FK `candidatos_cargo_id_fkey` RESTRICT — aqui é
                      // só para o usuário não digitar um nome novo para descobrir depois
                      // que não podia.
                      //
                      // ⚠️ Só INSCRITO tranca. Uma linha pode exibir "Textos memorizados:
                      // 5" e ainda assim oferecer os dois botões — é o caso normal desde
                      // 01/08, não um defeito de renderização.
                      const imutavel = cargoTemInscritos(cargo);
                      // ⚠️ Antecipa a CA013 da RPC `excluir_cargo`, contando as MESMAS quatro
                      // tabelas (ver `CargoComUso.editais`). Barra só a exclusão: editar cargo
                      // em edital é livre — e NÃO muda o edital, que guarda a própria cópia
                      // (2026-12-18). O diálogo avisa.
                      const emEdital = cargo.editais > 0;
                      return (
                        <TableRow key={cargo.id}>
                          <TableCell className="font-medium">{cargo.nome}</TableCell>
                          <TableCell className="text-right">{cargo.candidatos}</TableCell>
                          <TableCell className="text-right">{cargo.editais}</TableCell>
                          <TableCell className="text-right">{cargo.apelidos}</TableCell>
                          <TableCell className="text-right">
                            {cargo.atribuicoes}
                            {/* 🔵 2026-12-18 (decisão do usuário): o edital copia a descrição na
                                inclusão do cargo, e sem ela o bloco do cargo sai incompleto. */}
                            {!cargo.descricao_sumaria && (
                              <span className="ml-1 text-xs text-amber-700"> · sem descrição</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              {/* Descrição e atribuições não são o nome: a CG001 não as tranca,
                                  então a ação existe até para cargo com inscritos. */}
                              <AcaoDaLinha dica="Descrição e atribuições" rotulo={`Descrição e atribuições de ${cargo.nome}`}
                                onClick={() => setCargoDasAtribuicoes(cargo)}>
                                <ListOrdered className="h-4 w-4" />
                              </AcaoDaLinha>
                              {imutavel ? (
                                <Bloqueio motivo="Em uso por inscritos — não editável nem excluível" />
                              ) : (
                                <>
                                  {/* "Editar", não "Renomear": o diálogo grava nome, escolaridade e
                                      conselho (pedido do usuário, 2026-12-18). */}
                                  <AcaoDaLinha dica="Editar" rotulo={`Editar ${cargo.nome}`}
                                    onClick={() => abrirEdicao(cargo)}>
                                    <Pencil className="h-4 w-4" />
                                  </AcaoDaLinha>
                                  {emEdital ? (
                                    <Bloqueio motivo="Em edital — não excluível" />
                                  ) : (
                                    <AcaoDaLinha dica="Excluir" rotulo={`Excluir ${cargo.nome}`} destrutiva
                                      onClick={() => setCargoParaExcluir(cargo)}>
                                      <Trash2 className="h-4 w-4" />
                                    </AcaoDaLinha>
                                  )}
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
          </TooltipProvider>
        )}
      </div>

      <CargoDialog
        open={dialogOpen}
        onOpenChange={(aberto) => {
          setDialogOpen(aberto);
          if (!aberto) setCargoEmEdicao(null);
        }}
        cargo={cargoEmEdicao}
        editaisDoCargo={cargoEmEdicao ? editaisDoCargo : 0}
        onSubmit={salvar}
        isLoading={isCadastrando || isAtualizando}
      />

      <AtribuicoesDialog
        cargo={cargoDasAtribuicoes}
        onOpenChange={(aberto) => {
          if (!aberto) setCargoDasAtribuicoes(null);
        }}
      />

      {/* 🔴 Confirmação de exclusão COM SENHA — decisão do usuário em 2026-12-17. Até então era
          um AlertDialog, com o argumento de que "o banco é a rede" (a FK de candidatos). A
          senha só vale porque o banco a confere: a RPC `excluir_cargo` exige login por senha
          de no máximo 5 min (o `amr` do JWT), e o DELETE direto foi revogado. Este diálogo faz
          o `signInWithPassword` — é ele que renova o `amr` — e então chama a RPC.

          ⚠️ SÓ ABRE PARA CARGO SEM INSCRITO E FORA DE EDITAL, porque o botão não existe para
          os outros. Mas o cargo PODE ter apelidos e atribuições, e esses dois avisos são
          obrigatórios: os dois vão junto, por CASCADE, e em silêncio. Se a recusa vier do banco
          mesmo assim (corrida, senha errada), ela aparece aqui dentro e o diálogo fica aberto. */}
      <PasswordConfirmDialog
        open={cargoParaExcluir !== null}
        onOpenChange={(aberto) => {
          if (!aberto) setCargoParaExcluir(null);
        }}
        title={`Excluir o cargo ${cargoParaExcluir?.nome ?? ""}?`}
        confirmText="Excluir"
        confirmVariant="destructive"
        description={
          <div className="space-y-2">
            <p>
              Nenhum inscrito nem edital usa este cargo, então ele pode ser excluído. A ação não
              tem volta — mas o cargo pode ser criado de novo a qualquer momento, inclusive pelo
              assistente de importação.
            </p>

            {/* 🔴 O aviso que não pode sumir: os apelidos vão junto, por CASCADE. É a memória
                de "texto sujo → cargo" que pré-preenche as próximas importações. Ele já saiu
                uma vez (31/07, FK RESTRICT) e voltou (01/08, CASCADE). Há teste guardando. */}
            {cargoParaExcluir && cargoParaExcluir.apelidos > 0 && (
              <p className="rounded-md border border-destructive p-3 text-destructive">
                <strong>{cargoParaExcluir.apelidos}</strong> texto(s) de planilha
                memorizado(s) serão apagados junto. Nas próximas importações, esses
                textos voltam a aparecer sem associação.
              </p>
            )}
            {cargoParaExcluir && cargoParaExcluir.atribuicoes > 0 && (
              <p className="rounded-md border border-destructive p-3 text-destructive">
                <strong>{cargoParaExcluir.atribuicoes}</strong> atribuição(ões) do cargo serão
                apagadas junto.
              </p>
            )}
          </div>
        }
        onConfirm={async () => {
          // A recusa do banco vira `Error` com a mensagem traduzida (ver `useExcluirCargo`),
          // e o PasswordConfirmDialog a mostra dentro dele, sem fechar.
          if (cargoParaExcluir) await excluirCargo(cargoParaExcluir.id);
        }}
      />
    </Layout>
  );
}
