import { VueQueryPlugin } from '@tanstack/vue-query'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getRegisterMembersIndexMockHandler } from '@/api/generated/member/member.msw'

import { server } from '../../tests/setup'
import MemberSelectDialog from './MemberSelectDialog.vue'

enableAutoUnmount(afterEach)

function options(): HTMLElement[] {
    return [
        ...document.body.querySelectorAll<HTMLElement>('div.cursor-pointer'),
    ]
}

function optionNames() {
    return options().map((option) =>
        option.textContent?.replace(/\s+/g, ' ').trim()
    )
}

async function mountDialog() {
    const wrapper = mount(MemberSelectDialog, {
        props: { open: true },
        global: { plugins: [VueQueryPlugin] },
        attachTo: document.body,
    })
    await vi.waitFor(() => expect(options()).toHaveLength(4))
    return wrapper
}

describe('MemberSelectDialog', () => {
    beforeEach(() => {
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
    })

    it('lists the members by last name, then first name', async () => {
        await mountDialog()

        expect(optionNames()).toEqual([
            'Durand Claire',
            'Durand Marc',
            'Élan Zoé',
            'Rochat Anna',
        ])
    })

    it.each([
        ['elan zoe', ['Élan Zoé']],
        ['zoe elan', ['Élan Zoé']],
        ['durand', ['Durand Claire', 'Durand Marc']],
        ['durand zoe', []],
    ])('finds the members matching "%s"', async (search, expected) => {
        await mountDialog()
        const input = document.body.querySelector('input')!

        input.value = search
        input.dispatchEvent(new Event('input'))

        await vi.waitFor(() => expect(optionNames()).toEqual(expected))
    })

    it('selects a member with the first name first', async () => {
        const wrapper = await mountDialog()

        options()[3].click()

        expect(wrapper.emitted('select')).toEqual([
            [{ id: 3, name: 'Anna Rochat' }],
        ])
    })
})
