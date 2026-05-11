import { execSync, spawnSync } from 'child_process';
import { existsSync, readdirSync, mkdirSync, writeFileSync, renameSync } from 'fs';
import { join } from 'path';
import chalk from 'chalk';
import { clawExists, getClawDir } from './config.js';

function today() {
  return new Date().toISOString().slice(0, 10);
}

function runMemoryDecay(clawDir) {
  const memoryDir = join(clawDir, 'memory');
  if (!existsSync(memoryDir)) mkdirSync(memoryDir, { recursive: true });

  const todayStr = today();
  const dailyNote = join(memoryDir, `${todayStr}.md`);

  // Create today's daily note if it doesn't exist
  if (!existsSync(dailyNote)) {
    writeFileSync(dailyNote, `---
date: ${todayStr}
type: daily
---

# Daily Notes - ${todayStr}

## Topics Discussed

## Decisions Made

## Action Items

## Follow-ups for Next Session

`);
    console.log(chalk.gray(`  Created daily note: ${todayStr}.md`));
  }

  // Archive notes older than 90 days
  const now = Date.now();
  const archiveDir = join(memoryDir, 'archive');
  const datePattern = /^\d{4}-\d{2}-\d{2}\.md$/;

  for (const file of readdirSync(memoryDir)) {
    if (!datePattern.test(file)) continue;
    const dateStr = file.replace('.md', '');
    const fileDate = new Date(dateStr).getTime();
    const ageDays = (now - fileDate) / 86400000;

    if (ageDays > 90) {
      if (!existsSync(archiveDir)) mkdirSync(archiveDir, { recursive: true });
      renameSync(join(memoryDir, file), join(archiveDir, file));
      console.log(chalk.gray(`  Archived: ${file} (${Math.floor(ageDays)} days old)`));
    }
  }
}

function gitAutoCommit(clawDir) {
  try {
    const status = execSync('git status --porcelain', { cwd: clawDir, encoding: 'utf-8' });
    if (status.trim()) {
      execSync('git add -A', { cwd: clawDir, stdio: 'ignore' });
      const msg = `Auto-save session changes ${today()} ${new Date().toTimeString().slice(0, 5)}`;
      execSync(`git commit -q -m "${msg}"`, { cwd: clawDir, stdio: 'ignore' });
      console.log(chalk.gray('  Auto-saved previous session changes.'));
    }
  } catch {
    // git not available or not a repo, skip
  }
}

export function chatProject(name, options, command) {
  if (!clawExists(name)) {
    console.error(chalk.red(`Error: Claw "${name}" not found. Run "cc-claw init ${name}" first.`));
    process.exit(1);
  }

  const clawDir = getClawDir(name);

  console.log(chalk.cyan(`\nStarting claw "${name}"...`));

  // Pre-session housekeeping
  runMemoryDecay(clawDir);
  gitAutoCommit(clawDir);

  console.log(chalk.gray(`  Workspace: ${clawDir}\n`));

  // Build claude command
  const args = ['claude'];
  if (options.resume) args.push('--resume');
  if (options.model) args.push('--model', options.model);

  // Pass through any unknown options
  const passThroughArgs = command.args.slice(1);
  args.push(...passThroughArgs);

  try {
    spawnSync(args[0], args.slice(1), {
      cwd: clawDir,
      stdio: 'inherit',
      env: { ...process.env },
    });
  } catch {
    // Normal exit
  }
}
