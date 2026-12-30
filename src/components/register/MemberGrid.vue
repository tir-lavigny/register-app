<script setup lang="ts">
import { Search } from '@lucide/vue'
import { ref } from 'vue'

import { useMembers } from '@/composables/useMembers'

import MemberCard from './MemberCard.vue'
import MemberSelectDialog from './MemberSelectDialog.vue'

const emit = defineEmits<{
    select: [member: { id: number; name: string }]
}>()

const { members, isLoading } = useMembers()

const showSearch = ref(false)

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
            <MemberCard
                v-for="member in members"
                :key="member.id"
                :member="member"
                @click="
                    handleSelect({
                        id: member.id,
                        name: `${member.first_name} ${member.last_name}`,
                    })
                "
            />
        </div>

        <MemberSelectDialog
            v-model:open="showSearch"
            :allow-none="false"
            @select="handleSelect"
        />
    </div>
</template>
