import { createTestingPinia } from '@pinia/testing'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { mount } from '@vue/test-utils'
import { HttpResponse, http } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
    getRegisterMembersIndexMockHandler,
    getRegisterMembersSeasonVouchersMockHandler,
} from '@/api/generated/member/member.msw'
import type { MemberVoucherResource } from '@/api/model'

import { server } from '../tests/setup'
import MemberVouchersView from './MemberVouchersView.vue'

vi.mock('vue-router', async (importOriginal) => ({
    ...(await importOriginal<typeof import('vue-router')>()),
    useRouter: () => ({ push: vi.fn() }),
}))

const available: MemberVoucherResource = {
    id: 101,
    discount_percent: '50.00',
    discount_fixed: null,
    product_id: 1,
    product_name: 'Bière',
    ticket_id: null,
    used_at: null,
}
const used: MemberVoucherResource = {
    ...available,
    id: 102,
    product_name: 'Tir du jeudi',
    ticket_id: 7,
    used_at: '2026-06-14T10:00:00Z',
}

function mountView() {
    const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
    })

    return mount(MemberVouchersView, {
        global: {
            plugins: [
                createTestingPinia({ createSpy: vi.fn }),
                [VueQueryPlugin, { queryClient }],
            ],
            stubs: { AppLayout: { template: '<div><slot /></div>' } },
        },
        attachTo: document.body,
    })
}

async function selectAnna() {
    const option = await vi.waitFor(() => {
        const element = [
            ...document.body.querySelectorAll<HTMLElement>(
                'div.cursor-pointer'
            ),
        ].find((el) => el.textContent?.includes('Anna Exemple'))
        if (!element) throw new Error('Anna is not listed')
        return element
    })
    option.click()
}

describe('MemberVouchersView', () => {
    beforeEach(() => {
        document.body.innerHTML = ''
        server.use(
            getRegisterMembersIndexMockHandler({
                data: [{ id: 4, first_name: 'Anna', last_name: 'Exemple' }],
            })
        )
    })

    it('lists the available and the used vouchers of the selected member', async () => {
        server.use(
            getRegisterMembersSeasonVouchersMockHandler({
                data: [available, used],
            })
        )
        const wrapper = mountView()

        await selectAnna()

        await vi.waitFor(() =>
            expect(wrapper.text()).toContain('Disponibles (1)')
        )
        const [availableSection, usedSection] = wrapper.findAll('section')
        expect(availableSection.text()).toContain('Bière')
        expect(availableSection.text()).toContain('50%')
        expect(usedSection.text()).toContain('Utilisés (1)')
        expect(usedSection.text()).toContain('Tir du jeudi')
        expect(usedSection.text()).toMatch(/Ticket #7\s+du\s+14\.06\.2026/)
    })

    it('opens the ticket a voucher was used on', async () => {
        server.use(
            getRegisterMembersSeasonVouchersMockHandler({ data: [used] }),
            http.get('*/register/tickets/7', () =>
                HttpResponse.json({
                    data: {
                        id: 7,
                        total: '4.50',
                        payment_method: 'twint',
                        operating_day_id: 1,
                        member_id: 4,
                        sold_at: '2026-06-14T10:00:00Z',
                        deleted_at: null,
                        member: null,
                        stockLocation: { id: 1, name: 'Buvette' },
                        ticketItems: [],
                    },
                })
            )
        )
        const wrapper = mountView()
        await selectAnna()
        await vi.waitFor(() =>
            expect(wrapper.find('section button').exists()).toBe(true)
        )

        await wrapper.get('section button').trigger('click')

        await vi.waitFor(() => {
            expect(document.body.textContent).toContain('4.50 CHF')
            expect(document.body.textContent).toContain('Buvette')
        })
    })

    it('shows an error when the vouchers cannot be loaded', async () => {
        server.use(
            http.get('*/register/members/4/season-vouchers', () =>
                HttpResponse.json(
                    { message: 'No current season.' },
                    { status: 404 }
                )
            )
        )
        const wrapper = mountView()

        await selectAnna()

        await vi.waitFor(() =>
            expect(wrapper.text()).toContain('Impossible de charger les bons')
        )
    })
})
