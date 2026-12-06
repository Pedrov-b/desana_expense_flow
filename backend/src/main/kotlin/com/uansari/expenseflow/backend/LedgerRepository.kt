package com.uansari.expenseflow.backend

import com.uansari.expenseflow.domain.model.TransactionType
import java.math.BigInteger
import java.sql.Connection
import java.sql.ResultSet
import java.time.Instant
import java.time.YearMonth

internal class LedgerRepository(private val db: Database) {
    suspend fun transaction(id: Long) = db.read { it.transaction(id).view }

    suspend fun create(input: TransactionInput) = db.write { connection ->
        val balance = connection.validateLinks(input)
        val now = Instant.now().toString()
        connection.execute(
            """INSERT INTO transactions(amount_minor,type,account_id,category_id,date,note,created_at,updated_at)
                VALUES (?,?,?,?,?,?,?,?)""",
            input.amount, input.type.name, input.accountId, input.categoryId, input.date.toString(), input.note, now, now
        )
        val id = connection.insertedId()
        connection.setBalance(input.accountId, balance, effect(input.amount, input.type), now)
        connection.transaction(id).view
    }

    suspend fun update(id: Long, input: TransactionInput) = db.write { connection ->
        val old = connection.transaction(id)
        val newBalance = connection.validateLinks(input)
        val now = Instant.now().toString()
        val reverse = -effect(old.amount, TransactionType.valueOf(old.view.type))
        val apply = effect(input.amount, input.type)
        if (old.view.accountId == input.accountId) {
            connection.setBalance(input.accountId, newBalance, reverse + apply, now)
        } else {
            val oldAccount = old.view.accountId
            connection.setBalance(oldAccount, checkNotNull(connection.balance(oldAccount)), reverse, now)
            connection.setBalance(input.accountId, newBalance, apply, now)
        }
        connection.execute(
            """UPDATE transactions SET amount_minor=?,type=?,account_id=?,category_id=?,date=?,note=?,updated_at=?
                WHERE id=?""",
            input.amount, input.type.name, input.accountId, input.categoryId, input.date.toString(), input.note, now, id
        )
        connection.transaction(id).view
    }

    suspend fun delete(id: Long) = db.write { connection ->
        val old = connection.transaction(id)
        val account = old.view.accountId
        connection.setBalance(
            account, checkNotNull(connection.balance(account)), -effect(old.amount, TransactionType.valueOf(old.view.type)),
            Instant.now().toString()
        )
        connection.execute("DELETE FROM transactions WHERE id=?", id)
    }

    suspend fun transactions(filter: TransactionFilter) = db.read { connection ->
        val pairs = listOfNotNull<Pair<String, Any>>(
            filter.type?.let { "type=?" to it.name },
            filter.accountId?.let { "account_id=?" to it },
            filter.categoryId?.let { "category_id=?" to it },
            filter.from?.let { "date>=?" to it.toString() },
            filter.to?.let { "date<=?" to it.toString() }
        )
        val where = if (pairs.isEmpty()) "" else pairs.joinToString(" AND ", prefix = " WHERE ") { it.first }
        val parameters = pairs.map { it.second }.toTypedArray()
        val total = connection.query("SELECT count(*) FROM transactions$where", *parameters) { it.getLong(1) }.single()
        val items = connection.query(
            "SELECT * FROM transactions$where ORDER BY date DESC,id DESC LIMIT ? OFFSET ?",
            *parameters, filter.limit, filter.offset
        ) { readTransaction(it).view }
        TransactionPage(items, total, filter.limit, filter.offset)
    }

    suspend fun dashboard(month: YearMonth, currency: String) = db.read { connection ->
        val total = connection.sumMoney("SELECT balance_minor FROM accounts")
        val monthStart = month.atDay(1).toString()
        val monthEnd = month.atEndOfMonth().toString()
        val monthlySql = "SELECT amount_minor FROM transactions WHERE type=? AND date BETWEEN ? AND ?"
        val recent = connection.query("SELECT * FROM transactions ORDER BY date DESC,id DESC LIMIT 10") {
            readTransaction(it).view
        }
        Dashboard(
            month.toString(), currency, money(total),
            money(connection.sumMoney(monthlySql, "INCOME", monthStart, monthEnd)),
            money(connection.sumMoney(monthlySql, "EXPENSE", monthStart, monthEnd)), recent
        )
    }

    private fun Connection.sumMoney(sql: String, vararg fields: String): BigInteger =
        prepareStatement(sql).use { statement ->
            fields.forEachIndexed { index, value -> statement.setString(index + 1, value) }
            statement.executeQuery().use { rows ->
                var total = BigInteger.ZERO
                while (rows.next()) total += BigInteger.valueOf(rows.getLong(1))
                total
            }
        }

    private fun Connection.validateLinks(input: TransactionInput): Long {
        val balance = balance(input.accountId) ?: invalid("accountId", "Conta inexistente.")
        val category = query("SELECT type FROM categories WHERE id=?", input.categoryId) { it.getString(1) }
            .singleOrNull() ?: invalid("categoryId", "Categoria inexistente.")
        if (category != input.type.name) invalid("categoryId", "Selecione uma categoria compatível com o tipo.")
        return balance
    }

    private fun Connection.balance(id: Long): Long? =
        query("SELECT balance_minor FROM accounts WHERE id=?", id) { it.getLong(1) }.singleOrNull()

    private fun Connection.setBalance(id: Long, balance: Long, delta: Long, updatedAt: String) {
        val newBalance = try {
            Math.addExact(balance, delta)
        } catch (_: ArithmeticException) {
            conflict("A operação ultrapassa o limite de saldo da conta.")
        }
        execute("UPDATE accounts SET balance_minor=?,updated_at=? WHERE id=?", newBalance, updatedAt, id)
    }

    private fun effect(amount: Long, type: TransactionType) = when (type) {
        TransactionType.INCOME -> amount
        TransactionType.EXPENSE -> -amount
    }

    private fun Connection.transaction(id: Long): StoredTransaction =
        query("SELECT * FROM transactions WHERE id=?", id, row = ::readTransaction).singleOrNull() ?: notFound()

    private fun readTransaction(row: ResultSet): StoredTransaction {
        val amount = row.getLong("amount_minor")
        return StoredTransaction(
            amount,
            TransactionView(
                row.getLong("id"), money(amount), row.getString("type"), row.getLong("account_id"),
                row.getLong("category_id"), row.getString("date"), row.getString("note"),
                row.getString("created_at"), row.getString("updated_at")
            )
        )
    }

    private data class StoredTransaction(val amount: Long, val view: TransactionView)
}
