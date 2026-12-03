import { humanizeTagIdLabel } from '@/utils/public-app-tag-display'

export type SupportedLocale = 'zh-CN' | 'en-US' | 'zh-TW' | 'pt-BR' | 'ja-JP' | 'de-DE' | 'ko-KR'

const CATEGORY_LABEL_MAP: Record<string, { 'zh-CN': string; 'en-US': string; 'zh-TW': string; 'pt-BR': string; 'ja-JP': string; 'de-DE': string; 'ko-KR': string }> = {
  all: { 'zh-CN': '全部', 'en-US': 'All', 'zh-TW': '全部', 'pt-BR': 'Todos', 'ja-JP': 'すべて', 'de-DE': 'Alle', 'ko-KR': '전체' },
  general: { 'zh-CN': '通用', 'en-US': 'General', 'zh-TW': '通用', 'pt-BR': 'Geral', 'ja-JP': '一般', 'de-DE': 'Allgemein', 'ko-KR': '일반' },
  productivity: { 'zh-CN': '效率工具', 'en-US': 'Productivity', 'zh-TW': '效率工具', 'pt-BR': 'Produtividade', 'ja-JP': '生産性', 'de-DE': 'Produktivität', 'ko-KR': '생산성' },
  coding: { 'zh-CN': '编程工具', 'en-US': 'Coding', 'zh-TW': '編程工具', 'pt-BR': 'Codificação', 'ja-JP': 'コーディング', 'de-DE': 'Codierung', 'ko-KR': '코딩' },
  content_creation: { 'zh-CN': '内容创作', 'en-US': 'Content Creation', 'zh-TW': '內容創作', 'pt-BR': 'Criação de Conteúdo', 'ja-JP': 'コンテンツ作成', 'de-DE': 'Inserhaltserstellung', 'ko-KR': '콘텐츠 작성' },
  media: { 'zh-CN': '媒体音视频', 'en-US': 'Media & Audio', 'zh-TW': '媒體影音', 'pt-BR': 'Mídia & Áudio', 'ja-JP': 'メディア & オーディオ', 'de-DE': 'Medien & Audio', 'ko-KR': '미디어 & 오디오' },
  data_analysis: { 'zh-CN': '数据分析', 'en-US': 'Data Analysis', 'zh-TW': '資料分析', 'pt-BR': 'Análise de Dados', 'ja-JP': 'データ分析', 'de-DE': 'Datenanalyse', 'ko-KR': '데이터 분석' },
  observability: { 'zh-CN': '可观测运维', 'en-US': 'Observability', 'zh-TW': '可觀測維運', 'pt-BR': 'Observabilidade', 'ja-JP': '観測性', 'de-DE': 'Beobachtbarkeit', 'ko-KR': '관측성' },
  search: { 'zh-CN': '搜索', 'en-US': 'Search', 'zh-TW': '搜尋', 'pt-BR': 'Pesquisa', 'ja-JP': '検索', 'de-DE': 'Suche', 'ko-KR': '검색' },
  code: { 'zh-CN': '编程', 'en-US': 'Code', 'zh-TW': '編程', 'pt-BR': 'Codificação', 'ja-JP': 'コーディング', 'de-DE': 'Codierung', 'ko-KR': '코딩' },
  dev: { 'zh-CN': '开发', 'en-US': 'Development', 'zh-TW': '開發', 'pt-BR': 'Desenvolvimento', 'ja-JP': '開発', 'de-DE': 'Entwicklung', 'ko-KR': '개발' },
  design: { 'zh-CN': '设计', 'en-US': 'Design', 'zh-TW': '設計', 'pt-BR': 'Design', 'ja-JP': 'デザイン', 'de-DE': 'Design', 'ko-KR': '디자인' },
  security: { 'zh-CN': '安全', 'en-US': 'Security', 'zh-TW': '安全', 'pt-BR': 'Segurança', 'ja-JP': 'セキュリティ', 'de-DE': 'Sicherheit', 'ko-KR': '보안' },
  other: { 'zh-CN': '其他', 'en-US': 'Other', 'zh-TW': '其他', 'pt-BR': 'Outro', 'ja-JP': 'その他', 'de-DE': 'Andere', 'ko-KR': '기타' },
}

