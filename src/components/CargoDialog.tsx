import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import type { Cargo, DadosDoCargo } from "@/hooks/useCargos";
import {
  cargoFormSchema, dadosDoFormulario, valoresDoFormulario, MEDIDAS_DA_CARGA, PERIODOS_DA_CARGA,
  type CargoFormData,
} from "@/lib/cargo-formulario";
import { useConselhos } from "@/hooks/useConselhos";

/** Os quatro níveis do `chk_cargo_escolaridade_minima`. */
const ESCOLARIDADES = [
  { valor: "FUNDAMENTAL", rotulo: "Ensino Fundamental" },
  { valor: "MEDIO", rotulo: "Ensino Médio" },
  { valor: "TECNICO", rotulo: "Técnico" },
  { valor: "SUPERIOR", rotulo: "Superior" },
] as const;

/** Marcador do "ainda não declarado" nos selects — `<SelectItem>` não aceita valor vazio. */
const NAO_DECLARADO = "__nao_declarado__";

type FormData = CargoFormData;

interface CargoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Presente = editando; ausente = criando. É o que governa título, texto e botão. */
  cargo?: Cargo | null;
  /**
   * Em quantos editais o cargo está. Só muda o AVISO: desde 2026-12-18 o edital guarda a
   * própria cópia de nome, escolaridade e conselho, e editar aqui não o altera.
   */
  editaisDoCargo?: number;
  onSubmit: (dados: DadosDoCargo) => void;
  isLoading?: boolean;
}

