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
| [supervisor](./supervisor) | `pi-agent-supervisor` | Runtime safety net — blocks dangerous commands, protects files, records sessions |

## Install

Each package is published independently to npm:

```bash
pi install npm:pi-textbrowser
```

## Structure

```
pi-ext/
├── textbrowser/     # npm: pi-textbrowser
│   └── package.json
├── doctor/          # npm: pi-auditor
│   └── package.json
├── contrib-gate/      # npm: pi-contrib-gate
│   └── package.json
├── review-gate/       # npm: pi-review-gate
│   └── package.json
├── project-gate/      # npm: pi-project-gate
│   └── package.json
├── supervisor/       # npm: pi-agent-supervisor
│   └── package.json
└── README.md
```

## License

MIT — see individual packages for details.
