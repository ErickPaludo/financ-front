import { useState } from "react";

import type { Id } from "../utils/ordem";
import { lerJson, salvar } from "../utils/armazenamento";

// shortcut: a ordem fica só neste navegador (localStorage; o logout guarda por e-mail).
// Para valer em qualquer dispositivo, o backend precisa guardar a posição de cada item.
function lerOrdem(chave: string): Id[] {
  const salvo = lerJson(chave);
  return Array.isArray(salvo)
    ? salvo.filter((id) => typeof id === "number" || typeof id === "string")
    : [];
}

// Ordem definida pelo usuário arrastando, salva no localStorage na chave dada
// (ex.: `ordemContas:<idUsuario>`, `ordemDashboard:<idUsuario>`).
export function useOrdemSalva<K extends Id>(chave: string) {
  const [ids, setIds] = useState<K[]>(() => lerOrdem(chave) as K[]);

  const salvarOrdem = (novosIds: K[]) => {
    setIds(novosIds);
    salvar(chave, JSON.stringify(novosIds));
  };

  return { ids, salvarOrdem };
}
