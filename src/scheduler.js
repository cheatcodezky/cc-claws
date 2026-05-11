import { CronJob } from 'cron';
import { execSync } from 'child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync, appendFileSync } from 'fs';
import { join } from 'path';
import { loadTasks } from './config.js';

function timestamp() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

function log(clawDir, taskName, message) {
  const logsDir = join(clawDir, 'logs');
  if (!existsSync(logsDir)) mkdirSync(logsDir, { recursive: true });
  const logFile = join(logsDir, `scheduler.log`);
  const line = `[${new Date().toISOString()}] [${taskName}] ${message}\n`;
  appendFileSync(logFile, line);
  console.log(line.trim());
}

function runTask(clawDir, taskName, taskConfig, modelOverride) {
  const model = modelOverride || taskConfig.model || 'claude-sonnet-4-20250514';
  const promptFile = join(clawDir, taskConfig.prompt);
  const timeout = (taskConfig.timeout || 300) * 1000;

  if (!existsSync(promptFile)) {
    log(clawDir, taskName, `ERROR: Prompt file not found: ${promptFile}`);
    return;
  }

  const logsDir = join(clawDir, 'logs');
  if (!existsSync(logsDir)) mkdirSync(logsDir, { recursive: true });
  const logFile = join(logsDir, `${taskName}_${timestamp()}.log`);

  // Run pre_hook if configured
  if (taskConfig.pre_hook) {
    log(clawDir, taskName, `Running pre_hook: ${taskConfig.pre_hook}`);
    try {
      execSync(taskConfig.pre_hook, {
        cwd: clawDir,
        timeout: 60 * 1000,
        encoding: 'utf-8',
        env: { ...process.env },
      });
    } catch (err) {
      log(clawDir, taskName, `pre_hook FAILED: ${(err.message || '').slice(0, 200)}`);
      return;
    }
  }

  log(clawDir, taskName, `Starting task, model=${model}, prompt=${taskConfig.prompt}`);

  try {
    const promptContent = readFileSync(promptFile, 'utf-8');
    const cmd = `claude --dangerously-skip-permissions -p ${JSON.stringify(promptContent)} --model ${model}`;
    const output = execSync(cmd, {
      cwd: clawDir,
      timeout,
      encoding: 'utf-8',
      env: { ...process.env },
    });

    // Write output to configured output dir if set
    if (taskConfig.output) {
      const outputDir = join(clawDir, taskConfig.output);
      if (!existsSync(outputDir)) mkdirSync(outputDir, { recursive: true });
      const outputFile = join(outputDir, `${taskName}_${new Date().toISOString().slice(0, 10)}.md`);
      writeFileSync(outputFile, output);
      log(clawDir, taskName, `Output written to: ${outputFile}`);
    }

    writeFileSync(logFile, output);
    log(clawDir, taskName, `Completed. Log: ${logFile}`);
  } catch (err) {
    const errMsg = err.stderr || err.message || String(err);
    writeFileSync(logFile, `ERROR:\n${errMsg}\n\nSTDOUT:\n${err.stdout || ''}`);
    log(clawDir, taskName, `FAILED: ${errMsg.slice(0, 200)}`);
  }
}

function parseInterval(str) {
  const match = str.match(/^(\d+)(s|m|h|d)$/);
  if (!match) throw new Error(`Invalid interval: ${str}`);
  const num = parseInt(match[1]);
  const unit = match[2];
  const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return num * multipliers[unit];
}

export function startScheduler(clawDir, clawName) {
  const tasks = loadTasks(clawDir);
  const jobs = [];
  const timers = [];

  if (Object.keys(tasks).length === 0) {
    log(clawDir, 'scheduler', 'No tasks configured in tasks.yaml');
    return;
  }

  for (const [name, config] of Object.entries(tasks)) {
    if (config.enabled === false) {
      log(clawDir, name, 'Skipped (disabled)');
      continue;
    }

    if (config.type === 'cron') {
      const job = new CronJob(config.schedule, () => runTask(clawDir, name, config));
      job.start();
      jobs.push(job);
      log(clawDir, name, `Scheduled (cron: ${config.schedule})`);
    } else if (config.type === 'interval') {
      const ms = parseInterval(config.schedule);
      const timer = setInterval(() => runTask(clawDir, name, config), ms);
      timers.push(timer);
      log(clawDir, name, `Scheduled (every ${config.schedule})`);
    } else if (config.type === 'once') {
      const target = new Date(config.schedule);
      const delay = target.getTime() - Date.now();
      if (delay <= 0) {
        log(clawDir, name, 'Skipped (scheduled time already passed)');
        continue;
      }
      const timer = setTimeout(() => {
        runTask(clawDir, name, config);
        log(clawDir, name, 'One-time task completed');
      }, delay);
      timers.push(timer);
      log(clawDir, name, `Scheduled (once at ${config.schedule})`);
    } else {
      log(clawDir, name, `Unknown task type: ${config.type}`);
    }
  }

  log(clawDir, 'scheduler', `Started with ${jobs.length + timers.length} active tasks for claw "${clawName}"`);

  // Graceful shutdown
  const cleanup = () => {
    log(clawDir, 'scheduler', 'Shutting down...');
    jobs.forEach(j => j.stop());
    timers.forEach(t => { clearInterval(t); clearTimeout(t); });
    process.exit(0);
  };
  process.on('SIGTERM', cleanup);
  process.on('SIGINT', cleanup);
}

export { runTask };
