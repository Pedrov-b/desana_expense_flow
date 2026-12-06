export const $ = selector => document.querySelector(selector);

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const typeNames = {
    INCOME: 'Receita', EXPENSE: 'Despesa', CASH: 'Dinheiro', BANK: 'Banco', SAVINGS: 'Poupança', OTHER: 'Outro'
};

export function money(decimal) {
    const negative = decimal.startsWith('-');
    const [major, minor] = (negative ? decimal.slice(1) : decimal).split('.');
    const integer = BigInt(major);
    const signed = negative ? (integer === 0n ? -0 : -integer) : integer;
    return currency.formatToParts(signed).map(part => part.type === 'fraction' ? minor : part.value).join('');
}

export function normalizeMoney(value, field, signed = false) {
    const decimal = value.trim().replace(',', '.');
    const pattern = signed ? /^-?[0-9]{1,12}(\.[0-9]{1,2})?$/ : /^[0-9]{1,12}(\.[0-9]{1,2})?$/;
    if (!pattern.test(decimal) || (!signed && !/[1-9]/.test(decimal))) {
        const message = signed ? 'Use um valor com até duas casas decimais.' : 'Use um valor positivo com até duas casas decimais.';
        throw Object.assign(new Error('Verifique o valor informado.'), { fields: { [field]: message } });
    }
    return decimal;
}

export function civilDate(value) {
    return value.split('-').reverse().join('/');
}

export function today() {
    const now = new Date();
    return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(part => String(part).padStart(2, '0')).join('-');
}

export function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
}

export function button(text, onClick, className = 'secondary') {
    const node = el('button', text, `button ${className}`);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
}

export function message(text = '', tone = '') {
    const status = $('#status');
    status.textContent = text;
    status.dataset.tone = tone;
    status.hidden = !text;
}

export function loadFailure(error, retry) {
    message(error.message + ' ', 'error');
    $('#status').append(button('Tentar novamente', retry));
}

export function fillSelect(select, items, placeholder, current = select.value) {
    select.replaceChildren(new Option(placeholder, ''), ...items.map(item => new Option(item.name, item.id)));
    select.value = items.some(item => String(item.id) === String(current)) ? String(current) : '';
}

export function nameCell(item, subtitle) {
    const cell = el('div', null, 'item-name');
    const icon = el('span', item?.icon ?? '◇', 'item-icon');
    icon.setAttribute('aria-hidden', 'true');
    const text = el('div', item?.name ?? '—', 'item-text');
    if (item?.color && /^#[0-9a-f]{6}$/i.test(item.color)) {
        const dot = el('span', null, 'color-dot');
        dot.style.backgroundColor = item.color;
        dot.setAttribute('aria-hidden', 'true');
        text.append(dot);
    }
    if (item?.isDefault) text.append(el('span', 'Padrão', 'tag'));
    if (subtitle) text.append(el('small', subtitle));
    cell.append(icon, text);
    return cell;
}

export function renderTable(selector, rows, emptyText) {
    const table = $(selector);
    const body = table.querySelector('tbody');
    body.replaceChildren(...rows.map(cells => {
        const row = el('tr');
        for (const value of cells) {
            const cell = el('td');
            if (value instanceof Node) cell.append(value);
            else cell.textContent = value;
            row.append(cell);
        }
        return row;
    }));
    table.hidden = rows.length === 0;
    $('#empty').textContent = emptyText;
    $('#empty').hidden = rows.length !== 0;
}

export function transactionCells(item, accounts, categories) {
    const category = categories.get(item.categoryId);
    const sign = item.type === 'INCOME' ? '+' : '−';
    return [
        nameCell(category && { ...category, isDefault: false }, item.note),
        accounts.get(item.accountId)?.name ?? '—',
        civilDate(item.date),
        el('span', `${sign} ${money(item.amount)}`, `amount ${item.type.toLowerCase()}`)
    ];
}

export function editor(save, saved) {
    const dialog = $('#editor');
    const form = $('#editor-form');
    const general = $('#form-error');
    const controls = Array.from(form.elements);
    const errors = [...form.querySelectorAll('[data-field]')];
    for (const node of errors) {
        node.id = `error-${node.dataset.field}`;
        form.elements.namedItem(node.dataset.field)?.setAttribute('aria-describedby', node.id);
    }

    let id;
    let busy = false;
    function clearErrors() {
        general.hidden = true;
        for (const node of errors) {
            node.textContent = '';
            form.elements.namedItem(node.dataset.field)?.removeAttribute('aria-invalid');
        }
    }
    const close = () => dialog.close();
    $('#close-editor').addEventListener('click', close);
    $('#cancel-editor').addEventListener('click', close);
    dialog.addEventListener('cancel', event => {
        if (busy) event.preventDefault();
    });
    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (busy) return;
        const fields = Object.fromEntries(new FormData(form));
        clearErrors();
        busy = true;
        const enabled = controls.filter(control => !control.disabled);
        enabled.forEach(control => { control.disabled = true; });
        let outcome;
        let failure;
        try {
            await save(fields, id);
            outcome = id == null ? 'Registro criado.' : 'Alterações salvas.';
        } catch (error) {
            failure = error;
        } finally {
            busy = false;
            enabled.forEach(control => { control.disabled = false; });
        }
        if (failure) {
            general.textContent = failure.message;
            general.dataset.tone = 'error';
            general.hidden = false;
            let first;
            for (const node of errors) {
                const error = failure.fields?.[node.dataset.field];
                if (error) {
                    node.textContent = error;
                    const control = form.elements.namedItem(node.dataset.field);
                    control.setAttribute('aria-invalid', 'true');
                    first ??= control;
                }
            }
            first?.focus();
            return;
        }
        close();
        await saved(outcome);
    });
    return (title, itemId, fill) => {
        id = itemId;
        form.reset();
        clearErrors();
        $('#editor-title').textContent = title;
        fill(form.elements);
        dialog.showModal();
    };
}

export function actionCell(item, onEdit, onDelete) {
    const actions = el('div', null, 'actions');
    actions.append(button('Editar', () => onEdit(item.id)));
    const remove = button('Excluir', async () => {
        if (remove.disabled || !window.confirm('Excluir este registro?')) return;
        remove.disabled = true;
        try {
            await onDelete(item.id);
        } finally {
            remove.disabled = false;
        }
    }, 'quiet danger');
    if (!item.isDefault) actions.append(remove);
    return actions;
}
