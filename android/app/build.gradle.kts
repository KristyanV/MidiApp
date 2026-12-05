plugins {
    id("com.android.application")
}

android {
    namespace = "com.kristyanv.midiapp"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.kristyanv.midiapp"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.0"
    }

    sourceSets {
        getByName("main") {
            assets {
                srcDir(rootProject.file("../"))
                include(
                    "index.html",
                    "app.js",
                    "style.css",
                    "manifest.webmanifest",
                    "service-worker.js",
                    "icon.svg",
                    "Acoustic Drum Kit/**"
                )
            }
        }
    }
}

dependencies {
    implementation("androidx.webkit:webkit:1.12.1")
}
