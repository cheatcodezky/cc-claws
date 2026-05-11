import { join } from 'path';
import { existsSync, mkdirSync, cpSync } from 'fs';
import { execSync } from 'child_process';
import chalk from 'chalk';
import { ensureDirs, getClawDir, TEMPLATE_DIR } from './config.js';

export function initProject(name, options) {
  ensureDirs();
  const clawDir = getClawDir(name);

  if (existsSync(clawDir)) {
    console.error(chalk.red(`Error: Claw "${name}" already exists at ${clawDir}`));
    process.exit(1);
  }

  // Create project structure
  mkdirSync(clawDir, { recursive: true });
  mkdirSync(join(clawDir, 'memory'), { recursive: true });
  mkdirSync(join(clawDir, 'prompts'), { recursive: true });
  mkdirSync(join(clawDir, 'logs'), { recursive: true });

  // Copy templates
  const templateDir = options.template || TEMPLATE_DIR;
  cpSync(templateDir, clawDir, { recursive: true });

  // Init git repo
  try {
    execSync('git init', { cwd: clawDir, stdio: 'ignore' });
    execSync('git add -A', { cwd: clawDir, stdio: 'ignore' });
    execSync('git commit -m "init: create claw project"', { cwd: clawDir, stdio: 'ignore' });
  } catch {
    // git not available, skip
  }

  console.log(chalk.green(`\nClaw "${name}" created at ${clawDir}\n`));
  console.log('Project structure:');
  console.log(`  ${chalk.cyan('CLAUDE.md')}    — Agent instructions (auto-loaded by Claude Code)`);
  console.log(`  ${chalk.cyan('SOUL.md')}      — Persona definition`);
  console.log(`  ${chalk.cyan('USER.md')}      — User profile`);
  console.log(`  ${chalk.cyan('MEMORY.md')}    — Long-term memory`);
  console.log(`  ${chalk.cyan('tasks.yaml')}   — Scheduled tasks config`);
  console.log(`  ${chalk.cyan('prompts/')}     — Task prompt templates`);
  console.log(`  ${chalk.cyan('memory/')}      — Daily notes`);
  console.log(`  ${chalk.cyan('logs/')}        — Task execution logs`);
  console.log(`\nNext steps:`);
  console.log(`  1. Edit ${chalk.yellow('SOUL.md')} to define your assistant's personality`);
  console.log(`  2. Run ${chalk.yellow(`cc-claw chat ${name}`)} to start chatting`);
  console.log(`  3. Configure ${chalk.yellow('tasks.yaml')} for scheduled tasks`);
}
