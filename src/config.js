import { homedir } from 'os';
import { join, resolve } from 'path';
import { existsSync, readFileSync, mkdirSync, readdirSync, statSync } from 'fs';
import yaml from 'js-yaml';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export const CLAW_HOME = resolve(homedir(), '.cc-claw');
export const CLAWS_DIR = join(CLAW_HOME, 'claws');
export const PIDS_DIR = join(CLAW_HOME, 'pids');
export const TEMPLATE_DIR = join(__dirname, '..', 'templates');

export function ensureDirs() {
  for (const dir of [CLAW_HOME, CLAWS_DIR, PIDS_DIR]) {
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  }
}

export function getClawDir(name) {
  return join(CLAWS_DIR, name);
}

export function clawExists(name) {
  return existsSync(getClawDir(name));
}

export function loadTasks(clawDir) {
  const tasksFile = join(clawDir, 'tasks.yaml');
  if (!existsSync(tasksFile)) return {};
  const content = readFileSync(tasksFile, 'utf-8');
  const parsed = yaml.load(content);
  return parsed?.tasks || {};
}

export function getPidFile(name) {
  return join(PIDS_DIR, `${name}.pid`);
}

export function getAllClaws() {
  if (!existsSync(CLAWS_DIR)) return [];
  return readdirSync(CLAWS_DIR).filter(f =>
    statSync(join(CLAWS_DIR, f)).isDirectory()
  );
}
