import { Alert, Snackbar, type AlertColor } from "@mui/material";

export type Aviso = { tipo: AlertColor; texto: string };

// Aviso curto no rodapé da tela (Snackbar + Alert); some sozinho ou no X.
const AvisoFlutuante: React.FC<{
  aviso: Aviso | null;
  onClose: () => void;
  duracao?: number;
  preenchido?: boolean; // Alert "filled"
  centralizado?: boolean; // senão, no canto esquerdo (padrão do MUI)
}> = ({
  aviso,
  onClose,
  duracao = 4000,
  preenchido = false,
  centralizado = false,
}) => (
  <Snackbar
    open={aviso !== null}
    autoHideDuration={duracao}
    onClose={onClose}
    anchorOrigin={{
      vertical: "bottom",
      horizontal: centralizado ? "center" : "left",
    }}
  >
    {/* o Snackbar ainda renderiza durante a animação de fechar, já sem aviso */}
    {aviso ? (
      <Alert
        severity={aviso.tipo}
        variant={preenchido ? "filled" : "standard"}
        onClose={onClose}
      >
        {aviso.texto}
      </Alert>
    ) : undefined}
  </Snackbar>
);

export default AvisoFlutuante;
