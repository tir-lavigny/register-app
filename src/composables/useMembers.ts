import { computed } from 'vue'

import { useRegisterMembersIndex } from '@/api/generated/member/member'
import type { MemberResource } from '@/api/model'
import { extractData } from '@/lib/utils'

/** The active members, sorted by last name then first name. */
export function useMembers() {
    const { data, isLoading } = useRegisterMembersIndex()

    const members = computed(() =>
        [...extractData<MemberResource>(data.value)].sort(
            (a, b) =>
                a.last_name.localeCompare(b.last_name, 'fr') ||
                a.first_name.localeCompare(b.first_name, 'fr')
        )
    )

    return { members, isLoading }
}
