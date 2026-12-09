# Relatório de qualidade

**Data de consolidação:** 09/12/2026  
**Escopo:** suítes funcionais automatizadas de interface (UI) e API, seus relatórios registrados no repositório e o pipeline de CI.

## Resumo dos resultados

| Suíte / verificação | Evidência | Métricas registradas | Resultado |
| :--- | :--- | :--- | :--- |
| Interface (UI) | [`../reports/ui/index.html`](../reports/ui/index.html) | 21 testes; 21 aprovados; 0 falhos; 0 ignorados; 0 instáveis. Execução em Chromium, Firefox e WebKit. | Aprovada |
| API | [`../reports/api/report.html`](../reports/api/report.html) | 17 requisições; 17 scripts; 41 asserções; 0 falhas; 0 testes ignorados. | Aprovada |
| CI | [Workflow do GitHub Actions](../../.github/workflows/playwright.yml) | Executa as suítes de UI e API em push e pull request para `main` e publica os relatórios como artefato. | Configurado; execução reportada pela equipe como funcionando |

Os relatórios de UI e API foram gerados em 09/12/2026. Os resultados acima descrevem essas execuções registradas; não representam uma medição de cobertura de código.

## Defeitos e correções

| ID | Defeito observado | Impacto | Situação |
| :--- | :--- | :--- | :--- |
| CI-01 | A verificação de prontidão do backend no GitHub Actions consultava `/health` usando o método HTTP HEAD, enquanto a rota disponível responde à consulta GET. | O workflow não reconhecia o backend como pronto e interrompia a etapa antes dos testes de API. | Corrigido: o workflow usa `http-get://127.0.0.1:8080/health`. O pipeline está funcionando após o ajuste. |

Não há falhas funcionais registradas nos relatórios atuais. Isso significa que os cenários executados passaram; não comprova ausência de defeitos fora do escopo coberto.

## Análise crítica e limites

- A suíte de UI usa uma API simulada (`tests/ui/mock-api.js`). Ela verifica os fluxos e as respostas apresentadas pela interface, mas não valida a integração da interface com o backend real nem a persistência real dos dados.
- A suíte de API exercita operações específicas de transações e contas, incluindo validações negativas. Seus resultados não cobrem todas as combinações de entrada, regras de negócio ou condições de execução da API.
- Os números são resultados de uma execução registrada em cada relatório. Reexecuções podem revelar diferenças de ambiente ou regressões posteriores.
- O pipeline configura a execução automatizada e arquiva os relatórios, mas os relatórios locais incluídos aqui são evidências das execuções de 09/12/2026. A configuração do workflow, por si só, não substitui a inspeção do resultado de cada execução no GitHub Actions.
- Não foi configurada medição de cobertura de código. Portanto, os percentuais de aprovação das suítes não devem ser interpretados como percentual do código-fonte coberto.

## Recomendações

1. Manter os relatórios de execução atualizados após mudanças nas suítes.
2. Ampliar os testes de integração para verificar a interface junto ao backend real em ambiente controlado.
3. Adicionar testes unitários para regras de negócio e, quando houver tempo, configurar uma ferramenta de cobertura para os módulos JVM.
4. Continuar acompanhando as execuções do GitHub Actions e investigar qualquer falha antes de atualizar este resumo.
