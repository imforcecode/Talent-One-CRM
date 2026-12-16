/** A unique id for a new record, until the server hands them out. */
export const newId = (prefix: string) => `${prefix}-${Date.now()}`
