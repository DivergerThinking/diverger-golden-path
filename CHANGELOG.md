# Changelog

All notable changes to the Diverger golden path template are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses version numbers as described in [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Each version is tagged `golden-path--v<version>`, and `.diverger/plantilla.json` carries the same version.

## [0.1.0] - 2026-12-21

### Added

- First versioned release of the template (DivergerThinking/Diverger-ExP-Harness#1462, ADR 0104 of the harness). `.diverger/plantilla.json` records the version and the paths that belong to the template. An application created from the template keeps the file, so it knows which version it came from, and `/diverger:setup actualizar` brings it the changes of a newer version in those paths, except in the files its team changed.
- The template as it was on this date: Node.js 22 with TypeScript and Fastify, React with Vite, Google sign-in, Firestore, Cloud Run and Artifact Registry with OpenTofu, the CI with its rules, CodeQL, gitleaks and Dependabot, and the workflows of the unattended loop, the worker, the plan, the walkthrough and the story card.
