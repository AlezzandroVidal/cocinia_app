export const queryKeys = {
  profile: ["profile"] as const,
  tables: ["tables"] as const,
  sessions: ["sessions"] as const,
  calls: ["calls"] as const,
  orders: (statuses: readonly string[]) => ["orders", ...statuses] as const,
  allOrders: ["orders"] as const,
  draft: (tableId: string) => ["draft", tableId] as const,
  bill: (sessionId: string) => ["bill", sessionId] as const,
  categories: ["menu", "categories"] as const,
  items: ["menu", "items"] as const,
  restaurant: ["restaurant"] as const,
};
