# Hier erstellt ihr alle Befehle damit die komplette Entwicklungsumgebung, installiert und gestartet werden kann
# Die einzelnen Schrite um die Anwedungen zu starten findet ihr im README.md

# SONAR_TOKEN steht in .env (nicht im Git)
-include .env

SONAR_HOST_URL ?= http://sonarqube:9000
SONAR_NETWORK ?= sonar-net
SONAR_TOKEN ?=

IMAGE ?= grade-compass-backend
TAG ?= latest
CONTAINERS ?= notenkompass-backend notenkompass-backend-2 notenkompass-frontend

FRONTEND_IMAGE ?= grade-compass-frontend

.PHONY: test clean coverage linting docker docker-frontend docker-clean

test:
	cd backend && mvn test

clean:
	cd backend && mvn clean

coverage:
	mvn -f backend/pom.xml test
	mvn -f backend/pom.xml dependency:copy-dependencies -DoutputDirectory=target/dependency

linting: coverage
	docker run --rm \
		-e SONAR_HOST_URL="$(SONAR_HOST_URL)" \
		-e SONAR_TOKEN="$(SONAR_TOKEN)" \
		--network $(SONAR_NETWORK) \
		-v .:/usr/src \
		-u $$(id -u):$$(id -g) \
		sonarsource/sonar-scanner-cli

docker:
	docker build -t $(IMAGE):$(TAG) backend

docker-frontend:
	docker build -t $(FRONTEND_IMAGE):$(TAG) frontend

# Die DB-Daten bleiben im Volume erhalten.
docker-clean:
	docker rm -f $(CONTAINERS)
	docker compose -f backend/compose.yaml down
	docker images -q $(IMAGE) | sort -u | xargs -r docker rmi -f
	docker images -q $(FRONTEND_IMAGE) | sort -u | xargs -r docker rmi -f
