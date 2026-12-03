import { useRegisterSW } from 'virtual:pwa-register/vue'
import { ref } from 'vue'

const UPDATE_CHECK_INTERVAL_MS = 10 * 60 * 1000

const { needRefresh, updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
        if (!registration) return

        const checkForUpdate = () => {
            registration.update().catch(() => {})
        }

        window.setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL_MS)

        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') checkForUpdate()
        })
    },
})

const updating = ref(false)

async function update() {
    if (updating.value) return

    updating.value = true
    try {
        await updateServiceWorker(true)
    } finally {
        updating.value = false
    }
}

export function useAppUpdate() {
    return { needRefresh, updating, update }
}
