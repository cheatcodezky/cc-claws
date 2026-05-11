#!/usr/bin/env node

import { program } from 'commander';
import { initProject } from '../src/init.js';
import { removeProject } from '../src/remove.js';
import { chatProject } from '../src/chat.js';
import { taskCommands } from '../src/task.js';
import { listProjects } from '../src/list.js';
import { aliasCommands } from '../src/alias.js';

program
  .name('cc-claw')
  .description('Personal AI assistant framework powered by Claude Code')
  .version('0.1.0');

program
  .command('init <name>')
  .description('Create a new claw project')
  .option('-d, --dir <path>', 'Parent directory', '~/.cc-claw/claws')
  .option('-t, --template <path>', 'Custom template directory')
  .option('--no-path', 'Skip adding ~/.cc-claw/bin to shell PATH')
  .action(initProject);

program
  .command('remove <name>')
  .alias('rm')
  .description('Remove a claw project and its command')
  .action(removeProject);

program
  .command('chat <name>')
  .description('Start a Claude Code chat session in the claw project')
  .option('--resume', 'Resume the last session')
  .option('-m, --model <model>', 'Model to use')
  .allowUnknownOption(true)
  .action(chatProject);

program
  .command('list')
  .alias('ls')
  .description('List all claw projects')
  .action(listProjects);

const task = program
  .command('task')
  .description('Manage scheduled tasks');

task
  .command('list [claw]')
  .alias('ls')
  .description('List tasks for a claw project')
  .action(taskCommands.list);

task
  .command('start <claw>')
  .description('Start the scheduler daemon for a claw')
  .action(taskCommands.start);

task
  .command('stop <claw>')
  .description('Stop the scheduler daemon')
  .action(taskCommands.stop);

task
  .command('status [claw]')
  .description('Check scheduler status')
  .action(taskCommands.status);

task
  .command('run <claw> <taskName>')
  .description('Manually run a specific task')
  .option('-m, --model <model>', 'Override model')
  .action(taskCommands.run);

task
  .command('logs <claw> [taskName]')
  .description('View task execution logs')
  .option('-n, --lines <number>', 'Number of lines', '50')
  .action(taskCommands.logs);

const alias = program
  .command('alias')
  .description('Manage command aliases for quick access');

alias
  .command('set <alias> <claw>')
  .description('Create a shortcut command (e.g., cc-claw alias set hihr my-hr-bot)')
  .action(aliasCommands.set);

alias
  .command('remove <alias>')
  .alias('rm')
  .description('Remove an alias')
  .action(aliasCommands.remove);

alias
  .command('list')
  .alias('ls')
  .description('List all aliases')
  .action(aliasCommands.list);

program.parse();
