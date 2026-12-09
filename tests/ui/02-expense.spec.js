import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

// Entrada: Informar 45,50, tipo EXPENSE, conta Cash, categoria Food & Dining e data de ontem. Salvar.
// Resultado esperado: A interface confirma o cadastro e a despesa aparece na listagem com R$ 45,50 e a data selecionada.
function dataOntem() {
  const ontem = new Date();
  ontem.setDate(ontem.getDate() - 1);

  const ano = ontem.getFullYear();
  const mes = String(ontem.getMonth() + 1).padStart(2, "0");
  const dia = String(ontem.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function dataBR(data) {
  return data.split("-").reverse().join("/");
}

test("UI-02/CT02 - Cadastrar despesa", async ({ page }) => {
  const data = dataOntem();
  const nota = `Despesa teste ${randomUUID()}`;

  await page.goto("/transactions.html");
  await expect(page).toHaveTitle("Transações | ExpenseFlow");

  await page.locator("#create").click();

  const formulario = page.locator("#editor-form");

  await formulario.locator('[name="type"]').selectOption({
    value: "EXPENSE",
  });
  await formulario.locator('[name="amount"]').fill("45,50");
  await formulario.locator('[name="accountId"]').selectOption({
    label: "Cash",
  });
  await formulario.locator('[name="categoryId"]').selectOption({
    label: "Food & Dining",
  });
  await formulario.locator('[name="date"]').fill(data);
  await formulario.locator('[name="note"]').fill(nota);

  await test.step("Salvar transação", async () => {
    await formulario.getByRole("button", { name: "Salvar transação" }).click();
    await expect(page.locator("#status")).toHaveText("Registro criado.");
  });

  await test.step("Validar despesa na listagem", async () => {
    const filtros = page.locator("#filters");
    await filtros.locator('[name="from"]').fill(data);
    await filtros.locator('[name="to"]').fill(data);
    await filtros.getByRole("button", { name: "Filtrar" }).click();

    const transacao = page
      .locator("#transactions-table tbody tr")
      .filter({ hasText: "Food & Dining" })
      .filter({ hasText: "Cash" })
      .filter({ hasText: dataBR(data) })
      .filter({ hasText: nota });

    await expect(transacao).toHaveCount(1);
    await expect(transacao).toBeVisible();
    await expect(transacao.locator(".amount")).toHaveClass("amount expense");
    await expect(transacao.locator(".amount")).toHaveText("− R$ 45,50");
  });
});
