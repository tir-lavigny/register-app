<script setup lang="ts">
import { RefreshCw, X } from '@lucide/vue'
import { ref } from 'vue'

import { Button } from '@/components/ui/button'

const props = withDefaults(
    defineProps<{
        open: boolean
        updating?: boolean
    }>(),
    { updating: false }
)

const emit = defineEmits<{
    update: []
}>()

const dismissed = ref(false)
</script>

<template>
    <Teleport to="body">
        <div
            v-if="props.open && !dismissed"
            role="status"
            aria-live="polite"
            class="bg-background fixed bottom-4 left-1/2 z-[9998] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-lg border p-4 shadow-lg"
        >
            <div class="flex items-start gap-3">
                <RefreshCw class="text-primary mt-0.5 size-5 shrink-0" />
                <div class="flex-1">
                    <p class="text-sm font-medium">
                        Nouvelle version disponible
                    </p>
                    <p class="text-muted-foreground mt-1 text-xs">
                        Terminez votre tâche en cours avant de recharger. Les
                        données non enregistrées seront perdues.
                    </p>
                </div>
                <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Fermer"
                    data-testid="update-banner-dismiss"
                    :disabled="props.updating"
                    @click="dismissed = true"
                >
                    <X />
                </Button>
            </div>
            <div class="mt-3 flex justify-end">
                <Button
                    size="sm"
                    data-testid="update-banner-reload"
                    :disabled="props.updating"
                    @click="emit('update')"
                >
                    <RefreshCw :class="{ 'animate-spin': props.updating }" />
                    Recharger
                </Button>
            </div>
        </div>
    </Teleport>
</template>
