plugins {
    application
    alias(libs.plugins.kotlin.jvm)
    alias(libs.plugins.kotlin.serialization)
}

java {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
}

kotlin {
    compilerOptions.jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
}

val swaggerUi by configurations.creating {
    isCanBeConsumed = false
    isTransitive = false
}

dependencies {
    val ktor = "3.3.3"
    implementation(project(":domain"))
    implementation(libs.coroutines.core)
    implementation("io.ktor:ktor-server-netty:$ktor")
    implementation("io.ktor:ktor-server-content-negotiation:$ktor")
    implementation("io.ktor:ktor-server-status-pages:$ktor")
    implementation("io.ktor:ktor-serialization-kotlinx-json:$ktor")
    runtimeOnly("org.xerial:sqlite-jdbc:3.51.1.0")
    swaggerUi("org.webjars:swagger-ui:5.30.3")
    runtimeOnly("ch.qos.logback:logback-classic:1.5.22")
}

application {
    mainClass.set("com.uansari.expenseflow.backend.ApplicationKt")
}

tasks.named<JavaExec>("run") {
    workingDir(rootProject.projectDir)
}

tasks.processResources {
    from(rootProject.layout.projectDirectory.dir("web")) {
        into("public")
    }
    from({ swaggerUi.map { zipTree(it) } }) {
        include("META-INF/resources/webjars/swagger-ui/*/swagger-ui.css")
        include("META-INF/resources/webjars/swagger-ui/*/swagger-ui-bundle.js")
        eachFile { path = "swagger-assets/$name" }
        includeEmptyDirs = false
    }
}
