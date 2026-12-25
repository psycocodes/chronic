plugins {
    id("com.android.application")
}

android {
    namespace = "dev.chronic.app"
    compileSdk {
        version = release(37)
    }

    defaultConfig {
        applicationId = "dev.chronic.app"
        minSdk = 26
        targetSdk = 36
        versionCode = 12
        versionName = "0.6.5"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    testImplementation("junit:junit:4.13.2")
}
