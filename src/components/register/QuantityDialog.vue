<script setup lang="ts">
import { Delete, Diff } from '@lucide/vue'
import { computed, ref, watch } from 'vue'

import type { ProductResource } from '@/api/model'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

const props = defineProps<{
    open: boolean
    product: ProductResource | null
}>()

const emit = defineEmits<{
    'update:open': [value: boolean]
    confirm: [payload: { quantity: number; customPrice: number | null }]
}>()

const quantity = ref(1)
const customPrice = ref('')
const hasTypedQuantity = ref(false)
const hasTypedPrice = ref(false)
const step = ref<'quantity' | 'price'>('quantity')

const needsCustomPrice = computed(
    () => props.product?.allows_custom_price ?? false
)

watch(
    () => props.open,
    (val) => {
        if (val) {
            quantity.value = 1
            hasTypedQuantity.value = false
            hasTypedPrice.value = false
            step.value = 'quantity'
            if (props.product) {
                customPrice.value = Number.parseFloat(
                    props.product.unit_price
                ).toFixed(2)
            } else {
                customPrice.value = ''
            }
        }
    },
    { immediate: true }
)

function formatPrice(price: string): string {
    return `${Number.parseFloat(price).toFixed(2)} CHF`
}

const unitPrice = computed(() => {
    if (!props.product) return 0
    return Number.parseFloat(props.product.unit_price)
})

const effectivePrice = computed(() => {
    if (!props.product) return 0
    if (props.product.allows_custom_price && customPrice.value) {
        return Number.parseFloat(customPrice.value) || 0
    }
    return unitPrice.value
})

const lineTotal = computed(() => effectivePrice.value * quantity.value)

function handleNumpad(digit: string) {
    if (!hasTypedQuantity.value) {
        quantity.value = Number(digit)
        hasTypedQuantity.value = true
    } else {
        quantity.value = Number(quantity.value.toString() + digit)
    }
}

function handleBackspace() {
    const str = quantity.value.toString()
    if (str.length <= 1) {
        quantity.value = 1
        hasTypedQuantity.value = false
    } else {
        quantity.value = Number(str.slice(0, -1))
    }
}

function handleNumpadPrice(digit: string) {
    if (!hasTypedPrice.value) {
        customPrice.value = digit
        hasTypedPrice.value = true
    } else {
        customPrice.value = customPrice.value + digit
    }
}

function handleBackspacePrice() {
    if (customPrice.value.length <= 1) {
        customPrice.value = '0'
        hasTypedPrice.value = false
    } else {
        customPrice.value = customPrice.value.slice(0, -1)
    }
}

function handleToggleCustomPrice() {
    if (customPrice.value.startsWith('-')) {
        customPrice.value = customPrice.value.slice(1)
    } else {
        customPrice.value = '-' + customPrice.value
    }
}

function handleConfirm() {
    emit('confirm', {
        quantity: quantity.value,
        customPrice: props.product?.allows_custom_price
            ? Number.parseFloat(customPrice.value) || null
            : null,
    })
    emit('update:open', false)
}

function handleCancel() {
    emit('update:open', false)
}
</script>

<template>
    <Dialog :open="open" @update:open="emit('update:open', $event)">
        <DialogContent class="flex max-h-[calc(100dvh-2rem)] max-w-sm flex-col">
            <DialogHeader class="shrink-0">
                <DialogTitle>{{ product?.name }}</DialogTitle>
            </DialogHeader>

            <div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
                <template v-if="step === 'quantity'">
                    <div class="flex items-center justify-between">
                        <span class="text-muted-foreground text-sm"
                            >Prix unitaire</span
                        >
                        <span class="text-sm font-medium">{{
                            formatPrice(product?.unit_price ?? '0')
                        }}</span>
                    </div>

                    <div class="flex flex-col gap-2">
                        <label class="text-foreground text-sm font-medium"
                            >Quantité</label
                        >
                        <div class="flex items-center gap-2">
                            <Input
                                :model-value="String(quantity)"
                                readonly
                                class="text-center text-lg font-bold"
                            />
                        </div>
                        <div class="grid grid-cols-3 gap-1">
                            <Button
                                v-for="digit in [
                                    '1',
                                    '2',
                                    '3',
                                    '4',
                                    '5',
                                    '6',
                                    '7',
                                    '8',
                                    '9',
                                ]"
                                :key="digit"
                                variant="outline"
                                class="min-h-11 text-lg font-bold"
                                @click="handleNumpad(digit)"
                            >
                                {{ digit }}
                            </Button>
                            <Button
                                variant="outline"
                                class="min-h-11 text-lg font-bold"
                                @click="handleNumpad('0')"
                            >
                                0
                            </Button>
                            <Button
                                variant="outline"
                                class="min-h-11 text-lg font-bold"
                                @click="handleBackspace"
                            >
                                <Delete class="size-4" />
                            </Button>
                            <div></div>
                        </div>
                    </div>
                </template>

                <template v-else>
                    <div class="flex items-center justify-between">
                        <span class="text-muted-foreground text-sm"
                            >Quantité</span
                        >
                        <span class="text-sm font-medium"
                            >{{ quantity }} ×
                            {{ formatPrice(product?.unit_price ?? '0') }}</span
                        >
                    </div>

                    <div class="flex flex-col gap-2">
                        <label class="text-foreground text-sm font-medium"
                            >Prix personnalisé (CHF)</label
                        >
                        <Input
                            :model-value="customPrice"
                            readonly
                            class="text-center text-lg font-bold"
                        />
                        <div class="grid grid-cols-3 gap-1">
                            <Button
                                v-for="digit in [
                                    '1',
                                    '2',
                                    '3',
                                    '4',
                                    '5',
                                    '6',
                                    '7',
                                    '8',
                                    '9',
                                ]"
                                :key="digit"
                                variant="outline"
                                class="min-h-11 text-lg font-bold"
                                @click="handleNumpadPrice(digit)"
                            >
                                {{ digit }}
                            </Button>
                            <Button
                                variant="outline"
                                class="min-h-11 text-lg font-bold"
                                @click="handleNumpadPrice('0')"
                            >
                                0
                            </Button>
                            <Button
                                variant="outline"
                                class="min-h-11 text-lg font-bold"
                                @click="handleBackspacePrice"
                            >
                                <Delete class="size-4" />
                            </Button>
                            <Button
                                variant="outline"
                                class="min-h-11 text-lg font-bold"
                                @click="handleToggleCustomPrice"
                            >
                                <Diff class="size-4" />
                            </Button>
                            <div></div>
                        </div>
                    </div>
                </template>

                <div class="flex items-center justify-between border-t pt-3">
                    <span class="text-muted-foreground text-sm font-medium"
                        >Total</span
                    >
                    <span class="text-lg font-bold"
                        >{{ lineTotal.toFixed(2) }} CHF</span
                    >
                </div>
            </div>

            <DialogFooter class="shrink-0">
                <Button
                    v-if="step === 'price'"
                    variant="outline"
                    @click="step = 'quantity'"
                    >Retour</Button
                >
                <Button v-else variant="outline" @click="handleCancel"
                    >Annuler</Button
                >
                <Button
                    v-if="step === 'quantity' && needsCustomPrice"
                    :disabled="quantity <= 0"
                    @click="step = 'price'"
                    >Suivant</Button
                >
                <Button v-else :disabled="quantity <= 0" @click="handleConfirm"
                    >Confirmer</Button
                >
            </DialogFooter>
        </DialogContent>
    </Dialog>
</template>
