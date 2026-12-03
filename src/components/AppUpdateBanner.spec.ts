import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import AppUpdateBanner from './AppUpdateBanner.vue'

function mountBanner(
    props: { open: boolean; updating?: boolean } = { open: true }
) {
    return mount(AppUpdateBanner, {
        props,
        global: { stubs: { teleport: true } },
    })
}

describe('AppUpdateBanner', () => {
    it('is hidden when no update is available', () => {
        const wrapper = mountBanner({ open: false })

        expect(wrapper.find('[role="status"]').exists()).toBe(false)
    })

    it('shows the update hint and emits update on reload', async () => {
        const wrapper = mountBanner()

        const banner = wrapper.get('[role="status"]')
        expect(banner.text()).toContain('Nouvelle version disponible')
        expect(banner.text()).toContain(
            'Terminez votre tâche en cours avant de recharger'
        )

        await wrapper
            .get('[data-testid="update-banner-reload"]')
            .trigger('click')

        expect(wrapper.emitted('update')).toHaveLength(1)
    })

    it('disables actions while updating', () => {
        const wrapper = mountBanner({ open: true, updating: true })

        expect(
            wrapper.get('[data-testid="update-banner-reload"]').attributes()
                .disabled
        ).toBeDefined()
        expect(
            wrapper.get('[data-testid="update-banner-dismiss"]').attributes()
                .disabled
        ).toBeDefined()
    })

    it('can be dismissed', async () => {
        const wrapper = mountBanner()

        await wrapper
            .get('[data-testid="update-banner-dismiss"]')
            .trigger('click')

        expect(wrapper.find('[role="status"]').exists()).toBe(false)
    })
})
