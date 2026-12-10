#!/usr/bin/env kotlin

plugins {
    kotlin("jvm") version "2.1.0"
    application
}

val greeting: String by extra
dependencies {
    implementation("org.example:garden:1.0")
    testImplementation(kotlin("test"))
}

tasks.register("hello") {
    doLast { println("Hello, ${project.name}!") }
}
