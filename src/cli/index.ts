/**
 * oh-my-pi CLI 入口
 */
import { Command } from 'commander';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { getDefaultConfig, loadPersona, ensureOmpiDir } from '../config/index.js';
import { loadSkillsFromDirs, createSkillRegistry } from '../skills/loader.js';
import { runInteractive, runOnce } from '../agent/session.js';
import type { CliOptions } from '../types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 读取 package.json 版本
let version = '0.1.0';
try {
  const pkg = JSON.parse(
    readFileSync(join(__dirname, '../../package.json'), 'utf-8')
  );
  version = pkg.version;
} catch {
  // fallback
}

const program = new Command()
  .name('oh-my-pi')
  .description('An engineer-centric AI Agent framework')
  .version(version, '-v, --version', '显示版本号')
  .option('-s, --skill <skill>', '指定使用的 Skill (如: code, arch, db)')
  .option('-w, --workspace <dir>', '设置工作目录')
  .option('-m, --model <model>', '指定模型 (如: anthropic/claude-sonnet-4)')
  .option('--list-skills', '列出所有已加载的 Skills')
  .option('--list-templates', '列出所有可用的模板')
  .argument('[prompt]', '单次执行的提示词（留空进入交互模式）');

export async function main() {
  program.parse();
  const options = program.opts<CliOptions>();
  const prompt = program.args[0];

  // 初始化配置
  ensureOmpiDir();
  const config = getDefaultConfig();

  if (options.workspace) {
    config.workingDir = options.workspace;
  }
  if (options.model) {
    config.model = options.model;
  }

  // 加载 Skills
  const rawSkills = loadSkillsFromDirs(config.skillsDir);
  const registry = createSkillRegistry(rawSkills);
  const persona = loadPersona();

  // --list-skills
  if (options.listSkills) {
    console.log('\n🥧 oh-my-pi 已加载 Skills\n');
    if (registry.skills.size === 0) {
      console.log('  (暂无 Skills，请在 skills/ 目录添加 SKILL.md)');
    }
    for (const skill of registry.skills.values()) {
      console.log(`  📦 ${skill.name} (${skill.id})`);
      console.log(`     ${skill.description}`);
      if (skill.frontmatter.triggers?.length) {
        console.log(`     触发词: ${skill.frontmatter.triggers.join(', ')}`);
      }
      console.log();
    }
    process.exit(0);
  }

  // --list-templates
  if (options.listTemplates) {
    console.log('\n🥧 oh-my-pi 可用模板\n');
    for (const skill of registry.skills.values()) {
      if (skill.templates.size > 0) {
        console.log(`  📦 ${skill.name}:`);
        for (const name of skill.templates.keys()) {
          console.log(`     - ${name}`);
        }
        console.log();
      }
    }
    process.exit(0);
  }

  // 检查模型配置
  if (!config.apiKey && !config.model.startsWith('ollama/')) {
    console.error('❌ 未配置 API Key，请设置以下环境变量之一：');
    console.error('   ANTHROPIC_API_KEY / OPENAI_API_KEY / GOOGLE_API_KEY / GROQ_API_KEY');
    console.error('   或配置本地模型: DEFAULT_MODEL=ollama/llama3.1');
    process.exit(1);
  }

  // 单次执行模式
  if (prompt) {
    await runOnce({
      prompt,
      skill: options.skill,
      config,
      registry,
      persona,
    });
    return;
  }

  // 交互模式
  await runInteractive({
    config,
    registry,
    persona,
  });
}

// 直接运行
main().catch((err: Error) => {
  console.error('❌ 错误:', err.message);
  process.exit(1);
});
