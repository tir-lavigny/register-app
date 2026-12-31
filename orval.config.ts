import { defineConfig } from 'orval'

const OPENAPI_REF = '680bc23eb33f5b7916ae81fbc598f2197524731c'
const OPENAPI_URL = `https://raw.githubusercontent.com/tir-lavigny/tir-lavigny/${OPENAPI_REF}/openapi.json`

export default defineConfig({
    api: {
        input: OPENAPI_URL,
        output: {
            mode: 'tags-split',
            target: 'src/api/generated',
            schemas: 'src/api/model',
            client: 'vue-query',
            mock: true,
            headers: true,
            clean: true,
            override: {
                query: {
                    version: 5,
                },
            },
            baseUrl: {
                runtime: 'import.meta.env.VITE_API_BASE_URL',
            },
        },
        hooks: {
            afterAllFilesWrite: 'prettier --write',
        },
    },
})
