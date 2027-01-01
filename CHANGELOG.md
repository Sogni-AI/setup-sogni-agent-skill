# Changelog

## 0.9.0

### Added

- **Sign in with your browser.** Setup now offers to connect your Sogni account
  through the browser, with no key to copy. Pasting a key still works, and
  skill releases before 3.85.0 still ask for one.

## 0.8.2

### Fixed

- `--purge` now creates its backup tarball exclusively (`O_CREAT | O_EXCL | O_WRONLY | O_NOFOLLOW`) with owner-only permissions (`0600`) and streams `tar` output directly into that file descriptor, preventing world-readable credential exposure under standard umasks and refusing pre-planted symlinks or pre-existing files at the backup path.
- `--purge` now warns explicitly that the backup archive contains Sogni credentials / API keys and should be deleted if a full wipe is intended.

## 0.8.1

### Fixed

- The API key prompt, README and ChatGPT instructions now link to
  `https://dashboard.sogni.ai/api-key`, which takes a new user straight to signup. The dashboard home
  now opens the login form, which added clicks.
- Claude Code and Hermes now get the skill's `references/` guides. `SKILL.md`
  tells agents to read them before acting, and only Codex had them.
- `--dry-run` no longer offers to install ffmpeg.
- The ChatGPT instructions no longer mention an OpenAPI schema that doesn't
  exist.

## 0.8.0

### Changed

- **Setup installs the Creative Agent Skill's current npm release.** Setup
  used to install a skill version pinned inside the installer, and every pin
  fell behind within hours of the next skill release. 0.7.0 still installs
  `3.21.0`, which offers the retired `flux2_dev_fp8` model as its `pro`
  preset. Setup now runs
  `npm view @sogni-ai/sogni-creative-agent-skill dist-tags.latest` and prints
  the version. It then installs exactly that version and records it in each
  runtime's install marker, the host launcher and the Claude Desktop MCP entry.
  The lookup uses your npm configuration, as the install does, so custom,
  scoped and proxied registries apply to both. This replaces 0.7.1, which
  re-pinned `3.40.1` and was never published.
- **No fallback version.** If the lookup fails, runs past 90 seconds or returns
  something that is not a valid semantic version, setup stops with npm's error
  before installing anything.
- `--version=X.Y.Z` still installs a specific release and skips the lookup.
  It now accepts only an exact version. Dist-tags and ranges such as `latest`
  or `^3.40.0` are rejected, because npm would pick the release instead.
- After the global install, setup checks that the package in `npm root -g` is
  the version it chose. If not, it stops rather than register a different
  version in your agents.
- `--dry-run` now looks up the version with a read-only registry query and
  shows the upgrade a real run would make. It still installs and writes
  nothing.

## 0.7.0

### Features

- **Host-owned agent attribution.** Claude Code, OpenAI Codex CLI, and Hermes
  installs now route documented Sogni commands through an installer-owned
  launcher that adds fixed framework and personal-skill surface markers. Claude
  Desktop adds the equivalent fixed markers to its MCP environment. These
  markers contain only the framework, surface, and public skill version; they
  do not include credentials, prompts, or account identifiers.
- The default Creative Agent Skill install is pinned to the tested telemetry
  release `3.21.0`. `--version=X.Y.Z` remains available for an explicit
  override.

### Fixed

- Global npm install and uninstall now run through npm's JavaScript entry point
  on Windows, avoiding direct `npm.cmd` process launches while preserving the
  existing permission guidance and command arguments.

## 0.6.0

### Features

- **Claude Desktop runtime.** Setup now detects Claude Desktop and registers a
  local MCP server entry (`mcpServers['sogni-creative-agent']`) in
  `claude_desktop_config.json` that points at the globally installed CLI, so the
  Sogni tools load inside the desktop app. Requires a skill package version that
  ships `desktop-extension/` (install/upgrade with
  `npm i -g @sogni-ai/sogni-creative-agent-skill@latest`; the installer does this
  automatically). Restrict to it with `--only=desktop`; fully quit and reopen
  Claude Desktop after install so it loads the tools.
- **Interactive ffmpeg install offer.** When ffmpeg is missing, interactive
  installs now offer to install it for you via the detected system package
  manager (Homebrew / winget / apt / dnf / pacman) instead of only printing
  manual instructions. It never runs under `--yes`, `sudo`, or a non-interactive
  shell — those still fall back to the printed recommendation.

### Changed

- The runtime detection table now lists Claude Desktop alongside Claude Code,
  Codex, Hermes, and ChatGPT.

## 0.5.2

### Fixed

- Codex installs now copy the `references/` deep-dive guides and the `skills/`
  per-skill index into `~/.codex/skills/sogni-creative-agent-skill/`. The Codex
  adapter claimed to mirror the package `files` whitelist but silently dropped
  both directories, so agents could not open the files `SKILL.md` tells them to
  read "before acting" and fell back to `sogni-agent --help`.
- The Codex copy now also includes `update-check.mjs` and
  `node-version-check.mjs`, which `sogni-agent.mjs` imports — without them the
  copied CLI could not load if invoked directly.

## 0.5.1

### Fixed

