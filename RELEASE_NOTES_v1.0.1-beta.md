# FINANC HUB — Release Notes · v1.0.1-beta

**Data:** 17/12/2026
**Versão anterior:** v1.0.0-beta (15/12/2026)

---

## Resumo

Versão de ajustes: a tela de **criar conta** volta a funcionar em telas baixas, o **menu lateral** recolhe e expande sem travar, a tela da conta ganhou um atalho para o **Dashboard**, e os gráficos em **tela cheia** ficaram maiores, principalmente no celular.

---

## 1. Novidades

### Tela da conta: atalho para o Dashboard
- Ao lado do botão de esconder os valores (o olho), um botão com o ícone do **Dashboard** abre os gráficos da mesma conta, com os mesmos filtros de período, categorias, status e tipo.
- Dá para abrir numa nova guia com o botão direito ou com Ctrl+clique.

---

## 2. Mudanças

- Dashboard, gráficos em **tela cheia**: em telas baixas, o gráfico mantém um bom tamanho e a tela rola, em vez de ficar espremido abaixo dos filtros.
- Dashboard, **pizzas por categoria** em tela cheia: a lista de categorias rola em vez de crescer. No computador, ela fica à direita da pizza; no celular, fica embaixo, ocupando pouco espaço.
- **No celular**, os gráficos em tela cheia ocupam a maior parte da altura da tela.

---

## 3. Correções

- Tela de **criar conta** (e de entrar): em janelas baixas, o fim do formulário ficava cortado, sem como chegar ao botão. Agora a página rola.
- **Menu lateral**: recolher e expandir o menu ficava travado, principalmente na tela da conta e no Dashboard. Agora a animação é suave.

---

## 4. Bugs e limitações conhecidos

| Item | Impacto | Situação |
|---|---|---|
| A busca por texto e as categorias ignoradas da tela da conta não vão junto pelo atalho do Dashboard | Ao abrir o Dashboard, elas precisam ser escolhidas de novo | Decisão desta versão |
| Gráfico em tela cheia no celular | Os filtros ficam no topo e pode ser preciso rolar para cima para alcançá-los | Em observação |
| Demais itens da v1.0.0-beta | — | Ver `RELEASE_NOTES_v1.0.0-beta.md` |
