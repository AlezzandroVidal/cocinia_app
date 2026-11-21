import { useSyncExternalStore } from "react";

export type NotificationKind = "call" | "bill" | "scan" | "order" | "ready";

export interface StaffNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  at: number;
  read: boolean;
}

const LIMIT = 30;
let items: StaffNotification[] = [];
const listeners = new Set<() => void>();

function emit(next: StaffNotification[]) {
  items = next;
  listeners.forEach((listener) => listener());
}

export const notifications = {
  push(kind: NotificationKind, title: string) {
    const item = { id: crypto.randomUUID(), kind, title, at: Date.now(), read: false };
    emit([item, ...items].slice(0, LIMIT));
  },
  markAllRead() {
    emit(items.map((item) => ({ ...item, read: true })));
  },
  clear() {
    emit([]);
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  snapshot: () => items,
};

export function useNotifications() {
  return useSyncExternalStore(notifications.subscribe, notifications.snapshot);
}
