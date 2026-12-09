import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

// Entrada: Preparar conta com R$ 100,00 e despesa identificável de R$ 45,50.
// Com saldo de R$ 54,50, excluir a despesa e confirmar.
// Resultado esperado: A interface confirma a exclusão, a despesa desaparece e o saldo volta a R$ 100,00.
function dataHoje() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

test("UI-03/CT03 - Excluir transação", async ({ page }) => {
  const conta = `Conta teste ${randomUUID()}`;
  const nota = `Despesa teste ${randomUUID()}`;

  await test.step("Preparar conta com saldo inicial de R$ 100,00", async () => {
    await page.goto("/accounts.html");
    await page.locator("#create").click();

    const formulario = page.locator("#editor-form");
    await formulario.locator('[name="name"]').fill(conta);
    await formulario.locator('[name="type"]').selectOption("CASH");
    await formulario.locator('[name="openingBalance"]').fill("100,00");
    await formulario.getByRole("button", { name: "Salvar conta" }).click();

    await expect(page.locator("#status")).toHaveText("Registro criado.");
    const linhaConta = page.locator("#directory-table tbody tr").filter({ hasText: conta });
    await expect(linhaConta).toHaveCount(1);
    await expect(linhaConta.locator("td").nth(2)).toHaveText("R$ 100,00");
  });

  await test.step("Preparar despesa de R$ 45,50", async () => {
    await page.goto("/transactions.html");
    await page.locator("#create").click();

    const formulario = page.locator("#editor-form");
    await formulario.locator('[name="type"]').selectOption("EXPENSE");
    await formulario.locator('[name="amount"]').fill("45,50");
    await formulario.locator('[name="accountId"]').selectOption({ label: conta });
    await formulario.locator('[name="categoryId"]').selectOption({ label: "Food & Dining" });
    await formulario.locator('[name="date"]').fill(dataHoje());
    await formulario.locator('[name="note"]').fill(nota);
    await formulario.getByRole("button", { name: "Salvar transação" }).click();

    await expect(page.locator("#status")).toHaveText("Registro criado.");
  });

  await page.goto("/accounts.html");
  const linhaConta = page.locator("#directory-table tbody tr").filter({ hasText: conta });
  await expect(linhaConta.locator("td").nth(2)).toHaveText("R$ 54,50");

  await page.goto("/transactions.html");
  const filtros = page.locator("#filters");
  await filtros.locator('[name="accountId"]').selectOption({ label: conta });
  await filtros.getByRole("button", { name: "Filtrar" }).click();

  const transacao = page.locator("#transactions-table tbody tr").filter({ hasText: nota });
  await expect(transacao).toHaveCount(1);
  await expect(transacao.locator(".amount")).toHaveText("− R$ 45,50");

  await test.step("Excluir a despesa e confirmar", async () => {
    page.once("dialog", dialog => dialog.accept());
    await transacao.getByRole("button", { name: "Excluir" }).click();
    await expect(page.locator("#status")).toHaveText("Transação excluída.");
  });

  await test.step("Validar remoção e saldo restaurado", async () => {
    await expect(transacao).toHaveCount(0);
    await page.goto("/accounts.html");
    const linhaConta = page.locator("#directory-table tbody tr").filter({ hasText: conta });
    await expect(linhaConta.locator("td").nth(2)).toHaveText("R$ 100,00");
  });
});
