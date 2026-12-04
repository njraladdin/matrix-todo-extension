export function generateId(prefix = 'item') {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return prefix ? `${prefix}-${crypto.randomUUID()}` : crypto.randomUUID();
    }

    const timestampPart = Date.now().toString(36);
    const randomPart = Math.random().toString(36).slice(2, 10);
    return prefix ? `${prefix}-${timestampPart}-${randomPart}` : `${timestampPart}-${randomPart}`;
}
