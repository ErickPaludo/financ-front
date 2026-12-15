# FINANC HUB — Release Notes · v1.0.0-beta

**Data:** 15/12/2026
**Versão anterior:** v1.0.6-alpha (29/11/2026)

---

## Resumo

Esta é a primeira versão **beta** do app, que passa a se chamar **Financ Hub**. Quem entra no site sem estar logado agora vê uma **página de apresentação**. Na tela da conta, o resumo ficou numa **faixa só**, mais baixa, deixando mais espaço para as transações, e cada transação ganhou um **menu de ações**. No Dashboard, o gráfico **Entradas e saídas** vem primeiro e todos os gráficos podem ser vistos em **tela cheia**. E dá para **criar uma categoria** sem sair do cadastro da transação.

---

## 1. Novidades

### Página de apresentação e novo nome
- Quem acessa o site sem estar logado vê uma página que apresenta o app: os recursos, imagens das telas no computador e no celular, e os botões **Entrar** e **Criar conta**.
- A página tem modo claro e escuro, e as imagens das telas abrem ampliadas ao clicar.
- O app passa a se chamar **Financ Hub**, no menu e no título da aba do navegador.
- As telas de **entrar** e **criar conta** ganharam um visual novo: fundo desfocado e botões na cor principal do app.

### Tela da conta: resumo numa faixa só
- O resumo do topo agora é **um card só**, dividido em três partes, e ocupa menos altura:
  - **Saldo atual**, com o **Projetado** logo abaixo (em azul) e uma seta com quanto ele muda em relação ao saldo atual.
  - **Resultado do período**: quanto entrou menos quanto saiu, em verde ou vermelho, com o valor que **entrou** (verde) e o que **saiu** (vermelho) embaixo.
  - **Pendentes**: quanto ainda há **a receber** menos **a pagar**, em verde ou vermelho, com os dois valores embaixo.
- Uma faixa na **cor da conta** marca a lateral do card.
- **No celular**, o resumo tem um formato próprio: o saldo em destaque no topo e, embaixo, uma linha para o Resultado do período e outra para os Pendentes, com o valor de cada uma à direita.

### Tela da conta: Ver detalhes
- Com **Ver detalhes** ligado, aparecem três linhas, uma abaixo da outra: **Resto período**, **Entradas realizadas** e **Saídas realizadas**.
- Em cada linha, o valor principal fica à direita. Embaixo do nome, os valores **pendentes** aparecem em verde (entradas) ou vermelho (saídas), e os valores **projetados**, em azul.
- No celular, essas linhas aparecem dentro do próprio resumo.

### Tela da conta: menu de ações em cada transação
- Cada transação da tabela tem um botão de **três pontos** à esquerda, com as opções **Concluir** (ou **Extornar**, se já estiver concluída), **Alterar**, **Copiar** e **Deletar**.
- **Concluir**, **Extornar**, **Copiar** e **Alterar** abrem na gaveta lateral, como o cadastro de transação.
- **Deletar** pede confirmação antes de apagar.
- Quem só pode visualizar a conta não vê o botão.

### Criar categoria no cadastro da transação
- No cadastro (e na edição) de uma transação, abaixo de **Categorias**, o botão **Nova categoria** cria uma categoria ali mesmo, com nome e cor.
- O que você já tinha preenchido na transação continua lá, e a categoria nova já fica marcada.

### Filtros: Mês até hoje
- Novo atalho de período **Mês até hoje**: do dia 1 do mês até o fim de hoje. Fica ao lado de **Este mês**, nos filtros da tela da conta e do Dashboard.
- Num cenário do Dashboard, ele acompanha a data: o cenário salvo hoje, aberto amanhã, já inclui o dia de amanhã.

### Tela inicial
- O resumo do topo (Patrimônio total, Projetado, Receitas e Despesas pendentes) ganhou o mesmo visual da faixa da tela da conta.

### Dashboard
- O gráfico **Entradas e saídas** agora vem **primeiro**, acima dos gráficos por categoria.
- Todos os gráficos têm o botão **Maximizar**, o mesmo da tabela de transações. Ele abre o gráfico ocupando toda a área ao lado do menu, que continua visível.
- Na tela cheia, os **filtros** e os **cenários** ficam no topo, e dá para mudar o período, as categorias e o resto sem sair dela. Para voltar, use o botão **Restaurar** ou a tecla **Esc**.
- No celular, os botões do gráfico Entradas e saídas (tipo de curva, linhas ou barras, por dia ou por mês, só dias com movimentação e maximizar) ficam todos numa mesma linha.

---

## 2. Mudanças

- No Dashboard, **Limpar tudo** nos filtros agora também tira da barra os atalhos de categorias ignoradas, inclusive os que vieram de um cenário.
- **Clicar numa transação da tabela não abre mais nada.** As ações ficam no botão de três pontos.
- No Dashboard, os gráficos **Saídas por categoria** e **Entradas por categoria** são só em **pizza**. O modo **Linhas no período** foi removido.
- O topo da tela da conta não mostra mais o **Saldo projetado** da conta como um card separado. O **Projetado** que aparece abaixo do saldo atual considera o período filtrado (veja a tabela de limitações).
- Os valores dos detalhes do resumo aparecem sempre em reais (R$).

---

## 3. Bugs e limitações conhecidos

| Item | Impacto | Situação |
|---|---|---|
| O **Projetado** abaixo do saldo atual considera o período filtrado | Ele pode ser diferente de saldo atual + pendentes, que somam todas as pendentes da conta, inclusive as depois do fim do período | Em observação |
| **Entradas e saídas** primeiro no Dashboard só vale para quem nunca mudou a ordem dos gráficos | Quem já arrastou os gráficos mantém a ordem que escolheu; arraste o card para o topo se quiser | Decisão desta versão |
| Com um menu do gráfico aberto na tela cheia, a tecla **Esc** pode fechar o menu e também sair da tela cheia | Basta clicar em Maximizar de novo | Em observação |
| Demais itens da v1.0.6-alpha | — | Ver `RELEASE_NOTES_v1.0.6-alpha.md` |
