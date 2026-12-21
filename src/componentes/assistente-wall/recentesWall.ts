import { lerJson, salvar } from "../../utils/armazenamento";

// Perguntas usadas recentemente no Wall, por usuário (pedido do usuário): textos, a mais nova primeiro.
const MAXIMO_RECENTES = 8;
const chave = (idUsuario: string) => `wallRecentes:${idUsuario}`;

export const lerRecentes = (idUsuario: string | undefined): string[] => {
  if (!idUsuario) return [];
  const lido = lerJson(chave(idUsuario));
  return Array.isArray(lido) ? lido.filter((t) => typeof t === "string") : [];
};

export const guardarRecente = (
  idUsuario: string | undefined,
  texto: string,
) => {
  if (!idUsuario) return;
  salvar(
    chave(idUsuario),
    JSON.stringify(
      [texto, ...lerRecentes(idUsuario).filter((t) => t !== texto)].slice(
        0,
        MAXIMO_RECENTES,
      ),
    ),
  );
};
