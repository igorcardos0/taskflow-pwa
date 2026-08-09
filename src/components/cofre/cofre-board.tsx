"use client";

import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { ItemAcessoCard } from "@/components/cofre/item-acesso-card";
import type { ItemAcesso, User } from "@/lib/types";

export function CofreBoard({ itens, users }: { itens: ItemAcesso[]; users: User[] }) {
  const [busca, setBusca] = useState("");

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return itens;
    return itens.filter((item) => {
      return (
        item.titulo.toLowerCase().includes(termo) ||
        item.login?.toLowerCase().includes(termo)
      );
    });
  }, [itens, busca]);

  if (itens.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
        Nada guardado ainda. Crie o primeiro item com o botão acima.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <Input
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Buscar por título ou login..."
        className="sm:max-w-xs"
      />

      {filtrados.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
          Nada encontrado com esse filtro.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtrados.map((item) => (
            <ItemAcessoCard key={item.id} item={item} users={users} />
          ))}
        </div>
      )}
    </div>
  );
}
