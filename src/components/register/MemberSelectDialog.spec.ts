import { VueQueryPlugin } from '@tanstack/vue-query'
import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'

import { getRegisterMembersIndexMockHandler } from '@/api/generated/member/member.msw'

import { server } from '../../tests/setup'
import MemberSelectDialog from './MemberSelectDialog.vue'

it('lists the members by last name, then first name', async () => {
    server.use(
        getRegisterMembersIndexMockHandler({
            data: [
                { id: 1, first_name: 'Marc', last_name: 'Durand' },
                { id: 2, first_name: 'Zoé', last_name: 'Élan' },
                { id: 3, first_name: 'Anna', last_name: 'Rochat' },
                { id: 4, first_name: 'Claire', last_name: 'Durand' },
            ],
        })
    )

    mount(MemberSelectDialog, {
        props: { open: true },
        global: { plugins: [VueQueryPlugin] },
        attachTo: document.body,
    })

    await vi.waitFor(() =>
        expect(
            [...document.body.querySelectorAll('div.cursor-pointer')].map(
                (option) => option.textContent?.replace(/\s+/g, ' ').trim()
            )
        ).toEqual(['Claire Durand', 'Marc Durand', 'Zoé Élan', 'Anna Rochat'])
    )
})
