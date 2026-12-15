import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { createTestI18n } from '@/i18n'
import { defineComponent } from 'vue'
import WebAppsIndexView from '@/views/web-apps/IndexView.vue'

const mocks = vi.hoisted(() => ({
  state: {
    query: null as null | { value: string },
    messages: null as null | { value: Array<Record<string, any>> },
    webApp: null as null | { value: Record<string, any> },
    pinnedConversations: null as null | { value: Array<Record<string, any>> },
    unpinnedConversations: null as null | { value: Array<Record<string, any>> },
  },
  loadWebApp: vi.fn().mockResolvedValue(undefined),
  loadWebAppConversations: vi.fn().mockResolvedValue(undefined),
  handleWebAppChat: vi.fn().mockRejectedValue(new Error('网络异常')),
  handleStopWebAppChat: vi.fn().mockResolvedValue(undefined),
  loadConversationMessagesWithPage: vi.fn().mockResolvedValue(undefined),
  handleDeleteConversation: vi.fn(),
  handleUpdateConversationIsPinned: vi.fn().mockResolvedValue(undefined),
  handleGenerateSuggestedQuestions: vi.fn().mockResolvedValue(undefined),
  triggerFileInput: vi.fn(),
  handleFileChange: vi.fn(),
  adjustQueryTextareaHeight: vi.fn(),
  restoreQueryDraft: vi.fn(),
  stopAudioStream: vi.fn(),
  startAudioStream: vi.fn(),
  handleAudioToText: vi.fn().mockResolvedValue(undefined),
  audioSuccess: vi.fn(),
  audioText: { value: '' },
  isLoggedIn: { value: true },
}))

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('vue-router')>()
  return {
    ...actual,
    useRoute: () => ({
      params: { token: 'token-1' },
      query: {},
    }),
  }
})

vi.mock('@/stores/account', () => ({
  useAccountStore: () => ({
    account: {
      name: 'Tester',
      avatar: '',
    },
  }),
}))

vi.mock('@/stores/credential', () => ({
  useCredentialStore: () => ({
    credential: {
      access_token: 'test-token',
      expire_at: 4102444800,
    },
  }),
}))

vi.mock('@/utils/auth', () => ({
  isCredentialLoggedIn: () => mocks.isLoggedIn.value,
}))

vi.mock('@/hooks/use-chat-query-input', async () => {
  const { ref } = await import('vue')
  if (!mocks.state.query) {
    mocks.state.query = ref('')
  }
  return {
    useChatQueryInput: () => ({
      query: mocks.state.query,
      queryTextareaRef: ref<HTMLTextAreaElement | null>(null),
      adjustQueryTextareaHeight: mocks.adjustQueryTextareaHeight,
      restoreQueryDraft: mocks.restoreQueryDraft,
    }),
  }
})

vi.mock('@/hooks/use-conversation', async () => {
  const { ref } = await import('vue')
  if (!mocks.state.messages) {
    mocks.state.messages = ref<Array<Record<string, any>>>([])
  }
  return {
    useDeleteConversation: () => ({
      handleDeleteConversation: mocks.handleDeleteConversation,
    }),
    useGetConversationMessagesWithPage: () => ({
      loading: ref(false),
      messages: mocks.state.messages,
      loadConversationMessagesWithPage: mocks.loadConversationMessagesWithPage,
    }),
    useUpdateConversationIsPinned: () => ({
      handleUpdateConversationIsPinned: mocks.handleUpdateConversationIsPinned,
    }),
  }
})

vi.mock('@/hooks/use-web-app', async () => {
  const { ref } = await import('vue')
  if (!mocks.state.webApp) {
    mocks.state.webApp = ref({
      name: '测试机器人',
      icon: '',
      app_config: {
        features: [],
        speech_to_text: { enable: false },
        suggested_after_answer: { enable: false },
        text_to_speech: { enable: false, auto_play: false },
        opening_questions: [],
      },
    })
  }
  if (!mocks.state.pinnedConversations) {
    mocks.state.pinnedConversations = ref([])
  }
  if (!mocks.state.unpinnedConversations) {
    mocks.state.unpinnedConversations = ref([])
  }
  return {
    useGetWebApp: () => ({
      loading: ref(false),
      web_app: mocks.state.webApp,
      loadWebApp: mocks.loadWebApp,
    }),
    useGetAppConversations: () => ({
      loading: ref(false),
      pinned_conversations: mocks.state.pinnedConversations,
      unpinned_conversations: mocks.state.unpinnedConversations,
      loadWebAppConversations: mocks.loadWebAppConversations,
    }),
    useWebAppChat: () => ({
      loading: ref(false),
      handleWebAppChat: mocks.handleWebAppChat,
    }),
    useStopWebAppChat: () => ({
      loading: ref(false),
      handleStopWebAppChat: mocks.handleStopWebAppChat,
    }),
  }
})

