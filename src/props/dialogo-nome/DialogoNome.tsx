import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";

import CampoTexto from "../campo-texto/CampoTexto";

type PropDialogoNome = {
  aberto: boolean;
  titulo: string;
  rotulo: string; // rótulo do campo
  valor: string;
  setValor: (valor: string) => void;
  rotuloConfirmar: string;
  onConfirmar: () => void;
  onClose: () => void;
  erro?: string | null; // impede confirmar e aparece no campo
  ajuda?: string; // texto abaixo do campo, quando não há erro
  maximo?: number;
};

// Pede um nome num diálogo (salvar ou renomear cenário); Enter confirma, nome vazio não.
const DialogoNome: React.FC<PropDialogoNome> = ({
  aberto,
  titulo,
  rotulo,
  valor,
  setValor,
  rotuloConfirmar,
  onConfirmar,
  onClose,
  erro = null,
  ajuda = " ", // reserva a linha: o diálogo não pula quando o erro aparece
  maximo = 60,
}) => {
  const bloqueado = !valor.trim() || erro !== null;
  const confirmar = () => !bloqueado && onConfirmar();

  return (
    <Dialog open={aberto} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{titulo}</DialogTitle>
      <DialogContent>
        <CampoTexto
          autoFocus
          margin="dense"
          label={rotulo}
          valor={valor}
          setValor={setValor}
          onKeyDown={(e) => e.key === "Enter" && confirmar()}
          validar={() => erro}
          mostrarErro
          helperText={ajuda}
          slotProps={{ htmlInput: { maxLength: maximo } }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={bloqueado} onClick={confirmar}>
          {rotuloConfirmar}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DialogoNome;
