import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { ProductResource } from '@/api/model'
import QuantityDialog from '@/components/register/QuantityDialog.vue'

function makeProduct(
    overrides: Partial<ProductResource> = {}
): ProductResource {
    return {
        id: 1,
        name: 'Café',
        picture: null,
        unit_price: '12.50',
        allows_custom_price: true,
        is_stockable: true,
        category_id: 1,
        deleted_at: null,
        created_at: null,
        updated_at: null,
        ...overrides,
    }
}

function mountDialog(product = makeProduct()) {
    return mount(QuantityDialog, {
        props: { open: true, product },
        global: {
            stubs: {
                Dialog: {
                    template: '<div v-if="open"><slot /></div>',
                    props: ['open'],
                    emits: ['update:open'],
                },
                DialogContent: {
                    template: '<div><slot /></div>',
                },
                DialogHeader: {
                    template: '<div><slot /></div>',
                },
                DialogTitle: {
                    template: '<div><slot /></div>',
                },
                DialogFooter: {
                    template: '<div><slot /></div>',
                },
            },
        },
    })
}

function findButton(wrapper: ReturnType<typeof mountDialog>, label: string) {
    return wrapper.findAll('button').find((b) => b.text().trim() === label)
}

describe('QuantityDialog', () => {
    it('starts on the quantity step', () => {
        const wrapper = mountDialog()

        expect(wrapper.text()).toContain('Prix unitaire')
        expect(wrapper.text()).toContain('Quantité')
        expect(wrapper.text()).not.toContain('Prix personnalisé')
        expect(findButton(wrapper, 'Suivant')).toBeTruthy()
        expect(findButton(wrapper, 'Confirmer')).toBeFalsy()
    })

    it('shows the price step after confirming the quantity', async () => {
        const wrapper = mountDialog()

        await findButton(wrapper, '2')!.trigger('click')
        await findButton(wrapper, '5')!.trigger('click')
        await findButton(wrapper, 'Suivant')!.trigger('click')

        expect(wrapper.text()).toContain('Prix personnalisé')
        expect(wrapper.find('input').element.value).toBe('12.50')
        expect(findButton(wrapper, 'Retour')).toBeTruthy()
        expect(findButton(wrapper, 'Confirmer')).toBeTruthy()
    })

    it('emits quantity and custom price on confirm', async () => {
        const wrapper = mountDialog()

        await findButton(wrapper, '2')!.trigger('click')
        await findButton(wrapper, '5')!.trigger('click')
        await findButton(wrapper, 'Suivant')!.trigger('click')
        await findButton(wrapper, '9')!.trigger('click')

        expect(wrapper.text()).toContain('25 × 9.00 CHF')
        expect(wrapper.text()).toContain('225.00 CHF')

        await findButton(wrapper, 'Confirmer')!.trigger('click')

        expect(wrapper.emitted('confirm')![0]).toEqual([
            { quantity: 25, customPrice: 9 },
        ])
        expect(wrapper.emitted('update:open')![0]).toEqual([false])
    })

    it('keeps the quantity when going back from the price step', async () => {
        const wrapper = mountDialog()

        await findButton(wrapper, '3')!.trigger('click')
        await findButton(wrapper, 'Suivant')!.trigger('click')
        await findButton(wrapper, 'Retour')!.trigger('click')

        expect(wrapper.find('input').element.value).toBe('3')
        expect(wrapper.text()).toContain('Prix unitaire')
    })

    it('skips the price step when the product has a fixed price', async () => {
        const wrapper = mountDialog(makeProduct({ allows_custom_price: false }))

        expect(findButton(wrapper, 'Suivant')).toBeFalsy()

        await findButton(wrapper, '2')!.trigger('click')
        await findButton(wrapper, 'Confirmer')!.trigger('click')

        expect(wrapper.text()).not.toContain('Prix personnalisé')
        expect(wrapper.emitted('confirm')![0]).toEqual([
            { quantity: 2, customPrice: null },
        ])
    })

    it('resets to the quantity step when reopened', async () => {
        const wrapper = mountDialog()

        await findButton(wrapper, '4')!.trigger('click')
        await findButton(wrapper, 'Suivant')!.trigger('click')

        await wrapper.setProps({ open: false })
        await wrapper.setProps({ open: true })

        expect(wrapper.text()).not.toContain('Prix personnalisé')
        expect(wrapper.find('input').element.value).toBe('1')
    })
})
