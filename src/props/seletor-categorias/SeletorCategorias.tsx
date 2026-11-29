import CheckBoxList from "../check-box-list/CheckBoxList";
import { useCategorias } from "../../hooks/useCategorias";
import type { Categoria } from "../../models/categorias/Categoria";

// Categorias de uma conta para marcar. Busca as dela ao montar: com uma `key` por conta, trocar a conta busca de novo.
const SeletorCategorias: React.FC<{
  idConta: number;
  selecionadas: number[];
  setSelecionadas: (ids: number[]) => void;
}> = ({ idConta, selecionadas, setSelecionadas }) => {
  const { categorias } = useCategorias(idConta);
  return (
    <CheckBoxList<Categoria>
      itens={categorias}
      chaveId="idCategoria"
      chaveTexto="nome"
      selecionados={selecionadas}
      setSelecionados={setSelecionadas}
      rotulo="Categorias"
    />
  );
};

export default SeletorCategorias;
