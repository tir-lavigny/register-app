<script setup lang="ts">
import { computed, ref } from 'vue'
import { toast } from 'vue-sonner'

import { useRegisterTicketsRefund } from '@/api/generated/ticket/ticket'
import type { TicketItemResource, TicketResource } from '@/api/model'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { newIdempotencyKey } from '@/lib/idempotency'
import { Permissions, hasPermission } from '@/lib/permissions'
import { formatDateTime } from '@/lib/utils'
import { useOperatingDayStore } from '@/stores/operating-day'

const props = defineProps<{
    ticket: TicketResource
}>()

const emit = defineEmits<{
    refunded: []
}>()

const showRefundDialog = ref(false)
const isRefunding = ref(false)

const dayStore = useOperatingDayStore()

const isAlreadyRefunded = computed(() => props.ticket.deleted_at !== null)
// The server only refunds the tickets of an open day.
const canRefund = computed(
    () =>
        hasPermission(Permissions.REFUND_TICKET) &&
        !isAlreadyRefunded.value &&
        dayStore.isOpen &&
        dayStore.dayId === props.ticket.operating_day_id
)

const refundMutation = useRegisterTicketsRefund()

type VoucherLike = NonNullable<TicketItemResource['voucher']>

function voucherLabel(voucher: VoucherLike): string {
    if (
        voucher.discount_percent &&
        Number.parseFloat(voucher.discount_percent) > 0
    )
        return `-${Number.parseFloat(voucher.discount_percent)}%`
    if (voucher.discount_fixed && Number.parseFloat(voucher.discount_fixed) > 0)
        return `-${Number.parseFloat(voucher.discount_fixed).toFixed(2)} CHF`
    return 'Bon'
}

interface ItemGroup {
    productId: number
    name: string
    quantity: number
    unitPrice: number
    subtotal: number
    saved: number
    vouchers: { id: number; label: string }[]
}

const groups = computed(() => {
    const map = new Map<number, ItemGroup>()

    for (const item of props.ticket.ticketItems ?? []) {
        let group = map.get(item.product_id)
        if (!group) {
            group = {
                productId: item.product_id,
                name: item.product?.name ?? `Produit #${item.product_id}`,
                quantity: 0,
                unitPrice: Number.parseFloat(item.unit_price),
                subtotal: 0,
                saved: 0,
                vouchers: [],
            }
            map.set(item.product_id, group)
        }
        group.quantity += item.quantity
        group.subtotal += Number.parseFloat(item.subtotal)
        if (item.voucher) {
            group.vouchers.push({
                id: item.voucher.id,
                label: voucherLabel(item.voucher),
            })
        }
    }

    return [...map.values()].map((group) => ({
        ...group,
        saved: Math.max(
            0,
            Math.round(
                (group.unitPrice * group.quantity - group.subtotal) * 100
            ) / 100
        ),
    }))
})

function formatPayment(method: string): string {
    if (method === 'cash') return 'Espèces'
    if (method === 'twint') return 'TWINT'
    return method
}

async function handleRefund() {
    isRefunding.value = true
    try {
        const response = await refundMutation.mutateAsync({
            ticket: props.ticket.id,
            headers: { 'Idempotency-Key': newIdempotencyKey() },
        })
        showRefundDialog.value = false
        if (response.status === 200) {
            emit('refunded')
        } else {
            toast.error("Le ticket n'a pas pu être remboursé.")
        }
    } catch {
        toast.error("Le ticket n'a pas pu être remboursé.")
    } finally {
        isRefunding.value = false
    }
}
</script>

<template>
    <div class="flex flex-col gap-4">
        <div class="flex items-center justify-between">
            <span class="text-muted-foreground text-sm">Date</span>
            <span class="flex items-center gap-2 text-sm font-medium">
                <span
                    v-if="isAlreadyRefunded"
                    class="bg-destructive/10 text-destructive inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
                >
                    Annulé
                </span>
                {{ formatDateTime(ticket.sold_at) }}
            </span>
        </div>

        <div v-if="ticket.member" class="flex items-center justify-between">
            <span class="text-muted-foreground text-sm">Membre</span>
            <span class="text-sm font-medium"
                >{{ ticket.member.first_name }}
                {{ ticket.member.last_name }}</span
            >
        </div>

        <div
            v-if="ticket.stockLocation"
            class="flex items-center justify-between"
        >
            <span class="text-muted-foreground text-sm">Emplacement</span>
            <span class="text-sm font-medium">{{
                ticket.stockLocation.name
            }}</span>
        </div>

        <div class="flex items-center justify-between">
            <span class="text-muted-foreground text-sm">Paiement</span>
            <span class="text-sm font-medium">{{
                formatPayment(ticket.payment_method)
            }}</span>
        </div>

        <div class="flex items-center justify-between">
            <span class="text-muted-foreground text-sm">Total</span>
            <span class="text-sm font-bold"
                >{{ Number.parseFloat(ticket.total).toFixed(2) }} CHF</span
            >
        </div>

        <div v-if="groups.length" class="border-t pt-4">
            <h3 class="mb-2 text-sm font-semibold">Articles</h3>
            <div class="flex flex-col gap-2">
                <div
                    v-for="group in groups"
                    :key="group.productId"
                    class="flex items-center justify-between"
                >
                    <div class="min-w-0 flex-1">
                        <span class="block truncate text-sm font-medium">{{
                            group.name
                        }}</span>
                        <span class="text-muted-foreground text-xs">
                            {{ group.unitPrice.toFixed(2) }} CHF ×
                            {{ group.quantity }}
                            <span
                                v-for="voucher in group.vouchers"
                                :key="voucher.id"
                                class="ml-1 inline-flex items-center rounded-full bg-green-100 px-1.5 py-0.5 text-[10px] font-medium text-green-600"
                            >
                                Bon {{ voucher.label }}
                            </span>
                        </span>
                    </div>
                    <div class="text-right">
                        <span
                            v-if="group.saved > 0"
                            class="block text-xs text-green-600"
                        >
                            (-{{ group.saved.toFixed(2) }} CHF)
                        </span>
                        <span class="text-sm font-medium">
                            {{ group.subtotal.toFixed(2) }} CHF
                        </span>
                    </div>
                </div>
            </div>
        </div>

        <div v-if="canRefund" class="border-t pt-4">
            <AlertDialog v-model:open="showRefundDialog">
                <AlertDialogTrigger as-child>
                    <Button
                        variant="destructive"
                        class="w-full"
                        :disabled="isRefunding"
                    >
                        Rembourser le ticket
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Confirmer le remboursement
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Êtes-vous sûr de vouloir rembourser le ticket #{{
                                ticket.id
                            }}
                            ?
                            <br />
                            <strong
                                >{{
                                    Number.parseFloat(ticket.total).toFixed(2)
                                }}
                                CHF</strong
                            >
                            - {{ formatPayment(ticket.payment_method) }}
                            <br />
                            Cette action est irréversible.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel :disabled="isRefunding">
                            Annuler
                        </AlertDialogCancel>
                        <AlertDialogAction
                            variant="destructive"
                            :disabled="isRefunding"
                            @click="handleRefund"
                        >
                            Rembourser
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    </div>
</template>
