"use client";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { PRIORITIES } from "@/lib/types";
import type { Categoria, User } from "@/lib/types";

export interface TaskFiltersState {
  busca: string;
  responsavelId: string;
  prioridade: string;
  projeto: string;
  categoriaId: string;
  prazo: string;
}

export const DEFAULT_FILTERS: TaskFiltersState = {
  busca: "",
  responsavelId: "todos",
  prioridade: "todas",
  projeto: "todos",
  categoriaId: "todas",
  prazo: "todos",
};

const PRIORITY_LABEL: Record<(typeof PRIORITIES)[number], string> = {
  URGENTE: "Urgente",
  ALTA: "Alta",
  MEDIA: "Média",
  BAIXA: "Baixa",
};

export function TaskFilters({
  filters,
  onChange,
  users,
  projetos,
  categorias,
  showResponsavel,
}: {
  filters: TaskFiltersState;
  onChange: (filters: TaskFiltersState) => void;
  users: User[];
  projetos: string[];
  categorias: Categoria[];
  showResponsavel: boolean;
}) {
  const hasActiveFilters =
    filters.busca !== "" ||
    filters.responsavelId !== "todos" ||
    filters.prioridade !== "todas" ||
    filters.projeto !== "todos" ||
    filters.categoriaId !== "todas" ||
    filters.prazo !== "todos";

  // Sem `items` o Base UI mostra o valor cru no gatilho, não o rótulo.
  const responsavelItems = {
    todos: "Todos os devs",
    ...Object.fromEntries(users.map((u) => [u.id, u.nome])),
  };
  const prioridadeItems = {
    todas: "Toda prioridade",
    ...PRIORITY_LABEL,
  };
  const projetoItems = {
    todos: "Todo projeto",
    ...Object.fromEntries(projetos.map((p) => [p, p])),
  };
  const categoriaItems = {
    todas: "Toda categoria",
    ...Object.fromEntries(categorias.map((c) => [c.id, c.nome])),
  };
  const prazoItems = {
    todos: "Todo prazo",
    atrasadas: "Atrasadas",
    hoje: "Hoje",
    semana: "Essa semana",
  };

  function set<K extends keyof TaskFiltersState>(
    key: K,
    value: TaskFiltersState[K] | null
  ) {
    if (value === null) return;
    onChange({ ...filters, [key]: value });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        placeholder="Buscar por título..."
        value={filters.busca}
        onChange={(e) => set("busca", e.target.value)}
        className="w-full sm:w-56"
      />

      {showResponsavel && (
        <Select
          items={responsavelItems}
          value={filters.responsavelId}
          onValueChange={(v) => set("responsavelId", v)}
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Responsável" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os devs</SelectItem>
            {users.map((u) => (
              <SelectItem key={u.id} value={u.id}>
                {u.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <Select
        items={prioridadeItems}
        value={filters.prioridade}
        onValueChange={(v) => set("prioridade", v)}
      >
        <SelectTrigger className="w-44">
          <SelectValue placeholder="Prioridade" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="todas">Toda prioridade</SelectItem>
          {PRIORITIES.map((p) => (
            <SelectItem key={p} value={p}>
              {PRIORITY_LABEL[p]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        items={categoriaItems}
        value={filters.categoriaId}
        onValueChange={(v) => set("categoriaId", v)}
      >
        <SelectTrigger className="w-48">
          <SelectValue placeholder="Categoria" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="todas">Toda categoria</SelectItem>
          {categorias.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {c.nome}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        items={projetoItems}
        value={filters.projeto}
        onValueChange={(v) => set("projeto", v)}
      >
        <SelectTrigger className="w-44">
          <SelectValue placeholder="Projeto" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="todos">Todo projeto</SelectItem>
          {projetos.map((p) => (
            <SelectItem key={p} value={p}>
              {p}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        items={prazoItems}
        value={filters.prazo}
        onValueChange={(v) => set("prazo", v)}
      >
        <SelectTrigger className="w-36">
          <SelectValue placeholder="Prazo" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="todos">Todo prazo</SelectItem>
          <SelectItem value="atrasadas">Atrasadas</SelectItem>
          <SelectItem value="hoje">Hoje</SelectItem>
          <SelectItem value="semana">Essa semana</SelectItem>
        </SelectContent>
      </Select>

      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={() => onChange(DEFAULT_FILTERS)}>
          Limpar filtros
        </Button>
      )}
    </div>
  );
}
