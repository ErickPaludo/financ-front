import { useRef, useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Icon,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";

import {
  cadastrarMovimentacao,
  concluirMovimentacao,
  extornarMovimentacao,
  removerMovimentacao,
} from "../../../services/movimentacoes/movimentacaoService";
import type { Movimentacao } from "../../../models/movimentacoes/GetMovimentacoes";
import { useEnvioFormulario } from "../../../hooks/useEnvioFormulario";
import CampoDataHora from "../../../props/campo-data-hora/CampoDataHora";
import InputCheckBox from "../../../props/input-check-box/InputCheckBox";
import Modal from "../../../componentes/modal/Modal";
import CadMov from "../cad-mov/CadMov";
import CampoRepetir from "../../../props/campo-repetir/CampoRepetir";
import { useRepeticao } from "../../../hooks/useRepeticao";
import {
  dataHoraLocal,
  datasMensais,
  formatarMoeda,
  paraIsoUtc,
} from "../../../utils/formatacao";

export type AcaoMovimentacao = "concluir" | "alterar" | "copiar" | "excluir";

interface PropConclusaoMovimentacao {
  acao: AcaoMovimentacao; // escolhida no menu de 3 pontos da linha
  onClose: () => void;
  buscaMovimentacoes: () => void;
  movimentacaoSelecionada: Movimentacao;
}

// Ação do menu da linha: deletar num popup; concluir/extornar, copiar e alterar (CadMov) na gaveta.
const ConclusaoMovimentacao: React.FC<PropConclusaoMovimentacao> = ({
  acao,
  onClose,
  buscaMovimentacoes,
  movimentacaoSelecionada,
}) => {
  const [usarDataMovimentacao, setUsarDataMovimentacao] = useState(false);
  const [dataConclusao, setDataConclusao] = useState(() => dataHoraLocal());
  // depois de materializar, a movimentação virtual vira a real (id novo)
  const [movAtual, setMovAtual] = useState(movimentacaoSelecionada);
  const alterando = acao === "alterar";
  const copiando = acao === "copiar";
  const [dataCopia, setDataCopia] = useState(() =>
    dataHoraLocal(movimentacaoSelecionada.dthrMovimentacao),
  );

  const alternarUsarDataMovimentacao = (usar: boolean) => {
    setUsarDataMovimentacao(usar);
    setDataConclusao(
      dataHoraLocal(
        usar ? movimentacaoSelecionada.dthrMovimentacao : undefined,
      ),
    );
  };

  // a virtual é materializada no serviço; guardada a real, tentar de novo não materializa outra vez.
  // Devolve o erro, ou nada quando deu certo.
  const executar = async (erro: Promise<string | undefined>) => {
    const motivo = await erro;
    if (motivo) return motivo;
    buscaMovimentacoes();
    onClose();
  };

  const conclusao = useEnvioFormulario(() =>
    executar(
      movAtual.concluido
        ? extornarMovimentacao(movAtual, setMovAtual)
        : concluirMovimentacao(
            movAtual,
            paraIsoUtc(dataConclusao),
            setMovAtual,
          ),
    ),
  );
  const exclusao = useEnvioFormulario(() =>
    executar(removerMovimentacao(movAtual, setMovAtual)),
  );
  // como no cadastro: uma cópia por mês, em sequência; se uma falhar, enviar de novo continua dela
  const repeticao = useRepeticao(dataCopia);
  const criadas = useRef(0);
  // cópias novas e pendentes; a original (mesmo virtual) fica como está
  const copia = useEnvioFormulario(async () => {
    if (repeticao.erro) return repeticao.erro;
    const m = movimentacaoSelecionada;
    const datas = datasMensais(dataCopia, repeticao.vezes);
    for (let i = criadas.current; i < datas.length; i++) {
      const resposta = await cadastrarMovimentacao(m.idConta, {
        tipo: m.tipo,
        valor: m.valor,
        concluido: false,
        titulo: m.titulo,
        observacao: m.observacao ?? "",
        dthrMovimentacao: paraIsoUtc(datas[i]),
        dthrConclusao: null,
        idsCategoria: m.categorias.map((c) => c.idCategoria),
      });
      if (!resposta.sucesso) {
        const motivo =
          resposta.erro ?? "Não foi possível copiar a movimentação.";
        return datas.length > 1
          ? `${i} de ${datas.length} criadas. ${motivo} Crie de novo para criar as que faltam.`
          : motivo;
      }
      criadas.current = i + 1;
    }
    buscaMovimentacoes();
    onClose();
  });
  const ocupado = conclusao.enviando || exclusao.enviando || copia.enviando;

  return (
    <>
      <Dialog
        // as outras ações abrem na gaveta
        open={acao === "excluir"}
        onClose={ocupado ? undefined : onClose}
        fullWidth
        maxWidth="xs"
        aria-labelledby="titulo-conclusao-mov"
      >
        <DialogTitle id="titulo-conclusao-mov" sx={{ pr: 6 }}>
          {movimentacaoSelecionada.titulo}
          <Typography sx={{ fontSize: 22, fontWeight: 700 }}>
            {formatarMoeda(movimentacaoSelecionada.valor)}
          </Typography>
        </DialogTitle>
        <IconButton
          onClick={onClose}
          aria-label="Fechar"
          disabled={ocupado}
          sx={{ position: "absolute", top: 8, right: 8 }}
        >
          <Icon>close</Icon>
        </IconButton>

        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {exclusao.erro && <Alert severity="error">{exclusao.erro}</Alert>}
            <Typography>
              Excluir esta movimentação? Isso não pode ser desfeito.
            </Typography>
            {movimentacaoSelecionada.id === 0 && (
              <Alert severity="info">
                Esta movimentação foi criada a partir de um agendamento.
                Alterações futuras no agendamento não afetarão esta
                movimentação.
              </Alert>
            )}
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} disabled={ocupado} sx={{ mr: "auto" }}>
            Cancelar
          </Button>
          {/* com fundo: só o contorno ficava apagado sobre o diálogo */}
          <Button
            variant="contained"
            color="error"
            disableElevation
            onClick={exclusao.enviar}
            disabled={ocupado}
          >
            Deletar
          </Button>
        </DialogActions>
      </Dialog>

      {/* concluir/extornar na gaveta, como a edição (pedido do usuário) */}
      <Modal
        aberto={acao === "concluir"}
        titulo={
          movAtual.concluido ? "Extornar transação" : "Concluir transação"
        }
        onClose={ocupado ? () => {} : onClose}
      >
        <Stack spacing={2}>
          <div>
            <Typography sx={{ fontWeight: 600 }}>
              {movimentacaoSelecionada.titulo}
            </Typography>
            <Typography sx={{ fontSize: 22, fontWeight: 700 }}>
              {formatarMoeda(movimentacaoSelecionada.valor)}
            </Typography>
          </div>
          {!movAtual.concluido && (
            <>
              <InputCheckBox
                rotulo="Usar data da movimentação"
                marcado={usarDataMovimentacao}
                setMarcado={alternarUsarDataMovimentacao}
              />
              <CampoDataHora
                rotulo="Data conclusão"
                valor={dataConclusao}
                setValor={setDataConclusao}
              />
            </>
          )}
          {movimentacaoSelecionada.id === 0 && (
            <Alert severity="info">
              Esta movimentação foi criada a partir de um agendamento.
              Alterações futuras no agendamento não afetarão esta movimentação.
            </Alert>
          )}
          {conclusao.erro && <Alert severity="error">{conclusao.erro}</Alert>}
          <Button
            variant="contained"
            fullWidth
            onClick={conclusao.enviar}
            disabled={ocupado}
          >
            {movAtual.concluido ? "Extornar" : "Concluir"}
          </Button>
        </Stack>
      </Modal>

      {/* cópia também na gaveta (pedido do usuário) */}
      <Modal
        aberto={copiando}
        titulo="Copiar transação"
        onClose={ocupado ? () => {} : onClose}
      >
        <Stack spacing={2}>
          <div>
            <Typography sx={{ fontWeight: 600 }}>
              {movimentacaoSelecionada.titulo}
            </Typography>
            <Typography sx={{ fontSize: 22, fontWeight: 700 }}>
              {formatarMoeda(movimentacaoSelecionada.valor)}
            </Typography>
          </div>
          <CampoDataHora
            rotulo="Data da cópia"
            valor={dataCopia}
            setValor={setDataCopia}
          />
          <CampoRepetir
            repeticao={repeticao}
            texto={(vezes) => `${vezes} cópias, uma por mês`}
          />
          {copia.erro && <Alert severity="error">{copia.erro}</Alert>}
          <Button
            variant="contained"
            fullWidth
            onClick={copia.enviar}
            disabled={ocupado}
          >
            Criar cópia
          </Button>
        </Stack>
      </Modal>

      {/* o formulário de edição continua na gaveta, como os demais */}
      <Modal
        aberto={alterando}
        titulo="Editar transação"
        onClose={onClose}
        comCalculadora
      >
        <CadMov
          // a original (id 0 se for virtual): o CadMov materializa antes do PATCH
          movimentacao={movimentacaoSelecionada}
          onClose={() => {
            buscaMovimentacoes();
            onClose();
          }}
        />
      </Modal>
    </>
  );
};

export default ConclusaoMovimentacao;
