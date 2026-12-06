import { api } from './api.js';
import { $, actionCell, editor, loadFailure, message, money, nameCell, normalizeMoney, renderTable, typeNames } from './ui.js';

const accounts = document.body.dataset.page === 'accounts';
const kind = accounts ? 'conta' : 'categoria';
const path = accounts ? '/accounts' : '/categories';
let generation = 0;

async function refresh(success) {
    const current = ++generation;
    message(success ?? 'Carregando registros…', success ? 'success' : '');
    try {
        const { items } = await api(path, { query: { type: $('#category-type')?.value } });
        if (generation !== current) return;
        const rows = items.map(item => {
            const cells = [nameCell(item), typeNames[item.type]];
            if (accounts) cells.push(money(item.balance));
            cells.push(actionCell(item, edit, remove));
            return cells;
        });
        renderTable('#directory-table', rows, accounts ? 'Nenhuma conta encontrada.' : 'Nenhuma categoria encontrada.');
        if (!success) message();
    } catch (error) {
        if (generation === current) loadFailure(error, () => refresh());
    }
}

const open = editor((fields, id) => {
    const { name, type, icon, color, openingBalance } = fields;
    const body = { name, type, icon, color };
    if (accounts && id == null && openingBalance.trim()) {
        body.openingBalance = normalizeMoney(openingBalance, 'openingBalance', true);
    }
    return api(id == null ? path : `${path}/${id}`, { method: id == null ? 'POST' : 'PATCH', body });
}, refresh);

function create() {
    open(accounts ? 'Nova conta' : 'Nova categoria', null, controls => {
        if (accounts) {
            $('#opening-field').hidden = false;
            controls.icon.value = '💵';
        } else {
            controls.type.value = $('#category-type').value || 'INCOME';
            controls.icon.value = '◇';
        }
    });
}

async function edit(id) {
    message('Carregando registro…');
    try {
        const item = await api(`${path}/${id}`);
        message();
        open(`Editar ${kind}`, id, controls => {
            for (const key of ['name', 'type', 'icon', 'color']) controls.namedItem(key).value = item[key];
            if (accounts) $('#opening-field').hidden = true;
        });
    } catch (error) {
        loadFailure(error, () => refresh());
    }
}

async function remove(id) {
    try {
        await api(`${path}/${id}`, { method: 'DELETE' });
        await refresh('Registro excluído.');
    } catch (error) {
        message(error.message, 'error');
    }
}

$('#create').addEventListener('click', create);
$('#category-type')?.addEventListener('change', () => refresh());
refresh();
