package com.uansari.expenseflow.backend

import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.serialization.kotlinx.json.json
import io.ktor.server.application.Application
import io.ktor.server.application.ApplicationCall
import io.ktor.server.application.ApplicationCallPipeline
import io.ktor.server.application.call
import io.ktor.server.application.install
import io.ktor.server.application.log
import io.ktor.server.engine.embeddedServer
import io.ktor.server.http.content.staticResources
import io.ktor.server.netty.Netty
import io.ktor.server.plugins.BadRequestException
import io.ktor.server.plugins.contentnegotiation.ContentNegotiation
import io.ktor.server.plugins.statuspages.StatusPages
import io.ktor.server.request.host
import io.ktor.server.request.path
import io.ktor.server.response.respond
import io.ktor.server.response.respondText
import io.ktor.server.routing.Route
import io.ktor.server.routing.delete
import io.ktor.server.routing.get
import io.ktor.server.routing.patch
import io.ktor.server.routing.post
import io.ktor.server.routing.put
import io.ktor.server.routing.route
import io.ktor.server.routing.routing
import kotlinx.coroutines.CancellationException
import kotlinx.serialization.json.Json
import java.nio.file.Path
import java.sql.SQLException
import java.time.YearMonth
import java.time.ZoneId

fun main() {
    val config = ServerConfig.fromEnvironment()
    val db = Database(config.database)
    db.initialize()
    embeddedServer(Netty, host = config.host, port = config.port) {
        expenseFlow(config, db)
    }.start(wait = true)
}

private data class ServerConfig(
    val host: String, val port: Int, val database: Path, val timezone: ZoneId, val currency: String
) {
    companion object {
        val localHosts = setOf("127.0.0.1", "localhost", "::1", "[::1]")

        fun fromEnvironment(): ServerConfig {
            val host = System.getenv("EXPENSEFLOW_HOST") ?: "127.0.0.1"
            require(host in localHosts - "[::1]") { "EXPENSEFLOW_HOST deve ser um endereço local." }
            val portText = System.getenv("EXPENSEFLOW_PORT") ?: "8080"
            val port = requireNotNull(portText.toIntOrNull()?.takeIf { it in 1..65535 }) {
                "EXPENSEFLOW_PORT deve ser um inteiro entre 1 e 65535."
            }
            val currency = System.getenv("EXPENSEFLOW_CURRENCY") ?: "BRL"
            require(currency == "BRL") { "EXPENSEFLOW_CURRENCY aceita apenas BRL." }
            val path = System.getenv("EXPENSEFLOW_DB_PATH") ?: "server-data/expenseflow.db"
            require(path.isNotBlank()) { "EXPENSEFLOW_DB_PATH está vazio." }
            val timezone = ZoneId.of(System.getenv("EXPENSEFLOW_TIMEZONE") ?: "America/Manaus")
            return ServerConfig(host, port, Path.of(path), timezone, currency)
        }
    }
}

