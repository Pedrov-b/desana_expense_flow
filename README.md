[![Playwright Tests](https://github.com/Pedrov-b/desana_expense_flow/actions/workflows/playwright.yml/badge.svg?branch=main)](https://github.com/Pedrov-b/desana_expense_flow/actions/workflows/playwright.yml)

# Entrega Única — Testes Funcionais Automatizados

Este repositório contém o ExpenseFlow, um sistema de controle financeiro com versão web e API REST. Esta documentação reúne as instruções e os artefatos dos testes funcionais automatizados da entrega.

## Sistema sob teste

A aplicação web, a API e a documentação interativa são servidas pelo mesmo processo.

- Aplicação: <http://127.0.0.1:8080/>
- Documentação da API (Swagger): <http://127.0.0.1:8080/docs>
- Contrato da API (OpenAPI): <http://127.0.0.1:8080/openapi.yaml>

### Pré-requisitos do sistema

- JDK 17 ou 21 instalado e disponível no `PATH` ou configurado em `JAVA_HOME`.
- Acesso à internet na primeira execução, para baixar o Gradle e as dependências.

### Iniciar a aplicação

Na raiz do repositório, execute o comando correspondente ao seu sistema. Mantenha o processo ativo durante os testes, a menos que a suíte inicie o servidor automaticamente.

**Windows (PowerShell)**

```powershell
.\gradlew.bat -PwebOnly :backend:run
```

**Linux/macOS**

```bash
./gradlew -PwebOnly :backend:run
```

A URL base padrão é `http://127.0.0.1:8080`.

## Testes automatizados

Os testes de interface estão implementados. A seção de API e a tabela de resultados ainda aguardam o registro da respectiva execução.

### Interface (UI)

- Ferramenta: **Playwright Test 1.65.2** (`@playwright/test`).
- Pré-requisitos adicionais: **Node.js e npm**.
- Instalação das dependências, na raiz do repositório: `npm ci`.
- Instalação dos navegadores: `npx playwright install` (Windows PowerShell: `npx.cmd playwright install`).
- Execução de toda a suíte: `npx playwright test` (Windows PowerShell: `npx.cmd playwright test`).
- Execução de um arquivo específico: `npx playwright test tests/ui/01-income.spec.js` (no PowerShell, use `npx.cmd`).

O Playwright inicia o backend automaticamente com o Gradle quando a porta 8080 está livre. Se o backend já estiver em execução, ele é reutilizado. Os testes rodam em Chromium, Firefox e WebKit com `workers: 1`, pois os três projetos compartilham o mesmo banco SQLite. A configuração está em [`playwright.config.js`](playwright.config.js).

| Teste | Arquivo | Fluxo |
| :--- | :--- | :--- |
| UI-01 / CT01 | [`01-income.spec.js`](tests/ui/01-income.spec.js) | Cadastrar receita e conferir saldo. |
| UI-02 / CT02 | [`02-expense.spec.js`](tests/ui/02-expense.spec.js) | Cadastrar despesa e conferir listagem. |
| UI-03 / CT03 | [`03-delete.spec.js`](tests/ui/03-delete.spec.js) | Excluir despesa e restaurar saldo da conta. |
| UI-04 / CT04 | [`04-invalid-amount.spec.js`](tests/ui/04-invalid-amount.spec.js) | Bloquear valor vazio e zero em casos separados. |
| UI-05 / CT12a | [`05-category-filter.spec.js`](tests/ui/05-category-filter.spec.js) | Mostrar apenas categorias de receita para `INCOME`. |
| UI-06 / CT12b | [`06-missing-links.spec.js`](tests/ui/06-missing-links.spec.js) | Bloquear transação sem conta e categoria. |

O relatório HTML é gerado em `tests/reports/ui/index.html`; capturas de falhas ficam em `test-results/`. Os testes de cadastro gravam dados no banco local em `server-data/expenseflow.db`. Para uma execução com banco novo, pare o backend, remova esse arquivo e execute a suíte; as migrações recriarão as contas e categorias padrão.

### API

A suíte deve cobrir pelo menos cinco operações, verificar status e corpo das respostas e incluir ao menos um cenário de erro.

- Ferramenta e versão: **[PREENCHER — Pessoa 2]**
- Pré-requisitos adicionais: **[PREENCHER]**
- Instalação das dependências: **[PREENCHER — comando]**
- Comando de execução, a partir da raiz do repositório:

```text
[PREENCHER — comando da suíte de API]
```

- Operações e identificadores dos testes: **[PREENCHER]**
- Relatório ou evidência gerada em: `tests/reports/api/` — **[PREENCHER nome e formato]**

### Resultados da execução

Após executar cada suíte conforme estas instruções, registre a data, o comando e o resumo dos resultados. Inclua nos diretórios indicados os relatórios ou capturas que mostrem o resultado de cada teste.

| Suíte | Data        | Resultado (aprovados/falhos/ignorados) | Evidência                       |
| :---- | :---------- | :------------------------------------- | :------------------------------ |
| UI    | [PREENCHER] | [PREENCHER]                            | `tests/reports/ui/[PREENCHER]`  |
| API   | [PREENCHER] | [PREENCHER]                            | `tests/reports/api/[PREENCHER]` |

## Organização dos arquivos

| Caminho                                                          | Conteúdo                                                                     |
| :--------------------------------------------------------------- | :--------------------------------------------------------------------------- |
| `tests/ui/`                                                      | Código dos testes da interface.                                              |
| `tests/api/`                                                     | Código dos testes da API.                                                    |
| [`tests/docs/rastreabilidade.md`](tests/docs/rastreabilidade.md) | Relação entre testes automatizados, casos manuais da Entrega 1 e requisitos. |
| `tests/reports/ui/`                                              | Relatórios ou evidências dos testes de interface.                            |
| `tests/reports/api/`                                             | Relatórios ou evidências dos testes de API.                                  |

A tabela de rastreabilidade atual inclui os cenários e resultados esperados da entrega. Revise-a quando os testes forem implementados para confirmar que os identificadores e a cobertura correspondem às suítes finais.

## Itens extras

- Item extra: Pipeline de CI/CD
- Evidência exigida: GitHub Actions ou similar executando as suítes a cada push ou PR, com badge de status no README
- Localização das evidências:
  - Arquivo de configuração de pipeline sobre testes de UI: [`.github\workflows\playwright.yml`](.github\workflows\playwright.yml)
  - Badge de status correspondente: [![Playwright Tests](https://github.com/Pedrov-b/desana_expense_flow/actions/workflows/playwright.yml/badge.svg?branch=main)](https://github.com/Pedrov-b/desana_expense_flow/actions/workflows/playwright.yml)

## Entrega

- Repositório Git acessível ao professor, por link público ou convite.
- Suítes de UI e API executáveis seguindo as instruções deste arquivo, sem etapas manuais não documentadas.
- Tabela de rastreabilidade e evidências de execução incluídas no repositório.
