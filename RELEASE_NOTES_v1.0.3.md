# FINANC HUB — Release Notes · v1.0.3

**Data:** 20/12/2026
**Versão anterior:** v1.0.2-beta (19/12/2026)

---

## Resumo

Chegou o **Wall**, um assistente que responde perguntas sobre as suas contas: quanto você gastou, quanto sobrou, o que vence e se há lançamentos repetidos. Ele é uma **função experimental**. Também dá para **buscar transações pelo valor**, e o botão **Nova transação** ficou menor.

---

## 1. Novidades

### Assistente Wall
- **Função experimental:** para usar, ligue em Opções de usuário › Experimental › Funções experimentais.
- O botão do Wall (ícone de robô) fica ao lado do olho, no topo da tela inicial e da tela de transações. Na tela de transações ele abre direto o chat daquela conta; na tela inicial, pergunta qual conta você quer verificar. O item **Assistente Wall** do menu lateral, abaixo da conta, também abre o chat.
- Dá para abrir chats de até duas contas ao mesmo tempo, lado a lado, no canto inferior direito. Abrir um terceiro fecha o mais antigo (a lista de contas avisa qual).
- No celular, o chat abre em tela cheia. Os minimizados ficam numa barra no rodapé da tela; toque nela para voltar.
- O botão de minimizar (−) deixa só o topo do chat e guarda a conversa; clique no topo para reabrir. O X fecha e apaga a conversa.
- Ao abrir um formulário ou painel que entra pela direita (nova transação, filtros, categorias…), os chats minimizam sozinhos.
- As perguntas ficam separadas por assunto, embaixo do chat. O botão **Perguntas** mostra ou esconde a lista:
  - **Gastos:** quanto gastei em cada categoria no mês passado (com gráfico), a média dos últimos 3 meses e do último ano, se estou gastando mais que o normal este mês, qual categoria mais cresceu, os 5 maiores gastos do mês, quais gastos se repetem todo mês e quanto gastei em uma categoria este ano.
  - **Entradas e sobra:** quanto entra por mês em média, quanto sobrou em cada mês do último ano (com gráfico), quanto posso gastar por dia até o fim do mês e quanto eu teria em 1 ano guardando o que sobra, com ou sem rendimento.
  - **Pendentes:** as pendentes deste mês com o saldo previsto, o que vence nos próximos 7 dias e no próximo mês (com o saldo depois de cada uma) e se há alguma atrasada.
  - **Conferência:** lançamentos que parecem repetidos nos últimos 3 meses. Em cada um, **ver** abre as transações daqueles dois dias já buscando pelo valor.
  - **Contas:** comparar o mês desta conta com outra e um resumo de todas as suas contas. Todas entram na soma, inclusive as que não somam no saldo da tela inicial.
- Algumas perguntas pedem um complemento (a categoria, a outra conta, o rendimento): é só clicar numa das opções que o Wall mostra.
- Muitas respostas têm o botão **Ver na tela**, que abre as transações da conta já filtradas pelo que a resposta mostrou.

---

## 2. Mudanças

- Tela de transações: a busca por texto também encontra pelo valor (por exemplo, "30,00").
- Tela de transações: o botão **Nova transação**, no topo, ficou menor.

---

## 3. Bugs e limitações conhecidos

| Item | Impacto | Situação |
|---|---|---|
| Perguntas do Wall | Só as perguntas da lista; ainda não dá para escrever uma pergunta própria | Decisão desta versão |
| Saldo usado pelo Wall | É o saldo do momento em que o chat foi aberto. Depois de lançar ou concluir transações, feche e abra o chat de novo | Em observação |
| Saldo previsto do Wall | Supõe que todas as pendentes sejam concluídas na data | Decisão desta versão |
| Lançamentos repetidos | Duas compras diferentes com o mesmo título e valor em até 3 dias também aparecem como possíveis repetidos | Decisão desta versão |
| Conversas do Wall | Somem ao recarregar a página ou sair do sistema | Decisão desta versão |
| No celular, com chats minimizados | A barra no rodapé cobre o fim da página até o chat ser fechado | Em observação |
| Demais itens da v1.0.2-beta | — | Ver `RELEASE_NOTES_v1.0.2-beta.md` |
