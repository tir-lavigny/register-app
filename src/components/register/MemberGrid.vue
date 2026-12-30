<script setup lang="ts">
import { Search } from '@lucide/vue'
import { computed, ref } from 'vue'

import { useRegisterMembersIndex } from '@/api/generated/member/member'
import type { MemberResource } from '@/api/model'
import { extractData } from '@/lib/utils'

import MemberSelectDialog from './MemberSelectDialog.vue'

const emit = defineEmits<{
    select: [member: { id: number; name: string }]
}>()

const { data, isLoading } = useRegisterMembersIndex()

const showSearch = ref(false)

const members = computed(() =>
    [...extractData<MemberResource>(data.value)].sort(
        (a, b) =>
            a.last_name.localeCompare(b.last_name, 'fr') ||
            a.first_name.localeCompare(b.first_name, 'fr')
    )
)

function handleSelect(member: { id: number; name: string } | null) {
    if (member) emit('select', member)
}
</script>

<template>
    <div class="flex flex-col gap-3">
        <button
            type="button"
            class="border-input text-muted-foreground hover:bg-accent flex min-h-12 w-full items-center gap-2 rounded-md border px-3 text-left text-sm shadow-xs transition-colors"
            @click="showSearch = true"
        >
            <Search class="size-4" />
            Rechercher un membre...
        </button>

        <p
            v-if="isLoading"
            class="text-muted-foreground py-12 text-center text-sm"
        >
            Chargement…
        </p>

        <p
            v-else-if="members.length === 0"
            class="text-muted-foreground py-12 text-center text-sm"
        >
            Aucun membre trouvé
        </p>

        <div v-else class="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <button
                v-for="member in members"
                :key="member.id"
                type="button"
                class="bg-card hover:bg-accent active:bg-accent flex min-h-20 w-full flex-col items-center justify-center gap-1 rounded-lg border p-3 text-center transition-colors"
                @click="
                    handleSelect({
                        id: member.id,
                        name: `${member.first_name} ${member.last_name}`,
                    })
                "
            >
                <span class="text-sm leading-tight font-medium">{{
                    member.last_name
                }}</span>
                <span class="text-muted-foreground text-sm">{{
                    member.first_name
                }}</span>
            </button>
        </div>

        <MemberSelectDialog
            v-model:open="showSearch"
            :allow-none="false"
            @select="handleSelect"
        />
    </div>
</template>
