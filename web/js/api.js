const prefix = '/api/v1';

export async function api(path, { method = 'GET', body, query } = {}) {
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(query ?? {})) {
        if (value !== '' && value != null) params.set(name, value);
    }
    const url = prefix + path + (params.size ? '?' + params : '');
    let response;
    try {
        response = await fetch(url, {
            method,
            headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
            body: body === undefined ? undefined : JSON.stringify(body),
            cache: 'no-store'
        });
    } catch {
        throw new Error('Não foi possível conectar ao ExpenseFlow.');
    }
    if (response.status === 204) return undefined;
    const result = await response.json().catch(() => null);
    if (response.ok && result !== null) return result;
    const error = new Error(result?.message ?? `Resposta inválida do servidor (${response.status}).`);
    error.fields = result?.fieldErrors ?? {};
    throw error;
}
