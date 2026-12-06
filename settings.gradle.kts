pluginManagement {
    repositories {
        if (!providers.gradleProperty("webOnly").isPresent) {
            google {
                content {
                    includeGroupByRegex("com\\.android.*")
                    includeGroupByRegex("com\\.google.*")
                    includeGroupByRegex("androidx.*")
                }
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        if (!providers.gradleProperty("webOnly").isPresent) {
            google()
        }
        mavenCentral()
    }
}

rootProject.name = "ExpenseFlow"
include(":domain", ":backend")
if (!providers.gradleProperty("webOnly").isPresent) {
    include(":app")
}
