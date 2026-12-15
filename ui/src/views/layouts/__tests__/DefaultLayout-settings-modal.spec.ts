import { flushPromises, shallowMount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { defineComponent, h } from 'vue'
import { createTestI18n } from '@/i18n'
import DefaultLayout from '../DefaultLayout.vue'

const mocks = vi.hoisted(() => ({
  loadCurrentUser: vi.fn(),
  handleLogout: vi.fn(),
}))

vi.mock('@/hooks/use-auth', () => ({
  useLogout: () => ({ handleLogout: mocks.handleLogout }),
}))

vi.mock('@/hooks/use-account', () => ({
  useGetCurrentUser: () => ({ current_user: { value: null }, loadCurrentUser: mocks.loadCurrentUser }),
}))

vi.mock('@/stores/credential', () => ({
  useCredentialStore: () => ({ credential: null, clear: vi.fn() }),
}))

vi.mock('@/stores/account', () => ({
  useAccountStore: () => ({
    account: { name: 'User', email: 'user@example.com', avatar: '' },
    update: vi.fn(),
    clear: vi.fn(),
  }),
}))

vi.mock('@/components/icons/IconOpenAgent.vue', () => ({
  default: { name: 'IconOpenAgent', template: '<div />' },
}))

vi.mock('@/views/layouts/components/LayoutSidebar.vue', () => ({
  default: { name: 'LayoutSidebar', template: '<div />' },
}))

vi.mock('@/views/layouts/components/RecentConversationsGlobalPopover.vue', () => ({
  default: { name: 'RecentConversationsGlobalPopover', template: '<div />' },
}))

vi.mock('@/views/auth/components/LoginModal.vue', () => ({
  default: { name: 'LoginModal', props: ['visible'], template: '<div />' },
}))

const stubs = {
  'a-layout-sider': { template: '<aside><slot /></aside>' },
  'a-layout-content': { template: '<main><slot /></main>' },
  'a-dropdown': { template: '<div><slot /></div>' },
  'a-doption': { template: '<div><slot name="icon" /><slot /></div>' },
  'a-avatar': { template: '<div><slot /></div>' },
  'a-button': { template: '<button><slot /></button>' },
  'icon-settings': { template: '<span />' },
  'icon-poweroff': { template: '<span />' },
}

const mountLayout = async (path: string) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/',
        component: DefaultLayout,
        children: [
          {
            path: 'home',
            component: defineComponent({ render: () => h('div', 'home') }),
          },
        ],
      },
    ],
  })
  await router.push(path)
  await router.isReady()
  const wrapper = shallowMount(DefaultLayout, {
    global: {
      plugins: [createTestI18n(), createPinia(), router],
      stubs,
    },
  })
  await flushPromises()
  return wrapper
}

describe('DefaultLayout settings modal mounting', () => {
  it('does not mount the lazy settings modal until it is opened', async () => {
    const wrapper = await mountLayout('/home')
    expect(wrapper.findComponent({ name: 'SettingModal' }).exists()).toBe(false)

    const setupState = (
      wrapper.vm.$ as unknown as { setupState: { openSettingModal: () => void } }
    ).setupState
    setupState.openSettingModal()
    await flushPromises()

    expect(wrapper.findComponent({ name: 'SettingModal' }).exists()).toBe(true)
    wrapper.unmount()
  })

  it('mounts the settings modal when the route requests the account settings tab', async () => {
    const wrapper = await mountLayout('/home?settings=account&tab=language')
    const setupState = (
      wrapper.vm.$ as unknown as {
        setupState: {
          settingModalVisible: boolean
          settingModalInitialTab: string
        }
      }
    ).setupState
    expect(wrapper.findComponent({ name: 'SettingModal' }).exists()).toBe(true)
    expect(setupState.settingModalVisible).toBe(true)
    expect(setupState.settingModalInitialTab).toBe('language')
    wrapper.unmount()
  })
})
