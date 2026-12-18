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

.PHONY: deploy

# Needs the environment variables SSH_PRIVATE_KEY, SSH_KNOWN_HOSTS, SSH_HOST, SSH_USER,
# REGISTRY_USER and REGISTRY_TOKEN (set by the workflow)
deploy:
	@set -eu; \
	KEY="$${RUNNER_TEMP:-/tmp}/ci_deploy"; \
	KNOWN_HOSTS="$${RUNNER_TEMP:-/tmp}/known_hosts"; \
	trap 'rm -f "$$KEY" "$$KNOWN_HOSTS"' EXIT; \
	printf '%s\n' "$$SSH_PRIVATE_KEY" > "$$KEY"; \
	chmod 600 "$$KEY"; \
	printf '%s\n' "$$SSH_KNOWN_HOSTS" > "$$KNOWN_HOSTS"; \
	SSH_OPTS="-i $$KEY -o IdentitiesOnly=yes -o UserKnownHostsFile=$$KNOWN_HOSTS -o StrictHostKeyChecking=yes"; \
	SERVER="$$SSH_USER@$$SSH_HOST"; \
	ssh $$SSH_OPTS "$$SERVER" 'mkdir -p ~/grade-compass'; \
	scp $$SSH_OPTS deploy/compose.yaml "$$SERVER:grade-compass/compose.yaml"; \
	echo "$$REGISTRY_TOKEN" | ssh $$SSH_OPTS "$$SERVER" "docker login $(REGISTRY) -u $$REGISTRY_USER --password-stdin"; \
	ssh $$SSH_OPTS "$$SERVER" "cd ~/grade-compass && export BACKEND_IMAGE=$(IMAGE):$(TAG) && docker compose pull backend && docker compose up -d && docker image prune -af"
