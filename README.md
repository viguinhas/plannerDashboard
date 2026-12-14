# Painel Interno do Microsoft Planner — SEB

Painel operacional adaptado a partir do [satnaing/shadcn-admin](https://github.com/satnaing/shadcn-admin) (licença MIT preservada em [LICENSE](./LICENSE)) para acompanhamento de demandas, agenda de vencimentos, conclusão de cards via Power Automate e histórico de SLA do Microsoft Planner da SEB.

## Funcionalidades principais

- **Demandas (`/tasks`)**:
  - Faixa de dias no topo com **Hoje** selecionado por padrão, exibindo a contagem de tarefas abertas que vencem em cada data.
  - Indicadores rápidos clicáveis para **Vencem hoje**, **Atrasadas**, **Em andamento** e **Concluídas**, com acesso permanente às atrasadas mesmo quando outro dia está selecionado.
  - Tabela com busca, filtros por progresso, prioridade e coluna do Planner, paginação, exibição de **"Sem prazo"** e tratamento seguro de datas UTC do Planner (evitando deslocamento de `T00:00:00Z` para o dia anterior em fusos negativos).
  - Ação dedicada **Concluir** por linha (separada da caixa de seleção da tabela): desabilita o botão durante a requisição, atualiza a tela somente após confirmação do Planner e exibe erro claro se falhar.
- **Histórico & SLA (`/`)**:
  - Gráfico de conclusões por dia usando `completedDateTime`.
  - Percentual concluído no prazo calculado entre as demandas concluídas que possuem prazo registrado no card.
  - Evolução e consulta de retratos diários do board gravados no SharePoint por fluxo agendado.
- **Modo Demonstração e Integração (`/settings`)**:
  - Roda imediatamente em **Modo Demonstração** (identificado na tela) quando a conexão corporativa ainda não está configurada.

---

## Como rodar localmente

Requisitos: **Node.js 20+** e `npm` (ou `pnpm`).

```bash
# 1. Instalar dependências
npm install

# 2. (Opcional) Copiar variáveis de ambiente
cp .env.example .env.local

# 3. Iniciar servidor de desenvolvimento
npm run dev
```

Abra `http://localhost:5173/tasks` (ou `http://localhost:5173/`).

---

## Como gerar e publicar o build

```bash
# Validar lint, tipos TypeScript e gerar bundle de produção em dist/
npm run lint
npm run build

# Pré-visualizar o build localmente
npm run preview
```

### Publicação (GitHub Pages ou servidor estático interno)
- O `vite.config.ts` usa `base: process.env.VITE_BASE_PATH || './'` e o roteador usa `createHashHistory()` no build de produção, evitando erro 404 ao recarregar rotas como `#/tasks` ou `#/settings`.
- Para publicar em um subcaminho específico (ex.: `/plannerDashboard/`), rode:
  ```bash
  VITE_BASE_PATH=/plannerDashboard/ npm run build
  ```
- Publique o conteúdo da pasta `dist/` na hospedagem interna (ou GitHub Pages privado/interno).

---

## Parâmetros para ligar ao ambiente corporativo (SEB)

Por segurança, **o `Plan Id`, credenciais e URLs de gatilho HTTP com segredo (`?sig=`) devem ficar no servidor / API interna** (ou no fluxo autenticado), nunca expostos no bundle público do navegador.

### 1. Autenticação (Microsoft Entra ID)
Configure um App Registration corporativo para substituir o login demonstrativo na integração real:
- `VITE_ENTRA_TENANT_ID`: Tenant ID da SEB
- `VITE_ENTRA_CLIENT_ID`: Client ID (SPA)
- `VITE_ENTRA_API_SCOPE`: Escopo da API interna intermediária (ex.: `api://<client-id>/planner.access`)
- `VITE_API_BASE_URL`: URL base da API interna autenticada

### 2. Contratos esperados nos fluxos do Power Automate

1. **Leitura (`GET /tasks` ou fluxo HTTP de leitura)**
   - Executa `List tasks` (com o `Plan Id` autorizado) e `List buckets` (para nomes das colunas).
   - Retorna tarefas **abertas e concluídas** em JSON:
     ```json
     {
       "tasks": [
         {
           "id": "task-id",
           "title": "[TESTE TÉCNICO] Check do dashboard",
           "bucketId": "bucket-id",
           "percentComplete": 0,
           "priority": 3,
           "dueDateTime": "2026-12-15T00:00:00Z",
           "completedDateTime": null,
           "assignees": ["Nome do Responsável"]
         }
       ],
       "buckets": [{ "id": "bucket-id", "name": "Nome da Coluna" }]
     }
     ```
2. **Conclusão (`POST /tasks/:taskId/complete` ou fluxo HTTP de conclusão)**
   - Recebe `{ "taskId": "..." }`, busca o card, valida que pertence ao `Plan Id` autorizado e executa `Update a task` com `Progress = Completed` (`percentComplete = 100`).
   - Se o card já estiver em `100%`, devolve o estado atual de forma idempotente:
     ```json
     {
       "taskId": "task-id",
       "status": "completed",
       "percentComplete": 100,
       "completedDateTime": "2026-12-11T19:55:00Z"
     }
     ```
   - Para testes reais de escrita, utilize **somente** um card técnico autorizado (ex.: `[TESTE TÉCNICO] Check do dashboard`).
3. **Coleta diária de histórico (`GET /history`)**
   - Fluxo agendado (Recurrence) que lê o board 1x por dia e grava o resumo diário (`date`, `total`, `open`, `inProgress`, `completed`, `overdue`, `completedOnTime`, `completedLate`) em lista ou biblioteca do SharePoint.

---

## Testes automatizados

```bash
npm test
```

## Licença

MIT — consulte [LICENSE](./LICENSE).
