export const money = (value: number, compact = false) => new Intl.NumberFormat('en-HK', { style: 'currency', currency: 'HKD', maximumFractionDigits: compact ? 1 : 0, notation: compact ? 'compact' : 'standard' }).format(value || 0)
export const number = (value: number) => new Intl.NumberFormat('en-HK').format(value || 0)
export const percent = (value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`
export const errorMessage = (error: unknown) => (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Unable to connect. Please try again.'
