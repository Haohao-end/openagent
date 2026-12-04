import { readFileSync } from 'node:fs'
import * as ts from 'typescript'
import { describe, expect, it } from 'vitest'
import zhCN from '@/i18n/messages/zh-CN'
import enUS from '@/i18n/messages/en-US'
import zhTW from '@/i18n/messages/zh-TW'
import ptBR from '@/i18n/messages/pt-BR'
import jaJP from '@/i18n/messages/ja-JP'
import deDE from '@/i18n/messages/de-DE'
import koKR from '@/i18n/messages/ko-KR'
import { SUPPORTED_LOCALES, type AppLocale } from '@/i18n/locale'

const MESSAGE_MAP: Record<AppLocale, Record<string, unknown>> = {
  'zh-CN': zhCN,
  'en-US': enUS,
  'zh-TW': zhTW,
  'pt-BR': ptBR,
  'ja-JP': jaJP,
  'de-DE': deDE,
  'ko-KR': koKR,
}

function collectEntries(
  obj: Record<string, unknown>,
  prefix = '',
): Map<string, string> {
  const result = new Map<string, string>()
  for (const [name, value] of Object.entries(obj)) {
    const key = prefix ? prefix + '.' + name : name
    if (typeof value === 'string') {
      result.set(key, value)
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [child, message] of collectEntries(
        value as Record<string, unknown>,
        key,
      )) {
        result.set(child, message)
      }
    }
  }
  return result
}

/**
 * Regression tests for workspace-level i18n keys referenced by hooks.
 *
 * Covers:
 * - workspace.workflow.createdSuccessfully / workspace.apiKey.createdSuccessfully
 * - All 7 entity deleteTitle / deleteContent pairs
 * - workspace.tool.* error notification keys
 * - Verifies every hook-referenced key exists in all 7 locales
 */
