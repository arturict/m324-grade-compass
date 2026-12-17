# Hier erstellt ihr alle Befehle damit die komplette Entwicklungsumgebung, installiert und gestartet werden kann
# Die einzelnen Schrite um die Anwedungen zu starten findet ihr im README.md

.PHONY: test clean compile checkstyle pmd spotbugs eslint linting
.PHONY: frontend-install frontend-test frontend-build frontend-check

test:
	mvn -f backend/pom.xml test

clean:
	mvn -f backend/pom.xml clean

compile:
	mvn -B -f backend/pom.xml compile

checkstyle:
	mvn -B -f backend/pom.xml checkstyle:check

pmd: compile
	mvn -B -f backend/pom.xml pmd:check

spotbugs: compile
	mvn -B -f backend/pom.xml spotbugs:check

frontend-install:
	cd frontend && npm ci

frontend-test: frontend/node_modules
	cd frontend && npm test -- --watch=false

frontend-build:
	cd frontend && npm run build

frontend-check: eslint frontend-test frontend-build

frontend/node_modules: frontend/package.json frontend/package-lock.json
	cd frontend && npm ci

eslint: frontend/node_modules
	cd frontend && npm run lint

linting: checkstyle pmd spotbugs eslint
.PHONY: native-deps native image registry-login push

REGISTRY   ?= ghcr.io
REPOSITORY ?= $(shell echo "$${GITHUB_REPOSITORY:-local/m324-grade-compass}" | tr '[:upper:]' '[:lower:]')
IMAGE      ?= $(REGISTRY)/$(REPOSITORY)/backend
TAG        ?= $(or $(GITHUB_SHA),local)
DB_URL     ?= jdbc:postgresql://localhost:5432/gcdb
DB_USER    ?= gcdbUser

# libz.a is needed to link zlib statically (--static-nolibc), Ubuntu / Debian only
native-deps:
	sudo apt-get update && sudo apt-get install -y zlib1g-dev

native:
	mvn -B -f backend/pom.xml -Pnative native:compile -DskipTests

image: native
	docker build backend \
		--build-arg DB_URL=$(DB_URL) \
		--build-arg DB_USER=$(DB_USER) \
		--label org.opencontainers.image.source="https://github.com/$(REPOSITORY)" \
		-t $(IMAGE):$(TAG) \
		-t $(IMAGE):latest

registry-login:
	@echo "$$REGISTRY_TOKEN" | docker login $(REGISTRY) -u "$$REGISTRY_USER" --password-stdin

push: registry-login
	docker push $(IMAGE):$(TAG)
	docker push $(IMAGE):latest
