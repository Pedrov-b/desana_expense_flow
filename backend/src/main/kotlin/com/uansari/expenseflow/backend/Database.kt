package com.uansari.expenseflow.backend

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.nio.file.Files
import java.nio.file.Path
import java.sql.Connection
import java.sql.DriverManager
import java.sql.ResultSet
import java.time.Instant
import java.util.Properties

internal class Database(path: Path) {
    private val file = path.toAbsolutePath().normalize()
    private val url = "jdbc:sqlite:${file.toUri()}"
    private val migrations = listOf("V001__initial.sql", "V002__seed.sql")

    fun initialize() {
        Files.createDirectories(file.parent)
        connect().use { connection ->
            connection.createStatement().use { it.execute("PRAGMA journal_mode = WAL") }
        }
        transaction(write = true) { connection ->
            connection.execute("""
                CREATE TABLE IF NOT EXISTS schema_migrations (
                    version TEXT PRIMARY KEY,
                    applied_at TEXT NOT NULL
                )
            """.trimIndent())
            val applied = connection.query("SELECT version FROM schema_migrations") { it.getString(1) }
            val knownVersions = migrations.map { it.substringBefore("__") }
            check(applied.toSet() == knownVersions.take(applied.size).toSet()) {
                "Histórico de migrações incompatível com esta versão do ExpenseFlow."
            }
            for (migration in migrations.drop(applied.size)) {
                val script = checkNotNull(javaClass.getResourceAsStream("/db/migrations/$migration")) {
                    "Migração ausente: $migration"
                }.bufferedReader(Charsets.UTF_8).use { it.readText() }
                // Each bundled migration uses semicolons only between SQL statements.
                script.split(';').map(String::trim).filter(String::isNotEmpty).forEach { connection.execute(it) }
                connection.execute(
                    "INSERT INTO schema_migrations(version, applied_at) VALUES (?,?)",
                    migration.substringBefore("__"), Instant.now().toString()
                )
            }
        }
    }

    suspend fun <T> read(block: (Connection) -> T): T =
        withContext(Dispatchers.IO) { transaction(write = false, block) }

    suspend fun <T> write(block: (Connection) -> T): T =
        withContext(Dispatchers.IO) { transaction(write = true, block) }

    private fun connect(write: Boolean = false): Connection {
        val config = Properties().apply {
            setProperty("foreign_keys", "true")
            setProperty("busy_timeout", "5000")
            setProperty("transaction_mode", if (write) "IMMEDIATE" else "DEFERRED")
        }
        return DriverManager.getConnection(url, config)
    }

    private fun <T> transaction(write: Boolean, block: (Connection) -> T): T =
        connect(write).use { connection ->
            connection.autoCommit = false
            try {
                val result = block(connection)
                // SQLite JDBC starts another transaction after commit(), which would acquire a new write lock.
                connection.autoCommit = true
                result
            } catch (failure: Throwable) {
                runCatching { connection.rollback() }.exceptionOrNull()?.let(failure::addSuppressed)
                throw failure
            }
        }
}

internal fun Connection.execute(sql: String, vararg fields: Any?): Int =
    prepareStatement(sql).use { statement ->
        fields.forEachIndexed { index, value -> statement.setObject(index + 1, value) }
        statement.executeUpdate()
    }

internal fun <T> Connection.query(sql: String, vararg fields: Any?, row: (ResultSet) -> T): List<T> =
    prepareStatement(sql).use { statement ->
        fields.forEachIndexed { index, value -> statement.setObject(index + 1, value) }
        statement.executeQuery().use { result ->
            buildList { while (result.next()) add(row(result)) }
        }
    }

internal fun Connection.insertedId(): Long = query("SELECT last_insert_rowid()") { it.getLong(1) }.single()
