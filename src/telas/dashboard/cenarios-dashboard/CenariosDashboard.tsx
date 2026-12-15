import { useState } from "react";
import { Box, Icon, IconButton, Stack, Tooltip } from "@mui/material";

import { estiloBotaoSecundario } from "../../../estilos";
import InputSelect from "../../../props/input-select/InputSelect";
import MsgBox from "../../../props/msg-box/MsgBox";
import { normalizarNome } from "../../../utils/formatacao";
import {
  comCenario,
  semCenario,
} from "../../../componentes/painel-juros/cenarios";
import type { FiltrosMovimentacao } from "../../movimentacoes/filtrosUrl";
import {
  cenarioAplicado,
  cenarioDosFiltros,
  chaveCenariosDashboard,
  lerCenariosDashboard,
  type CenarioDashboard,
} from "../cenariosDashboard";
import {
  lerSalvo,
  salvar as salvarNoNavegador,
} from "../../../utils/armazenamento";
import DialogoNome from "../../../props/dialogo-nome/DialogoNome";

const lerSalvos = (chave: string) => lerCenariosDashboard(lerSalvo(chave));

type PropCenariosDashboard = {
  idConta: number; // use também como `key`: trocar de conta relê a lista
  filtros: FiltrosMovimentacao;
  ignoradas: number[];
  aplicar: (cenario: CenarioDashboard) => void;
};

// Cenários de filtros do Dashboard: escolher um aplica período, categorias, status, tipo e ignoradas;
// o disquete salva os filtros atuais com um nome; a lixeira apaga o aplicado.
const CenariosDashboard: React.FC<PropCenariosDashboard> = ({
  idConta,
  filtros,
  ignoradas,
  aplicar,
}) => {
  const chave = chaveCenariosDashboard(idConta);
  const [lista, setLista] = useState(() => lerSalvos(chave));
  const [nome, setNome] = useState<string | null>(null); // null = diálogo fechado
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const aplicado = cenarioAplicado(lista, filtros, ignoradas);

  const gravar = (nova: CenarioDashboard[]) => {
    if (!salvarNoNavegador(chave, JSON.stringify(nova))) {
      setErro(
        "Não foi possível salvar no navegador (armazenamento bloqueado ou cheio).",
      );
      return false;
    }
    setLista(nova);
    return true;
  };

  const salvar = () => {
    if (!nome?.trim()) return;
    if (gravar(comCenario(lista, cenarioDosFiltros(nome, filtros, ignoradas))))
      setNome(null);
  };

  const substitui =
    !!nome?.trim() &&
    lista.some((c) => normalizarNome(c.nome) === normalizarNome(nome));

  return (
    <Stack direction="row" sx={{ gap: 1, alignItems: "flex-end" }}>
      {lista.length > 0 && (
        <Box sx={{ minWidth: 200 }}>
          <InputSelect
            rotulo="Cenário"
            placeholder="Escolher cenário"
            opcoes={lista.map((c) => ({ rotulo: c.nome, valor: c.nome }))}
            valor={aplicado?.nome ?? ""}
            setValor={(valor) => {
              const escolhido = lista.find((c) => c.nome === valor);
              if (escolhido) aplicar(escolhido);
            }}
          />
        </Box>
      )}
      <Tooltip title="Salvar filtros como cenário">
        <IconButton
          aria-label="Salvar filtros como cenário"
          onClick={() => {
            setErro(null);
            setNome(aplicado?.nome ?? "");
          }}
          sx={{ ...estiloBotaoSecundario, width: 44 }}
        >
          <Icon>bookmark_add</Icon>
        </IconButton>
      </Tooltip>
      {aplicado && (
        <Tooltip title="Excluir cenário">
          <IconButton
            aria-label="Excluir cenário"
            onClick={() => setConfirmarExclusao(true)}
            sx={{ ...estiloBotaoSecundario, width: 44 }}
          >
            <Icon>delete_outline</Icon>
          </IconButton>
        </Tooltip>
      )}

      <DialogoNome
        aberto={nome !== null}
        titulo="Salvar filtros como cenário"
        rotulo="Nome do cenário"
        valor={nome ?? ""}
        setValor={setNome}
        rotuloConfirmar={substitui ? "Substituir" : "Salvar"}
        onConfirmar={salvar}
        onClose={() => setNome(null)}
        ajuda={
          erro ??
          (substitui
            ? "Já existe um cenário com esse nome: ele será substituído."
            : "Período de atalho (ex.: Este mês) acompanha a data de hoje.")
        }
      />

      {erro && nome === null && (
        <MsgBox
          tipo="aviso"
          titulo="Cenário não excluído"
          descricao={erro}
          aoResponder={() => setErro(null)}
        />
      )}

      {confirmarExclusao && aplicado && (
        <MsgBox
          tipo="pergunta"
          titulo="Excluir cenário?"
          descricao={`O cenário "${aplicado.nome}" será excluído. Os filtros da tela não mudam.`}
          aoResponder={(sim) => {
            setConfirmarExclusao(false);
            if (sim) gravar(semCenario(lista, aplicado.nome));
          }}
        />
      )}
    </Stack>
  );
};

export default CenariosDashboard;