- Permission-denied global npm installs now tell users to rerun the same
  `npx setup-sogni-agent-skill` command with elevation, preserving flags,
  instead of sending them through a standalone `sudo npm install -g` step.
  macOS/Linux users see a `sudo npx ...` command; Windows users are told to
  rerun from an Administrator terminal. Sudo reruns resolve the elevated global
  install path, then drop back to the original user before runtime detection,
  skill writes, purge checks, or API-key setup.
- `--uninstall --remove-cli` now checks whether `npm uninstall -g` succeeded.
  If npm needs admin rights, setup stops before removing user skill files or
  data and prints the elevated rerun command instead of reporting a misleading
  success.
- Removed the advertised `--symlink` flag because no adapter implemented it.
  Passing it now fails clearly instead of silently doing a copy-based install.
- Runtime filters and value flags are now validated before setup starts, so
  typos like `--only=codez` or blanks like `--version=` fail immediately instead
  of installing the CLI and then producing a confusing no-target run.
- Filter combinations that select no runtimes, such as
  `--only=codex --exclude=codex`, now fail during argument parsing with a direct
  explanation.
- Setup now installs skill files only into detected local runtimes. Missing
  `~/.claude`, `~/.codex`, or `~/.hermes` directories are no longer created just
  because those runtimes appeared in the detection table.
- `--only=chatgpt` now skips the local credentials prompt because ChatGPT Custom
  GPT setup uses API credentials inside ChatGPT Actions, not
  `~/.config/sogni/credentials`.
- Flagless setup no longer reports ChatGPT instructions as "printed" in the
  summary when it only showed the `--only=chatgpt` pointer.
- The npm package description now says ChatGPT Custom-GPT instructions are
  available on request instead of implying the default run prints them.
- Summary next steps now match the operation: uninstall and purge runs no longer
  tell users to try `sogni-agent`, and ChatGPT-only runs point users back to the
  Custom-GPT editor instead of local CLI usage.
- Explicit local-only runs such as `--only=codex` now preflight target detection
  before `npm install -g`. If the selected local runtime has not created its
  config directory yet, setup exits without installing anything.

## 0.5.0

### Features

- **Animated terminal UI**, ported from `sogni-project-downloader`: a
  plasma-shaded block-letter SOGNI banner with twinkling starfields on launch,
  a rainbow spinner over an interference wave while `npm install -g` runs
  (npm output is captured and replayed only on failure), a rainbow detection
  header, and a starburst finale. Pure ANSI, zero new dependencies. Disabled
  automatically when stdout is not a TTY or `NO_COLOR` is set, and manually
  with the new `--no-ui` / `--boring` flags.

### Changed

- `installCli()` is now async (`spawn` instead of `spawnSync`) so the spinner
  can animate during the global install. Plain-output behavior is unchanged:
  npm's stdout is still inherited when the UI is off.

## 0.4.1

### Fixed

- **`--dry-run` no longer installs the global CLI.** The step-1 `npm install -g`
  ran before the dry-run gate, so a "preview" mutated the system. Dry runs now
  skip the install (printing what would run) and fall back to the requested
  version for the detection table when the package is not installed yet.

## 0.4.0

### Fixed

- **Codex upgrades no longer destroy runtime dependencies.** The Codex adapter
  wipes the skill directory on upgrade (so removed files don't linger); when
  the previous install had bootstrapped `node_modules`, the adapter now
  reinstalls them after the wipe (bootstrapping `package.json` from
  `skill-package.json` when needed). Failures degrade to a warning — the
  globally installed `sogni-agent` on `PATH` is unaffected either way.
- **`engines.node` relaxed from the exact pin `22.22.0` to `>=22.11.0`**, the
  same floor the `sogni-agent` CLI enforces. The exact pin broke installs on
  any other Node 22+ under engine-strict configurations.

### Changed

- **ChatGPT Custom-GPT instructions are no longer dumped on every run.** The
  full instructions (which embed the entire SKILL.md) print only with
  `--only=chatgpt`, or are written to a file with
  `--output-chatgpt-bundle=<file>`; flagless runs print a one-line pointer
  instead.


## 0.3.0

### Features

- **`--purge` complete uninstall.** Opt-in flag that removes the user's Sogni
  data directory (`~/.config/sogni/` — API key, personas, memories, personality,
  last render) after writing a timestamped tar backup to
  `~/.config/sogni.backup-<timestamp>.tar.gz`. If the backup cannot be written,
  the purge aborts and data is left untouched.
  - Runs standalone (`--purge` removes data, keeps skill files) and composes with
    `--uninstall` / `--remove-cli`, where purge runs last (after adapter removal
    and CLI removal).
  - Confirms before deleting (skip with `--yes`).
  - Shared paths used by other tools (`~/.openclaw/openclaw.json`, `~/.clawdbot/`)
    are never touched.
  - Documented in `--help` and the README, including the `tar -xzf` recovery
    command and a note that the backup persists and holds the API key.

## 0.2.0

- Friendlier install errors and optional ffmpeg recommendation.
- Pin Node to 22.22.0.
- Initial installer: detect runtimes, install CLI + skill, prompt for API key,
  `--uninstall` / `--remove-cli`.
