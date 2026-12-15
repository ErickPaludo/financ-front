import { Button, type ButtonProps } from "@mui/material";

type PropBotaoEnviar = Omit<ButtonProps, "type" | "children"> & {
  enviando: boolean; // de useEnvioFormulario
  rotulo: string;
  rotuloEnviando: string; // ex.: "Cadastrando..."
};

// Botão de envio dos formulários das gavetas: largura toda, bloqueado durante o envio.
const BotaoEnviar: React.FC<PropBotaoEnviar> = ({
  enviando,
  rotulo,
  rotuloEnviando,
  disabled,
  ...props
}) => (
  <Button
    type="submit"
    variant="contained"
    fullWidth
    {...props}
    disabled={enviando || disabled}
  >
    {enviando ? rotuloEnviando : rotulo}
  </Button>
);

export default BotaoEnviar;
