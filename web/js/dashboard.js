import { api } from './api.js';
import { $, loadFailure, message, money, renderTable, transactionCells } from './ui.js';

const month = $('#month');
let generation = 0;

async function refresh({ background = false } = {}) {
    const current = ++generation;
    if (!background) message('Carregando resumo…');
    try {
        const [summary, accounts, categories] = await Promise.all([
            api('/dashboard', { query: { month: month.value } }),
            api('/accounts'),
            api('/categories')
        ]);
        if (current !== generation) return;
        month.value = summary.month;
        $('#total-balance').textContent = money(summary.totalBalance);
        $('#monthly-income').textContent = money(summary.monthlyIncome);
        $('#monthly-expense').textContent = money(summary.monthlyExpense);
        const accountNames = new Map(accounts.items.map(item => [item.id, item]));
        const categoryNames = new Map(categories.items.map(item => [item.id, item]));
        renderTable(
            '#recent-table',
            summary.recentTransactions.map(item => transactionCells(item, accountNames, categoryNames)),
            'Suas transações aparecerão aqui depois do primeiro lançamento.'
        );
        message();
    } catch (error) {
        if (current === generation) loadFailure(error, () => refresh());
    }
}

month.addEventListener('change', () => refresh());
window.addEventListener('pageshow', event => { if (event.persisted) refresh({ background: true }); });
window.addEventListener('focus', () => refresh({ background: true }));
refresh();
