import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createTestI18n } from '@/i18n'
import LoginBanner from '../LoginBanner.vue'

const mountBanner = (locale: 'zh-CN' | 'en-US') => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
  } as unknown as CanvasRenderingContext2D)
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
  } as DOMRect)
  return mount(LoginBanner, {
    attachTo: document.body,
    global: {
      plugins: [createTestI18n(locale)],
    },
  })
}

describe('LoginBanner localization', () => {
  it('renders localized title and subtitle in English', () => {
    const wrapper = mountBanner('en-US')

    expect(wrapper.text()).toContain('AI Agent App Development Platform')
    expect(wrapper.text()).toContain('Driving an automation revolution with AI agents')
    expect(wrapper.text()).not.toContain('应用开发平台')
    wrapper.unmount()
  })

  it('keeps the Chinese copy for zh-CN', () => {
    const wrapper = mountBanner('zh-CN')

    expect(wrapper.text()).toContain('AI Agent 应用开发平台')
    expect(wrapper.text()).toContain('用AI Agent驱动自动化革命')
    wrapper.unmount()
  })
})
