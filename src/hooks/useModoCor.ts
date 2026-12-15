import { useState } from "react";
import type { ModoCor } from "../tema";
import { lerSalvo, salvar } from "../utils/armazenamento";

const CHAVE_MODO = "modoCor";

// Preferência salva; sem ela, segue o tema do sistema operacional.
function lerModoInicial(): ModoCor {
  const salvo = lerSalvo(CHAVE_MODO);
  if (salvo === "claro" || salvo === "escuro") return salvo;
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "claro"
    : "escuro";
}

export function useModoCor() {
  const [modo, setModo] = useState<ModoCor>(lerModoInicial);

  const alternarModo = () => {
    const novoModo = modo === "claro" ? "escuro" : "claro";
    setModo(novoModo);
    salvar(CHAVE_MODO, novoModo);
  };

  return { modo, alternarModo };
}
