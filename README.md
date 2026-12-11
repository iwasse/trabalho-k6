# Projeto de Testes de Performance com k6 — E-commerce Performance Lab API

Projeto modular de testes de performance utilizando **k6** direcionado à API REST local `ecommerce_performance_lab_api` (`http://localhost:3000`).

Repositório: https://github.com/tiagotaq/ecommerce_performance_lab_api

---

## Estrutura do Projeto

```text
trabalho-k6/
├── .env.example                     # Exemplo de variáveis de ambiente suportadas
├── .gitignore                       # Arquivos ignorados pelo Git
├── README.md                        # Documentação do projeto e mapeamento dos conceitos
├── reports/
│   └── k6-web-dashboard.html        # Relatório HTML exportado do k6 Web Dashboard
└── src/
    ├── main.js                      # Ponto de entrada (options, setup e cenários)
    ├── config/
    │   └── env.js                   # Leitura de __ENV, cenários (stages) e thresholds
    ├── data/
    │   ├── users.json               # Massa de dados externa (Data-Driven)
    │   └── dataLoader.js            # Carregamento da massa com SharedArray
    ├── utils/
    │   ├── dataGenerator.js         # Geração dinâmica de dados únicos e Think Time
    │   ├── httpHelpers.js           # Montagem padronizada de headers e parse JSON seguro
    │   └── metrics.js               # Métricas customizadas (Trend, Rate, Counter, Gauge)
    ├── services/
    │   ├── authService.js           # Chamadas HTTP e checks de autenticação (/auth/*)
    │   ├── catalogService.js        # Chamadas HTTP e checks de catálogo (/status, /categories, /products, /search/products)
    │   └── orderService.js          # Chamadas HTTP e checks de carrinho e pedidos (/cart/*, /orders/*)
    └── scenarios/
        ├── closedModelFlow.js       # Fluxo do cenário de modelo fechado (cadastro -> login -> carrinho -> pedido)
        └── openModelFlow.js         # Fluxo do cenário de modelo aberto (login -> perfil -> busca -> estoque)
```

---

## Pré-requisitos e Execução

