<script setup lang="ts">
import { createReusableTemplate, useMediaQuery } from '@vueuse/core'
import { computed } from 'vue'

import { useRegisterTicketsShow } from '@/api/generated/ticket/ticket'
import {
    Drawer,
    DrawerContent,
    DrawerHeader,
    DrawerTitle,
} from '@/components/ui/drawer'
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet'

import TicketDetailContent from './TicketDetailContent.vue'

const props = defineProps<{
    open: boolean
    ticketId: number | null
}>()

const emit = defineEmits<{
    'update:open': [value: boolean]
    refunded: []
}>()

const isDesktop = useMediaQuery('(min-width: 768px)')

const [DefineContent, ReuseContent] = createReusableTemplate()

const { data, isLoading, refetch } = useRegisterTicketsShow(
    () => props.ticketId ?? 0,
    {
        query: {
            enabled: computed(() => props.open && props.ticketId !== null),
        },
    }
)

const ticket = computed(() =>
    data.value?.status === 200 ? data.value.data.data : null
)

function handleClose() {
    emit('update:open', false)
}

function handleRefunded() {
    refetch()
    emit('refunded')
}
</script>

<template>
    <DefineContent>
        <p
            v-if="isLoading"
            class="text-muted-foreground py-12 text-center text-sm"
        >
            Chargement…
        </p>
        <TicketDetailContent
            v-else-if="ticket"
            :ticket="ticket"
            @refunded="handleRefunded"
        />
        <p v-else class="text-muted-foreground py-12 text-center text-sm">
            Impossible de charger ce ticket
        </p>
    </DefineContent>

    <Sheet v-if="isDesktop" :open="open" @update:open="handleClose">
        <SheetContent side="right">
            <SheetHeader>
                <SheetTitle>Ticket #{{ ticketId }}</SheetTitle>
            </SheetHeader>
            <div class="overflow-y-auto px-4 pb-4">
                <ReuseContent />
            </div>
        </SheetContent>
    </Sheet>

    <Drawer v-else :open="open" @update:open="handleClose">
        <DrawerContent>
            <DrawerHeader>
                <DrawerTitle>Ticket #{{ ticketId }}</DrawerTitle>
            </DrawerHeader>
            <div class="overflow-y-auto px-4 pb-4">
                <ReuseContent />
            </div>
        </DrawerContent>
    </Drawer>
</template>
