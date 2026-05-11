import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import chalk from 'chalk';
import { ensureDirs, getAllClaws, getClawDir, getPidFile } from './config.js';

export function listProjects() {
  ensureDirs();
  const claws = getAllClaws();

  if (claws.length === 0) {
    console.log(chalk.yellow('No claw projects found. Run "cc-claw init <name>" to create one.'));
    return;
  }

  console.log(chalk.cyan('Claw Projects:\n'));
  for (const name of claws) {
    const dir = getClawDir(name);
    const pidFile = getPidFile(name);
    const schedulerRunning = existsSync(pidFile);

    // Read soul name if available
    let soulInfo = '';
    const soulFile = join(dir, 'SOUL.md');
    if (existsSync(soulFile)) {
      const content = readFileSync(soulFile, 'utf-8');
      const nameMatch = content.match(/- Name:\s*(.+)/);
      if (nameMatch && nameMatch[1].trim()) {
        soulInfo = ` (${nameMatch[1].trim()})`;
      }
    }

    const status = schedulerRunning ? chalk.green(' [scheduler running]') : '';
    console.log(`  ${chalk.white(name)}${soulInfo}${status}`);
    console.log(`    ${chalk.gray(dir)}`);
  }
}