const TYPE_LABEL_MAP: Record<string, { 'zh-CN': string; 'en-US': string; 'zh-TW': string; 'pt-BR': string; 'ja-JP': string; 'de-DE': string; 'ko-KR': string }> = {
  str: { 'zh-CN': '字符串', 'en-US': 'String', 'zh-TW': '字串', 'pt-BR': 'String', 'ja-JP': '文字列', 'de-DE': 'Zeichenkette', 'ko-KR': '문자열' },
  int: { 'zh-CN': '整型', 'en-US': 'Integer', 'zh-TW': '整數', 'pt-BR': 'Inteiro', 'ja-JP': '整数', 'de-DE': 'Ganzzahl', 'ko-KR': '정수' },
  float: { 'zh-CN': '浮点型', 'en-US': 'Float', 'zh-TW': '浮點數', 'pt-BR': 'Ponto flutuante', 'ja-JP': '浮動小数点', 'de-DE': 'Gleitkomma', 'ko-KR': '부동소수점' },
  bool: { 'zh-CN': '布尔值', 'en-US': 'Boolean', 'zh-TW': '布林值', 'pt-BR': 'Booleano', 'ja-JP': 'ブール値', 'de-DE': 'Boolean', 'ko-KR': '부울 값' },
  string: { 'zh-CN': '字符串', 'en-US': 'String', 'zh-TW': '字串', 'pt-BR': 'String', 'ja-JP': '文字列', 'de-DE': 'Zeichenkette', 'ko-KR': '문자열' },
  number: { 'zh-CN': '数字', 'en-US': 'Number', 'zh-TW': '數字', 'pt-BR': 'Número', 'ja-JP': '数値', 'de-DE': 'Zahl', 'ko-KR': '숫자' },
  boolean: { 'zh-CN': '布尔值', 'en-US': 'Boolean', 'zh-TW': '布林值', 'pt-BR': 'Booleano', 'ja-JP': 'ブール値', 'de-DE': 'Boolean', 'ko-KR': '부울 값' },
}

const SKILL_CATEGORY_LABEL_MAP: Record<string, { 'zh-CN': string; 'en-US': string; 'zh-TW': string; 'pt-BR': string; 'ja-JP': string; 'de-DE': string; 'ko-KR': string }> = {
  '通用': { 'zh-CN': '通用', 'en-US': 'General', 'zh-TW': '通用', 'pt-BR': 'Geral', 'ja-JP': '一般', 'de-DE': 'Allgemein', 'ko-KR': '일반' },
  '效率工具': { 'zh-CN': '效率工具', 'en-US': 'Productivity', 'zh-TW': '效率工具', 'pt-BR': 'Produtividade', 'ja-JP': '生産性', 'de-DE': 'Produktivität', 'ko-KR': '생산성' },
  '编程工具': { 'zh-CN': '编程工具', 'en-US': 'Coding', 'zh-TW': '編程工具', 'pt-BR': 'Codificação', 'ja-JP': 'コーディング', 'de-DE': 'Codierung', 'ko-KR': '코딩' },
  '内容创作': { 'zh-CN': '内容创作', 'en-US': 'Content Creation', 'zh-TW': '內容創作', 'pt-BR': 'Criação de Conteúdo', 'ja-JP': 'コンテンツ作成', 'de-DE': 'Inserhaltserstellung', 'ko-KR': '콘텐츠 작성' },
  '媒体音视频': { 'zh-CN': '媒体音视频', 'en-US': 'Media & Audio', 'zh-TW': '媒體影音', 'pt-BR': 'Mídia & Áudio', 'ja-JP': 'メディア & オーディオ', 'de-DE': 'Medien & Audio', 'ko-KR': '미디어 & 오디오' },
  '数据分析': { 'zh-CN': '数据分析', 'en-US': 'Data Analysis', 'zh-TW': '資料分析', 'pt-BR': 'Análise de Dados', 'ja-JP': 'データ分析', 'de-DE': 'Datenanalyse', 'ko-KR': '데이터 분석' },
  '可观测运维': { 'zh-CN': '可观测运维', 'en-US': 'Observability', 'zh-TW': '可觀測維運', 'pt-BR': 'Observabilidade', 'ja-JP': '観測性', 'de-DE': 'Beobachtbarkeit', 'ko-KR': '관측성' },
  '搜索': { 'zh-CN': '搜索', 'en-US': 'Search', 'zh-TW': '搜尋', 'pt-BR': 'Pesquisa', 'ja-JP': '検索', 'de-DE': 'Suche', 'ko-KR': '검색' },
  '编程': { 'zh-CN': '编程', 'en-US': 'Code', 'zh-TW': '編程', 'pt-BR': 'Codificação', 'ja-JP': 'コーディング', 'de-DE': 'Codierung', 'ko-KR': '코딩' },
  '开发': { 'zh-CN': '开发', 'en-US': 'Development', 'zh-TW': '開發', 'pt-BR': 'Desenvolvimento', 'ja-JP': '開発', 'de-DE': 'Entwicklung', 'ko-KR': '개발' },
  '设计': { 'zh-CN': '设计', 'en-US': 'Design', 'zh-TW': '設計', 'pt-BR': 'Design', 'ja-JP': 'デザイン', 'de-DE': 'Design', 'ko-KR': '디자인' },
  '安全': { 'zh-CN': '安全', 'en-US': 'Security', 'zh-TW': '安全', 'pt-BR': 'Segurança', 'ja-JP': 'セキュリティ', 'de-DE': 'Sicherheit', 'ko-KR': '보안' },
  '其他': { 'zh-CN': '其他', 'en-US': 'Other', 'zh-TW': '其他', 'pt-BR': 'Outro', 'ja-JP': 'その他', 'de-DE': 'Andere', 'ko-KR': '기타' },
}

