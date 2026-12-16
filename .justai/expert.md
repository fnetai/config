---
tags:
  - config
  - flownet
  - index
  - node
  - yaml
  - env

summary: |
  The index for `fnetai/config` (`@fnet/config`): a Flownet node that locates and parses
  `.fnet`/YAML configuration files across project and parent `.fnet/` folders (or by direct
  file path), filters them with `@fnet/yaml` tags, and optionally transfers `env` entries
  into `process.env`. Composed by the Flownet CLI deployers, CLI utilities, and the built-in
  `config:` flow step.

queries:
  # Questions
  - "What is @fnet/config?"
  - "How does Flownet locate and load .fnet configuration files?"
  - "How does the config: step in a Flownet flow work?"

  # Noun/keyword phrases
  - "@fnet/config"
  - "fnet config loader"
  - "transferEnv .fnet configuration"

  # Imperative/task forms
  - "Load a tagged YAML configuration file from a .fnet directory"
---

# `@fnet/config`

A Flownet node that finds and parses YAML configuration files (`.yml`, `.yaml`, `.fnet.yml`,
`.fnet.yaml`, `.fnet`) by searching project directories, ancestor `.fnet/` directories, and
the user's home directory, or by reading a direct file path. It evaluates tags via
`@fnet/yaml` and optionally copies the config's `env` map into `process.env`.

| Document | What it answers |
|---|---|
| [reference/config.md](expert/reference/config.md) | What it is for, search order and extensions, input/output contract, where the Flownet CLI and flows compose it, and how to build and test it. |

Sources synced with it: `src/` (the node) and `fnet/` (its input/output schemas and how-to).
