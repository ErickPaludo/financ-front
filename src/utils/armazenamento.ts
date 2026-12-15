// localStorage que nunca lança: aba anônima pode bloquear o storage, e ele pode estar cheio.
// Sem storage, a preferência vale só até recarregar a página.

export const lerSalvo = (chave: string): string | null => {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
};

// devolve false se não conseguiu gravar
export const salvar = (chave: string, valor: string): boolean => {
  try {
    localStorage.setItem(chave, valor);
    return true;
  } catch {
    return false;
  }
};

// JSON salvo; ausente ou corrompido = null
export const lerJson = (chave: string): unknown => {
  try {
    return JSON.parse(lerSalvo(chave) ?? "null");
  } catch {
    return null;
  }
};
