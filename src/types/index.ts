/**
 * oh-my-pi 核心类型定义
 */

// ===== Skill 类型 =====

export interface SkillFrontmatter {
  name: string;
  description: string;
  version?: string;
  author?: string;
  category?: string;
  triggers?: string[];       // 触发关键词
  capabilities?: string[];   // 能力列表
  dependencies?: string[];   // 依赖的其他 skill
}

export interface LoadedSkill {
  id: string;
  name: string;
  description: string;
  path: string;
  frontmatter: SkillFrontmatter;
  content: string;           // SKILL.md 完整内容
  templates: Map<string, string>;  // templates/*.md 内容
}

export interface SkillRegistry {
  skills: Map<string, LoadedSkill>;
  findByTrigger(input: string): LoadedSkill | undefined;
  findByCapability(cap: string): LoadedSkill[];
  getSystemPrompt(): string;
}

// ===== Agent 类型 =====

export interface AgentConfig {
  model: string;             // provider/model 格式
  apiKey?: string;
  baseUrl?: string;
  workingDir: string;
  skillsDir: string[];
}

export interface SessionContext {
  sessionId: string;
  workingDir: string;
  loadedSkills: SkillRegistry;
  userPersona?: UserPersona;
}

export interface UserPersona {
  techStack: string[];
  codingStyle: {
    language: string;        // zh / en
    semicolons: boolean;
    quotes: 'single' | 'double';
    indent: number;
    lineLength: number;
  };
  preferences: Record<string, unknown>;
}

// ===== 记忆类型 =====

export interface MemoryEntry {
  level: 0 | 1 | 2 | 3;
  type: 'fact' | 'preference' | 'constraint' | 'lesson' | 'template';
  content: string;
  tags: string[];
  source: string;
  timestamp: Date;
}

// ===== CLI 类型 =====

export interface CliOptions {
  mode: 'interactive' | 'print' | 'rpc';
  skill?: string;
  workspace?: string;
  model?: string;
  listSkills?: boolean;
  listTemplates?: boolean;
}
