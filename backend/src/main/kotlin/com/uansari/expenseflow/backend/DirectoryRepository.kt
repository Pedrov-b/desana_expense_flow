package com.uansari.expenseflow.backend

import com.uansari.expenseflow.domain.model.AccountType
import com.uansari.expenseflow.domain.model.TransactionType
import java.sql.Connection
import java.sql.ResultSet
import java.time.Instant

internal class DirectoryRepository(private val db: Database) {
    suspend fun accounts() = db.read { connection ->
        connection.query("SELECT * FROM accounts ORDER BY id", row = ::accountView)
    }

    suspend fun account(id: Long) = db.read { it.account(id) }

    suspend fun createAccount(input: NewAccount) = db.write { connection ->
        val (name, type, icon, color) = input.metadata
        val now = Instant.now().toString()
        val opening = input.openingBalance
        connection.execute(
            """INSERT INTO accounts(name,type,icon,color,opening_balance_minor,balance_minor,created_at,updated_at)
                VALUES (?,?,?,?,?,?,?,?)""",
            name, checkNotNull(type).name, icon, color, opening, opening, now, now
        )
        connection.account(connection.insertedId())
    }

    suspend fun updateAccount(id: Long, changes: Metadata<AccountType>) = db.write { connection ->
        val current = connection.account(id)
        connection.execute(
            "UPDATE accounts SET name=?,type=?,icon=?,color=?,updated_at=? WHERE id=?",
            changes.name ?: current.name, changes.type?.name ?: current.type,
            changes.icon ?: current.icon, changes.color ?: current.color, Instant.now().toString(), id
        )
        connection.account(id)
    }

    suspend fun deleteAccount(id: Long) = db.write { connection ->
        if (connection.account(id).isDefault) conflict("Uma conta padrão não pode ser excluída.")
        if (connection.hasAccountTransactions(id)) conflict("A conta possui transações vinculadas.")
        connection.execute("DELETE FROM accounts WHERE id=?", id)
    }

    suspend fun categories(type: TransactionType?) = db.read { connection ->
        if (type == null) connection.query("SELECT * FROM categories ORDER BY id", row = ::categoryView)
        else connection.query("SELECT * FROM categories WHERE type=? ORDER BY id", type.name, row = ::categoryView)
    }

    suspend fun category(id: Long) = db.read { it.category(id) }

    suspend fun createCategory(input: Metadata<TransactionType>) = db.write { connection ->
        val (name, type, icon, color) = input
        val now = Instant.now().toString()
        connection.execute(
            "INSERT INTO categories(name,type,icon,color,created_at,updated_at) VALUES (?,?,?,?,?,?)",
            name, checkNotNull(type).name, icon, color, now, now
        )
        connection.category(connection.insertedId())
    }

    suspend fun updateCategory(id: Long, changes: Metadata<TransactionType>) = db.write { connection ->
        val current = connection.category(id)
        val type = changes.type?.name ?: current.type
        if (type != current.type && connection.hasCategoryTransactions(id)) {
            conflict("O tipo de uma categoria vinculada a transações não pode ser alterado.")
        }
        connection.execute(
            "UPDATE categories SET name=?,type=?,icon=?,color=?,updated_at=? WHERE id=?",
            changes.name ?: current.name, type, changes.icon ?: current.icon, changes.color ?: current.color,
            Instant.now().toString(), id
        )
        connection.category(id)
    }

    suspend fun deleteCategory(id: Long) = db.write { connection ->
        if (connection.category(id).isDefault) conflict("Uma categoria padrão não pode ser excluída.")
        if (connection.hasCategoryTransactions(id)) conflict("A categoria possui transações vinculadas.")
        connection.execute("DELETE FROM categories WHERE id=?", id)
    }

    private fun Connection.account(id: Long): AccountView =
        query("SELECT * FROM accounts WHERE id=?", id, row = ::accountView).singleOrNull() ?: notFound()

    private fun Connection.category(id: Long): CategoryView =
        query("SELECT * FROM categories WHERE id=?", id, row = ::categoryView).singleOrNull() ?: notFound()

    private fun Connection.hasAccountTransactions(id: Long) =
        query("SELECT 1 FROM transactions WHERE account_id=? LIMIT 1", id) { it.getInt(1) }.isNotEmpty()

    private fun Connection.hasCategoryTransactions(id: Long) =
        query("SELECT 1 FROM transactions WHERE category_id=? LIMIT 1", id) { it.getInt(1) }.isNotEmpty()

    private fun accountView(row: ResultSet) = AccountView(
        row.getLong("id"), row.getString("name"), row.getString("type"),
        money(row.getLong("opening_balance_minor")), money(row.getLong("balance_minor")),
        row.getString("icon"), row.getString("color"), row.getBoolean("is_default"),
        row.getString("created_at"), row.getString("updated_at")
    )

    private fun categoryView(row: ResultSet) = CategoryView(
        row.getLong("id"), row.getString("name"), row.getString("type"),
        row.getString("icon"), row.getString("color"), row.getBoolean("is_default"),
        row.getString("created_at"), row.getString("updated_at")
    )
}
