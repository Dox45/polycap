/**
 * Masks an email address for privacy.
 * Example: john.doe@example.com -> j***e@example.com
 */
export function maskEmail(email: string): string {
    const [localPart, domain] = email.split('@')
    if (localPart.length <= 2) return `${localPart[0]}***@${domain}`

    return `${localPart[0]}***${localPart[localPart.length - 1]}@${domain}`
}

/**
 * Masks a name for privacy.
 * Example: John Doe -> J*** D***
 */
export function maskName(name: string | null): string | null {
    if (!name) return null

    return name
        .split(' ')
        .map(part => {
            if (part.length <= 1) return part
            return `${part[0]}***`
        })
        .join(' ')
}
