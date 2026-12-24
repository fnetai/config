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
  - "How far up does @fnet/config look for a .fnet folder?"
  - "Why does a deploy pick the .fnet key in my home folder instead of the one above my project?"
  - "What changed in @fnet/config 0.3.0?"
  - "Why is a .fnet folder in /tmp not read by @fnet/config?"
  - "Is a .fnet folder on WSL /mnt/c read by @fnet/config?"

  # Noun/keyword phrases
  - "@fnet/config input output"
  - "fnet config transferEnv optional tags"
  - "config: flow step"
  - "@fnet/config climb to root"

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
| `dir` | `process.cwd()` | Base directory or array of directories to search. The home directory is always looked at last. |
| `rel` | not set | Not set (since 0.3.0): each directory and every folder above it, up to the file system root, is checked for `.fnet/`, then `~/.fnet/`. Set: these relative subdirectories are checked inside each directory and inside the home directory, as before 0.3.0. |
| `transferEnv` | `true` | When `true` and `parsed.env` is an object, merges `parsed.env` into `process.env` via `Object.assign`. |
| `optional` | `false` | When `false`, throws if no matching file is found. When `true`, returns `null` (for `file`) or `undefined` (for `name` search). |
| `tags` | `[]` | Tag list forwarded to `@fnet/yaml` (`t::<tag>::...` conditional keys). |

### Search order

When `file` is not set, `@fnet/config` builds a list of `.fnet/` folders, nearest first, each
once, and in each folder tries the extensions `['.yml', '.yaml', '.fnet.yml', '.fnet.yaml',
'.fnet']`. The first existing file wins.

Without `rel` (the default since 0.3.0):

1. For each directory in `dir`: `<dir>/.fnet/`, `<dir>/../.fnet/`, and so on up to the file
   system root.
2. Then `<home>/.fnet/` only. The home directory is `$HOME`, then `%USERPROFILE%`, then
   `os.homedir()`.

3. A `.fnet/` is skipped (since 0.3.2) when the folder that holds it is shared: others may
   write into it and it has the sticky bit (POSIX mode `1002`), as `/tmp`, `/private/tmp` and
   `/var/tmp` have. Someone else could have put it there. Not checked on Windows. A drive that
   shows every folder as 0777 without the sticky bit (WSL `/mnt/c`, FAT) is read as usual.
   When nothing is found, the error names such a skipped `.fnet/` if it exists:
   `; not read, in a folder others may write into: /tmp/.fnet`.

With `rel` set (the behaviour before 0.3.0, kept as it was, without the check in 3): each `rel` inside each directory
in `dir`, then each `rel` inside the home directory.

When nothing is found and `optional` is `false`, the error starts with
`Unable to find '<name>'` and lists every `.fnet/` folder looked in.

### Why it climbs to the root (0.3.0)

Before 0.3.0 the default `rel` was `['./.fnet/', '../.fnet/', '../../.fnet/',
'../../../.fnet/']`: the start folder and three above it, then the same four paths from the
home directory. The Flownet CLI starts the search in the project's `.workspace/`, so a key kept
in a folder that holds many projects was found only if it was at most three folders up. One
folder deeper, for example a build folder inside `.workspace/`, and the search fell through to
`~/.fnet/`, which may hold an older key, and a deploy was refused with no hint why.

Since 0.3.0 the nearest `.fnet/` above the start folder wins, however deep the start folder is,
and the home directory is looked at once, last. Every file 0.2.x found within three folders is
still found, in the same order. What changes: a `.fnet/` four or more folders up is now found
before `~/.fnet/`, and `/Users/.fnet/` or `/.fnet/` are looked at only when they are above the
start folder, not because they are above the home directory. Without `$HOME` and
`%USERPROFILE%`, 0.2.x threw; 0.3.0 uses `os.homedir()`.

Climbing to the root also reaches shared folders such as `/tmp`. On a machine with several
users, anyone may create `/tmp/.fnet/atom.fnet`, and a deploy from a project deep inside
`/tmp` would read it and send the build to the address it names. So a `.fnet/` in a shared
folder (others may write, sticky bit) is not read. 0.3.1 skipped every folder others may write
into; on WSL `/mnt/c` and FAT drives every folder shows as 0777, so a user's own `.fnet/` was
skipped with no word why. 0.3.2 skips only shared folders, and names a skipped `.fnet/` in the
error. A folder others may only read (for example `/opt/team/.fnet/`, mode 755) is read. To
read a file from a shared place on purpose, give it as `file`.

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
# Build ESM and CJS library outputs into .workspace/bun/dist/
fnode build

# Run unit tests against the built ESM output
bun test test
```

The package builds as a library (`app: false`, `cli: false`, `dts: false`) on the `node`
runtime (moving to `bun` is tracked in `fnetai/cli#196`).
