import { defineConfig } from 'orval'

const OPENAPI_REF = '653139abadb711d249057ba88c51d88cca95b082'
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
