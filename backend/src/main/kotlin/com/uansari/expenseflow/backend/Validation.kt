package com.uansari.expenseflow.backend

import com.uansari.expenseflow.domain.model.AccountType
import com.uansari.expenseflow.domain.model.TransactionType
import io.ktor.http.ContentType
import io.ktor.server.application.ApplicationCall
import io.ktor.server.request.contentType
import io.ktor.server.request.receiveChannel
import io.ktor.utils.io.readRemaining
import kotlinx.io.readByteArray
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import java.math.BigDecimal
import java.nio.ByteBuffer
import java.nio.charset.CharacterCodingException
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.DateTimeParseException

private const val MAX_JSON_BYTES = 65_536L
private const val MAX_MINOR = 99_999_999_999_999L
private val decimal = Regex("-?[0-9]{1,12}(\\.[0-9]{1,2})?")
private val civilDate = Regex("[0-9]{4}-[0-9]{2}-[0-9]{2}")
private val civilMonth = Regex("[0-9]{4}-[0-9]{2}")
private val hexColor = Regex("#[0-9A-Fa-f]{6}")
private val numericId = Regex("[0-9]+")
private val metadataFields = setOf("name", "type", "icon", "color")
private val transactionFields = setOf("amount", "type", "accountId", "categoryId", "date", "note")

private suspend fun ApplicationCall.jsonBody(allowed: Set<String>): JsonObject {
    if (request.contentType().withoutParameters() != ContentType.Application.Json) {
        fail(415, "UNSUPPORTED_MEDIA_TYPE", "Use Content-Type application/json.")
    }
    val raw = receiveChannel().readRemaining(MAX_JSON_BYTES + 1).readByteArray()
    if (raw.size > MAX_JSON_BYTES) fail(413, "PAYLOAD_TOO_LARGE", "O limite do corpo JSON é 64 KiB.")
    val parsed = try {
        val text = Charsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(raw)).toString()
        Json.parseToJsonElement(text) as? JsonObject
    } catch (_: SerializationException) {
        null
    } catch (_: CharacterCodingException) {
        null
    } ?: fail(400, "INVALID_JSON", "Envie um objeto JSON válido.")
    (parsed.keys - allowed).firstOrNull()?.let { invalid(it, "Campo não permitido.") }
    return parsed
}

private fun JsonObject.string(field: String): String =
    (get(field) as? JsonPrimitive)?.takeIf { it.isString }?.content
        ?: invalid(field, "Informe um texto válido.")

private fun JsonObject.link(field: String): Long {
    val value = (get(field) as? JsonPrimitive)?.takeUnless { it.isString || it.content.startsWith('0') }
        ?: invalid(field, "Informe um ID numérico positivo.")
    return idValue(field, value.content)
}

private fun idValue(field: String, raw: String?): Long =
    raw?.takeIf(numericId::matches)?.toLongOrNull()?.takeIf { it > 0 }
        ?: invalid(field, "Informe um ID inteiro positivo.")

private fun decimalValue(field: String, raw: String, positive: Boolean = false): Long {
    val value = raw.takeIf(decimal::matches)?.let { BigDecimal(it).movePointRight(2).longValueExact() }
        ?: invalid(field, "Informe um decimal com até 12 dígitos inteiros e duas casas decimais.")
    if (value !in -MAX_MINOR..MAX_MINOR || (positive && value <= 0)) {
        invalid(field, "Informe um valor positivo de até 999999999999.99.")
    }
    return value
}

private fun dateValue(field: String, raw: String): LocalDate =
    try {
        if (!civilDate.matches(raw) || raw.startsWith("0000")) invalid(field, "Use uma data válida em AAAA-MM-DD.")
        LocalDate.parse(raw)
    } catch (_: DateTimeParseException) {
        invalid(field, "Use uma data válida em AAAA-MM-DD.")
    }

