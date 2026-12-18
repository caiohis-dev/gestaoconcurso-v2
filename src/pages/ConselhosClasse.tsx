import { useState } from "react";
import { useConselhos, useSalvarConselho, useExcluirConselho, type Conselho, type DadosConselho } from "@/hooks/useConselhos";
import Layout from "@/components/Layout";
import { useToast } from "@/hooks/use-toast";
import { ConselhoDialog } from "@/components/ConselhoDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, Loader2, Award, AlertTriangle } from "lucide-react";

/**
 * Cadastro dos conselhos de classe — módulo Cargos, rota `/cargos/conselhos` (2026-12-17).
 *
 * O cargo declara QUAL conselho exige (`cargos.conselho_classe_obrigatorio`); esta tela
 * mantém QUEM é cada conselho: nome, regional, unidade, endereço, telefone, e-mail.
 *
 * ⚠️ Sem contagem de uso nem botão desabilitado: quem recusa excluir conselho em uso são
 * as FKs RESTRICT, e a mensagem traduzida diz o que fazer (`mensagemErroConselho`).
 */
export default function ConselhosClasse() {
  const { conselhos, isLoading } = useConselhos();
  const { salvarConselho, isSalvando } = useSalvarConselho();
  const { excluirConselho, isExcluindo } = useExcluirConselho();
  const { toast } = useToast();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [emEdicao, setEmEdicao] = useState<Conselho | null>(null);
  const [paraExcluir, setParaExcluir] = useState<Conselho | null>(null);

  const salvar = async (dados: DadosConselho) => {
    try {
      await salvarConselho({ siglaOriginal: emEdicao?.sigla, dados });
      toast({ title: emEdicao ? "Conselho atualizado" : "Conselho criado" });
    } catch {
      // O hook já mostrou o erro traduzido; o diálogo fica aberto com o que foi digitado.
      return;
    }
    setDialogOpen(false);
    setEmEdicao(null);
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Conselhos de classe</h1>
            <p className="text-muted-foreground">
              Os conselhos que um cargo pode exigir. O endereço é o da unidade que atende Volta
              Redonda. ⚠️ <strong>Conselho exigido por algum cargo ou documento de edital não
              pode ser excluído nem mudar de sigla.</strong>
            </p>
          </div>
          <Button
            className="gap-2"
            onClick={() => {
              setEmEdicao(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Novo conselho
          </Button>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : conselhos.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
              <Award className="h-10 w-10 text-muted-foreground" />
              <h2 className="text-lg font-medium">Nenhum conselho cadastrado</h2>
              <p className="max-w-md text-sm text-muted-foreground">
                Use <strong>Novo conselho</strong> para cadastrar o primeiro.
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Conselho</TableHead>
                      <TableHead>Unidade</TableHead>
                      <TableHead>Endereço</TableHead>
                      <TableHead>Contato</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {conselhos.map((c) => (
                      <TableRow key={c.sigla}>
                        <TableCell>
                          <div className="font-medium">{c.sigla}</div>
                          <div className="text-sm text-muted-foreground">{c.nome}</div>
                        </TableCell>
                        <TableCell>
                          {c.regional && <div className="text-sm font-medium">{c.regional}</div>}
                          <div className="text-sm text-muted-foreground">{c.unidade ?? "—"}</div>
                        </TableCell>
                        <TableCell className="max-w-xs text-sm">
                          {c.endereco ?? "—"}
                          {/* A observação marca dado duvidoso (fonte antiga, unidade fora de
                              Volta Redonda): fica à vista, não escondida no diálogo. */}
                          {c.observacao && (
                            <div className="mt-1 flex items-start gap-1 text-xs text-amber-700 dark:text-amber-400">
                              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                              <span>{c.observacao}</span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-sm">
                          {c.telefone && <div>{c.telefone}</div>}
                          {c.email && <div className="text-muted-foreground">{c.email}</div>}
                          {c.site && (
                            <a href={c.site} target="_blank" rel="noreferrer" className="text-primary underline">
                              site
                            </a>
                          )}
                          {!c.telefone && !c.email && !c.site && "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-2"
                              onClick={() => {
                                setEmEdicao(c);
                                setDialogOpen(true);
                              }}
                              aria-label={`Editar ${c.sigla}`}
                            >
                              <Pencil className="h-4 w-4" />
                              Editar
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="gap-2 text-destructive hover:text-destructive"
                              onClick={() => setParaExcluir(c)}
                              aria-label={`Excluir ${c.sigla}`}
                            >
                              <Trash2 className="h-4 w-4" />
                              Excluir
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <ConselhoDialog
        open={dialogOpen}
        onOpenChange={(aberto) => {
          setDialogOpen(aberto);
          if (!aberto) setEmEdicao(null);
        }}
        conselho={emEdicao}
        onSubmit={salvar}
        isLoading={isSalvando}
      />

      <AlertDialog open={paraExcluir !== null} onOpenChange={(aberto) => !aberto && setParaExcluir(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir o conselho {paraExcluir?.sigla}?</AlertDialogTitle>
            <AlertDialogDescription>
              Se algum cargo ou documento de investidura exigir este conselho, o sistema recusa
              e diz onde trocar. Sem uso, ele sai — e pode ser cadastrado de novo depois.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={isExcluindo}
              onClick={async () => {
                if (paraExcluir) {
                  await excluirConselho(paraExcluir.sigla).catch(() => undefined);
                  setParaExcluir(null);
                }
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}
