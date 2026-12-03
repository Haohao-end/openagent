<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted, type Ref } from 'vue'
import DocumentIndexNotification from '@/components/DocumentIndexNotification.vue'
import AgentNotification from '@/components/AgentNotification.vue'
import { useDocumentIndexNotificationWebSocket } from '@/hooks/use-document-index-notification-websocket'
import { useDocumentIndexNotificationPolling } from '@/hooks/use-document-index-notification-polling'
import { useAgentNotificationWebSocket } from '@/hooks/use-agent-notification-websocket'
import { useAgentNotificationPolling } from '@/hooks/use-agent-notification-polling'
import type { DocumentIndexNotification as DocumentNotificationType } from '@/models/notification'
import type { AgentNotification as AgentNotificationType } from '@/models/agent-notification'
import { useI18n } from 'vue-i18n'
import arcoEnUS from '@arco-design/web-vue/es/locale/lang/en-us'
import arcoZhCN from '@arco-design/web-vue/es/locale/lang/zh-cn'
import arcoZhTW from '@arco-design/web-vue/es/locale/lang/zh-tw'
import arcoJaJP from '@arco-design/web-vue/es/locale/lang/ja-jp'
import arcoDeDE from '@arco-design/web-vue/es/locale/lang/de-de'
import arcoKoKR from '@arco-design/web-vue/es/locale/lang/ko-kr'

const { locale } = useI18n()

const ARCO_LOCALE_MAP: Record<string, unknown> = {
  'zh-CN': arcoZhCN,
  'en-US': arcoEnUS,
  'zh-TW': arcoZhTW,
  'pt-BR': null,
  'pt-PT': arcoEnUS,
  'ja-JP': arcoJaJP,
  'de-DE': arcoDeDE,
  'ko-KR': arcoKoKR,
}

// Brazilian Portuguese (pt-BR) manual patch extending pt-PT.
// @arco-design/web-vue ships pt-pt but not pt-br, so we extend pt-pt with BR-specific terms.
import arcoPtPT from '@arco-design/web-vue/es/locale/lang/pt-pt'

const arcoPtBR: Record<string, unknown> = {
  ...(arcoPtPT as unknown as Record<string, unknown>),
  locale: 'pt-BR',
  Calendar: {
    ...(typeof (arcoPtPT as unknown as Record<string, unknown>)?.Calendar === 'object'
      ? ((arcoPtPT as unknown as Record<string, unknown>).Calendar as unknown as Record<string, unknown>)
      : {}),
    yearType: 'ano',
    view: {
      month: 'Mês',
      year: 'Ano',
      week: 'Semana',
      day: 'Dia',
    },
    months: {
      long: [
        'janeiro',
        'fevereiro',
        'março',
        'abril',
        'maio',
        'junho',
        'julho',
        'agosto',
        'setembro',
        'outubro',
        'novembro',
        'dezembro',
      ],
      short: [
        'jan.',
        'fev.',
        'mar.',
        'abr.',
        'mai.',
        'jun.',
        'jul.',
        'ago.',
        'set.',
        'out.',
        'nov.',
        'dez.',
      ],
    },
    weeks: {
      long: ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'],
      short: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
    },
    today: 'Hoje',
    weekBefore: 'Semana anterior',
    weekAfter: 'Semana seguinte',
    selectDate: 'Selecionar data',
    selectTime: 'Selecionar hora',
    startDate: 'Data inicial',
    endDate: 'Data de término',
    startTime: 'Hora de início',
    endTime: 'Hora de término',
    shortcut: 'Atalho',
    yesterday: 'Ontem',
    daysBefore: 'Anterior',
    tomorrow: 'Amanhã',
    daysAfter: 'Próximo',
    now: 'Agora',
    confirm: 'Confirmar',
    arrowDown: '↓',
    arrowUp: '↑',
    weekdays: ['A', 'S', 'T', 'Q', 'Q', 'S', 'S'],
    weekOfMonths: 'Semanas',
  },
  Transfer: {
    ...(typeof (arcoPtPT as unknown as Record<string, unknown>)?.Transfer === 'object'
      ? ((arcoPtPT as unknown as Record<string, unknown>).Transfer as unknown as Record<string, unknown>)
      : {}),
    filterPlaceholder: 'Digite para buscar',
    listNames: ['Disponível', 'Selecionado'],
    renderItem: (item: { label?: unknown }) => (typeof item.label === 'string' ? item.label : ''),
    checkAllName: 'Selecionar tudo',
  },
  Pagination: {
    ...(typeof (arcoPtPT as unknown as Record<string, unknown>)?.Pagination === 'object'
      ? ((arcoPtPT as unknown as Record<string, unknown>).Pagination as unknown as Record<string, unknown>)
      : {}),
    itemsPerPage: 'pág./pág',
    jumper: 'Ir para',
  },
}
const arcoLocale = computed(() => {
  if (locale.value === 'pt-BR') return (arcoPtBR as unknown as typeof arcoEnUS) ?? arcoEnUS
  return (ARCO_LOCALE_MAP[locale.value] as unknown as typeof arcoEnUS | null) ?? arcoZhCN
})

