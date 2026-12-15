import { useState } from "react";

import { lerSalvo, salvar as gravar } from "../utils/armazenamento";

// Liga/desliga salvo no localStorage na chave dada ("true"/"false"); o logout guarda por e-mail.
export function useFlagSalva(chave: string, padrao = false) {
  const [valor, setValor] = useState<boolean>(() => {
    const salvo = lerSalvo(chave);
    return salvo === null ? padrao : salvo === "true";
  });

  const salvar = (novo: boolean) => {
    setValor(novo);
    gravar(chave, String(novo));
  };

  return [valor, salvar] as const;
}

// Uma escolha entre opções fixas salva no localStorage; valor salvo fora da lista volta ao padrão.
export function useOpcaoSalva<T extends string>(
  chave: string,
  opcoes: readonly T[],
  padrao: T,
) {
  const [valor, setValor] = useState<T>(() => {
    const salvo = lerSalvo(chave);
    return opcoes.includes(salvo as T) ? (salvo as T) : padrao;
  });

  const salvar = (novo: T) => {
    setValor(novo);
    gravar(chave, novo);
  };

  return [valor, salvar] as const;
}
