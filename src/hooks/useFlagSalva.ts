import { useState } from "react";

// Liga/desliga salvo no localStorage na chave dada ("true"/"false"); o logout guarda por e-mail.
export function useFlagSalva(chave: string, padrao = false) {
  const [valor, setValor] = useState<boolean>(() => {
    try {
      const salvo = localStorage.getItem(chave);
      return salvo === null ? padrao : salvo === "true";
    } catch {
      return padrao; // localStorage bloqueado
    }
  });

  const salvar = (novo: boolean) => {
    setValor(novo);
    try {
      localStorage.setItem(chave, String(novo));
    } catch {
      // sem persistência: vale só até recarregar a página
    }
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
    try {
      const salvo = localStorage.getItem(chave);
      return opcoes.includes(salvo as T) ? (salvo as T) : padrao;
    } catch {
      return padrao; // localStorage bloqueado
    }
  });

  const salvar = (novo: T) => {
    setValor(novo);
    try {
      localStorage.setItem(chave, novo);
    } catch {
      // sem persistência: vale só até recarregar a página
    }
  };

  return [valor, salvar] as const;
}
