import React, { useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Card, Chip, Container, Dialog, IconButton, Stack, Typography } from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";

import { CoresClaro, CoresEscuro } from "../../cores";
import { criarTema } from "../../tema";
import { useModoCor } from "../../hooks/useModoCor";
import BarraSuperior from "./barra-superior/BarraSuperior";
import Carrossel from "./carrossel/Carrossel";
import ImagemTela, { type Imagem } from "./imagem-tela/ImagemTela";
import Secao from "./secao/Secao";
import { CARROSSEL, NUMEROS, PILARES, TELAS, TELAS_CELULAR, type Captura } from "./conteudo";
import { estiloHover, estiloSubtitulo, estiloTextoApoio, estiloTituloSecao } from "./estilosLanding";
import "./Landing.css";

const CHIP_EXPERIMENTAL = (
  // span: o chip fica dentro do <p> do benefício, e <div> dentro de <p> é HTML inválido
  <Chip component="span" label="Experimental" size="small" color="warning" variant="outlined" sx={{ ml: 1, height: 20 }} />
);

const BotaoCriarConta = () => (
  <Button component={RouterLink} to="/registrar" variant="contained" size="large">
    Criar conta grátis
  </Button>
);

// Página de apresentação: aparece em "/" para quem não tem sessão.
// Modo claro/escuro próprio (mesma preferência `modoCor` do login e das telas logadas).
const Landing: React.FC = () => {
  const { modo, alternarModo: trocarModo } = useModoCor();
  const temaModo = useMemo(() => criarTema(modo), [modo]);
  const escuro = modo === "escuro";
  // troca de modo com fade da página inteira (View Transitions); sem suporte, troca direto
  const alternarModo = () => {
    if (!document.startViewTransition) return trocarModo();
    document.startViewTransition(() => flushSync(trocarModo));
  };
  const imagem = (c: Captura): Imagem => ({ src: escuro ? c.escuro : c.claro, alt: c.alt });

  // `ampliada` continua preenchida ao fechar: o Dialog ainda mostra a imagem durante a animação
  const [ampliada, setAmpliada] = useState<Imagem | null>(null);
  const [aberta, setAberta] = useState(false);
  const abrir = (img: Imagem) => {
    setAmpliada(img);
    setAberta(true);
  };

  return (
    <ThemeProvider theme={temaModo}>
      <Dialog
        open={aberta}
        onClose={() => setAberta(false)}
        maxWidth={false}
        aria-label={ampliada?.alt}
        // imagens com canto reto (pedido do usuário)
        slotProps={{ paper: { sx: { borderRadius: 0, m: 1 } } }}
      >
        <IconButton
          onClick={() => setAberta(false)}
          aria-label="Fechar"
          sx={{ position: "absolute", top: 8, right: 8, bgcolor: "background.paper", "&:hover": { bgcolor: "background.paper" } }}
        >
          <CloseIcon />
        </IconButton>
        {ampliada && (
          <Box component="img" {...ampliada} sx={{ display: "block", maxWidth: "92vw", maxHeight: "88vh" }} />
        )}
      </Dialog>

      <Box
        className={`fnc-fundo-marca${escuro ? "" : " fnc-fundo-marca--escura"}`}
        sx={{ height: "100vh", bgcolor: (escuro ? CoresEscuro : CoresClaro).telas.pagina, color: "text.primary" }}
      >
        {/* o body não rola (index.css): rola esta camada, que desfoca a marca d'água */}
        <Box
          className="fundo-desfocado"
          sx={{
            height: "100%",
            overflowY: "auto",
            // a imagem arrastada no carrossel passa da borda: sem isso aparecia rolagem lateral
            overflowX: "hidden",
            scrollBehavior: "smooth",
            "@media (prefers-reduced-motion: reduce)": { scrollBehavior: "auto" },
          }}
        >
          <BarraSuperior escuro={escuro} alternarModo={alternarModo} />

          <Secao id="inicio" topo>
            <Stack className="surgir-filhos" sx={{ alignItems: "center", textAlign: "center", pb: 3, gap: 2.5 }}>
              <Chip label="Versão beta" color="primary" variant="outlined" size="small" />
              <Typography component="h1" sx={{ fontSize: { xs: 32, md: 48 }, fontWeight: 800, lineHeight: 1.15, maxWidth: 820 }}>
                Controle o que é seu. Organize o que é de todos.
              </Typography>
              <Typography sx={{ color: "text.secondary", fontSize: { xs: 16, md: 19 }, maxWidth: 640 }}>
                Saiba quanto você tem hoje e quanto vai ter no fim do mês. Sozinho, com a família ou com seus sócios.
              </Typography>
              <Stack direction={{ xs: "column", sm: "row" }} sx={{ gap: 1.5, width: { xs: "100%", sm: "auto" } }}>
                <BotaoCriarConta />
                <Button component={RouterLink} to="/login" variant="outlined" size="large">
                  Entrar
                </Button>
              </Stack>
            </Stack>
            <Carrossel className="surgir-depois" imagens={CARROSSEL.map(imagem)} onAbrir={abrir} />
          </Secao>

          <Secao id="recursos" destaque>
            <Typography component="h2" className="surgir-ao-rolar" sx={{ ...estiloTituloSecao, mb: 4 }}>
              Feito para o dia a dia do seu dinheiro
            </Typography>
            <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(3, 1fr)" } }}>
              {PILARES.map(({ Icone, titulo, beneficios }) => (
                <Card key={titulo} variant="outlined" className="surgir-ao-rolar" sx={{ p: 3, ...estiloHover }}>
                  <Icone color="primary" sx={{ fontSize: 32, mb: 1.5 }} />
                  <Typography component="h3" sx={{ fontSize: 18, fontWeight: 700, mb: 1.5 }}>
                    {titulo}
                  </Typography>
                  <Stack sx={{ gap: 1 }}>
                    {beneficios.map((b) => (
                      <Stack key={b.texto} direction="row" sx={{ gap: 1, alignItems: "flex-start" }}>
                        <CheckIcon sx={{ fontSize: 18, color: "success.main", mt: "2px" }} />
                        <Typography variant="body2" sx={{ color: "text.secondary" }}>
                          {b.texto}
                          {b.experimental && CHIP_EXPERIMENTAL}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                </Card>
              ))}
            </Box>
            <Typography variant="body2" className="surgir-ao-rolar" sx={{ color: "text.secondary", textAlign: "center", mt: 2 }}>
              Recursos marcados como Experimental podem ser ativados em Opções de usuário › Experimental.
            </Typography>
          </Secao>

          <Secao id="telas">
            <Stack sx={{ gap: { xs: 6, md: 10 } }}>
              {TELAS.map((t, i) => (
                <Stack
                  key={t.titulo}
                  className="surgir-ao-rolar"
                  direction={{ xs: "column", md: i % 2 ? "row-reverse" : "row" }}
                  sx={{ gap: { xs: 2.5, md: 5 }, alignItems: "center" }}
                >
                  <Box sx={{ flex: "0 0 auto", width: { xs: "100%", md: "58%" } }}>
                    <ImagemTela {...imagem(t.captura)} onAbrir={abrir} />
                  </Box>
                  <Box>
                    <Typography component="h3" sx={estiloSubtitulo}>
                      {t.titulo}
                    </Typography>
                    <Typography sx={estiloTextoApoio}>{t.texto}</Typography>
                  </Box>
                </Stack>
              ))}
            </Stack>

            {/* celular: as telas lado a lado, 2 por linha no celular */}
            <Box className="surgir-ao-rolar" sx={{ textAlign: "center", mt: { xs: 8, md: 12 }, mb: 4 }}>
              <Typography component="h3" sx={estiloSubtitulo}>
                No bolso também
              </Typography>
              <Typography sx={estiloTextoApoio}>Lance um gasto ainda na fila do caixa.</Typography>
            </Box>
            <Box
              sx={{
                display: "grid",
                gap: { xs: 2, md: 3 },
                gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" },
                maxWidth: 1000,
                mx: "auto",
              }}
            >
              {TELAS_CELULAR.map((c) => (
                <ImagemTela key={c.alt} {...imagem(c)} className="surgir-ao-rolar" onAbrir={abrir} />
              ))}
            </Box>
          </Secao>

          <Secao id="numeros" destaque>
            <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" } }}>
              {NUMEROS.map((n) => (
                <Card
                  key={n.valor}
                  variant="outlined"
                  className="surgir-ao-rolar"
                  sx={{ p: { xs: 2, md: 3 }, textAlign: "center", ...estiloHover }}
                >
                  <Typography sx={{ fontSize: { xs: 22, md: 30 }, fontWeight: 800, color: "primary.main" }}>{n.valor}</Typography>
                  <Typography variant="body2" sx={{ color: "text.secondary" }}>
                    {n.rotulo}
                  </Typography>
                </Card>
              ))}
            </Box>
          </Secao>

          <Secao>
            <Stack className="surgir-ao-rolar" sx={{ alignItems: "center", textAlign: "center", gap: 2 }}>
              <Typography component="h2" sx={estiloTituloSecao}>
                Comece o próximo mês organizado
              </Typography>
              <BotaoCriarConta />
            </Stack>
          </Secao>

          <Container component="footer" maxWidth="lg">
            <Stack direction="row" sx={{ justifyContent: "space-between", py: 3, color: "text.secondary" }}>
              <Typography variant="caption">Financ Hub by PLDProjects</Typography>
              <Typography variant="caption">v{__APP_VERSION__}</Typography>
            </Stack>
          </Container>
        </Box>
      </Box>
    </ThemeProvider>
  );
};

export default Landing;
