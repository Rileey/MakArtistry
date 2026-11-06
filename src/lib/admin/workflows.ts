export const ORDER_STATUSES = ["PENDING", "CONFIRMED", "PROCESSING", "READY", "SHIPPED", "COMPLETED", "CANCELLED"] as const;
export const CUSTOM_ORDER_STATUSES = ["NEW", "REVIEWING", "QUOTED", "APPROVED", "DECLINED", "IN_PROGRESS", "COMPLETED", "CLOSED"] as const;
export const CONTACT_STATUSES = ["NEW", "IN_PROGRESS", "RESOLVED", "SPAM"] as const;

export const ORDER_TRANSITIONS: Record<string, readonly string[]> = { PENDING: ["PENDING", "CONFIRMED", "CANCELLED"], CONFIRMED: ["CONFIRMED", "PROCESSING", "CANCELLED"], PROCESSING: ["PROCESSING", "READY", "SHIPPED", "CANCELLED"], READY: ["READY", "SHIPPED", "COMPLETED"], SHIPPED: ["SHIPPED", "COMPLETED"], COMPLETED: ["COMPLETED"], CANCELLED: ["CANCELLED"] };
export const CUSTOM_ORDER_TRANSITIONS: Record<string, readonly string[]> = { NEW: ["NEW", "REVIEWING", "CLOSED"], REVIEWING: ["REVIEWING", "QUOTED", "CLOSED"], QUOTED: ["QUOTED", "APPROVED", "DECLINED", "CLOSED"], APPROVED: ["APPROVED", "IN_PROGRESS", "CLOSED"], DECLINED: ["DECLINED", "CLOSED"], IN_PROGRESS: ["IN_PROGRESS", "COMPLETED", "CLOSED"], COMPLETED: ["COMPLETED", "CLOSED"], CLOSED: ["CLOSED"] };
export const CONTACT_TRANSITIONS: Record<string, readonly string[]> = { NEW: ["NEW", "IN_PROGRESS", "RESOLVED", "SPAM"], IN_PROGRESS: ["IN_PROGRESS", "RESOLVED", "SPAM"], RESOLVED: ["RESOLVED", "IN_PROGRESS"], SPAM: ["SPAM", "NEW"] };

export function canTransition(transitions: Record<string, readonly string[]>, from: string, to: string) { return Boolean(transitions[from]?.includes(to)); }
