import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

//Entrada: Saldo inicial registrado. Informar 2500,00, tipo INCOME, conta Bank Account, categoria Salary, data de hoje e nota “Salário Mensal”. Salvar.
//Resultado esperado: A interface confirma o cadastro. A receita de R$ 2.500,00 aparece nas transações recentes e o saldo total aumenta em R$ 2.500,00.
function converterSaldo(texto) {
  const valor = texto
    .replace(/[^\d,.-]/g, "")
    .replace(/\./g, "")
    .replace(",", ".");

  return Math.round(Number(valor) * 100);
}

function dataHoje() {
  const hoje = new Date();

  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function dataHojeBR(data) {
  return data.split("-").reverse().join("/");
}

test("UI-01/CT01 - Cadastrar receita", async ({ page }) => {
  const data = dataHoje();
  const nota = `Salário Mensal ${randomUUID()}`;
  await page.goto("/");

  await expect(page.locator("#total-balance")).not.toHaveText("—");

  const saldoInicial = converterSaldo(
    await page.locator("#total-balance").innerText(),
  );

  await page
    .getByRole("navigation", { name: "Menu principal" })
    .getByRole("link", { name: "Transações", exact: true })
    .click();

  await expect(page).toHaveTitle("Transações | ExpenseFlow");

  await page.locator("#create").click();

  const formulario = page.locator("#editor-form");

  await formulario.locator('[name="type"]').selectOption({
    value: "INCOME",
  });
  await formulario.locator('[name="amount"]').fill("2500,00");
  await formulario.locator('[name="accountId"]').selectOption({
    label: "Bank Account",
  });
  await formulario.locator('[name="categoryId"]').selectOption({
    label: "Salary",
  });
  await formulario.locator('[name="date"]').fill(data);
  await formulario.locator('[name="note"]').fill(nota);

  await test.step("Salvar transação", async () => {
    await formulario.getByRole("button", { name: "Salvar transação" }).click();
    await expect(page.locator("#status")).toHaveText("Registro criado.");
  });
  await page.goto("/");
  await expect(page.locator("#total-balance")).not.toHaveText("—");

  await test.step("Validar receita nas transações recentes", async () => {
    const tabela = page.locator("#recent-table");

    const transacao = tabela
      .locator("tbody tr")
      .filter({ hasText: "Salary" })
      .filter({ hasText: "Bank Account" })
      .filter({ hasText: "2.500,00" })
      .filter({ hasText: dataHojeBR(data) })
      .filter({ hasText: nota });

    await expect(transacao).toHaveCount(1);
    await expect(transacao).toBeVisible();

    await expect(transacao.locator(".amount")).toHaveClass("amount income");

    await expect(transacao.locator(".amount")).toHaveText("+ R$ 2.500,00");
  });

  const saldoFinal = converterSaldo(
    await page.locator("#total-balance").innerText(),
  );

  await expect(saldoFinal).toBe(saldoInicial + 250000);
});
