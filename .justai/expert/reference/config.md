---
tags:
  - config
  - reference
  - flownet
  - node
  - yaml
  - env

summary: |
  The reference for `@fnet/config`: locates and parses `.fnet` / YAML configuration files
  across search directories, relative `.fnet/` paths, and `$HOME`, or from a direct `file`
  path. Parses with `@fnet/yaml` (supporting tag filtering), optionally transfers `env` keys
  into `process.env`, and supports single or batch names. Covers contract, search order,
  CLI/flow composition, and build/test commands.

queries:
  # Questions
  - "How does @fnet/config search for configuration files?"
  - "Which file extensions does @fnet/config look for?"
  - "What does transferEnv do in @fnet/config?"
  - "How do I load a config file by direct path with @fnet/config?"
  - "How do I load multiple configs at once with @fnet/config?"
  - "Where does the Flownet CLI use @fnet/config?"

  # Noun/keyword phrases
  - "@fnet/config input output"
  - "fnet config transferEnv optional tags"
  - "config: flow step"

  # Imperative/task forms
  - "Load a .fnet YAML configuration with tags in a Flownet node or flow"
---

# `@fnet/config`

## What it is for

Deployers, CLIs, and flows often need named configuration files (such as `npm`, `gcs`,
`docker`, `atom`, or `gitlab` target configs) stored in a project's `.fnet/` folder, a parent
workspace's `.fnet/` folder, or the user's home directory. `@fnet/config` encapsulates that
lookup, YAML tag evaluation (via `@fnet/yaml`), and optional `process.env` transfer behind
one deterministic async call.

## Input

| Field | Default | Description |
|---|---|---|
| `name` | `""` | Config name without extension, or an array of names for parallel batch loading. Ignored when `file` is set. |
| `file` | none | Direct file path; resolved with `path.resolve` and read directly, skipping directory/extension search. |
| `dir` | `process.cwd()` | Base directory or array of directories to search. `$HOME` (or `$USERPROFILE`) is always appended as a fallback directory. |
| `rel` | `['./.fnet/', '../.fnet/', '../../.fnet/', '../../../.fnet/']` | Relative subdirectories checked inside each directory in `dir`. |
| `transferEnv` | `true` | When `true` and `parsed.env` is an object, merges `parsed.env` into `process.env` via `Object.assign`. |
| `optional` | `false` | When `false`, throws if no matching file is found. When `true`, returns `null` (for `file`) or `undefined` (for `name` search). |
| `tags` | `[]` | Tag list forwarded to `@fnet/yaml` (`t::<tag>::...` conditional keys). |

### Search order

When `file` is not set, `@fnet/config` iterates in order:
1. Each directory in `[].concat(dir, process.env.HOME || process.env.USERPROFILE)`
2. Each relative path in `rel`
3. Each extension in `['.yml', '.yaml', '.fnet.yml', '.fnet.yaml', '.fnet']`

The first existing file wins.

## Output

Returns an object (or an array of objects when `name` is an array):

| Field | Type | Description |
|---|---|---|
| `file` | `string` | Absolute path of the loaded configuration file. |
| `data` | `object` | Parsed YAML object produced by `@fnet/yaml`. |
| `config` | `object` | Deprecated alias for `data`. |
| `raw` | `string` | Raw YAML file text. |

## Who composes it

- **Flownet CLI deployers** (`fnetai/cli`): `src/builder/deploy/{atom,docker,gcs,gitlab,npm,pypi,rust}/index.js` load target credentials and settings (e.g. `atom`, `gcs`, `npm`, `docker`, `pypi`, `rust`, `gitlab`) with project `tags`.
- **Flownet CLI utilities** (`fnetai/cli`): `src/utils/cli-utils.js`.
- **Built-in `config:` flow step** (`fnetai/cli`): registered in `src/builder/runtimes/bun/flow-builder.js` (`npmBlock({ key: 'config', npm: '@fnet/config', master: 'name' })`) and added to generated project dependencies in `src/builder/api/init-dependencies/{bun,index}.js`.
- **Flownet flows/nodes**: e.g. `fnet/data-enhancer`.

## Build, test, and run

```bash
# Build ESM and CJS library outputs into .workspace/dist/
fnode build

# Run unit tests against the built ESM output
bun test test
```

The package builds as a library (`app: false`, `cli: false`, `dts: false`) on the `node`
runtime (moving to `bun` is tracked in `fnetai/cli#196`).
