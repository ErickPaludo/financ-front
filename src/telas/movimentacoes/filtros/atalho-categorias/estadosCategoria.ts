// Estados de uma categoria nos filtros: cada uma tem um só (ou nenhum), então não dá para
// filtrar e ocultar a mesma. Rótulos usados no atalho "Categorias" e no menu dos chips.
export type EstadoCategoria = "filtrar" | "ignorar" | "bloquear";

export type SelecaoCategorias = {
  categorias: number[];
  ignoradas: number[];
  inteiras: number[]; // ignoradas que escondem a transação toda
};

export const SELECAO_VAZIA: SelecaoCategorias = {
  categorias: [],
  ignoradas: [],
  inteiras: [],
};

export const ID_SEM_CATEGORIA = 0; // só pode ser filtrada

// `fundo`/`texto`: cores do tema MUI (sx), com contraste mínimo de 4.5:1 nos dois modos
export const ESTADOS_CATEGORIA: Record<
  EstadoCategoria,
  {
    rotulo: string;
    icone: string;
    descricao: string;
    fundo: string;
    texto: string;
  }
> = {
  filtrar: {
    rotulo: "Mostrar só",
    icone: "filter_alt",
    descricao: "Aparecem só as transações das categorias marcadas aqui.",
    fundo: "primary.main",
    texto: "primary.contrastText",
  },
  ignorar: {
    rotulo: "Ocultar",
    icone: "visibility_off",
    descricao:
      "A categoria some. A transação continua se tiver outra categoria.",
    fundo: "text.secondary",
    texto: "background.paper",
  },
  bloquear: {
    rotulo: "Bloquear",
    icone: "block",
    descricao: "Some toda transação com a categoria, mesmo que tenha outras.",
    fundo: "warning.light",
    texto: "common.black",
  },
};

export const estadoDaCategoria = (
  id: number,
  { categorias, ignoradas, inteiras }: SelecaoCategorias,
): EstadoCategoria | null => {
  if (ignoradas.includes(id))
    return inteiras.includes(id) ? "bloquear" : "ignorar";
  return categorias.includes(id) ? "filtrar" : null;
};

export const comEstado = (
  selecao: SelecaoCategorias,
  id: number,
  estado: EstadoCategoria | null,
): SelecaoCategorias => {
  const lista = (ids: number[], entra: boolean) => {
    const sem = ids.filter((i) => i !== id);
    return entra ? [...sem, id] : sem;
  };
  return {
    categorias: lista(selecao.categorias, estado === "filtrar"),
    ignoradas: lista(
      selecao.ignoradas,
      estado === "ignorar" || estado === "bloquear",
    ),
    inteiras: lista(selecao.inteiras, estado === "bloquear"),
  };
};
