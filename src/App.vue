<script setup lang="ts">
import AppUpdateBanner from '@/components/AppUpdateBanner.vue'
import StagingBanner from '@/components/StagingBanner.vue'
import { useAppUpdate } from '@/composables/useAppUpdate'

const { needRefresh, updating, update } = useAppUpdate()
</script>

<template>
    <StagingBanner />
    <AppUpdateBanner
        :open="needRefresh"
        :updating="updating"
        @update="update"
    />
    <RouterView />
</template>
