import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { apply, parseSkillMarkdown } from '../index.js'

const skillFile = fileURLToPath(
  new URL('../skills/zhangxuefeng-perspective/SKILL.md', import.meta.url),
)

test('parses the bundled SKILL.md frontmatter and body', () => {
  const parsed = parseSkillMarkdown(readFileSync(skillFile, 'utf8'))

  assert.equal(parsed.name, 'zhangxuefeng-perspective')
  assert.match(parsed.description, /^张雪峰的思维框架与表达方式/)
  assert.match(parsed.description, /切换到张雪峰/)
  assert.match(parsed.content, /^# 张雪峰 · 思维操作系统/)
  assert.ok(parsed.content.includes('## 角色扮演规则（最重要）'))
  assert.ok(!parsed.content.includes('name: zhangxuefeng-perspective'))
})

test('apply() registers the skill with its bundled resources', () => {
  const registered = []
  const warnings = []
  const ctx = {
    skills: {
      register(skill) {
        registered.push(skill)
        return () => {}
      },
    },
    logger: {
      warn(message) {
        warnings.push(message)
      },
    },
  }

  apply(ctx)

  assert.deepEqual(warnings, [])
  assert.equal(registered.length, 1)

  const skill = registered[0]
  assert.equal(skill.name, 'zhangxuefeng-perspective')
  assert.match(skill.content, /^# 张雪峰 · 思维操作系统/)
  assert.equal(skill.source, 'bundled')
  assert.equal(skill.path, skillFile)
  assert.deepEqual(skill.resourceBase, {
    kind: 'directory',
    path: dirname(skillFile),
  })
  assert.deepEqual(skill.invocation, { modelInvocable: true, userInvocable: true })
  assert.ok(existsSync(skill.path))
})

test('parses quoted values and folded blocks', () => {
  const parsed = parseSkillMarkdown(
    '---\nname: "demo-skill"\ndescription: >\n  第一行\n  第二行\n\n  第二段\n---\n\n# 正文\n',
  )

  assert.equal(parsed.name, 'demo-skill')
  assert.equal(parsed.description, '第一行 第二行\n第二段')
  assert.equal(parsed.content, '# 正文')
})

test('rejects a SKILL.md without frontmatter', () => {
  assert.throws(() => parseSkillMarkdown('# 没有 frontmatter\n'), /missing YAML frontmatter/)
})
