import React, { useContext, useEffect, useRef, useState } from "react";
import { Box, CircularProgress, Paper, Stack, Typography } from "@mui/material";

import { exibirMoeda } from "../../utils/formatacao";
import {
  useAssistenteWall,
  type ChatWall,
} from "../../hooks/useAssistenteWall";
import { useValoresOcultos } from "../../hooks/useValoresOcultos";
import type { Pergunta, Perguntar } from "./perguntasWall";
import BalaoWall, { type Mensagem } from "./balao-wall/BalaoWall";
import CabecalhoWall from "./cabecalho-wall/CabecalhoWall";
import PainelPerguntas from "./painel-perguntas/PainelPerguntas";
import RodapeWall from "./rodape-wall/RodapeWall";
import { AuthContext } from "../../contexts/AuthContext";
import { guardarRecente } from "./recentesWall";

const boasVindas = (titulo: string): Mensagem => ({
  de: "wall",
  texto: `Oi! Eu sou o Wall. Escolha uma pergunta sobre a conta ${titulo}.`,
});

// Um chat do Wall, de uma conta. Por enquanto responde só às perguntas prontas, com contas feitas aqui.
// Minimizado fica só o cabeçalho, montado: a conversa continua. Fechar desmonta e apaga.
// telaCheia (celular): aberto ocupa a tela inteira; minimizado vira uma barra no rodapé
// As perguntas ficam num painel que sobe por cima da conversa (fechado por padrão, para a resposta
// aparecer inteira) e fecha sozinho ao escolher; acima do rodapé ficam alguns atalhos.
const JanelaWall: React.FC<{ chat: ChatWall; telaCheia: boolean }> = ({
  chat: { conta, minimizado },
  telaCheia,
}) => {
  const { minimizarWall, fecharWall } = useAssistenteWall();
  const minimizar = (sim: boolean) => minimizarWall(conta.idConta, sim);
  const { ocultos } = useValoresOcultos();
  const moeda = (valor: number) => exibirMoeda(valor, ocultos);
  const [pensando, setPensando] = useState(false);
  const [verPerguntas, setVerPerguntas] = useState(false);
  const { user } = useContext(AuthContext);
  // grupo aberto no painel, pelo título (a aba "Recentes" só existe depois da primeira pergunta)
  const [aba, setAba] = useState("Recentes");
  // no computador: o chat ocupa a janela (no celular já ocupa); minimizar volta só ao cabeçalho
  const [maximizado, setMaximizado] = useState(false);
  const grande = maximizado && !telaCheia && !minimizado;
  // texto do campo da última mensagem (só ela tem campo); filtra os botões dela
  const [digitado, setDigitado] = useState("");
  const [mensagens, setMensagens] = useState<Mensagem[]>([
    boasVindas(conta.titulo),
  ]);
  const fim = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fim.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [mensagens, pensando]);

  const perguntar: Perguntar = async (texto, responder) => {
    setVerPerguntas(false);
    setMensagens((m) => [...m, { de: "usuario", texto }]);
    setDigitado("");
    setPensando(true);
    const resposta = await responder();
    setPensando(false);
    setMensagens((m) => [
      ...m,
      {
        de: "wall",
        ...(resposta ?? {
          texto: "Não consegui buscar os dados agora. Tente de novo.",
        }),
      },
    ]);
  };

  const perguntarPronta = (p: Pergunta) => {
    guardarRecente(user?.id, p.texto);
    return perguntar(p.texto, () => p.responder({ conta, moeda }));
  };

  const recomecar = () => {
    setMensagens([boasVindas(conta.titulo)]);
    setDigitado("");
    setVerPerguntas(false);
  };

  return (
    <Paper
      elevation={8}
      role="dialog"
      aria-label={`Assistente Wall: ${conta.titulo}`}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        if (verPerguntas) setVerPerguntas(false);
        else minimizar(true);
      }}
      sx={[
        {
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        },
        telaCheia
          ? {
              borderRadius: 0,
              ...(minimizado
                ? { width: "100%" }
                : { position: "absolute", inset: 0 }),
            }
          : grande
            ? { position: "fixed", inset: 16, borderRadius: "14px" }
            : {
                width: 360,
                flexShrink: 0,
                height: minimizado ? "auto" : 720,
                maxHeight: "calc(100dvh - 32px)",
                borderRadius: "14px",
              },
      ]}
    >
      <CabecalhoWall
        titulo={conta.titulo}
        minimizado={minimizado}
        telaCheia={telaCheia}
        maximizado={maximizado}
        pensando={pensando}
        aoRecomecar={recomecar}
        aoAlternarMaximizado={() => setMaximizado((m) => !m)}
        aoMinimizar={minimizar}
        aoFechar={() => fecharWall(conta.idConta)}
      />

      {/* conversa + rodapé; o painel de perguntas sobe por cima deles, abaixo do cabeçalho */}
      <Box
        sx={{
          position: "relative",
          flex: 1,
          minHeight: 0,
          display: minimizado ? "none" : "flex",
          flexDirection: "column",
        }}
      >
        <Stack
          spacing={1.5}
          aria-live="polite"
          // celular: abrir um link das respostas ("Ver transações", "ver") minimiza o chat, que
          // ocupa a tela inteira e cobriria a tela aberta (pedido do usuário)
          onClickCapture={(e) => {
            if (telaCheia && (e.target as HTMLElement).closest("a"))
              minimizar(true);
          }}
          sx={{ flex: 1, overflowY: "auto", p: 1.5 }}
        >
          {mensagens.map((m, i) => (
            <BalaoWall
              key={i}
              mensagem={m}
              idConta={conta.idConta}
              primeira={i === 0}
              ultima={i === mensagens.length - 1}
              pensando={pensando}
              digitado={digitado}
              setDigitado={setDigitado}
              perguntar={perguntar}
            />
          ))}
          {pensando && (
            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: "center", color: "text.secondary" }}
            >
              <CircularProgress size={14} />
              <Typography variant="caption">Wall está calculando…</Typography>
            </Stack>
          )}
          <div ref={fim} />
        </Stack>

        <RodapeWall
          pensando={pensando}
          perguntasAbertas={verPerguntas}
          aoEscolher={perguntarPronta}
          aoAbrirPerguntas={() => setVerPerguntas(true)}
        />

        {verPerguntas && (
          <PainelPerguntas
            idUsuario={user?.id}
            aba={aba}
            setAba={setAba}
            pensando={pensando}
            aoEscolher={perguntarPronta}
            aoFechar={() => setVerPerguntas(false)}
          />
        )}
      </Box>
    </Paper>
  );
};

export default JanelaWall;