const SKILL_CATEGORY_ALIAS_RULES: Array<{
  test: RegExp
  label: { 'zh-CN': string; 'en-US': string; 'zh-TW': string; 'pt-BR': string; 'ja-JP': string; 'de-DE': string; 'ko-KR': string }
}> = [
  { test: /通用/, label: { 'zh-CN': '通用', 'en-US': 'General', 'zh-TW': '通用', 'pt-BR': 'Geral', 'ja-JP': '一般', 'de-DE': 'Allgemein', 'ko-KR': '일반' } },
  { test: /效率|辦公|办公|效率工具/, label: { 'zh-CN': '效率工具', 'en-US': 'Productivity', 'zh-TW': '效率工具', 'pt-BR': 'Produtividade', 'ja-JP': '生産性', 'de-DE': 'Produktivität', 'ko-KR': '생산성' } },
  { test: /編程|编程|代碼|代码|程式|程序|開發工具|开发工具/, label: { 'zh-CN': '编程工具', 'en-US': 'Coding', 'zh-TW': '編程工具', 'pt-BR': 'Codificação', 'ja-JP': 'コーディング', 'de-DE': 'Codierung', 'ko-KR': '코딩' } },
  { test: /開發|开发|研發|研发|軟體|软件/, label: { 'zh-CN': '开发', 'en-US': 'Development', 'zh-TW': '開發', 'pt-BR': 'Desenvolvimento', 'ja-JP': '開発', 'de-DE': 'Entwicklung', 'ko-KR': '개발' } },
  { test: /內容|内容|創作|创作|寫作|写作|文案/, label: { 'zh-CN': '内容创作', 'en-US': 'Content Creation', 'zh-TW': '內容創作', 'pt-BR': 'Criação de Conteúdo', 'ja-JP': 'コンテンツ作成', 'de-DE': 'Inserhaltserstellung', 'ko-KR': '콘텐츠 작성' } },
  { test: /媒體|媒体|音頻|音频|視頻|视频|音視頻|音视频/, label: { 'zh-CN': '媒体影音', 'en-US': 'Media & Audio', 'zh-TW': '媒體影音', 'pt-BR': 'Mídia & Áudio', 'ja-JP': 'メディア & オーディオ', 'de-DE': 'Medien & Audio', 'ko-KR': '미디어 & 오디오' } },
  { test: /資料|资料|分析|統計|统计/, label: { 'zh-CN': '数据分析', 'en-US': 'Data Analysis', 'zh-TW': '資料分析', 'pt-BR': 'Análise de Dados', 'ja-JP': 'データ分析', 'de-DE': 'Datenanalyse', 'ko-KR': '데이터 분석' } },
  { test: /可觀測|可观测|維運|运维|監控|监控|观测/, label: { 'zh-CN': '可观测运维', 'en-US': 'Observability', 'zh-TW': '可觀測維運', 'pt-BR': 'Observabilidade', 'ja-JP': '観測性', 'de-DE': 'Beobachtbarkeit', 'ko-KR': '관측성' } },
  { test: /搜尋|搜索|檢索|检索/, label: { 'zh-CN': '搜尋', 'en-US': 'Search', 'zh-TW': '搜尋', 'pt-BR': 'Pesquisa', 'ja-JP': '検索', 'de-DE': 'Suche', 'ko-KR': '검색' } },
  { test: /設計|设计|視覺|视觉|UI/, label: { 'zh-CN': '設計', 'en-US': 'Design', 'zh-TW': '設計', 'pt-BR': 'Design', 'ja-JP': 'デザイン', 'de-DE': 'Design', 'ko-KR': '디자인' } },
  { test: /安全|風控|风控|合規|合规/, label: { 'zh-CN': '安全', 'en-US': 'Security', 'zh-TW': '安全', 'pt-BR': 'Segurança', 'ja-JP': 'セキュリティ', 'de-DE': 'Sicherheit', 'ko-KR': '보안' } },
  { test: /其他|其它/, label: { 'zh-CN': '其他', 'en-US': 'Other', 'zh-TW': '其他', 'pt-BR': 'Outro', 'ja-JP': 'その他', 'de-DE': 'Andere', 'ko-KR': '기타' } },
]

