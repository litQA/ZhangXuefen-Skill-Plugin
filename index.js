import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const SKILL_FILE = fileURLToPath(
  new URL('./skills/zhangxuefeng-perspective/SKILL.md', import.meta.url),
)
const SKILL_DIR = dirname(SKILL_FILE)

export const name = 'zhangxuefeng-skill'
export const inject = ['skills']

/**
 * Register the bundled skill in the runtime skill layer.
 *
 * `ctx.skills.register` attaches its disposer to this plugin's fiber, so
 * disabling the plugin removes the skill from subsequent sessions.
 */
export function apply(ctx) {
  let skill

  try {
    skill = parseSkillMarkdown(readFileSync(SKILL_FILE, 'utf8'))
  } catch (error) {
    ctx.logger?.warn?.(
      `[zhangxuefeng-skill] skipped: ${error instanceof Error ? error.message : String(error)}`,
    )
    return
  }

  ctx.skills.register({
    name: skill.name,
    description: skill.description,
    content: skill.content,
    path: SKILL_FILE,
    resourceBase: { kind: 'directory', path: SKILL_DIR },
    source: 'bundled',
    invocation: { modelInvocable: true, userInvocable: true },
  })
}

/**
 * Minimal parser for the Agent Skills frontmatter used by SKILL.md.
 * Only top-level scalar keys and `|` / `>` blocks are needed here.
 */
export function parseSkillMarkdown(text) {
  const source = String(text).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(source)

  if (!match) {
    throw new Error('SKILL.md is missing YAML frontmatter')
  }

  const fields = parseTopLevelFields(match[1])
  const skillName = fields.get('name')
  const description = fields.get('description')
  const content = source.slice(match[0].length).replace(/^\n+/, '').replace(/\s+$/, '')

  if (!skillName) throw new Error('SKILL.md frontmatter has no name')
  if (!description) throw new Error('SKILL.md frontmatter has no description')
  if (!content) throw new Error('SKILL.md has an empty body')

  return { name: skillName, description, content }
}

function parseTopLevelFields(block) {
  const lines = block.split('\n')
  const fields = new Map()

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    if (line.trim() === '' || line.startsWith('#')) continue

    const keyMatch = /^([A-Za-z][\w-]*):(?:[ \t]*(.*))?$/.exec(line)
    if (!keyMatch) continue

    const key = keyMatch[1]
    const value = (keyMatch[2] ?? '').trim()

    if (/^[|>][+-]?$/.test(value)) {
      const blockLines = []
      let indent = null

      while (index + 1 < lines.length) {
        const next = lines[index + 1]

        if (next.trim() === '') {
          blockLines.push('')
          index += 1
          continue
        }

        const nextIndent = /^[ \t]*/.exec(next)[0].length
        if (nextIndent === 0) break
        if (indent === null) indent = nextIndent
        if (nextIndent < indent) break

        blockLines.push(next.slice(indent))
        index += 1
      }

      while (blockLines.at(-1) === '') blockLines.pop()
      fields.set(key, value.startsWith('>') ? foldLines(blockLines) : blockLines.join('\n'))
      continue
    }

    fields.set(key, unquote(value))
  }

  return fields
}

function foldLines(lines) {
  const paragraphs = []
  let current = []

  for (const line of lines) {
    if (line === '') {
      if (current.length > 0) paragraphs.push(current.join(' '))
      current = []
    } else {
      current.push(line)
    }
  }
  if (current.length > 0) paragraphs.push(current.join(' '))

  return paragraphs.join('\n')
}

function unquote(value) {
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    try {
      return JSON.parse(value)
    } catch {
      return value.slice(1, -1)
    }
  }

  if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1).replaceAll("''", "'")
  }

  return value
}
