"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

export function AccessDeniedToast() {
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    if (searchParams.get("acesso") === "negado") {
      toast.error("Você não tem permissão para acessar essa página.");
      router.replace("/dashboard");
    }
  }, [searchParams, router]);

  return null;
}
