# FINANC HUB — Release Notes · v1.0.2-beta

**Data:** 19/12/2026
**Versão anterior:** v1.0.1-beta (17/12/2026)

---

## Resumo

Versão de atalhos e organização: os **cards de conta** da tela inicial abrem direto o **Dashboard**, o Dashboard e a tela da conta permitem **trocar de conta** sem sair da tela, o menu lateral mostra quantos **convites** estão esperando sua resposta, e a tela da conta ficou mais enxuta: a **transferência** entrou em **Nova transação**, **Categorias** foi para o menu lateral e **Importar** e **Exportar** viraram um botão só.

---

## 1. Novidades

### Tela inicial: atalho para o Dashboard nos cards de conta
- Cada card de conta ganhou, ao lado dos três pontos, um botão com o ícone do **Dashboard**, que abre direto os gráficos daquela conta.
- Ctrl+clique ou o clique com a rodinha do mouse abrem numa nova guia.

### Dashboard e tela da conta: trocar de conta
- No título do Dashboard e da tela de transações, o nome da conta agora é clicável: abre a lista de todas as suas contas, e escolher uma mostra a mesma tela daquela conta.
- Ao trocar, o período volta ao mês atual e os filtros de categorias começam do zero, porque cada conta tem as suas. No Dashboard, entram as categorias que você deixou salvas naquela conta.

### Menu lateral: convites pendentes
- O ícone de **Convites** mostra um número vermelho com quantos convites recebidos ainda esperam sua resposta. Depois de aceitar ou recusar, o número diminui.

### Nova transação: aba de transferência
- A gaveta de **Nova transação** tem duas abas: **Lançamento** (receita ou despesa, como antes) e **Transferência**.
- Na aba **Transferência**, escolha a outra conta (uma em que você é dono ou administrador) e, com o botão de setas, se o dinheiro sai ou entra na conta aberta. Título, descrição, valor, data, repetir e concluída são os mesmos campos do lançamento.
- As categorias do formulário valem para a conta aberta; a outra conta tem as suas, logo abaixo dela.
- Como antes, a transferência cria uma despesa numa conta e uma receita na outra.

---

## 2. Mudanças

- Tela da conta: o botão **Transferir** saiu. Para transferir entre contas, use a aba **Transferência** de **Nova transação**.
- Transferência repetida nos meses seguintes: agora a do primeiro mês pode sair concluída, como nas transações repetidas.
- Tela da conta: o botão **Categorias** saiu do cabeçalho e virou o item **Categorias** no menu lateral, abaixo da conta (junto de Dashboard e Membros da conta), só para o dono da conta. Ele abre a mesma gaveta, também no Dashboard. Depois de editar, os nomes e cores novos já aparecem na tela.
- Tela da conta: **Nova transação**, **Dashboard** e o olho de esconder os valores ficam no canto superior direito, na altura do título. No celular, o título e o acesso ficam em cima e os botões numa linha abaixo.
- **Importar CSV** e **Exportar** (funções experimentais; para ligar: Opções de usuário › Experimental › Funções experimentais) viraram um só botão, **Importar e exportar** (ícone de documento), no mesmo canto. O menu dele tem Importar CSV, Exportar CSV (Excel) e Exportar PDF.

---

## 3. Bugs e limitações conhecidos

| Item | Impacto | Situação |
|---|---|---|
| Botão do Dashboard nos cards de conta | O botão direito não oferece "Abrir em nova guia" (Ctrl+clique e a rodinha funcionam) | Decisão desta versão |
| Convite recebido com a tela parada | O número no ícone de Convites só atualiza ao mudar de tela | Em observação |
| No celular, com o menu fechado | O número de convites só aparece ao abrir o menu | Em observação |
| Categorias no menu lateral | Só o dono da conta vê o item; administradores continuam sem acesso às categorias, como antes | Decisão desta versão |
| Demais itens da v1.0.1-beta | — | Ver `RELEASE_NOTES_v1.0.1-beta.md` |
