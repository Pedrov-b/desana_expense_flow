import { api } from './api.js';
import {
    $, actionCell, editor, fillSelect, loadFailure, message, normalizeMoney, renderTable, today, transactionCells
} from './ui.js';

const path = '/transactions';
const filters = $('#filters');
const controls = $('#editor-form').elements;
const pageSize = 15;
let offset = 0;
let query = {};
let accounts = [];
let categories = [];
let generation = 0;

function categoryOptions(container, placeholder, current) {
    const type = container.type.value;
    fillSelect(container.categoryId, categories.filter(category => !type || category.type === type), placeholder, current);
}

async function refresh(success) {
    const current = ++generation;
    const renderedOffset = offset;
    message(success ?? 'Carregando transações…', success ? 'success' : '');
    $('#previous').disabled = true;
    $('#next').disabled = true;
    try {
        const [page, accountList, categoryList] = await Promise.all([
            api(path, { query: { ...query, limit: pageSize, offset: renderedOffset } }),
            api('/accounts'), api('/categories')
        ]);
        if (generation !== current) return;
        if (renderedOffset > 0 && page.items.length === 0) {
            offset = page.total === 0 ? 0 : Math.floor((page.total - 1) / pageSize) * pageSize;
            return refresh(success);
        }
        accounts = accountList.items;
        categories = categoryList.items;
        fillSelect(filters.elements.accountId, accounts, 'Todas');
        categoryOptions(filters.elements, 'Todas');
        const accountNames = new Map(accounts.map(item => [item.id, item]));
        const categoryNames = new Map(categories.map(item => [item.id, item]));
        renderTable('#transactions-table', page.items.map(item => [
            ...transactionCells(item, accountNames, categoryNames),
            actionCell(item, edit, remove)
        ]), 'Nenhuma transação encontrada.');
        $('#pagination').hidden = page.total === 0;
        $('#page-summary').textContent = `${page.offset + 1}–${page.offset + page.items.length} de ${page.total}`;
        $('#previous').disabled = page.offset === 0;
        $('#next').disabled = page.offset + page.items.length >= page.total;
        if (!success) message();
    } catch (error) {
        if (generation === current) loadFailure(error, () => refresh());
    }
}

const open = editor((fields, id) => {
    const body = {
        amount: normalizeMoney(fields.amount, 'amount'),
        type: fields.type,
        accountId: Number(fields.accountId),
        categoryId: Number(fields.categoryId),
        date: fields.date,
        note: fields.note.trim() || null
    };
    return api(id == null ? path : `${path}/${id}`, { method: id == null ? 'POST' : 'PUT', body });
}, refresh);

async function showEditor(id) {
    message('Carregando formulário…');
    try {
        const [accountList, categoryList, item] = await Promise.all([
            api('/accounts'), api('/categories'), id == null ? null : api(`${path}/${id}`)
        ]);
        accounts = accountList.items;
        categories = categoryList.items;
        message();
        open(id == null ? 'Nova transação' : 'Editar transação', id, form => {
            form.type.value = item?.type ?? 'EXPENSE';
            fillSelect(form.accountId, accounts, 'Selecione', item?.accountId ?? '');
            categoryOptions(form, 'Selecione', item?.categoryId ?? '');
            form.date.value = item?.date ?? today();
            form.amount.value = item?.amount.replace('.', ',') ?? '';
            form.note.value = item?.note ?? '';
        });
    } catch (error) {
        loadFailure(error, () => showEditor(id));
    }
}

function edit(id) {
    return showEditor(id);
}

async function remove(id) {
    try {
        await api(`${path}/${id}`, { method: 'DELETE' });
        await refresh('Transação excluída.');
    } catch (error) {
        message(error.message, 'error');
    }
}

function applyFilters() {
    query = Object.fromEntries(new FormData(filters));
    offset = 0;
    refresh();
}

$('#create').addEventListener('click', () => showEditor(null));
controls.type.addEventListener('change', () => categoryOptions(controls, 'Selecione'));
filters.elements.type.addEventListener('change', () => categoryOptions(filters.elements, 'Todas'));
filters.addEventListener('submit', event => {
    event.preventDefault();
    applyFilters();
});
$('#clear-filters').addEventListener('click', () => {
    filters.reset();
    categoryOptions(filters.elements, 'Todas', '');
    applyFilters();
});
$('#previous').addEventListener('click', () => {
    offset -= pageSize;
    refresh();
});
$('#next').addEventListener('click', () => {
    offset += pageSize;
    refresh();
});
refresh();
