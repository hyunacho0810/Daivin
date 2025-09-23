plugins {
	java
	id("org.springframework.boot") version "3.5.5"
	id("io.spring.dependency-management") version "1.1.7"
}

group = "com.daivin"
version = "0.0.1-SNAPSHOT"
description = "AiInterview project for Spring Boot"

java {
	toolchain {
		languageVersion = JavaLanguageVersion.of(17)
	}
}

configurations {
	compileOnly {
		extendsFrom(configurations.annotationProcessor.get())
	}
}

repositories {
	mavenCentral()
}

sourceSets {
	create("integrationTest") {
		java.srcDir("src/integrationTest/java")
		resources.srcDir("src/integrationTest/resources")
		compileClasspath += sourceSets["main"].output + configurations.getByName("testRuntimeClasspath")
		runtimeClasspath += output + compileClasspath
	}
}

configurations {
	getByName("integrationTestImplementation").extendsFrom(getByName("testImplementation"))
	getByName("integrationTestRuntimeOnly").extendsFrom(getByName("testRuntimeOnly"))
}

dependencies {
	implementation("org.springframework.boot:spring-boot-starter-actuator")
	implementation("org.springframework.boot:spring-boot-starter-cache")
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-data-redis")
	implementation("org.springframework.boot:spring-boot-starter-oauth2-client")
	implementation("org.springframework.boot:spring-boot-starter-security")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-web")
	implementation("org.flywaydb:flyway-core")
	implementation("org.flywaydb:flyway-mysql")
	compileOnly("org.projectlombok:lombok")
	developmentOnly("org.springframework.boot:spring-boot-devtools")
	runtimeOnly("com.mysql:mysql-connector-j")
	annotationProcessor("org.springframework.boot:spring-boot-configuration-processor")
	annotationProcessor("org.projectlombok:lombok")
	testImplementation("org.springframework.boot:spring-boot-starter-test")
	testImplementation("org.springframework.security:spring-security-test")
	testImplementation("org.springframework.boot:spring-boot-testcontainers")
	testImplementation("org.testcontainers:junit-jupiter:1.20.3")
	testImplementation("org.testcontainers:mysql:1.20.3")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
	// JWT
	implementation("io.jsonwebtoken:jjwt-api:0.11.5")
	runtimeOnly("io.jsonwebtoken:jjwt-impl:0.11.5")
	runtimeOnly("io.jsonwebtoken:jjwt-jackson:0.11.5")

	// AWS SDK v2 (S3)
	implementation(platform("software.amazon.awssdk:bom:2.25.53"))
	implementation("software.amazon.awssdk:s3")

	// AWS CloudFront URL signer (SDK v1 utility)
	implementation("com.amazonaws:aws-java-sdk-cloudfront:1.12.742")
}

tasks.withType<Test> {
	useJUnitPlatform()
	systemProperty("spring.profiles.active", System.getProperty("spring.profiles.active") ?: "test")
}

val integrationTest by tasks.registering(Test::class) {
	description = "Runs integration tests."
	group = "verification"
	testClassesDirs = sourceSets["integrationTest"].output.classesDirs
	classpath = sourceSets["integrationTest"].runtimeClasspath
	useJUnitPlatform()
	systemProperty("spring.profiles.active", "integration")
}

tasks.named("check") {
	dependsOn(integrationTest)
}

tasks.named<ProcessResources>("processIntegrationTestResources") {
	duplicatesStrategy = DuplicatesStrategy.EXCLUDE
}
