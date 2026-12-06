package com.uansari.expenseflow.backend

import com.uansari.expenseflow.domain.model.AccountType
import com.uansari.expenseflow.domain.model.TransactionType
import kotlinx.serialization.Serializable
import java.math.BigDecimal
import java.math.BigInteger
import java.time.LocalDate

@Serializable
internal data class AccountView(
    val id: Long, val name: String, val type: String, val openingBalance: String, val balance: String,
    val icon: String, val color: String, val isDefault: Boolean, val createdAt: String, val updatedAt: String
)

@Serializable
internal data class CategoryView(
    val id: Long, val name: String, val type: String, val icon: String, val color: String,
    val isDefault: Boolean, val createdAt: String, val updatedAt: String
)

@Serializable
internal data class TransactionView(
    val id: Long, val amount: String, val type: String, val accountId: Long, val categoryId: Long,
    val date: String, val note: String?, val createdAt: String, val updatedAt: String
)

@Serializable
internal data class TransactionPage(val items: List<TransactionView>, val total: Long, val limit: Int, val offset: Int)

@Serializable
internal data class Items<T>(val items: List<T>)

@Serializable
internal data class Dashboard(
    val month: String, val currency: String, val totalBalance: String,
    val monthlyIncome: String, val monthlyExpense: String, val recentTransactions: List<TransactionView>
)

@Serializable
internal data class ErrorBody(val code: String, val message: String, val fieldErrors: Map<String, String> = emptyMap())

internal class ApiFailure(val status: Int, val body: ErrorBody) : RuntimeException(body.message)

internal fun fail(status: Int, code: String, message: String): Nothing =
    throw ApiFailure(status, ErrorBody(code, message))

internal fun invalid(field: String, message: String): Nothing =
    throw ApiFailure(400, ErrorBody("VALIDATION_ERROR", "Dados inválidos.", mapOf(field to message)))

internal fun notFound(): Nothing = fail(404, "NOT_FOUND", "Recurso não encontrado.")
internal fun conflict(message: String): Nothing = fail(409, "CONFLICT", message)

internal data class Metadata<T>(val name: String? = null, val type: T? = null, val icon: String? = null, val color: String? = null)
internal data class NewAccount(val metadata: Metadata<AccountType>, val openingBalance: Long)

internal data class TransactionInput(
    val amount: Long, val type: TransactionType, val accountId: Long,
    val categoryId: Long, val date: LocalDate, val note: String?
)

internal data class TransactionFilter(
    val type: TransactionType? = null, val accountId: Long? = null, val categoryId: Long? = null,
    val from: LocalDate? = null, val to: LocalDate? = null, val limit: Int = 50, val offset: Int = 0
)

internal fun money(minor: Long): String = BigDecimal.valueOf(minor, 2).toPlainString()
internal fun money(minor: BigInteger): String = BigDecimal(minor, 2).toPlainString()
