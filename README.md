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

> **Estado atual:** substituir os campos `[PREENCHER]` após a integração das suítes. Enquanto houver campos pendentes, os comandos de teste desta seção não estão prontos para execução.

### Interface (UI)

A suíte deve cobrir pelo menos três fluxos funcionais críticos.

- Ferramenta e versão: **[PREENCHER — Pessoa 1]**
- Pré-requisitos adicionais: **[PREENCHER]**
- Instalação das dependências: **[PREENCHER — comando]**
- Comando de execução, a partir da raiz do repositório:

```text
[PREENCHER — comando da suíte de UI]
```

- Fluxos cobertos e identificadores dos testes: **[PREENCHER]**
- Relatório ou evidência gerada em: `tests/reports/ui/` — **[PREENCHER nome e formato]**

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

Liste os itens opcionais entregues e a localização de suas evidências. Se nenhum extra for entregue, informe isso explicitamente.

- Itens extras: **[PREENCHER]**
- Evidências e localização: **[PREENCHER]**

## Entrega

- Repositório Git acessível ao professor, por link público ou convite.
- Suítes de UI e API executáveis seguindo as instruções deste arquivo, sem etapas manuais não documentadas.
- Tabela de rastreabilidade e evidências de execução incluídas no repositório.
