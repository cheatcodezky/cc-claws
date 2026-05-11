// Daemon process — spawned by `cc-claw task start <claw>`
// Args: [clawDir, clawName]

import { startScheduler } from './scheduler.js';

const [clawDir, clawName] = process.argv.slice(2);

if (!clawDir || !clawName) {
  console.error('Usage: daemon.js <clawDir> <clawName>');
  process.exit(1);
}

startScheduler(clawDir, clawName);
