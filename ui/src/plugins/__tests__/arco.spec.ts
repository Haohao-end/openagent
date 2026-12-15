import { describe, expect, it } from 'vitest'
import { createApp } from 'vue'
import { installArco } from '@/plugins/arco'

describe('arco plugin icon registration', () => {
  it('registers icons used by message actions, feedback and analysis views', () => {
    const app = createApp({ template: '<div />' })
    installArco(app)

    for (const name of ['icon-search', 'icon-thumb-up', 'icon-thumb-down', 'icon-sync']) {
      expect(app.component(name), `${name} should be globally registered`).toBeTruthy()
    }
  })
})