vi.mock('@/hooks/use-ai', async () => {
  const { ref } = await import('vue')
  return {
    useGenerateSuggestedQuestions: () => ({
      suggested_questions: ref<string[]>([]),
      handleGenerateSuggestedQuestions: mocks.handleGenerateSuggestedQuestions,
      clearSuggestedQuestions: vi.fn(),
    }),
  }
})

vi.mock('@/hooks/use-chat-image-upload', () => ({
  useChatImageUpload: () => ({
    triggerFileInput: mocks.triggerFileInput,
    handleFileChange: mocks.handleFileChange,
  }),
}))

vi.mock('@/hooks/use-audio', async () => {
  const { ref } = await import('vue')
  return {
    useAudioPlayer: () => ({
      startAudioStream: mocks.startAudioStream,
      stopAudioStream: mocks.stopAudioStream,
    }),
    useAudioToText: () => ({
      loading: ref(false),
      text: mocks.audioText,
      handleAudioToText: mocks.handleAudioToText,
    }),
  }
})

vi.mock('@arco-design/web-vue', () => ({
  Message: { error: vi.fn(), success: mocks.audioSuccess, warning: vi.fn() },
}))

const buttonStub = {
  template: '<button v-bind="$attrs" @click="$emit(\'click\')"><slot /></button>',
}

const chatComposerStub = defineComponent({
  name: 'ChatComposer',
  props: {
    modelValue: { type: String, default: '' },
    deepThinkingEnabled: { type: Boolean, default: false },
    showUploadButton: { type: Boolean, default: false },
    showVoiceButton: { type: Boolean, default: false },
    showImagePreviews: { type: Boolean, default: false },
    uploadDisabled: { type: Boolean, default: false },
  },
  emits: ['update:modelValue', 'update:deepThinkingEnabled', 'input', 'submit'],
  template: `
    <div>
      <textarea
        :value="modelValue"
        @input="$emit('update:modelValue', $event.target.value); $emit('input', $event)"
      />
      <button
        type="button"
        aria-label="切换深度思考"
        @click="$emit('update:deepThinkingEnabled', !deepThinkingEnabled)"
      >
        深度思考
      </button>
      <button type="button" aria-label="发送消息" @click="$emit('submit')">发送消息</button>
    </div>
  `,
})

const defaultStubs = {
  AiMessage: true,
  HumanMessage: true,
  ChatConversationSkeleton: true,
  UpdateNameModal: true,
  DynamicScroller: true,
  DynamicScrollerItem: true,
  'a-button': buttonStub,
  'chat-composer': chatComposerStub,
  'a-avatar': true,
  'a-empty': true,
  'a-dropdown': true,
  'a-doption': true,
  'a-skeleton': true,
  'a-skeleton-line': true,
  'a-tooltip': true,
  'icon-edit': true,
  'icon-message': true,
  'icon-more': true,
  'icon-plus': true,
  'icon-voice': true,
  'icon-pause': true,
  'icon-send': true,
  'icon-loading': true,
  'icon-close': true,
  'icon-empty': true,
  'icon-poweroff': true,
}

const mountView = (options: Parameters<typeof shallowMount>[1] = {}) => {
  return shallowMount(WebAppsIndexView, {
    ...options,
    global: {
      ...options.global,
      stubs: {
        ...defaultStubs,
        ...options.global?.stubs,
      },
      plugins: [createTestI18n()],
    },
  })
}