1. **Requisitos**:
   - [Node.js 18+](https://nodejs.org/) (para executar a API alvo)
   - [k6](https://k6.io/docs/get-started/installation/) instalado no sistema (`k6 version`)

2. **Iniciar a API alvo** (em outro terminal):
   
   Ver: https://github.com/tiagotaq/ecommerce_performance_lab_api/blob/main/README.md
   
   A API ficará disponível em `http://localhost:3000`.

3. **Executar os testes com valores padrão**:
   ```bash
   k6 run src/main.js
   ```

4. **Executar customizando variáveis de ambiente**:
   ```bash
   k6 run \
     -e BASE_URL=http://localhost:3000 \
     -e ADMIN_EMAIL=admin@ecommerce.local \
     -e ADMIN_PASSWORD=123456 \
     -e CLOSED_TARGET_VUS=3 \
     -e OPEN_PEAK_RPS=6 \
     -e THINK_TIME_MIN=1.0 \
     -e THINK_TIME_MAX=1.8 \
     src/main.js
   ```

5. **Executar gerando o relatório HTML do Web Dashboard**:
   ```bash
   K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/k6-web-dashboard.html k6 run src/main.js
   ```
   O arquivo gerado fica salvo em `reports/k6-web-dashboard.html` e pode ser aberto diretamente no navegador.

---

## Onde Cada Conceito Foi Aplicado no Código

| # | Conceito | Arquivo(s) | Explicação de Aplicação |
|---|----------|------------|-------------------------|
| 1 | **Ramp-up e Ramp-down (`stages`)** | `src/config/env.js` | Na função `buildOptions()`, ambos os cenários utilizam `stages` para subir gradualmente a carga (ramp-up), sustentar um platô e reduzir gradualmente (ramp-down): `closed_model_checkout.stages` sobe de `0` para `CLOSED_TARGET_VUS` VUs em `5s`, mantém por `15s` e reduz para `0` em `5s`; `open_model_catalog.stages` sobe a taxa de chegada para `OPEN_PEAK_RPS` req/s em `5s`, sustenta por `10s` e reduz para `1` req/s em `5s`. |
| 2 | **Think Time (`sleep`)** | `src/utils/dataGenerator.js`, `src/scenarios/closedModelFlow.js`, `src/scenarios/openModelFlow.js` | A função `randomThinkTime(min, max)` em `src/utils/dataGenerator.js` gera pausas aleatórias entre os limites configurados e é passada para `sleep(...)` entre as ações de cadastro, login, adição ao carrinho e criação de pedido em `runClosedModelFlow`, bem como entre autenticação e busca em `runOpenModelFlow`, simulando o tempo de leitura e interação de um usuário real. |
| 3 | **Checks** | `src/services/authService.js`, `src/services/catalogService.js`, `src/services/orderService.js` | Todas as requisições HTTP passam por validações com `check(response, { ... })`, verificando status codes esperados (`200`, `201`) e campos obrigatórios no JSON de retorno (`user.id`, `token`, `items`, `stock`, `order.id` e `status === 'PENDING'`). |
| 4 | **Thresholds** | `src/config/env.js` | Em `buildOptions().thresholds`, são definidos critérios de aprovação/reprovação globais e por métrica customizada: `http_req_failed` (`rate<0.01`), `http_req_duration` (`p(95)<500`, `p(99)<1000`), `checks` (`rate>0.99`), `auth_register_duration` (`p(95)<500`), `auth_login_duration` (`p(95)<400`), `product_search_duration` (`p(95)<400`), `order_creation_duration` (`p(95)<500`), `auth_success_rate` (`rate>0.99`) e `checkout_success_rate` (`rate>0.98`). |
| 5 | **Geração dinâmica de dados únicos** | `src/utils/dataGenerator.js`, `src/scenarios/closedModelFlow.js` | A API exige e-mail único em `POST /auth/register` (retornando `409 E-mail já cadastrado` em duplicidades). A função `generateUniqueUser()` combina `exec.vu.idInTest`, `exec.vu.iterationInScenario`, `Date.now()` e um sufixo aleatório para gerar `name`, `email` e `password` únicos por execução, consumidos por `registerUser()` em `runClosedModelFlow`. |
| 6 | **Reaproveitamento de dados de outra request** | `src/scenarios/closedModelFlow.js`, `src/scenarios/openModelFlow.js`, `src/main.js` | Em `runClosedModelFlow`, o `token` JWT retornado por `POST /auth/login` (`loginUser`) é extraído e reutilizado no header `Authorization: Bearer <token>` de `GET /auth/me`, `POST /cart/items`, `POST /orders` e `GET /orders/:id`; além disso, o `order.id` retornado por `POST /orders` é reutilizado na consulta `GET /orders/${orderResult.order.id}`. Em `runOpenModelFlow`, o token de login (ou `setupData.adminToken`) é reaproveitado em `GET /auth/me`. |
| 7 | **Variáveis de ambiente** | `src/config/env.js`, `.env.example`, `src/main.js`, `src/scenarios/*.js` | O objeto `ENV` em `src/config/env.js` lê `__ENV.BASE_URL`, `__ENV.ADMIN_EMAIL`, `__ENV.ADMIN_PASSWORD`, `__ENV.THINK_TIME_MIN`, `__ENV.THINK_TIME_MAX`, `__ENV.CLOSED_TARGET_VUS` e `__ENV.OPEN_PEAK_RPS` com valores padrão de fallback, permitindo alterar URL alvo, credenciais e intensidade da carga sem editar o código. |
| 8 | **Leitura de massa externa via `SharedArray` (Data-Driven)** | `src/data/users.json`, `src/data/dataLoader.js`, `src/scenarios/closedModelFlow.js`, `src/scenarios/openModelFlow.js` | Em `src/data/dataLoader.js`, `new SharedArray('ecommerce-test-users', ...)` lê `src/data/users.json` uma única vez em memória no contexto de inicialização e compartilha os registros entre todas as VUs. A função `getTestDataRow(index)` fornece credenciais de clientes pré-cadastrados, termos de busca, categorias, `productId` e `quantity` para os cenários. |
| 9 | **Uso da função `setup`** | `src/main.js` | A função `export function setup()` executa antes dos cenários de carga para: (1) verificar a saúde da API em `GET /status`, (2) autenticar o usuário administrador via `POST /auth/login`, e (3) carregar categorias (`GET /categories`) e produtos iniciais (`GET /products`), retornando `{ adminToken, categories, sampleProducts }` como parâmetro `data` para `closedModelScenario` e `openModelScenario`. |
| 10 | **Criação de métricas customizadas** | `src/utils/metrics.js`, `src/services/*.js`, `src/config/env.js` | Foram criadas métricas dos quatro tipos do k6 em `src/utils/metrics.js`: **Trend** (`auth_register_duration`, `auth_login_duration`, `product_search_duration`, `order_creation_duration`), **Rate** (`auth_success_rate`, `checkout_success_rate`), **Counter** (`registered_users_count`, `orders_created_count`) e **Gauge** (`last_checked_stock`). Elas são registradas nos módulos em `src/services/` e validadas em `thresholds`. |
| 11 | **Carga com modelo fechado (baseada em VUs)** | `src/config/env.js`, `src/scenarios/closedModelFlow.js` | O cenário `closed_model_checkout` utiliza o executor `ramping-vus`, no qual o k6 controla o número simultâneo de usuários virtuais ativos (`0 -> CLOSED_TARGET_VUS -> 0`). Cada VU executa o fluxo completo de jornada de compra (`runClosedModelFlow`) e só inicia a próxima iteração após concluir a anterior e cumprir seus tempos de `sleep`. |
| 12 | **Carga com modelo aberto (baseada em throughput)** | `src/config/env.js`, `src/scenarios/openModelFlow.js` | O cenário `open_model_catalog` utiliza o executor `ramping-arrival-rate` (`startTime: '27s'`, `timeUnit: '1s'`), no qual o k6 dispara novas iterações de `runOpenModelFlow` a uma taxa de chegada fixa/escalonada em iterações por segundo (`1 -> OPEN_PEAK_RPS -> 1`), alocando VUs dinamicamente entre `preAllocatedVUs` e `maxVUs` independentemente do tempo de resposta da API. |
| 13 | **Modularização de testes** | `src/main.js`, `src/config/`, `src/data/`, `src/utils/`, `src/services/`, `src/scenarios/` | O código é dividido por responsabilidade: configuração e opções (`src/config/env.js`), carga de massa (`src/data/dataLoader.js`), utilitários e métricas (`src/utils/`), camada de serviço HTTP por domínio (`src/services/`), fluxos de negócio (`src/scenarios/`) e orquestrador principal (`src/main.js`). |
