# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

cc-claw is a CLI tool for creating and managing persistent AI assistant instances ("claws") powered by Claude Code. Each claw is a self-contained project directory with its own persona, memory, and scheduled tasks.

## Commands

```bash
# Run the CLI
node bin/cc-claw.js <command>
# or via npm
npm start -- <command>

# Core commands
cc-claw init <name>              # Create a new claw project
cc-claw chat <name>              # Open Claude Code session in the claw's directory
cc-claw list                     # List all claw projects

# Task scheduling
cc-claw task start <claw>        # Start scheduler daemon (forks daemon.js)
cc-claw task stop <claw>         # Stop scheduler daemon
cc-claw task run <claw> <task>   # Manually trigger a task
cc-claw task logs <claw> [task]  # View execution logs

# Aliases (shell shortcuts)
cc-claw alias set <alias> <claw> # Create a shell script in ~/.cc-claw/bin/
```

No build step, test suite, or linter is configured.

## Architecture

**Entry point:** `bin/cc-claw.js` — Commander CLI that wires all subcommands.

**Source modules (`src/`):**

- `config.js` — Paths and shared helpers. All claw data lives under `~/.cc-claw/claws/<name>/`. PID files go in `~/.cc-claw/pids/`.
- `init.js` — Copies `templates/` into a new claw directory, initializes a git repo.
- `chat.js` — Pre-session housekeeping (memory decay, git auto-commit), then `spawnSync("claude", ...)` in the claw directory so Claude Code picks up the claw's `CLAUDE.md`.
- `scheduler.js` — Task runner. Supports three schedule types: `cron` (via `cron` package), `interval`, and `once`. Executes tasks by shelling out to `claude --dangerously-skip-permissions -p <prompt>`. Also handles `pre_hook`, output writing, and logging.
- `daemon.js` — Thin wrapper that `scheduler.js` runs as a detached forked process.
- `task.js` — CLI handlers for `task start/stop/status/run/logs`. Manages PID files.
- `list.js` — Lists claws, reads SOUL.md for display name.
- `alias.js` — Creates/removes executable shell scripts in `~/.cc-claw/bin/`.

**Templates (`templates/`):** Scaffolding copied into each new claw project:

- `CLAUDE.md` — Agent instructions (startup sequence, memory management rules, inbox handling)
- `SOUL.md` — Persona definition (name, tone, values)
- `USER.md` — User profile (filled in over time)
- `MEMORY.md` — Long-term curated knowledge
- `tasks.yaml` — Scheduled task configuration (cron/interval/once with prompt, model, timeout, pre_hook, output)
- `prompts/` — Prompt templates for scheduled tasks

**Key design pattern:** Each claw is a git-tracked workspace. `chat.js` auto-commits changes before each session and archives daily notes older than 90 days. The claw's own `CLAUDE.md` (from templates) instructs the Claude Code session on how to behave — reading SOUL.md, USER.md, MEMORY.md, and managing daily notes.

## Dependencies

- `commander` — CLI framework
- `cron` — Cron scheduling
- `js-yaml` — YAML parsing for tasks.yaml
- `chalk` — Terminal colors

ESM-only (`"type": "module"` in package.json).
