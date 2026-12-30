import { createTestingPinia } from '@pinia/testing'
import { VueQueryPlugin } from '@tanstack/vue-query'
import { flushPromises, mount } from '@vue/test-utils'
import { HttpResponse, http } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'vue-sonner'

import type { OperatingDayResource, TicketResource } from '@/api/model'
import { useAuthStore } from '@/stores/auth'
import { useOperatingDayStore } from '@/stores/operating-day'

import { server } from '../../tests/setup'
import TicketDetailContent from './TicketDetailContent.vue'

vi.mock('vue-sonner', () => ({ toast: { error: vi.fn() } }))

const ticket: TicketResource = {
    id: 12,
    total: '6.00',
    payment_method: 'cash',
    operating_day_id: 1,
    member_id: 4,
    sold_at: '2026-06-15T11:10:00Z',
    deleted_at: null,
    created_at: null,
    updated_at: null,
    member: { id: 4, first_name: 'Anna', last_name: 'Exemple' },
    stockLocation: { id: 1, name: 'Buvette', description: null, active: true },
    ticketItems: [],
}

const openDay = { id: 1, closed_at: null } as OperatingDayResource

function mountContent(
    overrides: Partial<TicketResource> = {},
    day: OperatingDayResource | null = openDay
) {
    const pinia = createTestingPinia({
        createSpy: vi.fn,
        stubActions: false,
    })
    useOperatingDayStore().currentDay = day
    vi.spyOn(useAuthStore(), 'hasPermission').mockReturnValue(true)

    return mount(TicketDetailContent, {
        props: { ticket: { ...ticket, ...overrides } },
        global: { plugins: [pinia, VueQueryPlugin] },
        attachTo: document.body,
    })
}

async function confirmRefund(wrapper: ReturnType<typeof mountContent>) {
    await wrapper.get('button').trigger('click')
    await flushPromises()
    const confirm = [...document.body.querySelectorAll('button')].find(
        (button) => button.textContent?.trim() === 'Rembourser'
    )
    confirm?.click()
}

describe('TicketDetailContent', () => {
    beforeEach(() => {
        document.body.innerHTML = ''
        vi.clearAllMocks()
    })

    it('shows the member and the stock location', () => {
        const wrapper = mountContent()

        expect(wrapper.text()).toContain('Anna Exemple')
        expect(wrapper.text()).toContain('Buvette')
    })

    it('offers the refund of a ticket of the open day', () => {
        expect(mountContent().text()).toContain('Rembourser le ticket')
    })

    it.each([
        ['already refunded', { deleted_at: '2026-06-15T11:20:00Z' }, openDay],
        ['of another day', { operating_day_id: 2 }, openDay],
        [
            'of a closed day',
            {},
            { ...openDay, closed_at: '2026-06-15T18:00:00Z' },
        ],
        ['without a day', {}, null],
    ])('does not offer the refund of a ticket %s', (_, overrides, day) => {
        expect(mountContent(overrides, day).text()).not.toContain('Rembourser')
    })

    it('emits refunded once the server accepted the refund', async () => {
        server.use(
            http.post('*/register/tickets/12/refund', () =>
                HttpResponse.json({ message: 'Ticket remboursé.' })
            )
        )
        const wrapper = mountContent()

        await confirmRefund(wrapper)

        await vi.waitFor(() =>
            expect(wrapper.emitted('refunded')).toHaveLength(1)
        )
        expect(toast.error).not.toHaveBeenCalled()
    })

    it('shows an error when the server refuses the refund', async () => {
        server.use(
            http.post('*/register/tickets/12/refund', () =>
                HttpResponse.json(
                    { message: 'The operating day is closed.' },
                    { status: 422 }
                )
            )
        )
        const wrapper = mountContent()

        await confirmRefund(wrapper)

        await vi.waitFor(() =>
            expect(toast.error).toHaveBeenCalledWith(
                "Le ticket n'a pas pu être remboursé."
            )
        )
        expect(wrapper.emitted('refunded')).toBeUndefined()
    })
})