private inline fun <reified T : Enum<T>> enumValue(field: String, raw: String): T =
    enumValues<T>().firstOrNull { it.name == raw } ?: invalid(field, "Valor inválido.")

private fun JsonObject.field(key: String, required: Boolean): String? =
    if (required || containsKey(key)) string(key).trim() else null

private inline fun <reified T : Enum<T>> JsonObject.metadata(required: Boolean): Metadata<T> {
    val name = field("name", required)
    if (name != null && name.length !in 1..100) invalid("name", "Informe um nome de 1 a 100 caracteres.")
    val icon = field("icon", required)
    if (icon != null && (icon.length !in 1..24 || icon.any { it.isISOControl() || it in "<>&" })) {
        invalid("icon", "Informe um símbolo ou texto de até 24 caracteres.")
    }
    val color = field("color", required)
    if (color != null && !hexColor.matches(color)) invalid("color", "Use uma cor hexadecimal #RRGGBB.")
    return Metadata(name, field("type", required)?.let { enumValue<T>("type", it) }, icon, color?.uppercase())
}

internal suspend fun ApplicationCall.newAccount(): NewAccount {
    val body = jsonBody(metadataFields + "openingBalance")
    return NewAccount(
        body.metadata(required = true),
        if ("openingBalance" in body) decimalValue("openingBalance", body.string("openingBalance")) else 0L
    )
}

internal suspend fun ApplicationCall.accountChanges(): Metadata<AccountType> =
    jsonBody(metadataFields).metadata(required = false)

internal suspend fun ApplicationCall.categoryInput(required: Boolean): Metadata<TransactionType> =
    jsonBody(metadataFields).metadata(required)

internal suspend fun ApplicationCall.transactionInput(): TransactionInput {
    val body = jsonBody(transactionFields)
    val note = if (body["note"] != null && body["note"] != JsonNull) body.string("note").trim() else null
    if (note != null && note.length > 500) invalid("note", "A nota pode ter até 500 caracteres.")
    return TransactionInput(
        decimalValue("amount", body.string("amount"), positive = true),
        enumValue<TransactionType>("type", body.string("type")), body.link("accountId"), body.link("categoryId"),
        dateValue("date", body.string("date")), note?.takeIf(String::isNotEmpty)
    )
}

internal fun ApplicationCall.resourceId(): Long = idValue("id", parameters["id"])

internal fun ApplicationCall.categoryType(): TransactionType? =
    request.queryParameters["type"]?.let { enumValue<TransactionType>("type", it) }

internal fun ApplicationCall.transactionFilter(): TransactionFilter {
    val query = request.queryParameters
    val from = query["from"]?.let { dateValue("from", it) }
    val to = query["to"]?.let { dateValue("to", it) }
    if (from != null && to != null && from > to) invalid("to", "A data final deve ser igual ou posterior à inicial.")
    fun range(field: String, default: Int, allowed: IntRange): Int =
        query[field]?.let { raw ->
            raw.takeIf(numericId::matches)?.toIntOrNull()?.takeIf { it in allowed }
                ?: invalid(field, "O valor deve estar entre ${allowed.first} e ${allowed.last}.")
        } ?: default

    return TransactionFilter(
        categoryType(), query["accountId"]?.let { idValue("accountId", it) },
        query["categoryId"]?.let { idValue("categoryId", it) }, from, to,
        range("limit", 50, 1..100), range("offset", 0, 0..Int.MAX_VALUE)
    )
}

internal fun ApplicationCall.selectedMonth(default: YearMonth): YearMonth {
    val raw = request.queryParameters["month"] ?: return default
    try {
        if (!civilMonth.matches(raw) || raw.startsWith("0000")) invalid("month", "Use o formato AAAA-MM.")
        return YearMonth.parse(raw)
    } catch (_: DateTimeParseException) {
        invalid("month", "Informe um mês válido no formato AAAA-MM.")
    }
}
