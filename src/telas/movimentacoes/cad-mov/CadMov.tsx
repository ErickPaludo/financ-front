import { useContext, useRef, useState } from "react";
import { Alert, Button, Icon, Stack, Tab, Tabs } from "@mui/material";

import {
  cadastrarMovimentacao,
  editarMovimentacao,
} from "../../../services/movimentacoes/movimentacaoService";
import {
  TIPO_MOVIMENTACAO,
  type Categoria,
  type Movimentacao,
} from "../../../models/movimentacoes/GetMovimentacoes";
import type { MovimentacaoPatch } from "../../../models/movimentacoes/MovimentacaoPatch";
import { ContaContext } from "../../../contexts/ContaContext";
import { useCategorias } from "../../../hooks/useCategorias";
import Conecta from "../../../services/api/apiConnect";
import type { CategoriaResponse } from "../../../models/categorias/Categoria";
import NovaCategoriaForm from "../../categorias/nova-categoria/NovaCategoriaForm";
import { normalizarNome } from "../../../utils/formatacao";
import { useEnvioFormulario } from "../../../hooks/useEnvioFormulario";
import CampoTexto from "../../../props/campo-texto/CampoTexto";
import CampoDataHora from "../../../props/campo-data-hora/CampoDataHora";
import InputPrice from "../../../props/input-price/InputPrice";
import InputCheckBox from "../../../props/input-check-box/InputCheckBox";
import CheckBoxList from "../../../props/check-box-list/CheckBoxList";
import CampoRepetir from "../../../props/campo-repetir/CampoRepetir";
import { useRepeticao } from "../../../hooks/useRepeticao";
import SeletorTipoMovimentacao from "../../../props/seletor-tipo-movimentacao/SeletorTipoMovimentacao";
import type { ContaBancaria } from "../../../models/contas-usuarios/GetContasBancarias";
import ContasTransferencia from "./contas-transferencia/ContasTransferencia";
import {
  dataHoraLocal,
  datasMensais,
  paraIsoUtc,
} from "../../../utils/formatacao";
import BotaoEnviar from "../../../props/botao-enviar/BotaoEnviar";

interface PropCadMov {
  // no cadastro, recebe a movimentação criada (se a API devolveu) para a tela incluir sem buscar de novo
  onClose: (cadastrada?: Movimentacao) => void;
  // com movimentação: edita; sem: cadastra
  movimentacao?: Movimentacao;
}

