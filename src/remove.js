import { existsSync, rmSync, unlinkSync, readFileSync } from 'fs';
import { join } from 'path';
import chalk from 'chalk';
import { ensureDirs, clawExists, getClawDir, getPidFile, CLAW_HOME } from './config.js';

const BIN_DIR = join(CLAW_HOME, 'bin');

function isProcessRunning(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export function removeProject(name, options) {
  ensureDirs();

  if (!clawExists(name)) {
    console.error(chalk.red(`Error: Claw "${name}" not found.`));
    process.exit(1);
  }

  // Stop scheduler if running
  const pidFile = getPidFile(name);
  if (existsSync(pidFile)) {
    const pid = parseInt(readFileSync(pidFile, 'utf-8'));
    if (isProcessRunning(pid)) {
      try { process.kill(pid, 'SIGTERM'); } catch {}
      console.log(chalk.yellow(`Stopped scheduler for "${name}".`));
    }
    unlinkSync(pidFile);
  }

  // Remove claw directory
  const clawDir = getClawDir(name);
  rmSync(clawDir, { recursive: true, force: true });
  console.log(chalk.green(`Removed claw "${name}" at ${clawDir}`));

  // Remove shell command
  const scriptPath = join(BIN_DIR, name);
  if (existsSync(scriptPath)) {
    unlinkSync(scriptPath);
    console.log(chalk.gray(`Removed command: ${name}`));
  }
}
