import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
}

android {
    namespace = "com.quicknotes.app"
    compileSdk {
        version = release(37) { minorApiLevel = 2 }
    }

    defaultConfig {
        applicationId = "com.quicknotes.app"
        minSdk = 26
        targetSdk = 36
        versionCode = 10
        versionName = "1.0"
    }

    // The key stays out of git. Without it a release build comes out unsigned.
    val key = rootProject.file("signing/key.properties").takeIf { it.exists() }
        ?.let { file -> Properties().apply { file.inputStream().use(::load) } }
    signingConfigs {
        if (key != null) create("own") {
            storeFile = rootProject.file("signing/" + key.getProperty("file"))
            storePassword = key.getProperty("password")
            keyAlias = key.getProperty("alias")
            keyPassword = key.getProperty("password")
        }
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.findByName("own")
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    testOptions { unitTests.isIncludeAndroidResources = true }
}

dependencies {
    implementation(project(":core"))
    implementation(libs.activity)
    implementation(libs.core.ktx)
    implementation(libs.coroutines)
    implementation(libs.webkit)

    testImplementation(libs.androidx.junit)
    testImplementation(libs.robolectric)
}
