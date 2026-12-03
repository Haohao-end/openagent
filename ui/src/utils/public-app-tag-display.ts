import type { AppLocale } from '@/i18n/locale'

const PUBLIC_TAG_LABELS: Record<string, Record<AppLocale, string>> = {
  general: {
    'zh-CN': '通用',
    'en-US': 'General',
    'zh-TW': '通用',
    'pt-BR': 'Geral',
    'ja-JP': '汎用',
    'de-DE': 'Allgemein',
    'ko-KR': '일반',
  },
  writing: {
    'zh-CN': '写作助手',
    'en-US': 'Writing',
    'zh-TW': '寫作助手',
    'pt-BR': 'Escrita',
    'ja-JP': '文章作成',
    'de-DE': 'Schreiben',
    'ko-KR': '글쓰기',
  },
  coding: {
    'zh-CN': '编程助手',
    'en-US': 'Coding',
    'zh-TW': '程式設計助手',
    'pt-BR': 'Programação',
    'ja-JP': 'プログラミング',
    'de-DE': 'Programmierung',
    'ko-KR': '코딩',
  },
  business: {
    'zh-CN': '商业分析',
    'en-US': 'Business',
    'zh-TW': '商業分析',
    'pt-BR': 'Análise de negócios',
    'ja-JP': 'ビジネス分析',
    'de-DE': 'Geschäftsanalyse',
    'ko-KR': '비즈니스 분석',
  },
  education: {
    'zh-CN': '教育学习',
    'en-US': 'Education',
    'zh-TW': '教育學習',
    'pt-BR': 'Educação',
    'ja-JP': '教育・学習',
    'de-DE': 'Bildung',
    'ko-KR': '교육·학습',
  },
  entertainment: {
    'zh-CN': '娱乐休闲',
    'en-US': 'Entertainment',
    'zh-TW': '娛樂休閒',
    'pt-BR': 'Entretenimento',
    'ja-JP': 'エンターテインメント',
    'de-DE': 'Unterhaltung',
    'ko-KR': '엔터테인먼트',
  },
  productivity: {
    'zh-CN': '效率工具',
    'en-US': 'Productivity',
    'zh-TW': '效率工具',
    'pt-BR': 'Produtividade',
    'ja-JP': '生産性',
    'de-DE': 'Produktivität',
    'ko-KR': '생산성',
  },
  customer_service: {
    'zh-CN': '客户服务',
    'en-US': 'Customer Service',
    'zh-TW': '客戶服務',
    'pt-BR': 'Atendimento ao cliente',
    'ja-JP': 'カスタマーサービス',
    'de-DE': 'Kundenservice',
    'ko-KR': '고객 서비스',
  },
  data_analysis: {
    'zh-CN': '数据分析',
    'en-US': 'Data Analysis',
    'zh-TW': '資料分析',
    'pt-BR': 'Análise de dados',
    'ja-JP': 'データ分析',
    'de-DE': 'Datenanalyse',
    'ko-KR': '데이터 분석',
  },
  translation: {
    'zh-CN': '翻译',
    'en-US': 'Translation',
    'zh-TW': '翻譯',
    'pt-BR': 'Tradução',
    'ja-JP': '翻訳',
    'de-DE': 'Übersetzung',
    'ko-KR': '번역',
  },
  marketing: {
    'zh-CN': '营销',
    'en-US': 'Marketing',
    'zh-TW': '行銷',
    'pt-BR': 'Marketing',
    'ja-JP': 'マーケティング',
    'de-DE': 'Marketing',
    'ko-KR': '마케팅',
  },
  research: {
    'zh-CN': '研究',
    'en-US': 'Research',
    'zh-TW': '研究',
    'pt-BR': 'Pesquisa',
    'ja-JP': 'リサーチ',
    'de-DE': 'Forschung',
    'ko-KR': '연구',
  },
  other: {
    'zh-CN': '其他',
    'en-US': 'Other',
    'zh-TW': '其他',
    'pt-BR': 'Outros',
    'ja-JP': 'その他',
    'de-DE': 'Sonstiges',
    'ko-KR': '기타',
  },
}

const CHINESE_CHAR_PATTERN = /[\u4e00-\u9fff]/

const humanizeTagId = (value: string) => {
  const normalized = String(value || '').trim()
  if (!normalized) return ''

  const spaced = normalized
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()

  if (!spaced) return normalized
  return spaced
    .split(' ')
    .map((segment) => {
      if (!segment) return segment
      if (/^[A-Z0-9]+$/.test(segment)) return segment
      return segment.charAt(0).toUpperCase() + segment.slice(1)
    })
    .join(' ')
}

export const getPublicAppTagDisplayName = (
  tag: { id: string; name: string },
  locale: AppLocale,
) => {
  if (Object.prototype.hasOwnProperty.call(PUBLIC_TAG_LABELS, tag.id)) {
    return PUBLIC_TAG_LABELS[tag.id][locale]
  }

  const fallbackName = humanizeTagId(tag.id)
  const rawName = String(tag.name || '').trim()

  if (locale === 'en-US') {
    if (rawName && !CHINESE_CHAR_PATTERN.test(rawName)) {
      return rawName
    }
    return fallbackName || rawName || tag.id
  }

  return rawName || fallbackName || tag.id
}

export const humanizeTagIdLabel = humanizeTagId
