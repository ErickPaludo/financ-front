# FINANC HUB — Release Notes · v1.0.4

**Data:** 21/12/2026
**Versão anterior:** v1.0.3 (20/12/2026)

---

## Resumo

O assistente **Wall** ficou mais completo: mais de 20 perguntas novas (como **O que gastei hoje?**, **Vou fechar o mês no positivo?**, **O que vence hoje?**, **Como foi o mês?**, **Quanto entrou no mês?** e **Quanto eu já guardei?**), respostas com **gráficos de barras** e valores coloridos, atalhos para as perguntas mais usadas e a opção de **digitar** o nome de uma categoria. O chat agora também abre no **Dashboard** e pode ser **maximizado**. No menu lateral recolhido, o nome de cada opção aparece abaixo do ícone.

O Wall continua sendo uma **função experimental**: para usar, ligue em Opções de usuário › Experimental › Funções experimentais.

---

## 1. Novidades

### Assistente Wall (experimental)
- **No Dashboard:** o botão do Wall, ao lado do olho, agora também aparece no topo do Dashboard e abre o chat daquela conta.
- **Novo ícone:** o botão do Wall agora é um cofrinho.
- **Maximizar:** no computador, o botão de maximizar, no topo do chat, deixa o chat do tamanho da janela. Clique de novo para voltar ao tamanho normal.
- **Até dois chats:** com dois chats abertos, tentar abrir um terceiro não fecha mais o mais antigo. Aparece o aviso "O Wall está cansado! Ele ainda precisa encerrar duas conversas", e é só fechar um dos chats para abrir outro.
- **Nova conversa:** o botão de recomeçar, no topo do chat, apaga a conversa e começa outra.
- **Atalhos:** acima do botão **Perguntas** ficam atalhos para as perguntas mais usadas (Como foi o mês?, Gastando mais que o normal?, Quanto posso gastar por dia?, Vence em 7 dias e Top 5 do mês). Para ver todos, arraste a faixa para o lado, com o dedo ou com o mouse.
- **Perguntas por assunto:** o botão **Perguntas** abre um painel com abas, uma para cada assunto (Gastos, Entradas e sobra, Pendentes, Conferência e Contas). Em cada aba, as perguntas vêm em ordem de tempo: primeiro as do dia, depois as da semana, do mês e as de períodos maiores. Para fechar, use a seta ou clique fora do painel.
- **Novas perguntas:**
  - **Como foi o mês?** Mostra o que entrou, o que saiu, quanto sobrou e o saldo. Botões levam ao mês passado, a este mês ou ao próximo. No próximo mês, conta só o que está pendente e mostra o saldo previsto no fim dele.
  - **Quanto entrou no mês?** Mostra o total e um gráfico por categoria. Também dá para ver o mês passado, este mês ou o próximo.
  - **Gastos:** O que gastei hoje?, ontem? e na semana? (total e lista dos gastos, do maior para o menor, pendentes incluídos; a semana são os últimos 7 dias), Estou gastando mais que no mês passado? (até o mesmo dia), Quanto gastei com coisas pequenas este mês? (abaixo de R$ 50), Em qual mês do último ano eu mais gastei?, Em que dia da semana eu mais gasto? e Quanto gastei com um nome? (digite, por exemplo, "ifood").
  - **Entradas e sobra:** Vou fechar o mês no positivo?, Quanto da minha renda vai para cada categoria? (mês passado), Quanto eu guardo por mês, em média? e Quanto tempo meu saldo dura sem entradas?
  - **Pendentes:** O que vence hoje?, Qual a maior conta a pagar do mês? e Quanto tenho a receber?
  - **Conferência:** Tem algum gasto fora do comum este mês? (pelo menos 1,5 vez o que aquele gasto costuma custar nos 6 meses anteriores), Tenho lançamentos sem categoria? e Tenho pendentes esquecidas? (há mais de 30 dias).
  - **Contas:** Qual conta mais gastou no mês? e Como o saldo evoluiu nos últimos 6 meses?
  - **Quanto eu já guardei?** Escolha se você registra o que guarda pela **categoria** ou pelo **nome** do lançamento. Pelo nome, digite o nome ou parte dele (por exemplo, "poupança"). O Wall soma as saídas já concluídas e mostra desde quando você guarda.
- **Digitar a categoria:** quando o Wall pergunta qual categoria, além de clicar numa delas, você pode digitar o nome. Enquanto você digita, ficam só as categorias parecidas. Se nenhuma combinar, o Wall avisa.
- **Gráficos de barras:** as respostas com valores por categoria (por exemplo, "Quanto gastei em cada categoria no último mês?") mostram uma barra deitada para cada categoria, na cor dela, com o valor na ponta. Passe o mouse na barra para ver a porcentagem.
- **Valores coloridos:** nas respostas que mostram mais de um tipo de valor, as entradas aparecem em verde, as saídas em vermelho e a sobra em amarelo.
- **Ver transações:** o link que abre as transações filtradas agora se chama **Ver transações** e aparece em negrito e sublinhado. No celular, tocar nele minimiza o chat, para a tela de transações ficar visível.
- **Mais fácil de ler:** as perguntas, as opções e os botões do chat aparecem em branco no modo escuro e em preto no modo claro. Antes eram azuis, o que dificultava a leitura no modo escuro.

---

## 2. Mudanças

- **Tela de transações:** clicar numa transação da tabela abre o mesmo menu dos três pontos (Concluir, Alterar, Copiar, Deletar). Vale para quem pode editar a conta.
- **Menu lateral recolhido:** o nome de cada opção aparece abaixo do ícone, em letra pequena. Nome que não couber é cortado; passe o mouse para ver o nome inteiro. O menu recolhido ficou um pouco mais largo para caber os nomes.

---

## 3. Bugs e limitações conhecidos

| Item | Impacto | Situação |
|---|---|---|
| "Quanto eu já guardei?" | Considera só saídas concluídas. Quem registra o que guarda como entrada (por exemplo, numa conta poupança) não vai ver o valor | Decisão desta versão |
| "Quanto eu já guardei?" pelo nome | Soma todo lançamento que tiver o texto digitado no nome: "pou" também encontra outros nomes com "pou" | Decisão desta versão |
| Chat maximizado | Cobre a tela inteira, inclusive o menu lateral | Em observação |
| Gráfico de barras do Wall | Nomes de categoria muito longos aparecem cortados | Em observação |
| Menu lateral recolhido | Com muitas contas favoritas, o menu pode precisar rolar | Em observação |
| Demais itens da v1.0.3 | — | Ver `RELEASE_NOTES_v1.0.3.md` |
