/**
 * Agent 会话封装：适配 pi-coding-agent SDK
 */
import type {
  AgentConfig,
  SkillRegistry,
  UserPersona,
  LoadedSkill,
} from '../types/index.js';

interface RunOnceOptions {
  prompt: string;
  skill?: string;
  config: AgentConfig;
  registry: SkillRegistry;
  persona?: UserPersona;
}

interface RunInteractiveOptions {
  config: AgentConfig;
  registry: SkillRegistry;
  persona?: UserPersona;
}

/**
 * 构建系统提示词：融合 Skill 注册表 + 用户画像
 */
function buildSystemPrompt(registry: SkillRegistry, persona?: UserPersona): string {
  const parts: string[] = [];

  parts.push('# oh-my-pi System Prompt');
  parts.push('');
  parts.push('你是 oh-my-pi，一个面向工程师的 AI Agent。');
  parts.push('你的目标不是聊天，而是帮工程师高效完成代码工程任务。');
  parts.push('');

  // 用户画像
  if (persona) {
    parts.push('## 用户画像');
    if (persona.techStack?.length) {
      parts.push(`- 技术栈: ${persona.techStack.join(', ')}`);
    }
    if (persona.codingStyle) {
      const cs = persona.codingStyle;
      parts.push(`- 代码风格: ${cs.language === 'zh' ? '中文注释' : 'English comments'}, ${cs.semicolons ? '分号' : '无分号'}, ${cs.quotes} quotes, ${cs.indent} spaces indent`);
    }
    parts.push('');
  }

  // Skills
  parts.push(registry.getSystemPrompt());

  // 通用规则
  parts.push('## 通用规则');
  parts.push('- 优先使用已加载的 Skill 能力来响应用户请求');
  parts.push('- 执行代码相关任务时，先检查工作目录结构');
  parts.push('- 修改文件前，先展示变更计划，等待确认');
  parts.push('- 使用代码块展示变更，标注文件路径');
  parts.push('- 完成后总结关键操作和变更');
  parts.push('');

  return parts.join('\n');
}

/**
 * 根据用户输入匹配最佳 Skill
 */
function resolveSkill(
  input: string,
  registry: SkillRegistry,
  explicitSkill?: string
): LoadedSkill | undefined {
  if (explicitSkill) {
    return registry.skills.get(explicitSkill);
  }
  return registry.findByTrigger(input);
}

/**
 * 单次执行模式
 */
export async function runOnce(options: RunOnceOptions): Promise<void> {
  const { prompt, skill: explicitSkill, config, registry, persona } = options;

  const skill = resolveSkill(prompt, registry, explicitSkill);
  const systemPrompt = buildSystemPrompt(registry, persona);

  // 构建增强 prompt
  let enhancedPrompt = prompt;
  if (skill) {
    enhancedPrompt = `[使用 Skill: ${skill.name}]\n\n${skill.content}\n\n用户请求: ${prompt}`;
  }

  console.log('\n🥧 oh-my-pi 正在思考...\n');

  try {
    // 动态导入 pi-coding-agent（ESM）
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pi: any = await import('@earendil-works/pi-coding-agent');

    // 创建编码工具集
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const tools = pi.createCodingTools?.(config.workingDir);

    // 创建会话
    const result = await pi.createAgentSession?.({
      cwd: config.workingDir,
      systemPrompt,
    });

    if (!result || typeof result !== 'object') {
      console.error('❌ 创建会话失败');
      process.exit(1);
    }

    const session = result.session;
    if (!session) {
      console.error('❌ 无法获取 session');
      process.exit(1);
    }

    // 发送 prompt
    const response = await session.prompt?.(enhancedPrompt);
    console.log(response);

    // 关闭会话
    await session.dispose?.();

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('❌ 执行失败:', message);

    // 降级输出：展示 Skill 匹配结果和系统提示词
    console.log('\n--- 降级模式（pi-coding-agent 加载异常）---\n');

    if (skill) {
      console.log(`✅ 匹配到 Skill: ${skill.name} (${skill.id})`);
      console.log(`   描述: ${skill.description}`);
      console.log(`   模板: ${Array.from(skill.templates.keys()).join(', ') || '无'}`);
      console.log();
    }

    console.log('📋 系统提示词片段:');
    console.log(systemPrompt.slice(0, 800));
    if (systemPrompt.length > 800) {
      console.log('... (truncated)');
    }
    console.log();

    console.log('📝 用户请求:', prompt);
    console.log();
    console.log('💡 提示: 请检查 API Key 配置和 pi-coding-agent 兼容性');
  }
}

/**
 * 交互模式
 */
export async function runInteractive(options: RunInteractiveOptions): Promise<void> {
  const { config, registry, persona } = options;

  console.log(`
╔════════════════════════════════════════╗
║     🥧 oh-my-pi 工程师 Agent 框架      ║
║                                        ║
║  已加载 ${String(registry.skills.size).padEnd(4)} 个 Skills               ║
║  工作目录: ${config.workingDir.padEnd(25)} ║
║  模型: ${config.model.padEnd(31)} ║
╚════════════════════════════════════════╝
`);

  if (registry.skills.size === 0) {
    console.log('💡 提示: 在 skills/ 目录添加 SKILL.md 文件来扩展能力');
    console.log('   示例: skills/code/SKILL.md');
  } else {
    console.log('📦 可用 Skills:');
    for (const skill of registry.skills.values()) {
      const desc = skill.description.length > 40
        ? skill.description.slice(0, 40) + '...'
        : skill.description;
      console.log(`   • ${skill.name} (${skill.id}) - ${desc}`);
    }
  }

  console.log('\n输入你的请求，或输入 /help 查看命令，Ctrl+C 退出\n');

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pi: any = await import('@earendil-works/pi-coding-agent');
    const systemPrompt = buildSystemPrompt(registry, persona);

    // 尝试用 pi 的 main 函数启动交互模式
    const { main } = pi;
    if (typeof main === 'function') {
      process.env.PI_SYSTEM_PROMPT = systemPrompt;
      await main([], {
        extensionFactories: [],
      });
    } else {
      throw new Error('pi.main is not available');
    }

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('❌ 启动交互模式失败:', message);
    console.log('\n进入简易交互模式...\n');

    // 降级：简易 readline 交互
    const readline = await import('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    const ask = () => {
      rl.question('🥧 > ', (input: string) => {
        const trimmed = input.trim();

        if (trimmed === '/quit' || trimmed === '/exit') {
          rl.close();
          return;
        }

        if (trimmed === '/help') {
          console.log('\n命令:');
          console.log('  /help     - 显示帮助');
          console.log('  /skills   - 列出 Skills');
          console.log('  /quit     - 退出\n');
          ask();
          return;
        }

        if (trimmed === '/skills') {
          for (const skill of registry.skills.values()) {
            console.log(`  • ${skill.name} (${skill.id})`);
          }
          console.log();
          ask();
          return;
        }

        if (!trimmed) {
          ask();
          return;
        }

        // 简单处理：显示匹配的 Skill
        const skill = registry.findByTrigger(trimmed);
        if (skill) {
          console.log(`\n[匹配到 Skill: ${skill.name}]`);
          console.log(`可用模板: ${Array.from(skill.templates.keys()).join(', ') || '无'}`);
        }

        console.log(`\n你说了: ${trimmed}`);
        console.log('(完整 Agent 响应需要配置 API Key 和模型)\n');
        ask();
      });
    };

    ask();
  }
}
