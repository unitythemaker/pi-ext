# pi-ext

Pi coding agent extensions — a monorepo of pi packages.

## Packages

| Package | npm | Description |
|---------|-----|-------------|
| [textbrowser](./textbrowser) | `@bytesbrains/pi-textbrowser` | Browse the web with structured DOM + OCR text maps |
| [doctor](./doctor) | `@bytesbrains/pi-auditor` | Audit repo files for RAG digestibility |
| [contrib-gate](./contrib-gate) | `@bytesbrains/pi-contrib-gate` | Enforce branch naming, conventional commits, quality gates |
| [review-gate](./review-gate) | `@bytesbrains/pi-review-gate` | CI merge guardian — required reviewers, breaking changes, stale PR cleanup |
| [project-gate](./project-gate) | `@bytesbrains/pi-project-gate` | Project orchestration — WIP limits, dependency blocking, release notes |
| [ci-gate](./ci-gate) | `@bytesbrains/pi-ci-gate` | CI observability — list workflows, runs, jobs, logs, rerun, cancel |
| [supervisor](./supervisor) | `@bytesbrains/pi-agent-supervisor` | Runtime safety net — blocks dangerous commands, protects files, records sessions |
| [tool-awareness-gate](./tool-awareness-gate) | `@bytesbrains/pi-tool-awareness-gate` | Tool limitation awareness — infers quality signals, injects reminders, logs envelopes |
| [factory-gate](./factory-gate) | `@bytesbrains/pi-factory-gate` | AI Factory gateway — dispatch jobs, manage environments, list agents/workers/workflows |
| [loki-gate](./loki-gate) | `@bytesbrains/pi-loki-gate` | Loki log gateway — query Grafana Loki for container/job/worker logs |
| [docker-logs](./docker-logs) | `@bytesbrains/pi-docker-logs` | Docker log gateway — tail logs from Docker containers via the docker CLI |
| [telegram-bridge](./telegram-bridge) | `@bytesbrains/pi-telegram-bridge` | Telegram bot bridge — send messages, ask questions, listen for human replies |

## Install

Each package is published independently to npm:

```bash
pi install npm:@bytesbrains/pi-textbrowser
```

## Structure

```
pi-ext/
├── textbrowser/           # npm: @bytesbrains/pi-textbrowser
├── doctor/                # npm: @bytesbrains/pi-auditor
├── contrib-gate/          # npm: @bytesbrains/pi-contrib-gate
├── review-gate/           # npm: @bytesbrains/pi-review-gate
├── project-gate/          # npm: @bytesbrains/pi-project-gate
├── ci-gate/               # npm: @bytesbrains/pi-ci-gate
├── supervisor/            # npm: @bytesbrains/pi-agent-supervisor
├── tool-awareness-gate/   # npm: @bytesbrains/pi-tool-awareness-gate
├── factory-gate/           # npm: @bytesbrains/pi-factory-gate
├── loki-gate/              # npm: @bytesbrains/pi-loki-gate
├── docker-logs/            # npm: @bytesbrains/pi-docker-logs
├── telegram-bridge/        # npm: @bytesbrains/pi-telegram-bridge
└── README.md
```

## About pi-agent

These extensions are built for [pi-agent](https://github.com/earendil-works/pi-coding-agent) — a terminal-native coding agent that runs in your shell.

## Contributing

Contributions welcome! Each package is self-contained with its own `package.json`. Pick one, make your changes, and open a PR.

## License

MIT — see individual packages for details.
