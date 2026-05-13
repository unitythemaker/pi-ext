# pi-ext

Pi coding agent extensions — a monorepo of pi packages.

## Packages

| Package | npm | Description |
|---------|-----|-------------|
| [textbrowser](./textbrowser) | `pi-textbrowser` | Browse the web with structured DOM + OCR text maps |
| [doctor](./doctor) | `pi-auditor` | Audit repo files for RAG digestibility |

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
└── README.md
```

## License

MIT — see individual packages for details.