export function CargoDialog({ open, onOpenChange, cargo, editaisDoCargo = 0, isLoading, onSubmit }: CargoDialogProps) {
  const isEditing = !!cargo;
  // 🔵 Desde 2026-12-17 as opções vêm do CADASTRO (`conselhos_classe`), não de uma
  // constante: conselho novo cadastrado em Cargos → Conselhos aparece aqui sem deploy.
  const { conselhos, isLoading: carregandoConselhos } = useConselhos();

  const form = useForm<FormData>({
    resolver: zodResolver(cargoFormSchema),
    defaultValues: valoresDoFormulario(null),
  });

  // ⚠️ O ramo `else` NÃO é redundante: sem ele, abrir "Novo cargo" depois de ter editado
  // um traz o formulário preenchido com o cargo anterior — e o usuário renomeia sem
  // querer, ou cria um duplicado. Mesma armadilha documentada no EditalDialog.
  useEffect(() => {
    form.reset(valoresDoFormulario(cargo));
  }, [cargo, form]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar cargo" : "Novo cargo"}</DialogTitle>
          <DialogDescription>
            {isEditing ? (
              <>
                O novo nome passa a aparecer na lista e na ficha de todos os inscritos deste
                cargo. Nenhum inscrito é duplicado ou perdido.
              </>
            ) : (
              <>
                O catálogo é global: um cargo criado aqui vale para todos os editais.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        {/* 🔴 O aviso da decisão de 2026-12-18: o edital guarda a própria cópia do cargo, e o
            que se muda aqui vale só para os editais em que o cargo entrar daqui em diante. Até
            então o edital lia o catálogo ao vivo e ESTA tela mudava editais já publicados. */}
        {isEditing && (
          <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            {editaisDoCargo > 0 ? (
              <>Este cargo está em <strong>{editaisDoCargo} edital(is)</strong>. </>
            ) : null}
            Mudanças no nome, na escolaridade ou no conselho valem para os editais em que o
            cargo entrar <strong>daqui em diante</strong> — os editais existentes não mudam.
            Para levar a mudança a um edital, use <strong>Puxar do cadastro</strong> no Quadro
            de Cargos dele. A carga horária também só chega aos editais novos, e num edital
            existente se ajusta no próprio Quadro de Cargos.
          </p>
        )}

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((d) => onSubmit(dadosDoFormulario(cargoFormSchema.parse(d))))}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="nome"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome do cargo</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex.: DOCENTE I — HISTÓRIA" {...field} />
                  </FormControl>
                  <FormDescription>
                    Dois cargos não podem ter o mesmo nome. A comparação ignora maiúsculas e
                    espaços nas pontas.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="codigo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Código</FormLabel>
                    <FormControl>
                      <Input placeholder="Opcional" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="grupo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Grupo</FormLabel>
                    <FormControl>
                      <Input placeholder="Opcional" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            {/* ⚠️ O código do CADASTRO não é o código de inscrição do edital ("MT 22"), que
                varia por edital e se preenche no Quadro de Cargos. Este não vai para o edital. */}

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Carga horária</legend>
              <div className="flex items-start gap-2">
                <FormField
                  control={form.control}
                  name="carga_horaria_valor"
                  render={({ field }) => (
                    <FormItem className="w-24">
                      <FormControl>
                        <Input type="text" inputMode="decimal" placeholder="Ex.: 40"
                          aria-label="Carga horária — número" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="carga_horaria_medida"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <Select
                        value={field.value ?? NAO_DECLARADO}
                        onValueChange={(v) => field.onChange(v === NAO_DECLARADO ? null : v)}
                      >
                        <FormControl>
                          <SelectTrigger aria-label="Carga horária — medida"><SelectValue placeholder="medida" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value={NAO_DECLARADO}>—</SelectItem>
                          {MEDIDAS_DA_CARGA.map((m) => (
                            <SelectItem key={m.valor} value={m.valor}>{m.rotulo}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="carga_horaria_periodo"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <Select
                        value={field.value ?? NAO_DECLARADO}
                        onValueChange={(v) => field.onChange(v === NAO_DECLARADO ? null : v)}
                      >
                        <FormControl>
                          <SelectTrigger aria-label="Carga horária — período"><SelectValue placeholder="período" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value={NAO_DECLARADO}>—</SelectItem>
                          {PERIODOS_DA_CARGA.map((p) => (
                            <SelectItem key={p.valor} value={p.valor}>{p.rotulo}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <p className="text-sm text-muted-foreground">
                Opcional; se preenchida, vai inteira (número, medida e período). Ao incluir o
                cargo num edital, a carga é copiada para o Quadro de Cargos dele, onde pode
                ser ajustada.
              </p>
            </fieldset>

            <FormField
              control={form.control}
              name="escolaridade_minima"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Escolaridade mínima</FormLabel>
                  <Select
                    value={field.value ?? NAO_DECLARADO}
                    onValueChange={(v) => field.onChange(v === NAO_DECLARADO ? null : v)}
                  >
                    <FormControl>
                      <SelectTrigger><SelectValue placeholder="Não declarada" /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={NAO_DECLARADO}>Não declarada</SelectItem>
                      {ESCOLARIDADES.map((e) => (
                        <SelectItem key={e.valor} value={e.valor}>{e.rotulo}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="conselho_classe_obrigatorio"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Conselho de classe</FormLabel>
                  {/* ⚠️ DESABILITADO enquanto o cadastro carrega: sem as opções, o Radix
                      mostraria vazio no lugar do conselho gravado — e "vazio" lê como
                      "não declarado", o estado que a regra mais teme. */}
                  <Select
                    value={field.value ?? NAO_DECLARADO}
                    onValueChange={(v) => field.onChange(v === NAO_DECLARADO ? null : v)}
                    disabled={carregandoConselhos}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={carregandoConselhos ? "Carregando conselhos…" : "Não declarado"} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={NAO_DECLARADO}>Não declarado</SelectItem>
                      {/* 🔴 "Não exige" é DIFERENTE de "não declarado", e a diferença é o
                          que impede a regra de degradar em silêncio: nulo significa que
                          ninguém disse, e o linter do edital acusa. */}
                      <SelectItem value="NENHUM">Não exige conselho</SelectItem>
                      {conselhos.map((c) => (
                        <SelectItem key={c.sigla} value={c.sigla}>
                          {c.sigla} — {c.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Define quais documentos de conselho o checklist de investidura pode
                    oferecer. Foi a falta disso que pôs a Certidão do COREN num edital de
                    Agente Comunitário de Saúde.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-2 pt-4">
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
