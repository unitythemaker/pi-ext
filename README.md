# pi-ext

Pi coding agent extensions — a monorepo of pi packages.

## Packages

| Package | npm | Description |
|---------|-----|-------------|
| [textbrowser](./textbrowser) | `pi-textbrowser` | Browse the web with structured DOM + OCR text maps |
| [doctor](./doctor) | `pi-auditor` | Audit repo files for RAG digestibility |
| [contrib-gate](./contrib-gate) | `pi-contrib-gate` | Enforce branch naming, conventional commits, quality gates |
| [review-gate](./review-gate) | `pi-review-gate` | CI merge guardian — required reviewers, breaking changes, stale PR cleanup |
| [project-gate](./project-gate) | `pi-project-gate` | Project orchestration — WIP limits, dependency blocking, release notes |
| [ci-gate](./ci-gate) | `pi-ci-gate` | CI observability — list workflows, runs, jobs, logs, rerun, cancel |
| [supervisor](./supervisor) | `pi-agent-supervisor` | Runtime safety net — blocks dangerous commands, protects files, records sessions |
| [tool-awareness-gate](./tool-awareness-gate) | `pi-tool-awareness-gate` | Tool limitation awareness — infers quality signals, injects reminders, logs envelopes |

## Install

Each package is published independently to npm:

```bash
pi install npm:pi-textbrowser
```

## Structure

```
pi-ext/
├── textbrowser/           # npm: pi-textbrowser
├── doctor/                # npm: pi-auditor
├── contrib-gate/          # npm: pi-contrib-gate
├── review-gate/           # npm: pi-review-gate
├── project-gate/          # npm: pi-project-gate
├── ci-gate/               # npm: pi-ci-gate
├── supervisor/            # npm: pi-agent-supervisor
├── tool-awareness-gate/   # npm: pi-tool-awareness-gate
└── README.md
```

## About pi-agent

These extensions are built for [pi-agent](https://github.com/earendil-works/pi-coding-agent) — a terminal-native coding agent that runs in your shell.

## Contributing

Contributions welcome! Each package is self-contained with its own `package.json`. Pick one, make your changes, and open a PR.

## License

MIT — see individual packages for details.
