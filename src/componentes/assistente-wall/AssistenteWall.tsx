import React, { useEffect } from "react";
import { Box, Portal, useMediaQuery } from "@mui/material";

import { CONSULTA_CELULAR } from "../../estilos";
import { useAssistenteWall } from "../../hooks/useAssistenteWall";
import AvisoFlutuante from "../aviso-flutuante/AvisoFlutuante";
import { useExperimentais } from "../../hooks/useExperimentais";
import JanelaWall from "./JanelaWall";

// Chats do Wall abertos, no canto inferior direito das telas logadas. Abrem pelo botão ao lado do
// olho na tela da conta e pelo subtópico "Assistente Wall" da barra lateral.
// No computador ficam lado a lado, da direita para a esquerda; no celular cada um ocupa a tela.
const AssistenteWall: React.FC = () => {
  const { chatsWall, fecharTodosWall, wallCansado, dispensarCansado } =
    useAssistenteWall();
  const celular = useMediaQuery(CONSULTA_CELULAR);
  const { ativas: experimentais } = useExperimentais();

  // saiu do layout (logout): os chats eram do usuário que saiu
  useEffect(() => fecharTodosWall, []); // eslint-disable-line react-hooks/exhaustive-deps

  // experimental: desligar as funções experimentais esconde os chats abertos
  if (!experimentais) return null;

  return (
    <>
      <AvisoFlutuante
        aviso={
          wallCansado
            ? {
                tipo: "warning",
                texto:
                  "O Wall está cansado! Ele ainda precisa encerrar duas conversas. Feche um dos chats para abrir outro.",
              }
            : null
        }
        onClose={dispensarCansado}
        duracao={6000}
        centralizado
      />
      {/* no body, como a calculadora; abaixo das gavetas, que também abrem à direita */}
      <Portal>
        <Box
          sx={[
            {
              position: "fixed",
              zIndex: (t) => t.zIndex.modal - 1,
              // a faixa vazia entre os chats não bloqueia a página
              pointerEvents: "none",
              "& > *": { pointerEvents: "auto" },
            },
            celular
              ? // minimizados empilhados no rodapé; o aberto cobre a tela por cima
                {
                  inset: 0,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "flex-end",
                }
              : {
                  right: 16,
                  bottom: 16,
                  display: "flex",
                  flexDirection: "row-reverse",
                  alignItems: "flex-end",
                  gap: 2,
                  maxWidth: "calc(100vw - 32px)",
                  overflowX: "auto",
                },
          ]}
        >
          {chatsWall.map((chat) => (
            <JanelaWall
              key={chat.conta.idConta}
              chat={chat}
              telaCheia={celular}
            />
          ))}
        </Box>
      </Portal>
    </>
  );
};

export default AssistenteWall;
