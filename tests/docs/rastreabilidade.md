# Rastreabilidade dos testes funcionais

Esta tabela relaciona os testes automatizados planejados aos casos de teste manuais da Entrega 1 e aos requisitos funcionais. Os cenários e resultados esperados foram consolidados a partir da Entrega 2.

## Matriz de rastreabilidade

| Teste automatizado | Suíte | Caso manual (Entrega 1) | Requisito |
| :--- | :--- | :--- | :--- |
| UI-01 — Cadastrar receita | UI | CT01 | RF-01 |
| UI-02 — Cadastrar despesa | UI | CT02 | RF-01 |
| UI-03 — Excluir transação | UI | CT03 | RF-01 |
| UI-04 — Bloquear valor vazio ou zero | UI | CT04 | RF-02 |
| API-01 — Rejeitar três casas decimais | API | CT05 | RF-02 |
| API-02 — Rejeitar valor negativo | API | CT06 | RF-02 |
| API-03 — Somar receita ao saldo | API | CT07 | RF-03 |
| API-04 — Descontar despesa do saldo | API | CT08 | RF-03 |
| API-05 — Cadastrar conta com saldo inicial | API | CT09 | RF-04 |
| API-06 — Rejeitar conta sem nome | API | CT10 | RF-04 |
| API-07 — Proteger conta padrão | API | CT11 | RF-04 |
| UI-05 — Filtrar categorias por tipo | UI | CT12a | RF-05 |
| UI-06 — Bloquear transação sem vínculos | UI | CT12b | RF-05 |

## Dados e resultados esperados

### Testes de interface (UI)

| Teste / caso | Dados de entrada e preparação | Resultado esperado |
| :--- | :--- | :--- |
| UI-01 / CT01 — Cadastrar receita | Com saldo inicial registrado, informar valor R$ 2.500,00, tipo `INCOME`, conta `Bank Account`, categoria `Salary`, data de hoje e nota “Salário Mensal”; salvar. | A interface confirma o cadastro; a receita aparece nas transações recentes e o saldo total aumenta R$ 2.500,00. |
| UI-02 / CT02 — Cadastrar despesa | Informar valor R$ 45,50, tipo `EXPENSE`, conta `Cash`, categoria `Food & Dining` e data de ontem; salvar. | A interface confirma o cadastro e a despesa aparece na lista com o valor e a data selecionados. |
| UI-03 / CT03 — Excluir transação | Preparar conta com saldo de R$ 100,00 e uma despesa identificável de R$ 45,50; confirmar a exclusão da despesa. | A interface confirma a exclusão, a despesa desaparece e o saldo da conta volta a R$ 100,00. |
| UI-04 / CT04 — Bloquear valor vazio ou zero | Fazer duas tentativas, uma com o campo em branco e outra com R$ 0,00. Usar tipo `INCOME`, conta `Bank Account`, categoria `Salary`, data de hoje e nota “Salário Mensal”. | O formulário aponta o valor inválido em ambas as tentativas; nenhum lançamento é criado e o saldo permanece igual. |
| UI-05 / CT12a — Filtrar categorias por tipo | Preparar `Salary` e `Freelance` como categorias de receita e `Food & Dining` como despesa; selecionar `INCOME` e abrir o seletor de categoria. | `Salary` e `Freelance` ficam disponíveis; categorias de despesa não aparecem entre as opções selecionáveis. |
| UI-06 / CT12b — Bloquear transação sem vínculos | Informar R$ 100,00 e deixar conta e categoria sem seleção; tentar salvar. | O formulário impede a gravação e nenhuma transação de R$ 100,00 é criada. |

### Testes de API

| Teste / caso | Dados de entrada e preparação | Resultado esperado |
| :--- | :--- | :--- |
| API-01 / CT05 — Rejeitar três casas decimais | Enviar `amount: "0.001"`, tipo `INCOME`, IDs válidos da conta `Bank Account` e categoria `Salary`, data de hoje e nota “Salário Mensal”. | HTTP 400, código `VALIDATION_ERROR` e erro no campo `amount`; nenhuma receita é gravada, mesmo que o valor pudesse ser arredondado para zero. |
| API-02 / CT06 — Rejeitar valor negativo | Enviar `amount: "-0.01"`, tipo `INCOME`, IDs válidos da conta `Bank Account` e categoria `Salary`, e data de hoje. | HTTP 400, código `VALIDATION_ERROR` e erro em `amount`; a transação é rejeitada e o saldo permanece igual ao inicial. |
| API-03 / CT07 — Somar receita ao saldo | Preparar `Bank Account` com R$ 100,00; enviar receita de `"50.00"`, ID da conta, categoria `Salary` e data de hoje. | A criação retorna HTTP 201; a consulta retorna HTTP 200 e saldo de R$ 150,00. |
| API-04 / CT08 — Descontar despesa do saldo | Preparar `Cash` com R$ 100,00; enviar despesa de `"30.00"`, ID da conta, categoria `Food & Dining` e data de hoje. | A criação retorna HTTP 201; a consulta retorna HTTP 200 e saldo de R$ 70,00. |
| API-05 / CT09 — Cadastrar conta com saldo inicial | Enviar nome “Conta Pessoal-01”, tipo `CASH`, `openingBalance: "500.00"`, ícone “C” e cor `#336699`. | HTTP 201 e ID gerado; ao consultar esse ID, nome e tipo coincidem com os enviados e o saldo é R$ 500,00. |
| API-06 / CT10 — Rejeitar conta sem nome | Fazer duas tentativas de criação de conta, com nome vazio e com três espaços; manter tipo `CASH`, ícone “C” e cor `#336699`. | Cada tentativa retorna HTTP 400 com `VALIDATION_ERROR` no campo `name`; nenhuma conta é criada. |
| API-07 / CT11 — Proteger conta padrão | Selecionar uma conta com `isDefault: true` e sem transações vinculadas; tentar excluí-la pelo ID. | HTTP 409 com código `CONFLICT`; uma consulta posterior ao mesmo ID retorna HTTP 200 e confirma que a conta continua cadastrada. |

## Observações

- Os 13 cenários estão mapeados para casos manuais CT01–CT12b e requisitos RF-01–RF-05, conforme os dados fornecidos.
- As suítes estão implementadas: seis fluxos de UI e sete cenários de API. O relatório de UI registra 21 testes aprovados, sem falhas ou ignorados, em Chromium, Firefox e WebKit. O relatório de API registra 17 requisições e 41 asserções sem falhas.
- “Hoje” e “ontem” devem ser calculados pela suíte no momento da execução para evitar datas fixas e testes frágeis.