// Formulário de transação na gaveta. A gaveta o monta de novo a cada abertura,
// então o estado já começa com os dados da movimentação editada.
const CadMov: React.FC<PropCadMov> = ({ onClose, movimentacao: mov }) => {
  const { conta, contasAlteradas } = useContext(ContaContext);
  const { categorias, buscarCategorias } = useCategorias(conta!.idConta);
  // nova categoria aqui mesmo: sair para a gaveta de categorias perdia o que foi digitado
  const [criandoCategoria, setCriandoCategoria] = useState(false);
  const edicao = Boolean(mov);

  const [tipo, setTipo] = useState<number>(
    mov?.tipo ?? TIPO_MOVIMENTACAO.Receita,
  );
  const [titulo, setTitulo] = useState(mov?.titulo ?? "");
  const [descricao, setDescricao] = useState(mov?.observacao ?? "");
  const [valor, setValor] = useState(mov?.valor ?? 0);
  const [dataMovimentacao, setDataMovimentacao] = useState(() =>
    dataHoraLocal(mov?.dthrMovimentacao),
  );
  // sem data de conclusão, a conclusão parte da data da movimentação
  const [dataConclusao, setDataConclusao] = useState(() =>
    dataHoraLocal(mov?.dthrConclusao ?? mov?.dthrMovimentacao),
  );
  const [concluido, setConcluido] = useState(mov?.concluido ?? false);
  const [categoriasSelecionadas, setCategoriasSelecionadas] = useState<
    number[]
  >(() => mov?.categorias.map((cat) => cat.idCategoria) ?? []);

  // Transferência: os campos de cima valem para as duas movimentações; as categorias
  // escolhidas acima são as da conta aberta, e a outra conta tem as dela.
  const [transferencia, setTransferencia] = useState(false);
  const [saiDaAtual, setSaiDaAtual] = useState(true);
  const [outra, setOutra] = useState<ContaBancaria | null>(null);
  const [categoriasOutra, setCategoriasOutra] = useState<number[]>([]);

  // cria, atualiza a lista e já marca a nova (achada pelo nome: o POST não devolve o id)
  const criarCategoria = async (corpo: { nome: string; cor: string }) => {
    const rota = `/Contas/${conta!.idConta}/Categorias`;
    const resposta = await Conecta<string>(rota, "POST", corpo);
    if (!resposta.sucesso)
      return resposta.erro ?? "Não foi possível criar a categoria";
    const lista = await Conecta<CategoriaResponse>(rota, "GET");
    const nova = lista.dados?.conteudo.find(
      (c) => normalizarNome(c.nome) === normalizarNome(corpo.nome),
    );
    if (nova)
      setCategoriasSelecionadas((atuais) => [...atuais, nova.idCategoria]);
    buscarCategorias();
    setCriandoCategoria(false);
  };

  // repetir: uma transação por mês a partir da data, uma requisição cada
  const repeticao = useRepeticao(dataMovimentacao);
  const { repetir, vezes, erro: erroRepetir } = repeticao;
  // quantas já foram criadas: se uma falhar no meio, enviar de novo continua dela, sem duplicar
  const criadas = useRef(0);

  const alterarDataMovimentacao = (data: string) => {
    setDataMovimentacao(data);
    setDataConclusao(data);
  };

  const enviarPost = (
    dthrMovimentacao: string,
    conclui: boolean,
    lado = {
      idConta: conta!.idConta,
      tipo,
      observacao: descricao,
      idsCategoria: categoriasSelecionadas,
    },
  ) =>
    cadastrarMovimentacao(lado.idConta, {
      tipo: lado.tipo,
      valor,
      concluido: conclui,
      titulo,
      observacao: lado.observacao,
      dthrMovimentacao: paraIsoUtc(dthrMovimentacao),
      dthrConclusao: conclui ? paraIsoUtc(dataConclusao) : null,
      idsCategoria: lado.idsCategoria,
    });

  // observação: a outra conta e, depois, a descrição digitada (limite de 255 da API)
  const observacaoTransferencia = (texto: string) =>
    (descricao.trim() ? `${texto} · ${descricao.trim()}` : texto).slice(0, 255);

  // Despesa na conta de origem e Receita na de destino, por mês, em sequência; como nas
  // repetidas, só o primeiro mês pode sair concluído.
  const transferir = async () => {
    if (!outra) return "Escolha a outra conta.";
    if (valor <= 0) return "Informe um valor maior que zero.";
    if (!titulo.trim()) return "Informe o título.";
    if (erroRepetir) return erroRepetir;
    const de = saiDaAtual ? conta! : outra;
    const para = saiDaAtual ? outra : conta!;
    const lados = [
      {
        idConta: de.idConta,
        tipo: TIPO_MOVIMENTACAO.Despesa,
        observacao: observacaoTransferencia(
          `Transferência para a conta ${para.titulo}`,
        ),
        idsCategoria: saiDaAtual ? categoriasSelecionadas : categoriasOutra,
      },
      {
        idConta: para.idConta,
        tipo: TIPO_MOVIMENTACAO.Receita,
        observacao: observacaoTransferencia(
          `Transferência da conta ${de.titulo}`,
        ),
        idsCategoria: saiDaAtual ? categoriasOutra : categoriasSelecionadas,
      },
    ];
    const posts = datasMensais(dataMovimentacao, vezes).flatMap((data, mes) =>
      lados.map((lado) => ({ lado, data, conclui: concluido && mes === 0 })),
    );
    for (let i = criadas.current; i < posts.length; i++) {
      const { lado, data, conclui } = posts[i];
      const resposta = await enviarPost(data, conclui, lado);
      if (!resposta.sucesso)
        return `${i} de ${posts.length} movimentações criadas. ${resposta.erro ?? "Erro ao cadastrar movimentação."} Envie de novo para criar as que faltam.`;
      criadas.current = i + 1;
    }
    contasAlteradas(); // saldo da outra conta na barra lateral e na tela inicial
    onClose();
  };

  // Uma por mês, em sequência. Só a primeira pode sair concluída: as dos meses seguintes ainda não
  // aconteceram. No fim a tela busca de novo (onClose sem movimentação).
  const cadastrarRepetidas = async () => {
    if (erroRepetir) return erroRepetir;
    const datas = datasMensais(dataMovimentacao, vezes);
    for (let i = criadas.current; i < datas.length; i++) {
      const resposta = await enviarPost(datas[i], concluido && i === 0);
      if (!resposta.sucesso)
        return `${i} de ${datas.length} criadas. ${resposta.erro ?? "Erro ao cadastrar movimentação."} Cadastre de novo para criar as que faltam.`;
      criadas.current = i + 1;
    }
    onClose();
  };

  const cadastrar = async () => {
    if (transferencia) return transferir();
    if (repetir) return cadastrarRepetidas();
    const resposta = await enviarPost(dataMovimentacao, concluido);
    if (!resposta.sucesso)
      return resposta.erro ?? "Erro ao cadastrar movimentação.";

    const criada = resposta.dados?.valor;
    // sem id real não dá para incluir (clicar na linha quebraria): quem chama busca na API
    if (!criada?.id) return onClose();
    onClose({
      ...criada,
      // se a resposta não trouxer as categorias, usa as escolhidas no formulário
      categorias: criada.categorias?.length
        ? criada.categorias
        : categorias.filter((c) =>
            categoriasSelecionadas.includes(c.idCategoria),
          ),
    });
  };

  // a virtual (gerada por agendamento) é materializada antes, no serviço
  const editar = async (mov: Movimentacao) => {
    // só vai o que mudou
    const dataMovUtc = paraIsoUtc(dataMovimentacao);
    const dataConclusaoUtc = paraIsoUtc(dataConclusao);
    const corpo: MovimentacaoPatch = {
      tipo: concluido ? null : tipo,
      valor: mov.valor !== valor ? valor : null,
      titulo: mov.titulo !== titulo ? titulo : null,
      observacao: mov.observacao !== descricao ? descricao : null,
      dthrMovimentacao: dataMovUtc !== mov.dthrMovimentacao ? dataMovUtc : null,
      dthrConclusao:
        mov.concluido && dataConclusaoUtc !== mov.dthrConclusao
          ? dataConclusaoUtc
          : null,
    };
    const erro = await editarMovimentacao(mov, corpo, categoriasSelecionadas);
    if (erro) return erro;
    onClose();
  };

  const envio = useEnvioFormulario(() => (mov ? editar(mov) : cadastrar()));

  return (
    <Stack component="form" onSubmit={envio.enviar} noValidate spacing={1.5}>
      {/* só no cadastro: lançamento (receita/despesa) ou transferência entre contas */}
      {!edicao && (
        <Tabs
          value={transferencia ? 1 : 0}
          onChange={(_, aba: number) => {
            // trocar de aba depois de criar parte das movimentações duplicaria o resto
            criadas.current = 0;
            if (aba === 1 && !titulo) setTitulo("Transferência");
            setTransferencia(aba === 1);
          }}
          variant="fullWidth"
          sx={{ borderBottom: 1, borderColor: "divider" }}
        >
          <Tab label="Lançamento" sx={{ textTransform: "none" }} />
          <Tab label="Transferência" sx={{ textTransform: "none" }} />
        </Tabs>
      )}

      {!transferencia && (
        <SeletorTipoMovimentacao
          valor={tipo}
          setValor={setTipo}
          bloqueado={mov?.concluido}
        />
      )}

      {transferencia && (
        <ContasTransferencia
          contaAtual={conta!}
          saiDaAtual={saiDaAtual}
          setSaiDaAtual={setSaiDaAtual}
          outra={outra}
          setOutra={setOutra}
          categoriasOutra={categoriasOutra}
          setCategoriasOutra={setCategoriasOutra}
        />
      )}

      <CampoTexto
        label="Título"
        valor={titulo}
        placeholder="Ex: Mercado"
        setValor={setTitulo}
      />

      <CampoTexto
        label="Descrição"
        valor={descricao}
        placeholder="Ex: Compra do mês"
        setValor={setDescricao}
        slotProps={{ htmlInput: { maxLength: 255 } }}
      />

      <InputPrice rotulo="Valor (R$)" valor={valor} setValor={setValor} />

      <CheckBoxList<Categoria>
        itens={categorias}
        chaveId="idCategoria"
        chaveTexto="nome"
        selecionados={categoriasSelecionadas}
        setSelecionados={setCategoriasSelecionadas}
        rotulo={transferencia ? `Categorias em ${conta!.titulo}` : "Categorias"}
      />
      {criandoCategoria ? (
        <NovaCategoriaForm
          aninhado
          categorias={categorias}
          onCriar={criarCategoria}
          onCancelar={() => setCriandoCategoria(false)}
        />
      ) : (
        <Button
          size="small"
          startIcon={<Icon>add</Icon>}
          onClick={() => setCriandoCategoria(true)}
          sx={{ alignSelf: "flex-start", mt: -0.5 }}
        >
          Nova categoria
        </Button>
      )}

      <CampoDataHora
        rotulo="Data movimentação"
        valor={dataMovimentacao}
        setValor={alterarDataMovimentacao}
      />

      {!edicao && (
        <InputCheckBox
          rotulo={
            transferencia ? "Transferência concluída" : "Movimentação concluída"
          }
          marcado={concluido}
          setMarcado={setConcluido}
        />
      )}

      {!edicao && (
        <CampoRepetir
          repeticao={repeticao}
          texto={(vezes) =>
            transferencia
              ? `${vezes} transferências, uma por mês (${vezes * 2} movimentações)`
              : `${vezes} transações, uma por mês`
          }
        />
      )}

      {concluido && (
        <CampoDataHora
          rotulo="Data conclusão"
          valor={dataConclusao}
          setValor={setDataConclusao}
        />
      )}

      {envio.erro && <Alert severity="error">{envio.erro}</Alert>}

      <BotaoEnviar
        enviando={envio.enviando}
        rotulo={edicao ? "Editar" : transferencia ? "Transferir" : "Cadastrar"}
        rotuloEnviando={
          edicao
            ? "Editando..."
            : transferencia
              ? "Transferindo..."
              : "Cadastrando..."
        }
      />
    </Stack>
  );
};

export default CadMov;
