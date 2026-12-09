import { test, expect } from "@playwright/test";

// Entrada: Preparar Salary e Freelance como receitas e Food & Dining como despesa.
// Selecionar INCOME e abrir o seletor de categoria.
// Resultado esperado: Apenas categorias de receita ficam disponíveis.
test("UI-05/CT12a - Filtrar categorias por tipo", async ({ page, request }) => {
  const resposta = await request.get("/api/v1/categories");
  expect(resposta.ok()).toBeTruthy();
  const { items: categorias } = await resposta.json();

  const receitas = categorias.filter(categoria => categoria.type === "INCOME");
  const despesas = categorias.filter(categoria => categoria.type === "EXPENSE");

  expect(receitas.map(categoria => categoria.name))
    .toEqual(expect.arrayContaining(["Salary", "Freelance"]));
  expect(despesas.map(categoria => categoria.name)).toContain("Food & Dining");

  await page.goto("/transactions.html");
  await page.locator("#create").click();

  const formulario = page.locator("#editor-form");
  await formulario.locator('[name="type"]').selectOption("INCOME");

  const seletor = formulario.locator('[name="categoryId"]');
  await seletor.click();

  await expect(seletor.getByRole("option", { name: "Salary" })).toHaveCount(1);
  await expect(seletor.getByRole("option", { name: "Freelance" })).toHaveCount(1);

  const opcoes = await seletor.locator("option").evaluateAll(elementos =>
    elementos.map(opcao => ({ nome: opcao.textContent, id: opcao.value })),
  );
  expect(opcoes.filter(opcao => opcao.id).map(opcao => opcao.id).sort())
    .toEqual(receitas.map(categoria => String(categoria.id)).sort());
  for (const despesa of despesas) {
    expect(opcoes.map(opcao => opcao.id)).not.toContain(String(despesa.id));
  }
  expect(opcoes.map(opcao => opcao.nome)).not.toContain("Food & Dining");
});
