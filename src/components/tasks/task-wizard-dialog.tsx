"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EstimativaFields } from "@/components/tasks/estimativa-fields";
import { createTaskAction, type TaskFormState } from "@/lib/actions/tasks";
import { PRIORITIES } from "@/lib/types";
import type { Categoria, Priority, User } from "@/lib/types";
import { cn } from "@/lib/utils";

const PRIORITY_LABEL: Record<Priority, string> = {
  URGENTE: "Urgente",
  ALTA: "Alta",
  MEDIA: "Média",
  BAIXA: "Baixa",
};

const STEPS = [
  { titulo: "Categoria", descricao: "Que tipo de trabalho é essa task?" },
  { titulo: "Detalhes", descricao: "O que precisa ser feito." },
  { titulo: "Atribuição", descricao: "Quem faz, para qual projeto e até quando." },
] as const;

/** Em qual etapa cada erro do servidor aparece, para voltar direto nela. */
const STEP_OF_FIELD: Record<string, number> = {
  categoriaId: 0,
  titulo: 1,
  descricao: 1,
  projeto: 2,
  responsavelId: 2,
  prioridade: 2,
  prazo: 2,
  estimativaHoras: 2,
  estimativaMinutos: 2,
};

interface WizardValues {
  categoriaId: string;
  titulo: string;
  descricao: string;
  projeto: string;
  prazo: string;
  prioridade: Priority;
  responsavelId: string;
  estimativaHoras: string;
  estimativaMinutos: string;
}

const initialState: TaskFormState = {};

function emptyValues(users: User[]): WizardValues {
  return {
    categoriaId: "",
    titulo: "",
    descricao: "",
    projeto: "",
    prazo: "",
    prioridade: "MEDIA",
    responsavelId: users[0]?.id ?? "",
    estimativaHoras: "",
    estimativaMinutos: "",
  };
}

function validateStep(step: number, values: WizardValues): string | null {
  if (step === 0 && !values.categoriaId) {
    return "Escolha uma categoria para continuar.";
  }
  if (step === 1 && values.titulo.trim().length < 3) {
    return "O título precisa ter ao menos 3 caracteres.";
  }
  if (step === 2) {
    if (!values.projeto.trim()) return "Informe o projeto.";
    if (!values.responsavelId) return "Selecione um responsável.";
  }
  return null;
}

/**
 * Criação de task em etapas: categoria primeiro, depois o conteúdo e a
 * atribuição. Todas as etapas ficam montadas dentro do mesmo `<form>` (as
 * inativas apenas escondidas), então o FormData sai completo no submit final.
 */