// 获取通知组件的引用
const documentNotificationRef = ref<InstanceType<typeof DocumentIndexNotification>>()
const agentNotificationRef = ref<InstanceType<typeof AgentNotification>>()
const POLLING_FALLBACK_DELAY = 3000

// 初始化文档索引通知 WebSocket 监听
const {
  subscribeToNotifications,
  isEnabled: isDocumentNotificationEnabled,
  isReady: isDocumentNotificationReady,
} = useDocumentIndexNotificationWebSocket()

// 初始化文档索引通知轮询备选方案
const { startPolling, stopPolling } = useDocumentIndexNotificationPolling()

// 初始化 Agent 通知 WebSocket 监听
const {
  subscribeToNotifications: subscribeToAgentNotifications,
  isEnabled: isAgentNotificationEnabled,
  isReady: isAgentNotificationReady,
} = useAgentNotificationWebSocket()

// 初始化 Agent 通知轮询备选方案
const { startPolling: startAgentPolling, stopPolling: stopAgentPolling } =
  useAgentNotificationPolling()

const handleDocumentNotifications = (notifications: DocumentNotificationType[]) => {
  notifications.forEach((notification) => {
    documentNotificationRef.value?.addNotification(notification)
  })
}

const handleAgentNotifications = (notifications: AgentNotificationType[]) => {
  notifications.forEach((notification) => {
    agentNotificationRef.value?.addNotification(notification)
  })
}

const createPollingFallbackController = (
  isEnabled: Ref<boolean>,
  isReady: Ref<boolean>,
  start: () => void,
  stop: () => void,
) => {
  let fallbackTimer: ReturnType<typeof setTimeout> | null = null
  let hasBeenReady = false

  const clearFallbackTimer = () => {
    if (!fallbackTimer) {
      return
    }

    clearTimeout(fallbackTimer)
    fallbackTimer = null
  }

  const startFallback = () => {
    if (hasBeenReady) {
      start()
      return
    }

    if (fallbackTimer) {
      return
    }

    fallbackTimer = setTimeout(() => {
      fallbackTimer = null
      if (!isReady.value) {
        start()
      }
    }, POLLING_FALLBACK_DELAY)
  }

  const stopFallback = () => {
    clearFallbackTimer()
    stop()

    if (isReady.value) {
      hasBeenReady = true
    }
  }

  watch(
    [isEnabled, isReady],
    ([enabled, ready]) => {
      if (!enabled) {
        stopFallback()
        return
      }

      if (ready) {
        stopFallback()
        return
      }

      startFallback()
    },
    { immediate: true },
  )

  return () => {
    clearFallbackTimer()
    stop()
  }
}

const stopDocumentPollingFallback = createPollingFallbackController(
  isDocumentNotificationEnabled,
  isDocumentNotificationReady,
  () => {
    startPolling(handleDocumentNotifications)
  },
  stopPolling,
)

const stopAgentPollingFallback = createPollingFallbackController(
  isAgentNotificationEnabled,
  isAgentNotificationReady,
  () => {
    startAgentPolling(handleAgentNotifications)
  },
  stopAgentPolling,
)

onMounted(() => {
  // 订阅文档索引完成通知（WebSocket 优先）
  subscribeToNotifications((notification: DocumentNotificationType) => {
    documentNotificationRef.value?.addNotification(notification)
  })

  // 订阅 Agent 完成通知
  subscribeToAgentNotifications((notification: AgentNotificationType) => {
    agentNotificationRef.value?.addNotification(notification)
  })
})

onUnmounted(() => {
  stopDocumentPollingFallback()
  stopAgentPollingFallback()
})
</script>

<template>
  <a-config-provider :locale="arcoLocale">
    <div class="h-full w-full flex flex-col">
      <!-- 文档索引完成通知组件 -->
      <document-index-notification ref="documentNotificationRef" />

      <!-- Agent 构建完成通知组件 -->
      <agent-notification ref="agentNotificationRef" />

      <!-- 路由视图 -->
      <router-view />
    </div>
  </a-config-provider>
</template>

<style scoped></style>
