<script setup lang="ts">
import type { MemberResource } from '@/api/model'

defineProps<{
    member: MemberResource
}>()

const emit = defineEmits<{
    click: [member: MemberResource]
}>()
</script>

<template>
    <button
        type="button"
        class="bg-card hover:bg-accent active:bg-accent flex min-h-20 w-full items-center justify-center rounded-lg border p-3 text-center transition-colors"
        @click="emit('click', member)"
    >
        <span class="text-foreground text-sm leading-tight font-medium"
            >{{ member.last_name }} {{ member.first_name }}</span
        >
    </button>
</template>