export function TaskWizardDialog({
  users,
  categorias,
  trigger,
}: {
  users: User[];
  categorias: Categoria[];
  trigger: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<WizardValues>(() => emptyValues(users));
  const [stepError, setStepError] = useState<string | null>(null);
  const router = useRouter();

  const [state, formAction, pending] = useActionState(
    createTaskAction,
    initialState
  );

  const disponiveis = categorias.filter((c) => c.ativo);
  const categoriaEscolhida = categorias.find((c) => c.id === values.categoriaId);
  const isLastStep = step === STEPS.length - 1;

  // Sem `items` o Base UI mostra o valor cru no gatilho, não o rótulo.
  const usersById = Object.fromEntries(users.map((u) => [u.id, u.nome]));

  function set<K extends keyof WizardValues>(key: K, value: WizardValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setStepError(null);
  }

  function goNext() {
    const error = validateStep(step, values);
    if (error) {
      setStepError(error);
      return;
    }
    setStepError(null);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function goBack() {
    setStepError(null);
    setStep((s) => Math.max(s - 1, 0));
  }

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);

  // Erro de campo vindo do servidor: volta para a etapa que o contém. Ajuste
  // durante o render (e não em effect) para não encadear um render extra.
  const [lastState, setLastState] = useState(state);
  if (state !== lastState) {
    setLastState(state);
    const campo = state.fieldErrors && Object.keys(state.fieldErrors)[0];
    if (campo && STEP_OF_FIELD[campo] !== undefined) {
      setStep(STEP_OF_FIELD[campo]);
    }
  }

  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !pending && !state.error && !state.fieldErrors) {
      setOpen(false);
      toast.success("Task criada.");
      router.refresh();
    }
    wasPending.current = pending;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      // Reabrir sempre começa do zero.
      setStep(0);
      setValues(emptyValues(users));
      setStepError(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={trigger} />
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Nova task</DialogTitle>
          <DialogDescription>{STEPS[step].descricao}</DialogDescription>
        </DialogHeader>

        <StepIndicator current={step} />

        <form action={formAction} className="space-y-4">
          {/* ── Etapa 1: categoria ───────────────────────────────── */}
          <input type="hidden" name="categoriaId" value={values.categoriaId} />
          <div className={cn("space-y-2", step !== 0 && "hidden")}>
            {disponiveis.length === 0 ? (
              <div className="rounded-xl border border-dashed p-6 text-center">
                <p className="text-sm text-muted-foreground">
                  Nenhuma categoria ativa ainda.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  nativeButton={false}
                  render={<Link href="/categorias" />}
                >
                  Criar categorias
                </Button>
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {disponiveis.map((categoria) => {
                  const selecionada = values.categoriaId === categoria.id;
                  return (
                    <button
                      key={categoria.id}
                      type="button"
                      onClick={() => set("categoriaId", categoria.id)}
                      aria-pressed={selecionada}
                      className={cn(
                        "flex h-full flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors",
                        selecionada
                          ? "border-brand bg-brand/10"
                          : "hover:border-brand/50 hover:bg-muted/50"
                      )}
                    >
                      <span className="flex w-full items-center justify-between gap-2">
                        <span className="text-sm font-semibold">
                          {categoria.nome}
                        </span>
                        {selecionada && (
                          <CheckIcon className="size-4 shrink-0 text-brand-strong" />
                        )}
                      </span>
                      {categoria.descricao && (
                        <span className="text-xs leading-relaxed text-muted-foreground">
                          {categoria.descricao}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Etapa 2: detalhes ────────────────────────────────── */}
          <div className={cn("space-y-4", step !== 1 && "hidden")}>
            <ChosenCategory nome={categoriaEscolhida?.nome} />
            <div className="space-y-2">
              <Label htmlFor="titulo">Título</Label>
              <Input
                id="titulo"
                name="titulo"
                value={values.titulo}
                onChange={(e) => set("titulo", e.target.value)}
                placeholder="Ex.: Ajustar checkout de doação recorrente"
              />
              {state.fieldErrors?.titulo && (
                <p className="text-xs text-destructive">
                  {state.fieldErrors.titulo[0]}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="descricao">Descrição</Label>
              <Textarea
                id="descricao"
                name="descricao"
                rows={4}
                value={values.descricao}
                onChange={(e) => set("descricao", e.target.value)}
                placeholder="Contexto, critério de aceite, links úteis..."
              />
            </div>
          </div>

          {/* ── Etapa 3: atribuição ──────────────────────────────── */}
          <div className={cn("space-y-4", step !== 2 && "hidden")}>
            <ChosenCategory nome={categoriaEscolhida?.nome} />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="projeto">Projeto</Label>
                <Input
                  id="projeto"
                  name="projeto"
                  value={values.projeto}
                  onChange={(e) => set("projeto", e.target.value)}
                  placeholder="Ex.: SOS Animal Help"
                />
                {state.fieldErrors?.projeto && (
                  <p className="text-xs text-destructive">
                    {state.fieldErrors.projeto[0]}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="prazo">Prazo</Label>
                <Input
                  id="prazo"
                  name="prazo"
                  type="date"
                  value={values.prazo}
                  onChange={(e) => set("prazo", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prioridade">Prioridade</Label>
                <Select
                  name="prioridade"
                  items={PRIORITY_LABEL}
                  value={values.prioridade}
                  onValueChange={(v) => v && set("prioridade", v as Priority)}
                >
                  <SelectTrigger id="prioridade" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p}>
                        {PRIORITY_LABEL[p]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="responsavelId">Responsável</Label>
                <Select
                  name="responsavelId"
                  items={usersById}
                  value={values.responsavelId}
                  onValueChange={(v) => v && set("responsavelId", v)}
                >
                  <SelectTrigger id="responsavelId" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {state.fieldErrors?.responsavelId && (
                  <p className="text-xs text-destructive">
                    {state.fieldErrors.responsavelId[0]}
                  </p>
                )}
              </div>
            </div>
            <EstimativaFields
              horas={values.estimativaHoras}
              minutos={values.estimativaMinutos}
              onChange={(campo, valor) => set(campo, valor)}
              fieldErrors={state.fieldErrors}
            />
          </div>

          {stepError && (
            <p className="text-xs text-destructive" role="alert">
              {stepError}
            </p>
          )}
          {state.fieldErrors?.categoriaId && (
            <p className="text-xs text-destructive">
              {state.fieldErrors.categoriaId[0]}
            </p>
          )}

          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              size="lg"
              onClick={goBack}
              disabled={step === 0 || pending}
            >
              <ArrowLeftIcon />
              Voltar
            </Button>
            {/*
             * Os dois botões ficam sempre montados: se um virasse o outro no
             * mesmo nó, o clique em "Continuar" da última transição cairia no
             * botão de submit recém-renderizado e enviava o form no meio do
             * wizard. `disabled` no inativo também barra o submit via Enter.
             */}
            <Button
              type="button"
              size="lg"
              onClick={goNext}
              disabled={isLastStep}
              className={cn(isLastStep && "hidden")}
            >
              Continuar
              <ArrowRightIcon />
            </Button>
            <Button
              type="submit"
              size="lg"
              disabled={!isLastStep || pending}
              className={cn(!isLastStep && "hidden")}
            >
              {pending ? "Criando..." : "Criar task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function StepIndicator({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-2">
      {STEPS.map((etapa, index) => {
        const concluida = index < current;
        const ativa = index === current;
        return (
          <li key={etapa.titulo} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                ativa && "bg-brand text-brand-foreground",
                concluida && "bg-brand/20 text-brand-strong",
                !ativa && !concluida && "bg-muted text-muted-foreground"
              )}
            >
              {concluida ? <CheckIcon className="size-3.5" /> : index + 1}
            </span>
            <span
              className={cn(
                "hidden text-xs font-medium sm:inline",
                ativa ? "text-foreground" : "text-muted-foreground"
              )}
            >
              {etapa.titulo}
            </span>
            {index < STEPS.length - 1 && (
              <span className="h-px flex-1 bg-border" />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function ChosenCategory({ nome }: { nome?: string }) {
  if (!nome) return null;
  return (
    <p className="text-xs text-muted-foreground">
      Categoria: <span className="font-semibold text-brand-strong">{nome}</span>
    </p>
  );
}
