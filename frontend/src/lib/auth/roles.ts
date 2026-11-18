export type StaffRole = "admin" | "waiter" | "kitchen";

export const ROLE_HOME: Record<StaffRole, string> = {
  admin: "/staff",
  waiter: "/staff/floor",
  kitchen: "/staff/kitchen",
};

export const ROLE_LABEL: Record<StaffRole, string> = {
  admin: "Administrador",
  waiter: "Mozo",
  kitchen: "Cocina",
};