describe('web-app chat submit failure', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    if (mocks.state.query) {
      mocks.state.query.value = ''
    }
    if (mocks.state.messages) {
      mocks.state.messages.value = []
    }
    if (mocks.state.pinnedConversations) {
      mocks.state.pinnedConversations.value = []
    }
    if (mocks.state.unpinnedConversations) {
      mocks.state.unpinnedConversations.value = []
    }
    mocks.audioText.value = ''
    mocks.isLoggedIn.value = true
    mocks.handleWebAppChat.mockRejectedValue(new Error('网络异常'))
    mocks.state.webApp!.value = {
      name: '测试机器人',
      icon: '',
      app_config: {
        features: [],
        speech_to_text: { enable: false },
        suggested_after_answer: { enable: false },
        text_to_speech: { enable: false, auto_play: false },
        opening_questions: [],
      },
    }
  })

  it('removes temporary blank message when chat request fails', async () => {
    const wrapper = mountView()

    await flushPromises()

    const composer = wrapper.getComponent(chatComposerStub)
    expect(composer.props('showUploadButton')).toBe(true)
    expect(composer.props('showImagePreviews')).toBe(true)
    expect(composer.props('uploadDisabled')).toBe(false)

    const textarea = wrapper.find('textarea')
    expect(textarea.exists()).toBe(true)
    await textarea.setValue('你好')

    const sendButton = wrapper.find('button[aria-label="发送消息"]')
    expect(sendButton.exists()).toBe(true)
    await sendButton.trigger('click')
    await flushPromises()

    expect(mocks.handleWebAppChat).toHaveBeenCalledWith(
      'token-1',
      expect.objectContaining({
        query: '你好',
        conversation_id: '',
        image_urls: [],
        enable_deep_thinking: false,
      }),
      expect.any(Function),
      expect.any(AbortSignal),
    )
    expect(mocks.state.messages?.value).toEqual([])
    expect(mocks.state.query?.value).toBe('你好')
    expect(mocks.adjustQueryTextareaHeight).toHaveBeenCalled()
    expect(mocks.state.unpinnedConversations?.value).toEqual([])
  })

  it('passes enable_deep_thinking when toggle is enabled', async () => {
    mocks.handleWebAppChat.mockResolvedValue(undefined)

    const wrapper = mountView()

    await flushPromises()

    await wrapper.find('textarea').setValue('生成附件')
    await wrapper.find('button[aria-label="切换深度思考"]').trigger('click')
    await wrapper.find('button[aria-label="发送消息"]').trigger('click')
    await flushPromises()

    expect(mocks.handleWebAppChat).toHaveBeenCalledWith(
      'token-1',
      expect.objectContaining({
        query: '生成附件',
        enable_deep_thinking: true,
      }),
      expect.any(Function),
      expect.any(AbortSignal),
    )
  })

  it('moves the pinned conversation by id when the list changes during the request', async () => {
    let finishPin!: () => void
    mocks.handleUpdateConversationIsPinned.mockImplementationOnce(
      (_id: string, _value: boolean, callback?: () => void) =>
        new Promise<void>((resolve) => {
          finishPin = () => {
            callback && callback()
            resolve()
          }
        }),
    )
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.findComponent(chatComposerStub).exists()).toBe(true)

    mocks.state.pinnedConversations!.value = [
      { id: 'pin-a', name: 'A' },
      { id: 'pin-b', name: 'B' },
    ]
    mocks.state.unpinnedConversations!.value = []
    await flushPromises()

    const state = (wrapper.vm.$ as any).setupState
    const pinRequest = state.changeIsPinned(0, true)

    // While the request is in flight, the list is refreshed and 'pin-a' is no longer at index 0.
    mocks.state.pinnedConversations!.value = [
      { id: 'pin-new', name: 'New' },
      { id: 'pin-a', name: 'A' },
      { id: 'pin-b', name: 'B' },
    ]
    await flushPromises()

    finishPin()
    await pinRequest

    expect(mocks.state.pinnedConversations!.value.map((item) => item.id)).toEqual(['pin-new', 'pin-b'])
    expect(mocks.state.unpinnedConversations!.value.map((item) => item.id)).toEqual(['pin-a'])
    wrapper.unmount()
  })

  it('preserves composer edits made while voice transcription is pending', async () => {
    let finishTranscription!: () => void
    mocks.handleAudioToText.mockImplementationOnce(() => new Promise<void>((resolve) => {
      finishTranscription = () => {
        mocks.audioText.value = 'voice transcription'
        resolve()
      }
    }))
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.findComponent(chatComposerStub).exists()).toBe(true)

    const state = (wrapper.vm.$ as any).setupState
    state.recorder = { stop: vi.fn(), getWAVBlob: () => new Blob(['voice']) }
    const transcriptionPromise = state.handleStopRecord()
    await flushPromises()
    mocks.state.query!.value = 'user edit'
    finishTranscription()
    await transcriptionPromise

    expect(mocks.state.query!.value).toBe('user edit')
    wrapper.unmount()
  })

  it('shows one success toast when voice transcription completes', async () => {
    mocks.handleAudioToText.mockImplementationOnce(async () => {
      mocks.audioText.value = 'voice transcription'
      mocks.audioSuccess('hook success')
    })
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.findComponent(chatComposerStub).exists()).toBe(true)

    const state = (wrapper.vm.$ as any).setupState
    state.recorder = { stop: vi.fn(), getWAVBlob: () => new Blob(['voice']) }
    await state.handleStopRecord()

    expect(mocks.audioSuccess).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('ignores an old stream event after switching conversations before the first event', async () => {
    let emitStreamEvent!: (event: unknown) => void
    let resolveStream!: (value: unknown) => void
    mocks.loadConversationMessagesWithPage.mockImplementation(async (conversationId: string) => {
      mocks.state.messages!.value = [{
        id: `message-${conversationId}`,
        render_id: `message-${conversationId}`,
        conversation_id: conversationId,
        query: `history ${conversationId}`,
        image_urls: [],
        input_parts: [],
        answer: `history ${conversationId}`,
        answer_parts: [],
        artifacts: [],
        total_token_count: 0,
        latency: 0,
        agent_thoughts: [],
        suggested_questions: [],
        created_at: 0,
      }]
    })
    mocks.handleWebAppChat.mockImplementation((_token, _request, onEvent) => {
      emitStreamEvent = onEvent
      return new Promise((resolve) => { resolveStream = resolve })
    })

    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.findComponent(chatComposerStub).exists()).toBe(true)

    const setupState = (wrapper.vm.$ as any).setupState
    await setupState.changeConversation('conversation-a')
    await flushPromises()
    mocks.state.query!.value = 'question from A'
    const submitPromise = setupState.handleSubmit()
    await flushPromises()
    await setupState.changeConversation('conversation-b')
    await flushPromises()

    emitStreamEvent({
      event: 'agent_message',
      data: { message_id: 'late-message-a', task_id: 'task-a', conversation_id: 'conversation-a', thought: 'stale answer from A' },
    })
    expect(mocks.state.messages!.value[0].id).toBe('message-conversation-b')
    expect(mocks.state.messages!.value[0].answer).toBe('history conversation-b')

    resolveStream(undefined)
    await submitPromise
    wrapper.unmount()
  })

  it('aborts the active chat stream when the Web App view unmounts', async () => {
    let streamSignal: AbortSignal | undefined
    mocks.handleWebAppChat.mockImplementationOnce((_token, _request, _onEvent, signal) => {
      streamSignal = signal
      return new Promise((resolve) => {
        signal.addEventListener('abort', () => resolve(undefined), { once: true })
      })
    })

    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.findComponent(chatComposerStub).exists()).toBe(true)
    const setupState = (wrapper.vm.$ as any).setupState
    mocks.state.query!.value = 'show trace events'
    const submitPromise = setupState.handleSubmit()
    await flushPromises()

    expect(streamSignal).toBeInstanceOf(AbortSignal)
    expect(streamSignal?.aborted).toBe(false)
    wrapper.unmount()
    expect(streamSignal?.aborted).toBe(true)
    await submitPromise
  })

  it('finalizes a new conversation when stopping its stream', async () => {
    let streamSignal: AbortSignal | undefined
    mocks.handleWebAppChat.mockImplementationOnce((_token, _request, onEvent, signal) => {
      streamSignal = signal
      onEvent({
        event: 'agent_message',
        data: {
          id: 'event-1',
          event: 'agent_message',
          message_id: 'message-1',
          task_id: 'task-1',
          conversation_id: 'conversation-1',
          thought: 'partial answer',
        },
      })
      return new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(new Error('request canceled')), { once: true })
      })
    })

    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.findComponent(chatComposerStub).exists()).toBe(true)
    const setupState = (wrapper.vm.$ as any).setupState
    mocks.state.query!.value = 'create and stop'
    const submitPromise = setupState.handleSubmit()
    await flushPromises()
    setupState.webAppChatLoading = true

    await setupState.handleStop()
    await submitPromise

    expect(mocks.handleStopWebAppChat).toHaveBeenCalledWith('token-1', 'task-1')
    expect(streamSignal?.aborted).toBe(true)
    expect(mocks.state.messages?.value[0].answer).toBe('partial answer')
    expect(mocks.state.unpinnedConversations?.value[0].id).toBe('conversation-1')
    expect(setupState.selectedConversation).toBe('conversation-1')
    wrapper.unmount()
  })

  it('hides authenticated-only controls and skips protected requests for guest visitors', async () => {
    mocks.isLoggedIn.value = false
    mocks.state.webApp!.value = {
      name: '测试机器人',
      icon: '',
      app_config: {
        features: [],
        speech_to_text: { enable: true },
        suggested_after_answer: { enable: true },
        text_to_speech: { enable: true, auto_play: true },
        opening_questions: [],
      },
    }
    mocks.handleWebAppChat.mockImplementationOnce(async (_token, _request, onEvent) => {
      onEvent({
        event: 'agent_message',
        data: {
          id: 'event-1',
          event: 'agent_message',
          message_id: 'message-1',
          task_id: 'task-1',
          conversation_id: 'conversation-1',
          thought: 'guest answer',
        },
      })
    })

    const wrapper = mountView()
    await flushPromises()

    const composer = wrapper.getComponent(chatComposerStub)
    expect(composer.props('showUploadButton')).toBe(false)
    expect(composer.props('showVoiceButton')).toBe(false)

    const setupState = (wrapper.vm.$ as any).setupState
    await expect(setupState.changeIsPinned(0, true)).resolves.toBeUndefined()
    await expect(setupState.deleteConversation(0, true)).resolves.toBeUndefined()
    expect(mocks.handleUpdateConversationIsPinned).not.toHaveBeenCalled()
    expect(mocks.handleDeleteConversation).not.toHaveBeenCalled()

    mocks.state.query!.value = 'hello'
    await setupState.handleSubmit()
    await flushPromises()

    expect(mocks.handleWebAppChat).toHaveBeenCalledTimes(1)
    expect(mocks.state.messages!.value[0].answer).toBe('guest answer')
    expect(mocks.handleGenerateSuggestedQuestions).not.toHaveBeenCalled()
    expect(mocks.startAudioStream).not.toHaveBeenCalled()

    await setupState.changeConversation('conversation-2')
    await flushPromises()
    expect(mocks.loadConversationMessagesWithPage).not.toHaveBeenCalled()
    expect(mocks.state.messages!.value).toEqual([])
    wrapper.unmount()
  })

  it('keeps the current stream active when conversation stop fails', async () => {
    let emitStreamEvent!: (event: unknown) => void
    let resolveStream!: () => void
    let streamSignal: AbortSignal | undefined
    mocks.handleWebAppChat.mockImplementationOnce((_token, _request, onEvent, signal) => {
      emitStreamEvent = onEvent
      streamSignal = signal
      return new Promise((resolve) => { resolveStream = () => resolve(undefined) })
    })
    mocks.handleStopWebAppChat.mockRejectedValueOnce(new Error('stop failed'))

    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.findComponent(chatComposerStub).exists()).toBe(true)
    const setupState = (wrapper.vm.$ as any).setupState
    mocks.state.query!.value = 'keep the original stream'
    const submitPromise = setupState.handleSubmit()
    await flushPromises()
    emitStreamEvent({
      event: 'agent_message',
      data: {
        id: 'event-1',
        event: 'agent_message',
        message_id: 'message-1',
        task_id: 'task-1',
        conversation_id: 'conversation-1',
        thought: 'partial answer',
      },
    })
    setupState.webAppChatLoading = true

    await expect(setupState.changeConversation('conversation-2')).rejects.toThrow('stop failed')

    expect(streamSignal?.aborted).toBe(false)
    expect(setupState.selectedConversation).toBe('new_conversation')
    emitStreamEvent({
      event: 'agent_message',
      data: { id: 'event-2', event: 'agent_message', thought: ' still streaming' },
    })
    expect(mocks.state.messages?.value[0].answer).toBe('partial answer still streaming')

    resolveStream()
    await submitPromise
    wrapper.unmount()
  })
})