describe('i18n hook static translation keys', () => {
  const allEntries = new Map<string, Map<string, string>>()
  for (const locale of SUPPORTED_LOCALES) {
    allEntries.set(locale, collectEntries(MESSAGE_MAP[locale]))
  }

  // All keys actually called via t() in the hooks/ directory
  const HOOK_KEYS = [
    // use-workflow.ts
    'workspace.workflow.createdSuccessfully',
    'workspace.workflow.deleteTitle',
    'workspace.workflow.deleteContent',
    // use-api-key.ts
    'workspace.apiKey.deleteTitle',
    'workspace.apiKey.deleteContent',
    'workspace.apiKey.createdSuccessfully',
    // use-dataset.ts
    'workspace.dataset.deleteTitle',
    'workspace.dataset.deleteContent',
    // use-document.ts (within use-dataset.ts)
    'workspace.document.deleteTitle',
    'workspace.document.deleteContent',
    // use-segment.ts (within use-dataset.ts)
    'workspace.segment.deleteTitle',
    'workspace.segment.deleteContent',
    // use-tool.ts
    'workspace.tool.deleteTitle',
    'workspace.tool.deleteContent',
    'workspace.tool.updateFailed',
    'workspace.tool.createFailed',
    'workspace.tool.validateOpenAPISchema.failed',
  ]

  it.each(HOOK_KEYS)('all locales have "%s"', (key) => {
    for (const locale of SUPPORTED_LOCALES) {
      const entries = allEntries.get(locale)!
      const value = entries.get(key)
      expect(value, `${locale} should have key "${key}"`).toBeDefined()
      expect(typeof value).toBe('string')
      expect((value as string).length).toBeGreaterThan(0)
    }
  })

  // --- Per-language delete-confirmation checks ---

  describe('delete confirmations: no cross-entity mixing', () => {
    // Each entity's deleteContent must mention the entity itself, not another
    const checks: Array<[AppLocale, string, string[]]> = [
      // zh-CN: workflow mentions 工作流, apiKey mentions 密钥/钥匙
      ['zh-CN', 'workspace.workflow.deleteContent', ['工作流']],
      ['zh-CN', 'workspace.apiKey.deleteContent', ['密钥', '钥匙']],
      ['zh-CN', 'workspace.dataset.deleteContent', ['知识库']],
      ['zh-CN', 'workspace.document.deleteContent', ['文档']],
      ['zh-CN', 'workspace.segment.deleteContent', ['文档片段']],
      // en-US
      ['en-US', 'workspace.workflow.deleteContent', ['workflow']],
      ['en-US', 'workspace.apiKey.deleteContent', ['api key', 'API key']],
      ['en-US', 'workspace.dataset.deleteContent', ['dataset']],
      ['en-US', 'workspace.document.deleteContent', ['document']],
      ['en-US', 'workspace.segment.deleteContent', ['segment']],
      // ja-JP
      ['ja-JP', 'workspace.workflow.deleteContent', ['ワークフロー']],
      ['ja-JP', 'workspace.apiKey.deleteContent', ['APIキー']],
      ['ja-JP', 'workspace.dataset.deleteContent', ['データセット']],
      ['ja-JP', 'workspace.document.deleteContent', ['ドキュメント']],
      ['ja-JP', 'workspace.segment.deleteContent', ['セグメント']],
      // de-DE
      ['de-DE', 'workspace.workflow.deleteContent', ['Workflow']],
      ['de-DE', 'workspace.apiKey.deleteContent', ['API-Schlüssel']],
      ['de-DE', 'workspace.dataset.deleteContent', ['Datensatz']],
      ['de-DE', 'workspace.document.deleteContent', ['Dokument']],
      ['de-DE', 'workspace.segment.deleteContent', ['Dokumentsegments', 'Segment']],
      // ko-KR
      ['ko-KR', 'workspace.workflow.deleteContent', ['워크플로우']],
      ['ko-KR', 'workspace.apiKey.deleteContent', ['API 키']],
      ['ko-KR', 'workspace.dataset.deleteContent', ['데이터셋']],
      ['ko-KR', 'workspace.document.deleteContent', ['문서']],
      ['ko-KR', 'workspace.segment.deleteContent', ['세그먼트']],
      // pt-BR
      ['pt-BR', 'workspace.workflow.deleteContent', ['fluxo de trabalho']],
      ['pt-BR', 'workspace.apiKey.deleteContent', ['chave de API']],
      ['pt-BR', 'workspace.dataset.deleteContent', ['conjunto de dados']],
      ['pt-BR', 'workspace.document.deleteContent', ['documento']],
      ['pt-BR', 'workspace.segment.deleteContent', ['segmento']],
      // zh-TW
      ['zh-TW', 'workspace.workflow.deleteContent', ['工作流']],
      ['zh-TW', 'workspace.apiKey.deleteContent', ['金鑰']],
      ['zh-TW', 'workspace.dataset.deleteContent', ['知識庫']],
      ['zh-TW', 'workspace.document.deleteContent', ['檔案']],
      ['zh-TW', 'workspace.segment.deleteContent', ['檔案片段']],
    ]

    it.each(checks)('%s "%s" contains entity keyword', (_locale, key, keywords) => {
      const locale = _locale
      const entries = allEntries.get(locale)!
      const value = entries.get(key)
      expect(value).toBeDefined()
      const str = value as string
      const hasAny = keywords.some(kw => str.includes(kw))
      expect(hasAny, `${locale} ${key} should mention the entity`).toBe(true)
    })
  })

  // --- Creation-notification checks ---
  describe('creation success notifications', () => {
    const checks: Array<[AppLocale, string, string]> = [
      ['zh-CN', 'workspace.workflow.createdSuccessfully', '创建工作流成功'],
      ['zh-CN', 'workspace.apiKey.createdSuccessfully', '创建API密钥成功'],
      ['zh-TW', 'workspace.workflow.createdSuccessfully', '工作流建立成功'],
      ['zh-TW', 'workspace.apiKey.createdSuccessfully', 'API 金鑰建立成功'],
      ['en-US', 'workspace.workflow.createdSuccessfully', 'Workflow created successfully'],
      ['en-US', 'workspace.apiKey.createdSuccessfully', 'API key created successfully'],
      ['pt-BR', 'workspace.workflow.createdSuccessfully', 'Fluxo de trabalho criado com sucesso'],
      ['pt-BR', 'workspace.apiKey.createdSuccessfully', 'Chave de API criada com sucesso'],
      ['ja-JP', 'workspace.workflow.createdSuccessfully', 'ワークフローを作成しました'],
      ['ja-JP', 'workspace.apiKey.createdSuccessfully', 'APIキーを作成しました'],
      ['de-DE', 'workspace.workflow.createdSuccessfully', 'Workflow erfolgreich erstellt'],
      ['de-DE', 'workspace.apiKey.createdSuccessfully', 'API-Schlüssel erfolgreich erstellt'],
      ['ko-KR', 'workspace.workflow.createdSuccessfully', '워크플로우가 생성되었습니다'],
      ['ko-KR', 'workspace.apiKey.createdSuccessfully', 'API 키가 생성되었습니다'],
    ]

    it.each(checks)('%s "%s" == %s', (_locale, key, expected) => {
      const locale = _locale
      const entries = allEntries.get(locale)!
      const value = entries.get(key)
      expect(value, `${locale} key "${key}"`).toBe(expected)
    })
  })

  // --- Tool error notification keys ---
  describe('tool error notification keys', () => {
    const checks: Array<[AppLocale, string]> = [
      ['zh-CN', 'workspace.tool.updateFailed'],
      ['zh-CN', 'workspace.tool.createFailed'],
      ['zh-CN', 'workspace.tool.validateOpenAPISchema.failed'],
      ['en-US', 'workspace.tool.updateFailed'],
      ['en-US', 'workspace.tool.createFailed'],
      ['en-US', 'workspace.tool.validateOpenAPISchema.failed'],
      ['pt-BR', 'workspace.tool.updateFailed'],
      ['pt-BR', 'workspace.tool.createFailed'],
      ['pt-BR', 'workspace.tool.validateOpenAPISchema.failed'],
      ['ja-JP', 'workspace.tool.updateFailed'],
      ['ja-JP', 'workspace.tool.createFailed'],
      ['ja-JP', 'workspace.tool.validateOpenAPISchema.failed'],
      ['de-DE', 'workspace.tool.updateFailed'],
      ['de-DE', 'workspace.tool.createFailed'],
      ['de-DE', 'workspace.tool.validateOpenAPISchema.failed'],
      ['ko-KR', 'workspace.tool.updateFailed'],
      ['ko-KR', 'workspace.tool.createFailed'],
      ['ko-KR', 'workspace.tool.validateOpenAPISchema.failed'],
      ['zh-TW', 'workspace.tool.updateFailed'],
      ['zh-TW', 'workspace.tool.createFailed'],
      ['zh-TW', 'workspace.tool.validateOpenAPISchema.failed'],
    ]

    it.each(checks)('%s "%s" exists', (locale, key) => {
      const entries = allEntries.get(locale)!
      const value = entries.get(key)
      expect(value, `${locale} key "${key}"`).toBeDefined()
    })
  })
})

describe('actual hook translation references', () => {
  const files = [
    'use-workflow.ts', 'use-dataset.ts', 'use-conversation.ts',
    'use-api-key.ts', 'use-tool.ts', 'use-web-app.ts', 'use-oauth.ts',
  ]

  it.each(files)('checks every static translation call in %s', (file) => {
    const source = readFileSync(new URL('../../hooks/' + file, import.meta.url), 'utf8')
    const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true)
    const keys = new Set<string>()
    function visit(node: ts.Node) {
      if (ts.isCallExpression(node)) {
        const name = node.expression.getText(ast)
        const arg = node.arguments[0]
        if ((name === 't' || name === 'i18n.global.t') && arg && ts.isStringLiteralLike(arg)) {
          keys.add(arg.text)
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(ast)
    expect(keys.size).toBeGreaterThan(0)
    for (const locale of SUPPORTED_LOCALES) {
      const entries = collectEntries(MESSAGE_MAP[locale])
      for (const key of keys) {
        expect(entries.get(key), locale + ':' + key).toBeTruthy()
      }
    }
  })
})
