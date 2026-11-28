# dsh-zhangxuefeng-skill

把 [张雪峰.skill](https://github.com/alchaincyf/zhangxuefeng-skill) 原样打包进 DeepSeek Harness 的 Host-only 插件。启用后，所有新会话都能发现并调用 `zhangxuefeng-perspective`，不需要把 skill 手工复制到项目或用户目录。

- **skill 内容零改动**：`skills/zhangxuefeng-perspective/` 是上游 v1.0.0 的逐字节副本，插件只读取、不重写。
- **插件代码无网络、无模型调用**：只做本地文件解析和 skill 注册，不代理请求，也不注入提示词。skill 正文要求查数据时，仍由当前会话自己的工具完成检索。
- **可随时停用**：禁用插件后，新会话不再提供该 skill。

## 安装

在 DSH 的插件管理页（设置 → 插件）点「添加插件」，选择本目录或打包后的 `.tgz`；也可以在支持 `plugin_manager` 的会话里安装本地 bundle。

安装完成后确认插件列表中出现「张雪峰视角」。插件以 bundle 形式工作，不需要构建步骤，也没有运行时依赖。

## 使用

在输入框输入：

```text
/zhangxuefeng-perspective
```

也可以直接用自然语言触发，例如「用张雪峰的视角看看」「张雪峰会怎么看」「切换到张雪峰」。skill 激活后会以张雪峰的口吻分析教育选择、职业规划、阶层流动等问题；它基于公开资料推断，不代表本人观点。

## 它是怎么工作的

`index.js` 在插件激活时读取包内的 `skills/zhangxuefeng-perspective/SKILL.md`，解析 Agent Skills frontmatter，然后调用 DSH 的 `ctx.skills.register()` 注册到 runtime skill 层：

- 技能名：`zhangxuefeng-perspective`
- 资源目录：包内的 `skills/zhangxuefeng-perspective/`
- 模型可调用、用户可用 `/zhangxuefeng-perspective` 调用
- 注册的 disposer 绑定在插件 fiber 上，禁用插件即注销

skill 正文里的相对路径（`references/research/`、`examples/`）会从包内资源目录解析，因此无需联网拉取。

## 更新 skill

1. 从上游下载新版本。
2. 用新版本内容整体替换 `skills/zhangxuefeng-perspective/`，保持目录名不变。
3. 如果上游改了 frontmatter 的 `name`，同步更新 `index.js` 里的路径和本文档中的调用名。
4. 运行 `npm test`，再提交并重新打包。

插件代码不解析或改写 skill 正文，因此上游内容更新不会与插件逻辑耦合。

## 目录结构

```text
plugin/
├── index.js                 # 读取并注册 skill
├── cordis.patch.yml         # bundle 层：插入插件行
├── locale/{zh,en}.json      # 插件列表里的标题与说明
├── icon.svg                 # 36×36 插件图标
├── skills/
│   └── zhangxuefeng-perspective/   # 上游 skill 原样副本
├── test/plugin.test.js      # 解析与注册测试
├── package.json
└── README.md
```

## 开发与测试

需要 Node.js 22.12+：

```bash
npm test
```

测试覆盖 frontmatter 解析、正文提取，以及 `apply()` 是否向 `ctx.skills` 注册了正确的名称、路径和资源目录。

## 来源与许可

- 上游 skill：[alchaincyf/zhangxuefeng-skill](https://github.com/alchaincyf/zhangxuefeng-skill)，作者花叔，MIT License。
- 本仓库中的 skill 副本未做任何内容修改，其许可证见 `skills/zhangxuefeng-perspective/LICENSE`。
- 插件胶水代码（`index.js`、`cordis.patch.yml`、locale、icon、测试）同样以 MIT License 发布，见根目录 `LICENSE`。
