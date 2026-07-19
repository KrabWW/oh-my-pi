/**
 * Skill 加载器：自动扫描 skills/ 目录，加载 SKILL.md 和模板文件
 */
import { readdirSync, readFileSync, statSync, existsSync } from 'fs';
import { join, dirname, basename } from 'path';
import type { LoadedSkill, SkillFrontmatter, SkillRegistry } from '../types/index.js';

const SKILL_FILENAME = 'SKILL.md';
const TEMPLATES_DIR = 'templates';

/**
 * 从 Markdown 内容中提取 frontmatter
 */
export function parseFrontmatter(content: string): { frontmatter: SkillFrontmatter; body: string } {
  const fmRegex = /^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/;
  const match = content.match(fmRegex);

  if (!match) {
    return {
      frontmatter: { name: 'unnamed', description: '' },
      body: content,
    };
  }

  const rawFm = match[1];
  const body = match[2];

  // 解析 YAML frontmatter
  const frontmatter: Record<string, unknown> = {};
  const lines = rawFm.split('\n');
  let currentKey: string | null = null;
  let currentList: string[] | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // 列表项
    if (trimmed.startsWith('- ')) {
      const value = trimmed.slice(2).trim();
      if (currentList) {
        currentList.push(value);
      }
      continue;
    }

    // 键值对
    const colonIndex = trimmed.indexOf(':');
    if (colonIndex > 0) {
      currentKey = trimmed.slice(0, colonIndex).trim();
      const value = trimmed.slice(colonIndex + 1).trim();
      if (value === '') {
        currentList = [];
        frontmatter[currentKey] = currentList;
      } else {
        frontmatter[currentKey] = value.replace(/^["']|["']$/g, '');
        currentList = null;
      }
    }
  }

  return {
    frontmatter: {
      name: String(frontmatter.name || 'unnamed'),
      description: String(frontmatter.description || ''),
      version: frontmatter.version ? String(frontmatter.version) : undefined,
      author: frontmatter.author ? String(frontmatter.author) : undefined,
      category: frontmatter.category ? String(frontmatter.category) : undefined,
      triggers: Array.isArray(frontmatter.triggers) ? frontmatter.triggers : undefined,
      capabilities: Array.isArray(frontmatter.capabilities) ? frontmatter.capabilities : undefined,
      dependencies: Array.isArray(frontmatter.dependencies) ? frontmatter.dependencies : undefined,
    },
    body,
  };
}

/**
 * 加载单个 Skill 目录
 */
export function loadSkillFromDir(skillDir: string): LoadedSkill | null {
  const skillFile = join(skillDir, SKILL_FILENAME);
  if (!existsSync(skillFile)) return null;

  const content = readFileSync(skillFile, 'utf-8');
  const { frontmatter, body } = parseFrontmatter(content);

  const id = basename(skillDir);
  const templatesDir = join(skillDir, TEMPLATES_DIR);
  const templates = new Map<string, string>();

  // 加载模板文件
  if (existsSync(templatesDir)) {
    const entries = readdirSync(templatesDir);
    for (const entry of entries) {
      const templatePath = join(templatesDir, entry);
      const stat = statSync(templatePath);
      if (stat.isFile() && entry.endsWith('.md')) {
        const name = basename(entry, '.md');
        templates.set(name, readFileSync(templatePath, 'utf-8'));
      }
    }
  }

  return {
    id,
    name: frontmatter.name || id,
    description: frontmatter.description || '',
    path: skillDir,
    frontmatter,
    content: body,
    templates,
  };
}

/**
 * 扫描目录加载所有 Skills
 */
export function loadSkillsFromDirs(dirs: string[]): LoadedSkill[] {
  const skills: LoadedSkill[] = [];
  const seenIds = new Set<string>();

  for (const dir of dirs) {
    if (!existsSync(dir)) continue;

    const entries = readdirSync(dir);
    for (const entry of entries) {
      const skillDir = join(dir, entry);
      const stat = statSync(skillDir);
      if (!stat.isDirectory()) continue;

      const skill = loadSkillFromDir(skillDir);
      if (skill && !seenIds.has(skill.id)) {
        seenIds.add(skill.id);
        skills.push(skill);
      }
    }
  }

  return skills;
}

/**
 * 创建 Skill 注册表
 */
export function createSkillRegistry(skills: LoadedSkill[]): SkillRegistry {
  const skillMap = new Map<string, LoadedSkill>();
  for (const skill of skills) {
    skillMap.set(skill.id, skill);
  }

  return {
    skills: skillMap,

    findByTrigger(input: string): LoadedSkill | undefined {
      const lower = input.toLowerCase();
      for (const skill of skillMap.values()) {
        if (skill.frontmatter.triggers) {
          for (const trigger of skill.frontmatter.triggers) {
            if (lower.includes(trigger.toLowerCase())) {
              return skill;
            }
          }
        }
        // 也检查名称匹配
        if (lower.includes(skill.name.toLowerCase())) {
          return skill;
        }
      }
      return undefined;
    },

    findByCapability(cap: string): LoadedSkill[] {
      const results: LoadedSkill[] = [];
      for (const skill of skillMap.values()) {
        if (skill.frontmatter.capabilities?.includes(cap)) {
          results.push(skill);
        }
      }
      return results;
    },

    getSystemPrompt(): string {
      const parts: string[] = [
        '## 已加载的 Skills',
        '',
      ];

      for (const skill of skillMap.values()) {
        parts.push(`### ${skill.name}`);
        parts.push(`- ID: ${skill.id}`);
        parts.push(`- 描述: ${skill.description}`);
        if (skill.frontmatter.triggers?.length) {
          parts.push(`- 触发词: ${skill.frontmatter.triggers.join(', ')}`);
        }
        if (skill.frontmatter.capabilities?.length) {
          parts.push(`- 能力: ${skill.frontmatter.capabilities.join(', ')}`);
        }
        parts.push('');
      }

      parts.push('## 使用方式');
      parts.push('当用户请求与某个 Skill 的能力匹配时，请使用对应的模板和规则来响应。');
      parts.push('');

      return parts.join('\n');
    },
  };
}