const isChineseText = (value: string) => /[\u4e00-\u9fff]/.test(value)

const pickLocaleLabel = (entry: { 'zh-CN': string; 'en-US': string; 'zh-TW': string; 'pt-BR': string; 'ja-JP': string; 'de-DE': string; 'ko-KR': string }, locale: SupportedLocale) => {
  return entry[locale] || entry['zh-CN'] || entry['en-US']
}

export const getStoreCategoryDisplayName = (value: string, locale: SupportedLocale) => {
  const normalized = String(value || '').trim()
  if (!normalized) return ''

  const mapped = CATEGORY_LABEL_MAP[normalized]
  if (mapped) {
    return pickLocaleLabel(mapped, locale)
  }

  // Chinese category labels (simplified or traditional) must be alias-mapped for
  // every non-zh-CN locale, otherwise zh-TW / pt-BR / ja-JP / de-DE / ko-KR would
  // leak Simplified characters and en-US would show raw Chinese. zh-CN keeps the
  // raw label so custom Simplified categories are left untouched.
  if (locale !== 'zh-CN' && isChineseText(normalized)) {
    const alias = SKILL_CATEGORY_ALIAS_RULES.find((rule) => rule.test.test(normalized))
    if (alias) {
      return pickLocaleLabel(alias.label, locale)
    }
    if (locale === 'en-US') {
      return humanizeTagIdLabel(normalized)
    }
  }

  // Unknown / user-defined categories and tags are preserved verbatim.
  return normalized
}

export const getStoreTypeDisplayName = (value: string, locale: SupportedLocale) => {
  const normalized = String(value || '').trim()
  if (!normalized) return ''

  const mapped = TYPE_LABEL_MAP[normalized]
  if (mapped) {
    return pickLocaleLabel(mapped, locale)
  }

  return locale === 'en-US' ? humanizeTagIdLabel(normalized) : normalized
}

export const getSkillCategoryDisplayName = (value: string, locale: SupportedLocale) => {
  const normalized = String(value || '').trim()
  if (!normalized) return ''

  const mapped = SKILL_CATEGORY_LABEL_MAP[normalized]
  if (mapped) {
    return pickLocaleLabel(mapped, locale)
  }

  if (isChineseText(normalized)) {
    const alias = SKILL_CATEGORY_ALIAS_RULES.find((rule) => rule.test.test(normalized))
    if (alias) {
      return pickLocaleLabel(alias.label, locale)
    }
  }

  return getStoreCategoryDisplayName(normalized, locale)
}
