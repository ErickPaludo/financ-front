import React from "react";
import { Icon, IconButton, Stack } from "@mui/material";

import CampoTexto from "../../../props/campo-texto/CampoTexto";

// campo para o usuário digitar a resposta a uma pergunta do Wall; Enter envia
const CampoResposta: React.FC<{
  rotulo: string;
  desabilitado: boolean;
  valor: string;
  setValor: (valor: string) => void;
  enviar: (texto: string) => void;
}> = ({ rotulo, desabilitado, valor, setValor, enviar }) => {
  const texto = valor.trim();
  return (
    <Stack
      component="form"
      direction="row"
      spacing={0.5}
      onSubmit={(e) => {
        e.preventDefault();
        if (texto && !desabilitado) enviar(texto);
      }}
      sx={{ alignItems: "center", mt: 1 }}
    >
      <CampoTexto
        valor={valor}
        setValor={setValor}
        label={rotulo}
        size="small"
        autoFocus
        disabled={desabilitado}
      />
      <IconButton
        type="submit"
        color="primary"
        aria-label="Enviar"
        disabled={!texto || desabilitado}
      >
        <Icon>send</Icon>
      </IconButton>
    </Stack>
  );
};

export default CampoResposta;