private fun Application.expenseFlow(config: ServerConfig, db: Database) {
    val directory = DirectoryRepository(db)
    val ledger = LedgerRepository(db)
    install(ContentNegotiation) {
        json(Json { encodeDefaults = true })
    }
    val logger = log
    install(StatusPages) {
        exception<ApiFailure> { call, failure ->
            call.respond(HttpStatusCode.fromValue(failure.status), failure.body)
        }
        exception<BadRequestException> { call, _ ->
            call.respond(HttpStatusCode.BadRequest, ErrorBody("BAD_REQUEST", "Requisição inválida."))
        }
        exception<Throwable> { call, failure ->
            if (failure is CancellationException) throw failure
            logger.error("Falha inesperada ao processar requisição ({})", failure.javaClass.simpleName)
            call.respond(HttpStatusCode.InternalServerError, ErrorBody("INTERNAL_ERROR", "Falha interna."))
        }
    }
    intercept(ApplicationCallPipeline.Plugins) {
        val headers = call.response.headers
        headers.append("X-Content-Type-Options", "nosniff")
        headers.append("X-Frame-Options", "DENY")
        headers.append("Referrer-Policy", "no-referrer")
        val path = call.request.path()
        if (path == "/health" || path.startsWith("/api/")) headers.append(HttpHeaders.CacheControl, "no-store")
        val styles = if (path == "/docs") "'self' 'unsafe-inline'" else "'self'"
        headers.append(
            "Content-Security-Policy",
            "default-src 'self'; script-src 'self'; style-src $styles; img-src 'self' data:; object-src 'none'; " +
                "base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
        )
        if (call.request.host() !in ServerConfig.localHosts) {
            call.respond(HttpStatusCode.BadRequest, ErrorBody("INVALID_HOST", "Use um endereço local."))
            finish()
        }
    }
    routing {
        get("/health") {
            try {
                db.read { it.query("SELECT count(*) FROM schema_migrations") { row -> row.getInt(1) } }
            } catch (_: SQLException) {
                fail(503, "NOT_READY", "Banco de dados indisponível.")
            }
            call.respond(mapOf("status" to "ok"))
        }
        route("/api/v1") {
            directoryRoutes(directory)
            ledgerRoutes(ledger)
            get("/dashboard") {
                val month = call.selectedMonth(YearMonth.now(config.timezone))
                call.respond(ledger.dashboard(month, config.currency))
            }
            route("/{unmatched...}") {
                handle { notFound() }
            }
        }
        get("/openapi.yaml") {
            call.respondText(resourceText("/openapi.yaml"), ContentType.parse("application/yaml"))
        }
        get("/docs") {
            call.respondText(resourceText("/swagger/index.html"), ContentType.Text.Html)
        }
        staticResources("/swagger-assets", "swagger-assets", index = null)
        staticResources("/swagger", "swagger", index = null)
        staticResources("/css", "public.css", index = null)
        staticResources("/js", "public.js", index = null)
        get("/") {
            call.respondText(resourceText("/public/index.html"), ContentType.Text.Html)
        }
        for (page in listOf("index", "transactions", "accounts", "categories")) {
            get("/$page.html") {
                call.respondText(resourceText("/public/$page.html"), ContentType.Text.Html)
            }
        }
    }
}

private fun resourceText(path: String): String =
    checkNotNull(ServerConfig::class.java.getResourceAsStream(path)).bufferedReader(Charsets.UTF_8).use { it.readText() }

private suspend inline fun <reified T : Any> ApplicationCall.created(path: String, entity: T) {
    response.headers.append(HttpHeaders.Location, "/api/v1/$path")
    respond(HttpStatusCode.Created, entity)
}

private fun Route.directoryRoutes(repository: DirectoryRepository) {
    route("/accounts") {
        get { call.respond(Items(repository.accounts())) }
        post {
            val account = repository.createAccount(call.newAccount())
            call.created("accounts/${account.id}", account)
        }
        route("/{id}") {
            get { call.respond(repository.account(call.resourceId())) }
            patch { call.respond(repository.updateAccount(call.resourceId(), call.accountChanges())) }
            delete {
                repository.deleteAccount(call.resourceId())
                call.respond(HttpStatusCode.NoContent)
            }
        }
    }
    route("/categories") {
        get { call.respond(Items(repository.categories(call.categoryType()))) }
        post {
            val category = repository.createCategory(call.categoryInput(required = true))
            call.created("categories/${category.id}", category)
        }
        route("/{id}") {
            get { call.respond(repository.category(call.resourceId())) }
            patch { call.respond(repository.updateCategory(call.resourceId(), call.categoryInput(required = false))) }
            delete {
                repository.deleteCategory(call.resourceId())
                call.respond(HttpStatusCode.NoContent)
            }
        }
    }
}

private fun Route.ledgerRoutes(repository: LedgerRepository) {
    route("/transactions") {
        get { call.respond(repository.transactions(call.transactionFilter())) }
        post {
            val transaction = repository.create(call.transactionInput())
            call.created("transactions/${transaction.id}", transaction)
        }
        route("/{id}") {
            get { call.respond(repository.transaction(call.resourceId())) }
            put { call.respond(repository.update(call.resourceId(), call.transactionInput())) }
            delete {
                repository.delete(call.resourceId())
                call.respond(HttpStatusCode.NoContent)
            }
        }
    }
}
