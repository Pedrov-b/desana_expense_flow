import { test as base, expect } from '@playwright/test';

const decimal = cents => `${cents < 0 ? '-' : ''}${Math.floor(Math.abs(cents) / 100)}.${String(Math.abs(cents) % 100).padStart(2, '0')}`;
const cents = value => Math.round(Number(String(value).replace(',', '.')) * 100);
const stamp = () => new Date().toISOString();

function createState() {
  const accounts = [
    { id: 1, name: 'Cash', type: 'CASH', icon: '💵', color: '#4CAF50', isDefault: true },
    { id: 2, name: 'Bank Account', type: 'BANK', icon: '🏦', color: '#2196F3', isDefault: false },
    { id: 3, name: 'Other', type: 'OTHER', icon: '✨', color: '#F44336', isDefault: false },
  ].map(item => ({ ...item, openingBalance: '0.00', balance: '0.00', createdAt: stamp(), updatedAt: stamp() }));
  const categories = [
    ['Food & Dining', 'EXPENSE'], ['Transportation', 'EXPENSE'], ['Shopping', 'EXPENSE'],
    ['Entertainment', 'EXPENSE'], ['Bills & Utilities', 'EXPENSE'], ['Health', 'EXPENSE'],
    ['Education', 'EXPENSE'], ['Travel', 'EXPENSE'], ['Other', 'EXPENSE'],
    ['Salary', 'INCOME'], ['Freelance', 'INCOME'], ['Investment', 'INCOME'],
    ['Gift', 'INCOME'], ['Other', 'INCOME'],
  ].map(([name, type], index) => ({ id: index + 1, name, type, icon: '◇', color: '#4CAF50', isDefault: true, createdAt: stamp(), updatedAt: stamp() }));
  const transactions = [];
  return { accounts, categories, transactions };
}

export const test = base.extend({
  mockApi: async ({ context }, use) => {
    const state = createState();
    await context.route('**/api/v1/**', async route => {
      const request = route.request();
      const url = new URL(request.url());
      const endpoint = url.pathname.slice('/api/v1'.length);
      const method = request.method();
      const body = request.postDataJSON() || {};
      const reply = (data, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) });
      const balance = account => cents(account.openingBalance) + state.transactions
        .filter(item => item.accountId === account.id)
        .reduce((sum, item) => sum + cents(item.amount) * (item.type === 'INCOME' ? 1 : -1), 0);
      const accountView = account => ({ ...account, balance: decimal(balance(account)) });

      if (endpoint === '/accounts' && method === 'GET') return reply({ items: state.accounts.map(accountView) });
      if (endpoint === '/accounts' && method === 'POST') {
        const item = { ...body, id: Math.max(...state.accounts.map(a => a.id)) + 1,
          openingBalance: decimal(cents(body.openingBalance || '0')), isDefault: false,
          createdAt: stamp(), updatedAt: stamp() };
        state.accounts.push(item);
        return reply(accountView(item), 201);
      }
      if (endpoint === '/categories' && method === 'GET') return reply({ items: state.categories.filter(item => !url.searchParams.get('type') || item.type === url.searchParams.get('type')) });
      if (endpoint === '/transactions' && method === 'GET') {
        const filtered = state.transactions.filter(item =>
          (!url.searchParams.get('type') || item.type === url.searchParams.get('type')) &&
          (!url.searchParams.get('accountId') || item.accountId === Number(url.searchParams.get('accountId'))) &&
          (!url.searchParams.get('categoryId') || item.categoryId === Number(url.searchParams.get('categoryId'))) &&
          (!url.searchParams.get('from') || item.date >= url.searchParams.get('from')) &&
          (!url.searchParams.get('to') || item.date <= url.searchParams.get('to')));
        const limit = Number(url.searchParams.get('limit') || 50);
        const offset = Number(url.searchParams.get('offset') || 0);
        return reply({ items: filtered.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).slice(offset, offset + limit), total: filtered.length, limit, offset });
      }
      if (endpoint === '/transactions' && method === 'POST') {
        const item = { ...body, id: state.transactions.length + 1, amount: decimal(cents(body.amount)), createdAt: stamp(), updatedAt: stamp() };
        state.transactions.push(item);
        return reply(item, 201);
      }
      const transactionId = endpoint.match(/^\/transactions\/(\d+)$/);
      if (transactionId && method === 'DELETE') {
        const index = state.transactions.findIndex(item => item.id === Number(transactionId[1]));
        if (index < 0) return reply({ code: 'NOT_FOUND', message: 'Recurso não encontrado.' }, 404);
        state.transactions.splice(index, 1);
        return route.fulfill({ status: 204 });
      }
      if (endpoint === '/dashboard' && method === 'GET') {
        const month = url.searchParams.get('month') || new Date().toISOString().slice(0, 7);
        const monthly = type => state.transactions.filter(item => item.type === type && item.date.startsWith(month))
          .reduce((sum, item) => sum + cents(item.amount), 0);
        return reply({ month, currency: 'BRL', totalBalance: decimal(state.accounts.reduce((sum, account) => sum + balance(account), 0)),
          monthlyIncome: decimal(monthly('INCOME')), monthlyExpense: decimal(monthly('EXPENSE')),
          recentTransactions: [...state.transactions].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).slice(0, 10) });
      }
      return reply({ code: 'NOT_FOUND', message: 'Recurso não encontrado.' }, 404);
    });
    await use(state);
  },
  page: async ({ page, mockApi }, use) => { await use(page); },
});

export { expect };
