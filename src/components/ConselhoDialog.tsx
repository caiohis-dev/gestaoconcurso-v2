import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import type { Conselho, DadosConselho } from "@/hooks/useConselhos";

/**
 * Só sigla e nome são validados aqui, e o mínimo. A barreira de verdade é o banco
 * (`chk_conselho_sigla`, `chk_conselho_nome`, índice único sem caixa) — e a mensagem dele
 * chega traduzida por `mensagemErroConselho`. Repetir a regex da sigla no Zod criaria
 * duas fontes que divergem; o campo só avisa cedo do caso mais comum (hífen da regional).
 */
const conselhoFormSchema = z.object({
  sigla: z.string().trim().min(1, "A sigla é obrigatória"),
  nome: z.string().trim().min(1, "O nome é obrigatório"),
  regional: z.string(),
  unidade: z.string(),
  endereco: z.string(),
  telefone: z.string(),
  email: z.string(),
  site: z.string(),
  observacao: z.string(),
});

type FormData = z.infer<typeof conselhoFormSchema>;

const vazio: FormData = {
  sigla: "", nome: "", regional: "", unidade: "", endereco: "", telefone: "", email: "", site: "", observacao: "",
};

interface ConselhoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Presente = editando; ausente = criando. */
  conselho?: Conselho | null;
  onSubmit: (dados: DadosConselho) => void;
  isLoading?: boolean;
}

export function ConselhoDialog({ open, onOpenChange, conselho, onSubmit, isLoading }: ConselhoDialogProps) {
  const isEditing = !!conselho;

  const form = useForm<FormData>({ resolver: zodResolver(conselhoFormSchema), defaultValues: vazio });

  // ⚠️ O reset com `vazio` NÃO é redundante: sem ele, "Novo conselho" depois de editar um
  // abriria preenchido com o anterior (mesma armadilha do CargoDialog).
  useEffect(() => {
    form.reset(
      conselho
        ? {
            sigla: conselho.sigla,
            nome: conselho.nome,
            regional: conselho.regional ?? "",
            unidade: conselho.unidade ?? "",
            endereco: conselho.endereco ?? "",
            telefone: conselho.telefone ?? "",
            email: conselho.email ?? "",
            site: conselho.site ?? "",
            observacao: conselho.observacao ?? "",
          }
        : vazio,
    );
  }, [conselho, form, open]);

  const campo = (name: keyof FormData, rotulo: string, placeholder?: string, descricao?: string) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{rotulo}</FormLabel>
          <FormControl>
            <Input placeholder={placeholder} {...field} />
          </FormControl>
          {descricao && <FormDescription>{descricao}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? `Editar ${conselho?.sigla}` : "Novo conselho"}</DialogTitle>
          <DialogDescription>
            A sigla é a que os cargos e o checklist de investidura usam. O endereço é o da
            unidade que atende Volta Redonda — a própria, se houver; senão a mais próxima.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((d) =>
              onSubmit({
                sigla: d.sigla,
                nome: d.nome,
                regional: d.regional,
                unidade: d.unidade,
                endereco: d.endereco,
                telefone: d.telefone,
                email: d.email,
                site: d.site,
                observacao: d.observacao,
              }),
            )}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="sigla"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sigla</FormLabel>
                    <FormControl>
                      {/* 🔴 Somente leitura na edição: cargos e documentos gravam a sigla,
                          e a FK RESTRICT recusaria a troca de um conselho em uso. Para
                          corrigir uma sigla sem uso, exclua e cadastre de novo. */}
                      <Input placeholder="Ex.: COREN" readOnly={isEditing} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="sm:col-span-2">{campo("nome", "Nome", "Ex.: Conselho Regional de Enfermagem")}</div>
            </div>
            <FormDescription className="-mt-2">
              Sigla só com letras (de 2 a 10). O nome por extenso também é procurado no texto dos documentos do edital.
            </FormDescription>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {campo("regional", "Regional", "Ex.: COREN-RJ")}
              {campo("unidade", "Unidade", "Ex.: Subseção de Volta Redonda")}
            </div>
            {campo("endereco", "Endereço")}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {campo("telefone", "Telefone", "(24) 0000-0000")}
              {campo("email", "E-mail")}
            </div>
            {campo("site", "Site", "https://")}
            <FormField
              control={form.control}
              name="observacao"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Observação</FormLabel>
                  <FormControl>
                    <Textarea rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isEditing ? "Salvar" : "Criar"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
