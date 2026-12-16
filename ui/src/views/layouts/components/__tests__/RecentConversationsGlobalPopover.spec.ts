import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createTestI18n } from '@/i18n'
import RecentConversationsGlobalPopover from '../RecentConversationsGlobalPopover.vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

const mountPopover = (locale: 'zh-CN' | 'en-US', conversations: any[] = []) => {
  return mount(RecentConversationsGlobalPopover, {
    props: {
      conversations,
      loading: false,
    },
    global: {
      plugins: [createTestI18n(locale)],
      stubs: {
        'a-skeleton': { template: '<div />' },
        'a-skeleton-line': { template: '<div />' },
        'icon-message': { template: '<span />' },
        'icon-apps': { template: '<span />' },
      },
    },
  })
}

describe('RecentConversationsGlobalPopover localization', () => {
  it('localizes headers, empty state and action labels in English', () => {
    const wrapper = mountPopover('en-US')

    expect(wrapper.text()).toContain('Recent Conversations')
    expect(wrapper.text()).toContain('No recent conversations')
    expect(wrapper.text()).toContain('View all conversations')
    expect(wrapper.text()).not.toContain('最近对话')
    expect(wrapper.text()).not.toContain('查看全部对话')
  })

  it('localizes conversation preview labels and relative time', () => {
    const now = Math.floor(Date.now() / 1000)
    const wrapper = mountPopover('en-US', [
      {
        id: 'conv-1',
        name: 'Trip plan',
        source_type: 'app_debugger',
        app_name: '',
        human_message: 'hello',
        ai_message: 'hi there',
        latest_message_at: now - 120,
      },
    ])

    expect(wrapper.text()).toContain('1 total')
    expect(wrapper.text()).toContain('App')
    expect(wrapper.text()).toContain('User:')
    expect(wrapper.text()).toContain('AI:')
    expect(wrapper.text()).toContain('2 min ago')
    expect(wrapper.text()).not.toContain('用户:')
    expect(wrapper.text()).not.toContain('分钟前')
  })

  it('keeps Chinese labels intact for zh-CN', () => {
    const now = Math.floor(Date.now() / 1000)
    const wrapper = mountPopover('zh-CN', [
      {
        id: 'conv-2',
        name: '旅程',
        source_type: 'app_debugger',
        app_name: '',
        human_message: '你好',
        ai_message: '你好呀',
        latest_message_at: now - 30,
      },
    ])

    expect(wrapper.text()).toContain('刚刚')
    expect(wrapper.text()).toContain('1 条')
    expect(wrapper.text()).toContain('用户:')
    expect(wrapper.text()).toContain('AI:')
  })
})
