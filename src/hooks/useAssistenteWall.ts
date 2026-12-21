import { useSyncExternalStore } from "react";

import type { ContaBancaria } from "../models/contas-usuarios/GetContasBancarias";
import { CONSULTA_CELULAR } from "../estilos";

// Chats do Wall abertos, um por conta: a barra lateral e o ícone do Wall abrem, o layout desenha.
export type ChatWall = { conta: ContaBancaria; minimizado: boolean };
// no máximo dois chats (pedido do usuário): o terceiro não abre, e a tela avisa que o Wall está cansado
export const MAXIMO_CHATS = 2;

let chats: ChatWall[] = [];
let cansado = false;
const avisos = new Set<() => void>();

const assinar = (avisar: () => void) => {
  avisos.add(avisar);
  return () => {
    avisos.delete(avisar);
  };
};

const definir = (novos: ChatWall[], novoCansado = false) => {
  chats = novos;
  cansado = novoCansado;
  avisos.forEach((avisar) => avisar());
};

const semOChat = (idConta: number) =>
  chats.filter((c) => c.conta.idConta !== idConta);

export function useAssistenteWall() {
  const chatsWall = useSyncExternalStore(assinar, () => chats);
  const wallCansado = useSyncExternalStore(assinar, () => cansado);
  return {
    chatsWall,
    // tentou abrir um chat além do MAXIMO_CHATS: o AssistenteWall mostra o aviso até fechar
    wallCansado,
    dispensarCansado: () => definir(chats),
    // conta já aberta: só volta do minimizado (guarda a conversa). No celular o chat ocupa a
    // tela inteira, então os outros minimizam
    abrirWall: (conta: ContaBancaria) => {
      const celular = window.matchMedia(CONSULTA_CELULAR).matches;
      const lista = chats.map((c) =>
        c.conta.idConta === conta.idConta
          ? { ...c, minimizado: false }
          : celular
            ? { ...c, minimizado: true }
            : c,
      );
      const existe = chats.some((c) => c.conta.idConta === conta.idConta);
      if (!existe && chats.length >= MAXIMO_CHATS) return definir(chats, true);
      definir(existe ? lista : [...lista, { conta, minimizado: false }]);
    },
    minimizarWall: (idConta: number, minimizado: boolean) =>
      definir(
        chats.map((c) =>
          c.conta.idConta === idConta ? { ...c, minimizado } : c,
        ),
      ),
    fecharWall: (idConta: number) => definir(semOChat(idConta)),
    fecharTodosWall: () => definir([]),
    // gaveta da direita aberta (Modal): os chats ficariam por baixo dela
    minimizarTodosWall: () =>
      chats.some((c) => !c.minimizado) &&
      definir(chats.map((c) => ({ ...c, minimizado: true }))),
  };
}
