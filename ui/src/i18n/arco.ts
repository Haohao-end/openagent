import arcoEnUS from '@arco-design/web-vue/es/locale/lang/en-us'
import arcoZhCN from '@arco-design/web-vue/es/locale/lang/zh-cn'
import arcoZhTW from '@arco-design/web-vue/es/locale/lang/zh-tw'
import arcoPtPT from '@arco-design/web-vue/es/locale/lang/pt-pt'
import arcoJaJP from '@arco-design/web-vue/es/locale/lang/ja-jp'
import arcoDeDE from '@arco-design/web-vue/es/locale/lang/de-de'
import arcoKoKR from '@arco-design/web-vue/es/locale/lang/ko-kr'
import { DEFAULT_LOCALE, isSupportedLocale, type AppLocale } from '@/i18n/locale'

// Arco 2.57.0 provides Portuguese (pt-PT); keep its complete locale shape
// and override only the existing properties that need Brazilian wording.
const arcoPtBR: typeof arcoPtPT = {
  ...arcoPtPT,
  locale: 'pt-BR',
  pagination: {
    ...arcoPtPT.pagination,
    goto: 'Ir para',
    countPerPage: ' / página',
  },
  upload: {
    ...arcoPtPT.upload,
    buttonText: 'Enviar',
    error: 'Falha no envio',
  },
  image: {
    ...arcoPtPT.image,
    loading: 'Carregando',
  },
  typography: {
    ...arcoPtPT.typography,
    expand: 'Expandir',
    collapse: 'Recolher',
  },
  datePicker: {
    ...arcoPtPT.datePicker,
    rangePlaceholder: {
      ...arcoPtPT.datePicker.rangePlaceholder,
      time: ['Hora de início', 'Hora de término'],
    },
  },
}

const ARCO_LOCALES: Record<AppLocale, typeof arcoEnUS> = {
  'zh-CN': arcoZhCN,
  'en-US': arcoEnUS,
  'zh-TW': arcoZhTW,
  'pt-BR': arcoPtBR,
  'ja-JP': arcoJaJP,
  'de-DE': arcoDeDE,
  'ko-KR': arcoKoKR,
}

export const resolveArcoLocale = (locale: unknown) =>
  ARCO_LOCALES[isSupportedLocale(locale) ? locale : DEFAULT_LOCALE]
