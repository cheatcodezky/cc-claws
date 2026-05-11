import { fork } from 'child_process';
import { existsSync, readFileSync, writeFileSync, unlinkSync, readdirSync } from 'fs';
import { join } from 'path';
import chalk from 'chalk';
import { ensureDirs, clawExists, getClawDir, getPidFile, loadTasks, getAllClaws } from './config.js';
import { runTask } from './scheduler.js';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function isProcessRunning(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export const taskCommands = {
  list(claw) {
    ensureDirs();
    const claws = claw ? [claw] : getAllClaws();

    if (claws.length === 0) {
      console.log(chalk.yellow('No claw projects found.'));
      return;
    }

    for (const name of claws) {
      if (!clawExists(name)) {
        console.log(chalk.red(`Claw "${name}" not found.`));
        continue;
      }

      const clawDir = getClawDir(name);
      const tasks = loadTasks(clawDir);

      console.log(chalk.cyan(`\nTasks for "${name}":`));
      if (Object.keys(tasks).length === 0) {
        console.log(chalk.gray('  No tasks configured'));
        continue;
      }

      for (const [taskName, config] of Object.entries(tasks)) {
        const status = config.enabled === false ? chalk.red('disabled') : chalk.green('enabled');
        const type = chalk.yellow(config.type);
        console.log(`  ${chalk.white(taskName)} [${type}] ${config.schedule} — ${status}`);
        if (config.description) {
          console.log(`    ${chalk.gray(config.description)}`);
        }
      }
    }
  },

  start(claw) {
    ensureDirs();
    if (!clawExists(claw)) {
      console.error(chalk.red(`Error: Claw "${claw}" not found.`));
      process.exit(1);
    }

    const pidFile = getPidFile(claw);
    if (existsSync(pidFile)) {
      const pid = parseInt(readFileSync(pidFile, 'utf-8'));
      if (isProcessRunning(pid)) {
        console.log(chalk.yellow(`Scheduler already running for "${claw}" (PID: ${pid})`));
        return;
      }
      unlinkSync(pidFile);
    }

    const daemonScript = join(__dirname, 'daemon.js');
    const clawDir = getClawDir(claw);

    const child = fork(daemonScript, [clawDir, claw], {
      detached: true,
      stdio: 'ignore',
    });

    writeFileSync(pidFile, String(child.pid));
    child.unref();

    console.log(chalk.green(`Scheduler started for "${claw}" (PID: ${child.pid})`));
  },

  stop(claw) {
    ensureDirs();
    const pidFile = getPidFile(claw);

    if (!existsSync(pidFile)) {
      console.log(chalk.yellow(`No scheduler running for "${claw}"`));
      return;
    }

    const pid = parseInt(readFileSync(pidFile, 'utf-8'));
    try {
      process.kill(pid, 'SIGTERM');
      unlinkSync(pidFile);
      console.log(chalk.green(`Scheduler stopped for "${claw}" (PID: ${pid})`));
    } catch {
      unlinkSync(pidFile);
      console.log(chalk.yellow(`Scheduler process not found, cleaned up pid file`));
    }
  },

  status(claw) {
    ensureDirs();
    const claws = claw ? [claw] : getAllClaws();

    for (const name of claws) {
      const pidFile = getPidFile(name);
      if (existsSync(pidFile)) {
        const pid = parseInt(readFileSync(pidFile, 'utf-8'));
        const running = isProcessRunning(pid);
        if (running) {
          console.log(`${chalk.white(name)}: ${chalk.green('running')} (PID: ${pid})`);
        } else {
          unlinkSync(pidFile);
          console.log(`${chalk.white(name)}: ${chalk.red('stopped')} (stale pid cleaned)`);
        }
      } else {
        console.log(`${chalk.white(name)}: ${chalk.gray('not started')}`);
      }
    }
  },

  run(claw, taskName, options) {
    if (!clawExists(claw)) {
      console.error(chalk.red(`Error: Claw "${claw}" not found.`));
      process.exit(1);
    }

    const clawDir = getClawDir(claw);
    const tasks = loadTasks(clawDir);
    const taskConfig = tasks[taskName];

    if (!taskConfig) {
      console.error(chalk.red(`Error: Task "${taskName}" not found in "${claw}"`));
      process.exit(1);
    }

    console.log(chalk.cyan(`Running task "${taskName}" for claw "${claw}"...`));
    runTask(clawDir, taskName, taskConfig, options.model);
  },

  logs(claw, taskName, options) {
    if (!clawExists(claw)) {
      console.error(chalk.red(`Error: Claw "${claw}" not found.`));
      process.exit(1);
    }

    const logsDir = join(getClawDir(claw), 'logs');
    if (!existsSync(logsDir)) {
      console.log(chalk.yellow('No logs found.'));
      return;
    }

    let files = readdirSync(logsDir).filter(f => f.endsWith('.log')).sort().reverse();
    if (taskName) {
      files = files.filter(f => f.startsWith(taskName));
    }

    if (files.length === 0) {
      console.log(chalk.yellow('No matching logs found.'));
      return;
    }

    // Show the most recent log
    const latest = join(logsDir, files[0]);
    console.log(chalk.cyan(`Log: ${files[0]}\n`));
    const content = readFileSync(latest, 'utf-8');
    const lines = content.split('\n');
    const n = parseInt(options.lines) || 50;
    console.log(lines.slice(-n).join('\n'));

    if (files.length > 1) {
      console.log(chalk.gray(`\n... ${files.length - 1} more log files available`));
    }
  },
};
