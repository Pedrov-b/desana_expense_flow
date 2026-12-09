import { test, expect } from "./mock-api.js";

// Entrada: Informar R$ 100,00 e deixar conta e categoria sem seleção.
// Resultado esperado: O formulário impede a gravação e nenhuma transação é criada.
test("UI-06/CT12b - Bloquear transação sem vínculos", async ({
  page,
  mockApi,
}) => {
  const totalInicial = mockApi.transactions.length;

  await page.goto("/transactions.html");
  await page.locator("#create").click();

  const formulario = page.locator("#editor-form");
  await formulario.locator('[name="amount"]').fill("100,00");

  const conta = formulario.locator('[name="accountId"]');
  const categoria = formulario.locator('[name="categoryId"]');
  await expect(conta).toHaveValue("");
  await expect(categoria).toHaveValue("");

  await test.step("Tentar salvar sem conta e categoria", async () => {
    await formulario.getByRole("button", { name: "Salvar transação" }).click();
    await expect(page.locator("#editor")).toBeVisible();
    await expect(conta).toBeFocused();
    expect(await conta.evaluate((campo) => campo.validity.valueMissing)).toBe(
      true,
    );
    expect(
      await categoria.evaluate((campo) => campo.validity.valueMissing),
    ).toBe(true);
  });

  await test.step("Verificar que nenhuma transação foi criada", async () => {
    expect(mockApi.transactions.length).toBe(totalInicial);
  });
});
