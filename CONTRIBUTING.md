# Contributing to cc-claws

Thanks for your interest in contributing! Here's how to get started.

## Development Setup

```bash
git clone https://github.com/zhoukeyu/ClaudeCodeClaw.git
cd ClaudeCodeClaw
npm install
npm link
```

## Project Structure

```
bin/cc-claw.js    # CLI entry point (Commander)
src/
  config.js       # Paths, shared helpers
  init.js         # Create new claw projects
  remove.js       # Remove claw projects
  chat.js         # Launch Claude Code sessions
  scheduler.js    # Task runner (cron/interval/once)
  daemon.js       # Scheduler daemon process
  task.js         # Task CLI handlers
  list.js         # List claw projects
  alias.js        # Shell alias management
templates/        # Scaffolding for new claw projects
```

## Submitting Changes

1. Fork the repo and create a feature branch from `main`.
2. Keep commits focused — one logical change per commit.
3. Test your changes manually (`cc-claw init`, `cc-claw chat`, `cc-claw remove`, etc.).
4. Open a pull request with a clear description of what and why.

## Reporting Issues

- Search existing issues before opening a new one.
- Include steps to reproduce, expected behavior, and actual behavior.
- Mention your Node.js version and OS.

## Code Style

- ESM only (`import`/`export`, no `require`).
- No build step — keep it simple.
- Use `chalk` for terminal colors.
- Prefer straightforward code over clever abstractions.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
