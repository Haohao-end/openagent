import { readFileSync } from 'node:fs'
import { URL } from 'node:url'
import * as ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { baseCompile } from '@intlify/message-compiler'
import { createTestI18n } from '@/i18n'
import { SUPPORTED_LOCALES, type AppLocale } from '@/i18n/locale'
import enUS from '@/i18n/messages/en-US'
import zhCN from '@/i18n/messages/zh-CN'
import zhTW from '@/i18n/messages/zh-TW'
import ptBR from '@/i18n/messages/pt-BR'
import jaJP from '@/i18n/messages/ja-JP'
import deDE from '@/i18n/messages/de-DE'
import koKR from '@/i18n/messages/ko-KR'

const MESSAGE_MAP: Record<AppLocale, Record<string, unknown>> = {
  'zh-CN': zhCN,
  'en-US': enUS,
  'zh-TW': zhTW,
  'pt-BR': ptBR,
  'ja-JP': jaJP,
  'de-DE': deDE,
  'ko-KR': koKR,
}

function collectEntries(obj: Record<string, unknown>, prefix = ''): Map<string, string> {
  const result = new Map<string, string>()
  for (const [name, value] of Object.entries(obj)) {
    const key = prefix ? prefix + '.' + name : name
    if (typeof value === 'string') {
      result.set(key, value)
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [child, message] of collectEntries(value as Record<string, unknown>, key)) {
        result.set(child, message)
      }
    } else {
      throw new Error('Non-message value: ' + key)
    }
  }
  return result
}

// Inspect the source AST, not an imported object where duplicates have
// already been overwritten by JavaScript.
function sourceEntries(content: string, name: string): Map<string, string> {
  const source = ts.createSourceFile(name, content, ts.ScriptTarget.Latest, true)
  const assignment = source.statements.find(ts.isExportAssignment)
  if (!assignment || !ts.isObjectLiteralExpression(assignment.expression)) {
    throw new Error('Expected a default message object in ' + name)
  }

  const result = new Map<string, string>()
  function walk(node: ts.ObjectLiteralExpression, prefix = '') {
    const seen = new Set<string>()
    for (const property of node.properties) {
      if (!ts.isPropertyAssignment(property)) throw new Error('Invalid message property in ' + name)
      const propertyName = property.name
      if (!ts.isIdentifier(propertyName) && !ts.isStringLiteral(propertyName) && !ts.isNumericLiteral(propertyName)) {
        throw new Error('Unsupported message key in ' + name)
      }
      const key = prefix ? prefix + '.' + propertyName.text : propertyName.text
      if (seen.has(propertyName.text)) throw new Error('Duplicate message key: ' + name + ':' + key)
      seen.add(propertyName.text)

      const value = property.initializer
      if (ts.isObjectLiteralExpression(value)) {
        walk(value, key)
      } else if (ts.isStringLiteral(value) || ts.isNoSubstitutionTemplateLiteral(value)) {
        if (result.has(key)) throw new Error('Duplicate message path: ' + name + ':' + key)
        result.set(key, value.text)
      } else {
        throw new Error('Non-string message: ' + name + ':' + key)
      }
    }
  }
  walk(assignment.expression)
  return result
}

function compilePlaceholders(message: string, key: string): string[] {
  const { ast } = baseCompile(message, {
    jit: true,
    optimize: false,
    minify: false,
    location: false,
    onError: (error) => {
      throw new Error(key + ': ' + error.message)
    },
  })
  const placeholders: string[] = []
  function walk(value: unknown) {
    if (!value || typeof value !== 'object') return
    if (Array.isArray(value)) {
      value.forEach(walk)
      return
    }
    const node = value as Record<string, unknown>
    // A named AST node has a string key; a list AST node has a numeric index.
    // Literal Jinja examples are text nodes, not interpolation parameters.
    if (typeof node.key === 'string') placeholders.push('named:' + node.key)
    if (typeof node.index === 'number') placeholders.push('list:' + node.index)
    Object.values(node).forEach(walk)
  }
  walk(ast)
  return placeholders.sort()
}

const baseEntries = collectEntries(zhCN)
const baseKeys = [...baseEntries.keys()].sort()
const basePlaceholders = new Map(
  [...baseEntries].map(([key, value]) => [key, compilePlaceholders(value, 'zh-CN:' + key)]),
)

describe('i18n key consistency', () => {
  it.each(SUPPORTED_LOCALES)('checks exact source and runtime keys for %s', (locale) => {
    const entries = collectEntries(MESSAGE_MAP[locale])
    const content = readFileSync(new URL('../messages/' + locale + '.ts', import.meta.url), 'utf8')
    const source = sourceEntries(content, locale)

    expect([...entries.keys()].sort()).toEqual(baseKeys)
    expect(source).toEqual(entries)
    for (const [key, value] of entries) {
      expect(value.trim().length, locale + ':' + key).toBeGreaterThan(0)
    }
  })

  it('rejects duplicate source properties even if JavaScript would overwrite them', () => {
    expect(() => sourceEntries("export default { nested: { value: 'one', value: 'two' } }", 'fixture'))
      .toThrow('Duplicate message key')
  })

  it.each(SUPPORTED_LOCALES)('compiles every message and checks exact interpolation parameters for %s', (locale) => {
    for (const [key, value] of collectEntries(MESSAGE_MAP[locale])) {
      expect(compilePlaceholders(value, locale + ':' + key), locale + ':' + key)
        .toEqual(basePlaceholders.get(key))
    }
  })

  it('rejects malformed message syntax instead of ignoring diagnostics', () => {
    expect(() => compilePlaceholders('Invalid {{parameter_name}}', 'fixture')).toThrow()
  })

  it.each(SUPPORTED_LOCALES)('renders Jinja2 examples literally for %s', (locale) => {
    const i18n = createTestI18n(locale)
    const examples = [...collectEntries(MESSAGE_MAP[locale])].filter(([, value]) =>
      /\{'(\{\{parameter_name\}\})'\}/.test(value),
    )
    expect(examples).toHaveLength(4)
    for (const [key, value] of examples) {
      expect(i18n.global.t(key), locale + ':' + key)
        .toBe(value.replace(/\{'(\{\{parameter_name\}\})'\}/g, '$1'))
    }
  })

  it.each(SUPPORTED_LOCALES)('provides all seven language names for %s', (locale) => {
    const entries = collectEntries(MESSAGE_MAP[locale])
    const options = [...entries].filter(([key]) => key.startsWith('settings.language.options.'))
    expect(options.map(([key]) => key.split('.').pop()).sort())
      .toEqual(['zhCN', 'enUS', 'zhTW', 'ptBR', 'jaJP', 'deDE', 'koKR'].sort())
  })
})
