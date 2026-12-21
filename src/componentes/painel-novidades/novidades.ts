// Novidades exibidas no painel "Novidades" da barra lateral, da versão mais nova para a mais antiga.
// Versão nova: acrescente uma entrada no topo (a mesma do package.json).
export type Novidade = {
  versao: string;
  data: string; // dd/mm/aaaa
  grupos: { titulo: string; icone: string; itens: string[] }[];
};

export const NOVIDADES: Novidade[] = [
  {
    versao: "1.0.5",
    data: "21/12/2026",
    grupos: [
      {
        titulo: "Novidades",
        icone: "auto_awesome",
        itens: [
          "Dashboard: botão \"Categorias\" ao lado das setas do período, para mostrar só, ocultar ou bloquear categorias num lugar só.",
          "Dashboard: bloquear uma categoria esconde a transação inteira, mesmo que ela tenha outras categorias. Os chips das ocultas abrem um menu com Mostrar, Não mostrar e Bloquear.",
          "Dashboard: os chips dos filtros ficam numa linha só; os que não cabem viram um chip \"+N\".",
          "Cenários do Dashboard: guardam as categorias bloqueadas e ganham um botão para salvar as alterações no cenário escolhido.",
          "Assistente Wall (experimental; ligue em Opções de usuário › Experimental › Funções experimentais): novo visual de jacaré, com \"Ei Wall!\" abaixo do botão.",
          "Assistente Wall: aba Futuro (próximo mês, quando o saldo fica negativo, próximos 6 meses e ano que vem, contando o que ainda não foi pago), perguntas para escolher um mês ou um ano, \"Como foi o ano?\", \"Quanto vou guardar?\" (pela categoria ou pelo nome), aba Recentes com as últimas perguntas e pesquisa no painel de perguntas.",
        ],
      },
      {
        titulo: "Mudanças",
        icone: "sync_alt",
        itens: [
          "Assistente Wall: balões mais escuros no modo escuro.",
          "Trocar de cenário no Dashboard troca também os atalhos das categorias ocultas.",
          "Botão Nova transação sem o ícone de \"+\".",
        ],
      },
      {
        titulo: "Correções",
        icone: "build",
        itens: [
          "Assistente Wall: nas abas com muitas perguntas, os nomes das abas apareciam cortados.",
        ],
      },
    ],
  },
  {
    versao: "1.0.4",
    data: "21/12/2026",
    grupos: [
      {
        titulo: "Novidades",
        icone: "auto_awesome",
        itens: [
          "Assistente Wall (experimental; ligue em Opções de usuário › Experimental › Funções experimentais): agora também no Dashboard, com novo ícone de cofrinho, botão de maximizar (no computador) e de nova conversa. Com dois chats abertos, feche um para abrir outro (o Wall avisa que está cansado).",
          "Assistente Wall: mais de 20 perguntas novas, em ordem de tempo em cada aba (dia, semana, mês), como \"O que gastei hoje?\", \"Vou fechar o mês no positivo?\", \"O que vence hoje?\", \"Tem algum gasto fora do comum este mês?\", \"Como foi o mês?\", \"Quanto entrou no mês?\" e \"Quanto eu já guardei?\" (escolha pela categoria ou digite o nome que você usa no lançamento).",
          "Assistente Wall: atalhos para as perguntas mais usadas e painel de perguntas com uma aba por assunto.",
          "Assistente Wall: quando ele pergunta a categoria, dá para digitar o nome; enquanto você digita, ficam só as parecidas, e ele avisa quando nenhuma combina.",
          "Assistente Wall: valores por categoria em gráfico de barras, entradas em verde, saídas em vermelho e sobra em amarelo, e o link \"Ver transações\" para abrir as transações filtradas.",
        ],
      },
      {
        titulo: "Mudanças",
        icone: "sync_alt",
        itens: [
          "Menu lateral recolhido: o nome de cada opção aparece abaixo do ícone.",
          "Tela de transações: clicar numa transação abre o menu de ações (o mesmo dos três pontos).",
          "Assistente Wall: perguntas e opções em branco no modo escuro e em preto no claro, mais fáceis de ler.",
        ],
      },
    ],
  },
  {
    versao: "1.0.3",
    data: "20/12/2026",
    grupos: [
      {
        titulo: "Novidades",
        icone: "auto_awesome",
        itens: [
          "Assistente Wall (experimental; ligue em Opções de usuário › Experimental › Funções experimentais): clique no robô ao lado do olho, na tela inicial ou na de transações, e escolha uma pergunta sobre gastos, entradas, pendentes, lançamentos repetidos ou suas contas. Dá para abrir chats de até duas contas ao mesmo tempo.",
        ],
      },
      {
        titulo: "Mudanças",
        icone: "sync_alt",
        itens: [
          "Tela de transações: a busca por texto também encontra pelo valor (por exemplo, 30,00).",
          "Tela de transações: o botão Nova transação ficou menor.",
        ],
      },
    ],
  },
  {
    versao: "1.0.2-beta",
    data: "19/12/2026",
    grupos: [
      {
        titulo: "Novidades",
        icone: "auto_awesome",
        itens: [
          "Tela inicial: nos cards de conta, o botão do Dashboard, ao lado dos três pontos, abre direto os gráficos daquela conta.",
          "Dashboard e tela da conta: clique no nome da conta, no título, para ver todas as suas contas e trocar para outra sem sair da tela.",
          "Menu lateral: o ícone de Convites mostra quantos convites recebidos estão esperando sua resposta.",
          "Nova transação: abas Lançamento e Transferência. Na Transferência, escolha a outra conta; os demais campos são os mesmos do lançamento.",
        ],
      },
      {
        titulo: "Mudanças",
        icone: "sync_alt",
        itens: [
          "Tela da conta: o botão Transferir saiu; use a aba Transferência de Nova transação.",
          "Tela da conta: o botão Categorias virou o item Categorias no menu lateral, abaixo da conta, junto de Dashboard e Membros da conta.",
          "Tela da conta: Nova transação, Dashboard e o olho ficam no canto superior direito, na altura do título; Importar CSV e Exportar viraram um só botão, Importar e exportar, no mesmo canto.",
        ],
      },
    ],
  },
  {
    versao: "1.0.1-beta",
    data: "17/12/2026",
    grupos: [
      {
        titulo: "Novidades",
        icone: "auto_awesome",
        itens: [
          "Tela da conta: ao lado do olho, o botão do Dashboard abre os gráficos da mesma conta, com os mesmos filtros.",
          "Dashboard: nos gráficos por categoria, cada categoria mostra o valor ao lado do nome. O botão de cifrão, ao lado do Total, mostra ou oculta os valores.",
          "Dashboard: com um gráfico em tela cheia, o botão Recarregar fica na barra do topo, entre Filtros e Cenário.",
        ],
      },
      {
        titulo: "Mudanças",
        icone: "sync_alt",
        itens: [
          "Dashboard: em tela cheia, o gráfico mantém um bom tamanho em telas baixas, e a tela rola em vez de espremer o gráfico.",
          "Dashboard: nas pizzas por categoria em tela cheia, a lista de categorias rola em vez de crescer: à direita no computador e embaixo no celular.",
          "No celular, os gráficos em tela cheia ocupam a maior parte da altura da tela.",
          "Dashboard: no celular, os botões de cada gráfico ficam acima de Entradas, Saídas, Sobra e Saldo da conta.",
          "No celular, o botão Maximizar dos gráficos do Dashboard fica no canto superior direito, na linha do título.",
        ],
      },
      {
        titulo: "Correções",
        icone: "build",
        itens: [
          "Criar conta e entrar: em janelas baixas, o fim do formulário ficava cortado. Agora a página rola.",
          "Menu lateral: recolher e expandir o menu ficava travado, principalmente na tela da conta e no Dashboard. Agora a animação é suave.",
        ],
      },
    ],
  },
  {
    versao: "1.0.0-beta",
    data: "15/12/2026",
    grupos: [
      {
        titulo: "Novidades",
        icone: "auto_awesome",
        itens: [
          "Primeira versão beta. O app agora se chama Financ Hub, e quem acessa o site sem estar logado vê uma página de apresentação, com os botões Entrar e Criar conta.",
          "As telas de entrar e criar conta ganharam um visual novo.",
          "Tela da conta: o resumo do topo virou um card só, mais baixo: Saldo atual (com o Projetado embaixo), Resultado do período (o que entrou e o que saiu) e Pendentes (a receber e a pagar). No celular, ele tem um formato próprio, em linhas.",
          "Tela da conta: com Ver detalhes ligado, Resto período, Entradas realizadas e Saídas realizadas aparecem em linhas, uma abaixo da outra, com os pendentes em verde ou vermelho e os projetados em azul.",
          "Tela da conta: cada transação tem um botão de três pontos com Concluir (ou Extornar), Alterar, Copiar e Deletar. Deletar pede confirmação.",
          "No cadastro de uma transação, o botão Nova categoria cria a categoria ali mesmo, sem perder o que você já preencheu, e já deixa a nova marcada.",
          "Filtros: novo atalho de período Mês até hoje, do dia 1 do mês até hoje, na tela da conta e no Dashboard.",
          "Tela inicial: o resumo do topo ganhou o mesmo visual da tela da conta.",
          "Dashboard: o gráfico Entradas e saídas vem primeiro, e todos os gráficos têm o botão Maximizar, que mostra o gráfico em tela cheia ao lado do menu, com os filtros no topo. Esc ou Restaurar voltam.",
          "Dashboard: no celular, os botões do gráfico Entradas e saídas ficam todos numa mesma linha.",
        ],
      },
      {
        titulo: "Mudanças",
        icone: "sync_alt",
        itens: [
          "Dashboard: Limpar tudo nos filtros também tira da barra os atalhos de categorias ignoradas, inclusive os que vieram de um cenário.",
          "Clicar numa transação da tabela não abre mais nada: as ações ficam no botão de três pontos.",
          "Dashboard: os gráficos por categoria agora são só em pizza; o modo Linhas no período foi removido.",
          "Tela da conta: o Projetado abaixo do saldo atual considera o período filtrado, e o card separado de Saldo projetado saiu.",
        ],
      },
    ],
  },
  {
    versao: "1.0.6-alpha",
    data: "29/11/2026",
    grupos: [
      {
        titulo: "Novidades",
        icone: "auto_awesome",
        itens: [
          "Juros compostos: o item Juros compostos do menu abre um simulador. Preencha valor inicial, aporte mensal, taxa (ao mês ou ao ano) e período, e veja o total investido, os juros e a evolução em tabela ou gráfico. O botão de banco usa o saldo de uma das suas contas.",
          "Juros compostos: salve a simulação como cenário, com um nome, e abra de novo quando quiser. Dá para salvar como novo, renomear e excluir.",
          "Dashboard: salve os filtros como cenário, no botão de marcador ao lado de Filtros, e aplique depois pelo seletor Cenário. Período de atalho, como Este mês, acompanha a data de hoje.",
          "Dashboard: no card Entradas e saídas, os cards Entradas, Saídas, Sobra e Saldo da conta mostram os valores do período. Clique num deles para mostrar ou esconder aquela linha; dá para combinar como quiser.",
          "Dashboard: escolha o tipo de curva do gráfico Entradas e saídas: Linear, Degrau ou Suavizada. As linhas ficaram mais grossas, sem os pontinhos, e o zero fica destacado.",
          "Dashboard: no card Entradas e saídas, ao lado de Só dias com movimentação, escolha se os gráficos mostram o período por dia, por mês ou no automático, qualquer que seja o tamanho do período.",
          "Exportar e importar cenários (experimental): em Opções de usuário › Experimental, baixe num arquivo os cenários do Juros compostos e do Dashboard e importe em outro navegador. Cenário de mesmo nome é substituído. Para ligar: Opções de usuário › Experimental › Funções experimentais.",
          "Os cards, gráficos, listas e linhas das tabelas surgem um a um ao carregar.",
          "Os painéis ao lado do menu ficam com o fundo levemente transparente, e o fundo das telas fica mais desfocado.",
        ],
      },
      {
        titulo: "Correções",
        icone: "build",
        itens: [
          "Janelas, menus e avisos agora seguem o modo claro ou escuro; antes, no escuro, alguns saíam num cinza fora das cores do app.",
          "Sair da conta e Excluir cenário agora confirmam com Sim e Não, como as outras confirmações.",
          "Dashboard: com o filtro de Tipo em Entrada ou Saída, o gráfico Entradas e saídas não fica mais vazio.",
          "Dashboard: o Saldo da conta no gráfico Entradas e saídas carrega bem mais rápido em períodos longos.",
          "Dashboard: o Saldo da conta de uma data agora é o mesmo em qualquer período filtrado; antes, com categorias ignoradas, o fim de um ano e o começo do seguinte podiam mostrar valores bem diferentes.",
        ],
      },
    ],
  },
  {
    versao: "1.0.5-alpha",
    data: "27/11/2026",
    grupos: [
      {
        titulo: "Novidades",
        icone: "auto_awesome",
        itens: [
          "Calculadora: o item Calculadora do menu abre uma calculadora em qualquer tela, ao lado do menu, sem sair do que você está fazendo. Nos filtros e no cadastro, edição e transferência de transações, o ícone de calculadora no topo também abre. Para mudar de lugar, arraste pelo título. Faz somas, subtrações, multiplicações e divisões, e aceita o teclado (Enter dá o resultado, Esc fecha).",
        ],
      },
    ],
  },
  {
    versao: "1.0.4-alpha",
    data: "26/11/2026",
    grupos: [
      {
        titulo: "Novidades",
        icone: "auto_awesome",
        itens: [
          "Copiar uma transação: clique nela e escolha Copiar. Você escolhe a data e uma nova transação igual é criada, pendente. Também dá para repetir a cópia nos meses seguintes, como no cadastro. Disponível para quem pode editar a conta.",
          "Dashboard: no gráfico Entradas e saídas, o botão de saldo mostra em azul o saldo da conta em cada data. Entradas agora em verde e saídas em vermelho.",
          "Dashboard: o gráfico Entradas e saídas mostra quanto sobrou (ou faltou) no período, e, no botão de sobra, quanto sobrou, em amarelo: por dia, somando os dias anteriores; por mês, só o daquele mês.",
          "Dashboard: no gráfico Entradas e saídas, o botão Só dias com movimentação esconde os dias (ou meses) sem nenhuma entrada ou saída.",
          "Dashboard: os botões de saldo, sobra e Só dias com movimentação ficam como você deixou.",
          "Dashboard: as categorias ignoradas viram atalhos no topo, desabilitadas (apagadas e riscadas). Clique para voltar a considerar ou ignorar de novo; o X tira o atalho.",
          "Dashboard: o filtro de categorias fica lembrado para cada conta.",
          "Ao sair e entrar de novo, suas preferências (tema, ordem das contas, colunas, filtros do Dashboard e outras) voltam como você deixou, neste navegador.",
          "Dashboard: as pizzas de categoria ficam lado a lado; em linhas, ocupam a largura toda.",
          "Dashboard: botão Recarregar no topo, para atualizar os gráficos sem recarregar a página.",
          "Dashboard: dois cliques num dia (ou mês) do gráfico Entradas e saídas abrem numa nova aba as transações daquele período.",
          "Dashboard: nos gráficos de categoria em linhas, ao passar o mouse numa data, aparecem só as categorias que têm valor naquele dia.",
          "Alterar categorias em massa: em Selecionar várias, marque as transações e escolha Alterar categorias. Dá para adicionar às atuais, remover ou substituir.",
          "Alterar valor em massa: em Selecionar várias, marque as transações e escolha Alterar valor. Todas ficam com o novo valor.",
          "Ações em massa: antes de começar, todas perguntam se você tem certeza.",
          "Alterar data em massa: a data já vem no primeiro dia do filtro às 08:00, e o botão Agora coloca a data e hora atuais.",
          "Alterar data em massa: com Só o dia, cada transação vai para o dia escolhido no mês dela, mantendo mês, ano e hora.",
          "Repetir nos meses seguintes: ao mudar a data da transação, o Repetir até anda junto, com a mesma quantidade de meses.",
          "Filtros: novos atalhos de período Hoje (da meia-noite às 23:59 do dia) e Últimos 7 dias (hoje e os 6 dias antes), na tela da conta e no Dashboard.",
          "Nas listas de categorias com caixas de marcar (filtros, nova transação, transferência, importação), as já marcadas aparecem primeiro ao abrir.",
        ],
      },
      {
        titulo: "Correções",
        icone: "build",
        itens: [
          "Campos de data e hora: agora é só digitar os números (ex.: 261120261430 vira 26/11/2026 14:30), e dá para selecionar só o ano, o dia ou a hora e digitar por cima; antes o campo às vezes não aceitava a digitação. O calendário continua no ícone ao lado.",
          "Quem só visualiza a conta não abre mais as opções ao clicar numa transação: antes apareciam botões que não podia usar.",
          "Valores zerados não aparecem mais como -R$ 0,00.",
          "No celular, os botões dos gráficos do Dashboard não passam mais da borda do card.",
        ],
      },
    ],
  },
  {
    versao: "1.0.3-alpha",
    data: "23/11/2026",
    grupos: [
      {
        titulo: "Novidades",
        icone: "auto_awesome",
        itens: [
          "Exportar (experimental): baixe as transações da tela em CSV, que abre direto no Excel, ou em PDF, um relatório com a logo da PldProjects e o nome da conta. Sai o que está na tela, já com os filtros aplicados, e com todas as colunas da tabela.",
          "Importar CSV de qualquer banco (experimental): agora também o extrato da conta, além da fatura do cartão. Você escolhe qual coluna do arquivo é o título, o valor, a data e a descrição, e a escolha fica salva para a próxima vez.",
          "Ignorar categorias também nos filtros das transações: as transações dessas categorias saem da lista na hora.",
          "Para ligar as funções experimentais: Opções de usuário › Experimental › Funções experimentais.",
        ],
      },
      {
        titulo: "Correções",
        icone: "build",
        itens: [
          "Os detalhes do período (Geral, Resto, Entradas e Saídas) e o total de gastos agora acompanham a busca por texto e as categorias ignoradas, como a lista e o saldo do período.",
          'O "Real e projetado da conta" agora desconta as transações das categorias ignoradas.',
        ],
      },
    ],
  },
  {
    versao: "1.0.2-alpha",
    data: "22/11/2026",
    grupos: [
      {
        titulo: "Novidades",
        icone: "auto_awesome",
        itens: [
          "Funções experimentais: ligue em Opções de usuário › Experimental para testar o que ainda está em desenvolvimento.",
          "Importar CSV da fatura do cartão do Nubank: é uma função experimental, então primeiro ligue Opções de usuário › Experimental › Funções experimentais; depois o botão Importar CSV aparece na tela da conta. Cada compra vira uma despesa na data da fatura e cada estorno vira uma receita. Aceita vários arquivos de uma vez, e o dia da virada e as categorias ficam salvos por conta.",
          "Alterar data em massa: selecione várias transações e mude a data de todas de uma vez.",
          "Setas na barra de filtros para ir ao mês anterior ou ao próximo sem abrir o painel.",
          "Reorganize os cards pelo celular: segure o ícone de 6 pontos e arraste. Vale para os cards de conta e para os gráficos do dashboard.",
          "O botão Novidades ganha um ponto quando sai uma versão nova, e o ponto some depois que você abre as novidades.",
        ],
      },
      {
        titulo: "Correções",
        icone: "build",
        itens: [
          "Depois de cadastrar uma transação, os saldos e o resumo do período se atualizam na hora.",
          'No celular, segurar um card de conta para arrastar não abre mais o menu "Abrir em nova guia".',
          "No celular, um card não fica mais apagado depois de uma tentativa de arrastar.",
        ],
      },
    ],
  },
  {
    versao: "1.0.1-alpha",
    data: "19/11/2026",
    grupos: [
      {
        titulo: "Novidades",
        icone: "auto_awesome",
        itens: [
          "Dashboard da conta: entradas e saídas no período e gráficos por categoria, com os mesmos filtros das transações.",
          "Ignore categorias no dashboard sem perder o resto da movimentação.",
          "Transferência entre contas: a saída e a entrada são lançadas de uma vez.",
          "Repetir nos meses seguintes: crie o mesmo lançamento por até 48 meses.",
          "Ações em massa: selecione várias transações e conclua, estorne ou exclua de uma vez.",
          "Botão de olho para esconder os valores na inicial, na conta e no dashboard.",
          "Modo claro, nova logo e visual renovado.",
        ],
      },
      {
        titulo: "Melhorias",
        icone: "trending_up",
        itens: [
          "Filtros em painel, com atalhos de período (este mês, mês passado, últimos 30 dias…) e busca por texto.",
          "Os filtros ficam no endereço: recarregue ou compartilhe o link sem perder a visão.",
          "Tabela configurável: ordene, esconda e reordene colunas, ou veja as transações em cards.",
          "Cards de conta e gráficos arrastáveis, na ordem que você preferir.",
          "Membros, convites e opções de usuário abrem ao lado do menu, sem sair da tela.",
          "Atalhos para a última conta acessada e para as favoritas no menu.",
          "Edite o nome e a cor da conta direto no card.",
        ],
      },
      {
        titulo: "Correções",
        icone: "build",
        itens: [
          "O filtro de período não desloca mais as transações em 3 horas.",
          "Recarregar a página mantém a tela e a conta abertas.",
          "Trocar o filtro rápido não mostra mais o resultado anterior.",
          "Itens excluídos não continuam aparecendo na lista.",
          "Mensagem clara quando o servidor está fora do ar.",
          "Digitar uma data não troca mais o ano no meio da digitação.",
          "Cores dos gráficos e das categorias mais legíveis, inclusive para daltônicos.",
        ],
      },
      {
        titulo: "Segurança",
        icone: "shield",
        itens: [
          "Seu nome e e-mail não são mais enviados a serviços de terceiros.",
          "Sair da conta encerra a sessão no servidor e apaga os dados do app neste navegador.",
          "Sem sessão ativa, as telas do sistema levam ao login.",
        ],
      },
      {
        titulo: "Removido",
        icone: "remove_circle_outline",
        itens: [
          'Agendamentos foram desativados por enquanto. Para lançamentos recorrentes, use "Repetir nos meses seguintes".',
          "O chat de suporte foi removido.",
        ],
      },
    ],
  },
];
