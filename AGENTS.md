# AGENTS.md

Instructions for AI coding agents (Codex, Claude Code, GitHub Copilot, Cursor and similar tools) working in **sample-opentelemetry**.

## Read the README first

Before changing anything, read the project documentation:

- [README.md](README.md) - English
- [README.zh-TW.md](README.zh-TW.md) - Traditional Chinese (繁體中文)

The README explains what this sample demonstrates, how it is organised and how to run it. Treat it as the source of truth for the intent of the project.

**Keep both README files in sync.** When a change affects behaviour, configuration, setup steps or project structure described in the README, update `README.md` and `README.zh-TW.md` in the same change.

## Repository facts

- GitHub: `gordon-hung/sample-opentelemetry`
- Solution: `SampleOpenTelemetry.sln`
- Target framework: .NET 11 (`net11.0`), defined in the project file.
- Root namespace: `SampleOpenTelemetry.*`. Keep namespaces aligned with project and folder names.
- Projects:
  - `src/SampleOpenTelemetry/SampleOpenTelemetry.csproj` (web)
  - `tests/SampleOpenTelemetryTests/SampleOpenTelemetryTests.csproj` (tests)

## Build and test

```bash
dotnet restore
dotnet build
dotnet test
```

Tests must stay isolated: never connect to a real OpenTelemetry collector or any other external service. Replace clients with substitutes or in-memory implementations, and start the app through `IsolatedAppFactory`. Keep line coverage at 80% or above, and make sure `dotnet build` succeeds without new warnings.

CI runs on GitHub Actions: `.github/workflows/codecov.yml`, `.github/workflows/dotnet.yml`, `.github/workflows/osv-scanner.yml`, `.github/workflows/sonarcloud.yml`. The OSV-Scanner workflow generates `packages.lock.json` during the run so that transitive packages are scanned; do not commit that file. Keep the `dotnet-version` in every workflow in line with the target framework.

## Docker Compose and front end

- Pin every image in `docker-compose.yml` to a specific version; do not use `latest`. After changing a version, start the stack and check that data reaches each back end: a config that validates can still fail at run time.
- Dashboards in `grafana/dashboards/` are provisioned from files, so `${DS_*}` placeholders are not replaced. Refer to the data source by name (`prometheus`, `loki`, `tempo`).
- Keep Elasticsearch and Kibana on the same version.
- `vue-opentelemetry-sample` uses Vite; `vite.config.js` also holds the Vitest settings. Keep port 8082, the only origin the collector accepts, and keep `build.target` below ES2017 so that `ZoneContextManager` can follow async code. Check changes with `npm run lint`, `npm test` and `npm run build`.
- Front end tests are in `vue-opentelemetry-sample/tests` and use Vitest, Vue Test Utils and jsdom. Mock `axios` and the OTLP exporter; `tests/setup.js` blocks every other request. `npm run test:coverage` writes `coverage/lcov.info`, which the Sonar and Codecov workflows read.

## Conventions

- Follow the existing code style and `.editorconfig` (when present). Match the surrounding code before introducing new patterns.
- Async methods end with `Async`; interfaces start with `I`; prefer constructor injection.
- .NET tests use xUnit + NSubstitute. Do not introduce other test or mocking frameworks (NUnit, MSTest, Moq, FakeItEasy). Add or update tests together with behaviour changes.
- Values in `appsettings*.json` are local development samples. Never commit real secrets, tokens or connection strings.
- Commit messages follow Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`, `ci:`).
