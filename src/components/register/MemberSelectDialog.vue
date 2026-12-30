<script setup lang="ts">
import { computed, ref } from 'vue'

import { useRegisterMembersIndex } from '@/api/generated/member/member'
import type { MemberResource } from '@/api/model'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { extractData, normalizeText } from '@/lib/utils'

withDefaults(
    defineProps<{
        open: boolean
        allowNone?: boolean
    }>(),
    { allowNone: true }
)

const emit = defineEmits<{
    'update:open': [value: boolean]
    select: [member: { id: number; name: string } | null]
}>()

const { data: membersData, isLoading } = useRegisterMembersIndex()

const members = computed(() => extractData<MemberResource>(membersData.value))
const searchQuery = ref('')

const filteredMembers = computed(() => {
    const q = normalizeText(searchQuery.value)
    if (!q) return members.value
    return members.value.filter((m) =>
        normalizeText(`${m.first_name} ${m.last_name}`).includes(q)
    )
})

function handleSelect(member: MemberResource) {
    emit('select', {
        id: member.id,
        name: `${member.first_name} ${member.last_name}`,
    })
    emit('update:open', false)
}

function handleClear() {
    emit('select', null)
    emit('update:open', false)
}
</script>

<template>
    <Dialog :open="open" @update:open="emit('update:open', $event)">
        <DialogContent class="max-w-sm">
            <DialogHeader>
                <DialogTitle>Sélectionner un membre</DialogTitle>
            </DialogHeader>

            <div class="flex flex-col gap-3">
                <Input
                    v-model="searchQuery"
                    placeholder="Rechercher un membre..."
                    class="min-h-12"
                />

                <div
                    v-if="isLoading"
                    class="flex items-center justify-center py-4"
                >
                    <span class="text-muted-foreground text-sm"
                        >Chargement...</span
                    >
                </div>

                <div v-else class="max-h-80 overflow-y-auto">
                    <div
                        v-for="member in filteredMembers"
                        :key="member.id"
                        class="hover:bg-accent flex min-h-12 cursor-pointer items-center rounded-lg px-3 py-2 transition-colors"
                        @click="handleSelect(member)"
                    >
                        <span class="text-sm font-medium"
                            >{{ member.first_name }}
                            {{ member.last_name }}</span
                        >
                    </div>
                    <div
                        v-if="filteredMembers.length === 0"
                        class="text-muted-foreground py-4 text-center text-sm"
                    >
                        Aucun membre trouvé
                    </div>
                </div>
            </div>

            <DialogFooter>
                <Button v-if="allowNone" variant="outline" @click="handleClear"
                    >Sans membre</Button
                >
                <Button variant="ghost" @click="emit('update:open', false)"
                    >Fermer</Button
                >
            </DialogFooter>
        </DialogContent>
    </Dialog>
</template>
