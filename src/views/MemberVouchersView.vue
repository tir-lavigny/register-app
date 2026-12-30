<script setup lang="ts">
import { ArrowLeft, ChevronRight, Tag } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import { useRegisterMembersSeasonVouchers } from '@/api/generated/member/member'
import MemberSelectDialog from '@/components/register/MemberSelectDialog.vue'
import TicketDetail from '@/components/register/TicketDetail.vue'
import { Button } from '@/components/ui/button'
import AppLayout from '@/layouts/AppLayout.vue'
import { formatDate, formatDiscount } from '@/lib/utils'
import { useOperatingDayStore } from '@/stores/operating-day'

const router = useRouter()
const dayStore = useOperatingDayStore()

const member = ref<{ id: number; name: string } | null>(null)
const showMemberDialog = ref(true)
const selectedTicketId = ref<number | null>(null)
const showTicket = ref(false)

const { data, isLoading, refetch } = useRegisterMembersSeasonVouchers(
    () => member.value?.id ?? 0,
    { query: { enabled: computed(() => member.value !== null) } }
)

const vouchers = computed(() =>
    data.value?.status === 200 ? data.value.data.data : null
)
const availableVouchers = computed(
    () => vouchers.value?.filter((voucher) => voucher.ticket_id === null) ?? []
)
const usedVouchers = computed(
    () => vouchers.value?.filter((voucher) => voucher.ticket_id !== null) ?? []
)

// The ticket detail needs the current day to know if the ticket can be refunded.
onMounted(async () => {
    if (!dayStore.currentDay) {
        await dayStore.fetchCurrentDay()
    }
})

function openTicket(ticketId: number | null) {
    selectedTicketId.value = ticketId
    showTicket.value = true
}

async function handleRefunded() {
    showTicket.value = false
    await Promise.all([refetch(), dayStore.refreshDay()])
}
</script>

<template>
    <AppLayout>
        <div class="flex flex-1 flex-col gap-4 p-4">
            <div class="flex items-center gap-3">
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Retour"
                    @click="router.push('/register')"
                >
                    <ArrowLeft class="size-5" />
                </Button>
                <div class="min-w-0 flex-1">
                    <h1 class="truncate text-xl font-bold">
                        {{ member ? member.name : 'Bons des membres' }}
                    </h1>
                    <p class="text-muted-foreground text-sm">
                        Bons de la saison en cours
                    </p>
                </div>
                <Button
                    v-if="member"
                    variant="outline"
                    @click="showMemberDialog = true"
                    >Changer</Button
                >
            </div>

            <div
                v-if="!member"
                class="text-muted-foreground flex flex-col items-center gap-3 py-12 text-center text-sm"
            >
                <Tag class="size-10" />
                <span>Sélectionnez un membre pour voir ses bons</span>
                <Button @click="showMemberDialog = true"
                    >Sélectionner un membre</Button
                >
            </div>

            <p
                v-else-if="isLoading"
                class="text-muted-foreground py-12 text-center text-sm"
            >
                Chargement…
            </p>

            <p
                v-else-if="!vouchers"
                class="text-muted-foreground py-12 text-center text-sm"
            >
                Impossible de charger les bons
            </p>

            <p
                v-else-if="vouchers.length === 0"
                class="text-muted-foreground py-12 text-center text-sm"
            >
                Aucun bon pour cette saison
            </p>

            <template v-else>
                <section class="flex flex-col gap-2">
                    <h2 class="text-sm font-semibold">
                        Disponibles ({{ availableVouchers.length }})
                    </h2>
                    <div
                        v-for="voucher in availableVouchers"
                        :key="voucher.id"
                        class="flex items-center gap-3 rounded-lg border px-4 py-3"
                    >
                        <div class="min-w-0 flex-1">
                            <span class="block truncate text-sm font-medium">{{
                                voucher.product_name
                            }}</span>
                            <span class="text-muted-foreground text-xs"
                                >Bon #{{ voucher.id }}</span
                            >
                        </div>
                        <span class="text-sm font-medium text-green-600">{{
                            formatDiscount(voucher)
                        }}</span>
                    </div>
                </section>

                <section class="flex flex-col gap-2">
                    <h2 class="text-sm font-semibold">
                        Utilisés ({{ usedVouchers.length }})
                    </h2>
                    <button
                        v-for="voucher in usedVouchers"
                        :key="voucher.id"
                        class="hover:bg-accent flex items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors"
                        @click="openTicket(voucher.ticket_id)"
                    >
                        <div class="min-w-0 flex-1">
                            <span
                                class="text-muted-foreground block truncate text-sm font-medium"
                                >{{ voucher.product_name }}</span
                            >
                            <span class="text-muted-foreground text-xs">
                                Bon #{{ voucher.id }} · Ticket #{{
                                    voucher.ticket_id
                                }}
                                <template v-if="voucher.used_at"
                                    >du
                                    {{ formatDate(voucher.used_at) }}</template
                                >
                            </span>
                        </div>
                        <span
                            class="text-muted-foreground text-sm font-medium"
                            >{{ formatDiscount(voucher) }}</span
                        >
                        <ChevronRight class="text-muted-foreground size-4" />
                    </button>
                </section>
            </template>

            <MemberSelectDialog
                v-model:open="showMemberDialog"
                :allow-none="false"
                @select="member = $event"
            />

            <TicketDetail
                v-model:open="showTicket"
                :ticket-id="selectedTicketId"
                @refunded="handleRefunded"
            />
        </div>
    </AppLayout>
</template>
