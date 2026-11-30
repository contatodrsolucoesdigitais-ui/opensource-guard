# OpenSource Guard

[![CI](https://github.com/OWNER/opensource-guard/actions/workflows/ci.yml/badge.svg)](https://github.com/OWNER/opensource-guard/actions/workflows/ci.yml)

OpenSource Guard is a small, dependency-free-at-runtime CLI and GitHub Action that gives maintainers an **explainable project-health report**. It checks documentation, security policy, CI, tests, package metadata, and common project manifests.

> This tool is a hygiene signal, not a security audit. It never replaces a professional review or vulnerability scanner.

## Quick start

```bash
npm install
npm run build
node dist/index.js --path .
```

Generate JSON or save a Markdown report:

```bash
node dist/index.js --format json --output report.json
node dist/index.js --output report.md --fail-under 70
```

## GitHub Action

```yaml
name: OpenSource Guard
on: [push, pull_request]
jobs:
  health:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v4
      - uses: douglasrangel/opensource-guard@v0.1.0
        with:
          fail-under: 70
```

Replace `douglasrangel/opensource-guard` with the actual owner/repository after publishing. The Action writes a report to the GitHub Actions job summary.

## Checks

The first version recognizes `package.json`, `pyproject.toml`, `Cargo.toml`, `Gemfile`, and `go.mod`. It checks for a license, README, contribution guide, security policy, CI workflow, tests, package description, test script, installation guidance, and security-reporting instructions.

Scores are intentionally simple: `pass = 10`, `warn = 5`, and `fail = 0` per check, normalized to 100. Every result includes a recommendation so maintainers can act on it.

## Development

```bash
npm ci
npm test
```

Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. See [SECURITY.md](SECURITY.md) for vulnerability reports.

## Roadmap

- Python, Rust, Ruby, and Go dependency metadata checks.
- Optional OpenSSF Scorecard and OSV integrations.
- Historical JSON reports and trend comparisons.
- Organization-level repository inventory.
- Localization and custom check configuration.

## License

MIT. See [LICENSE](LICENSE).
