CREATE TABLE accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 100),
    type TEXT NOT NULL CHECK(type IN ('CASH','BANK','SAVINGS','OTHER')),
    opening_balance_minor INTEGER NOT NULL CHECK(abs(opening_balance_minor) <= 99999999999999),
    balance_minor INTEGER NOT NULL CHECK(typeof(balance_minor) = 'integer'),
    icon TEXT NOT NULL,
    color TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0 CHECK(is_default IN (0,1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 100),
    type TEXT NOT NULL CHECK(type IN ('INCOME','EXPENSE')),
    icon TEXT NOT NULL,
    color TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0 CHECK(is_default IN (0,1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(id,type)
);

CREATE TABLE transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount_minor INTEGER NOT NULL CHECK(amount_minor BETWEEN 1 AND 99999999999999),
    type TEXT NOT NULL CHECK(type IN ('INCOME','EXPENSE')),
    account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
    category_id INTEGER NOT NULL,
    date TEXT NOT NULL CHECK(date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
    note TEXT CHECK(length(note) <= 500),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(category_id,type) REFERENCES categories(id,type) ON DELETE RESTRICT ON UPDATE RESTRICT
);

CREATE INDEX transactions_by_date ON transactions(date DESC,id DESC);
CREATE INDEX transactions_by_account ON transactions(account_id,date DESC,id DESC);
CREATE INDEX transactions_by_category ON transactions(category_id,type,date DESC,id DESC);
