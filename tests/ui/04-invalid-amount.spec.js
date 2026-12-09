import { test, expect } from "@playwright/test";

// Entrada: Tentar cadastrar receita com valor vazio e, separadamente, com 0,00.
// Resultado esperado: O valor é apontado como inválido; não há novo lançamento nem alteração do saldo.
function dataHoje() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

async function totalTransacoes(request) {
  const resposta = await request.get("/api/v1/transactions?limit=1");
  expect(resposta.ok()).toBeTruthy();
  return (await resposta.json()).total;
}

for (const { caso, valor } of [
  { caso: "valor vazio", valor: "" },
  { caso: "valor zero", valor: "0,00" },
]) {
  test(`UI-04/CT04 - Bloquear ${caso}`, async ({ page, request }) => {
    const data = dataHoje();
    await page.goto("/");
    await expect(page.locator("#total-balance")).not.toHaveText("—");
    const saldoInicial = await page.locator("#total-balance").innerText();
    const totalInicial = await totalTransacoes(request);

    await page.goto("/transactions.html");
    await page.locator("#create").click();

    const formulario = page.locator("#editor-form");
    const campoValor = formulario.locator('[name="amount"]');
    await formulario.locator('[name="type"]').selectOption("INCOME");
    await campoValor.fill(valor);
    await formulario.locator('[name="accountId"]').selectOption({ label: "Bank Account" });
    await formulario.locator('[name="categoryId"]').selectOption({ label: "Salary" });
    await formulario.locator('[name="date"]').fill(data);
    await formulario.locator('[name="note"]').fill("Salário Mensal");

    await test.step("Tentar salvar e verificar valor inválido", async () => {
      await formulario.getByRole("button", { name: "Salvar transação" }).click();
      await expect(page.locator("#editor")).toBeVisible();

      if (valor === "") {
        await expect(campoValor).toBeFocused();
        expect(await campoValor.evaluate(campo => campo.validity.valueMissing)).toBe(true);
      } else {
        await expect(campoValor).toHaveAttribute("aria-invalid", "true");
        await expect(formulario.locator('[data-field="amount"]'))
          .toHaveText("Use um valor positivo com até duas casas decimais.");
      }
    });

    await test.step("Verificar que saldo e histórico não mudaram", async () => {
      expect(await totalTransacoes(request)).toBe(totalInicial);
      await page.goto("/");
      await expect(page.locator("#total-balance")).toHaveText(saldoInicial);
    });
  });
}
