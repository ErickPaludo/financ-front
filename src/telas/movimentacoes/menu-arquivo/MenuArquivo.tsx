import { useState } from "react";
import {
  Divider,
  Icon,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Tooltip,
} from "@mui/material";

import type { DadosExportacao } from "../../../services/movimentacoes/exportacao/colunasExportacao";
import {
  exportarCsv,
  exportarPdf,
} from "../../../services/movimentacoes/exportacao/exportacaoService";
import logoAzul from "../../../assets/pldprojects-logo-azul.svg";
import MsgBox from "../../../props/msg-box/MsgBox";
import { estiloBotaoSecundario } from "../../../estilos";

type PropMenuArquivo = {
  dados: DadosExportacao; // transações da tela (com filtros, busca e ignoradas)
  onImportar?: () => void; // sem ele (quem só visualiza), não há "Importar CSV"
};

// Importar CSV e Exportar (CSV / PDF) num só botão do cabeçalho da tela da conta.
const MenuArquivo: React.FC<PropMenuArquivo> = ({ dados, onImportar }) => {
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const [erroPdf, setErroPdf] = useState(false);
  const semLinhas = !dados.movimentacoes.length;

  const escolher = (acao: () => void) => () => {
    setAncora(null);
    acao();
  };
  const baixarPdf = () => {
    setGerandoPdf(true);
    exportarPdf(dados, logoAzul)
      .catch(() => setErroPdf(true))
      .finally(() => setGerandoPdf(false));
  };

  const texto = gerandoPdf ? "Gerando PDF..." : "Importar e exportar";
  return (
    <>
      <Tooltip title={texto}>
        <IconButton
          aria-label={texto}
          aria-haspopup="menu"
          aria-expanded={!!ancora}
          onClick={(e) => setAncora(e.currentTarget)}
          sx={{ ...estiloBotaoSecundario, width: 44 }}
        >
          <Icon>description</Icon>
        </IconButton>
      </Tooltip>
      <Menu anchorEl={ancora} open={!!ancora} onClose={() => setAncora(null)}>
        {onImportar && (
          <MenuItem onClick={escolher(onImportar)}>
            <ListItemIcon>
              <Icon fontSize="small">upload_file</Icon>
            </ListItemIcon>
            <ListItemText>Importar CSV</ListItemText>
          </MenuItem>
        )}
        {onImportar && <Divider />}
        <MenuItem
          disabled={semLinhas}
          onClick={escolher(() => exportarCsv(dados))}
        >
          <ListItemIcon>
            <Icon fontSize="small">table_view</Icon>
          </ListItemIcon>
          <ListItemText>Exportar CSV (Excel)</ListItemText>
        </MenuItem>
        <MenuItem
          disabled={semLinhas || gerandoPdf}
          onClick={escolher(baixarPdf)}
        >
          <ListItemIcon>
            <Icon fontSize="small">picture_as_pdf</Icon>
          </ListItemIcon>
          <ListItemText>Exportar PDF</ListItemText>
        </MenuItem>
      </Menu>
      {erroPdf && (
        <MsgBox
          tipo="aviso"
          titulo="Não foi possível gerar o PDF"
          descricao="Verifique a conexão e tente de novo."
          aoResponder={() => setErroPdf(false)}
        />
      )}
    </>
  );
};

export default MenuArquivo;
