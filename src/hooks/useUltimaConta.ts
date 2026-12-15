import { useEffect, useState } from "react";
import { lerSalvo, salvar } from "../utils/armazenamento";

const chave = (idUsuario: string) => `ultimaConta:${idUsuario}`;

const ler = (idUsuario?: string) => {
  if (!idUsuario) return null;
  const id = Number(lerSalvo(chave(idUsuario)));
  return Number.isInteger(id) && id > 0 ? id : null;
};

// Id da última conta bancária aberta pelo usuário, salvo no localStorage (sobrevive ao recarregar).
// idContaAberta: a conta da tela atual, ou null fora das telas da conta.
export function useUltimaConta(
  idUsuario: string | undefined,
  idContaAberta: number | null,
) {
  const [ultima, setUltima] = useState(() => ler(idUsuario));

  // abriu uma conta: ela passa a ser a última (ajuste durante o render, sem efeito extra)
  if (idContaAberta !== null && idContaAberta !== ultima) setUltima(idContaAberta);

  useEffect(() => {
    if (!idUsuario || ultima === null) return;
    salvar(chave(idUsuario), String(ultima));
  }, [idUsuario, ultima]);

  return ultima;
}
