/**
 * 配置管理：加载 .env 和 oh-my-pi 配置文件
 */
import { config as dotenvConfig } from 'dotenv';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { resolve, join } from 'path';
import { homedir } from 'os';
import type { AgentConfig, UserPersona } from '../types/index.js';

dotenvConfig();

export const OMPI_DIR = join(homedir(), '.oh-my-pi');
export const OMPI_CONFIG_FILE = join(OMPI_DIR, 'config.yaml');

export function getDefaultConfig(): AgentConfig {
  const cwd = process.cwd();

  return {
    model: process.env.DEFAULT_MODEL || 'anthropic/claude-sonnet-4',
    apiKey: getApiKey(),
    baseUrl: process.env.OLLAMA_BASE_URL,
    workingDir: process.env.WORKSPACE_PATH || cwd,
    skillsDir: [
      join(cwd, 'skills'),           // 项目级 skills
      join(OMPI_DIR, 'skills'),      // 用户级 skills
    ],
  };
}

function getApiKey(): string | undefined {
  return (
    process.env.ANTHROPIC_API_KEY ||
    process.env.OPENAI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GROQ_API_KEY ||
    undefined
  );
}

export function ensureOmpiDir(): void {
  if (!existsSync(OMPI_DIR)) {
    mkdirSync(OMPI_DIR, { recursive: true });
  }
}

export function loadPersona(): UserPersona | undefined {
  const personaPath = join(OMPI_DIR, 'persona.yaml');
  if (!existsSync(personaPath)) return undefined;

  try {
    const yaml = readFileSync(personaPath, 'utf-8');
    return parseSimpleYaml(yaml) as unknown as UserPersona;
  } catch {
    return undefined;
  }
}

function parseSimpleYaml(yaml: string): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  const lines = yaml.split('\n');
  let currentKey = '';

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const match = trimmed.match(/^(\w+):\s*(.*)$/);
    if (match) {
      currentKey = match[1];
      result[currentKey] = match[2].trim();
    }
  }

  return result;
}
