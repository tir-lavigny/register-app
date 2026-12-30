import type { ClassValue } from 'clsx'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export function extractData<T>(resp: unknown): T[] {
    const outer = resp as Record<string, unknown> | undefined
    const inner = outer?.data as Record<string, unknown> | undefined
    return (Array.isArray(inner?.data) ? inner.data : []) as T[]
}

export function normalizeText(value: string): string {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
}

/** The discount of a voucher: "50%", "1.20 CHF", or nothing when it has none. */
export function formatDiscount(voucher: {
    discount_percent: string | null
    discount_fixed: string | null
}): string {
    const percent = Number.parseFloat(voucher.discount_percent ?? '0')
    if (percent > 0) return `${percent}%`
    const fixed = Number.parseFloat(voucher.discount_fixed ?? '0')
    if (fixed > 0) return `${fixed.toFixed(2)} CHF`
    return ''
}

const dateFormatter = new Intl.DateTimeFormat('fr-CH', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
})

const dateTimeFormatter = new Intl.DateTimeFormat('fr-CH', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
})

export function formatDate(iso: string): string {
    return dateFormatter.format(new Date(iso))
}

export function formatDateTime(iso: string | null): string {
    if (!iso) return '—'
    return dateTimeFormatter.format(new Date(iso))
}
