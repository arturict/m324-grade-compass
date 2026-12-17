# Hier erstellt ihr alle Befehle damit die komplette Entwicklungsumgebung, installiert und gestartet werden kann
# Die einzelnen Schrite um die Anwedungen zu starten findet ihr im README.md

.PHONY: test clean compile checkstyle pmd spotbugs eslint linting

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

eslint:
	cd frontend && npm run lint

linting: checkstyle pmd spotbugs eslint
