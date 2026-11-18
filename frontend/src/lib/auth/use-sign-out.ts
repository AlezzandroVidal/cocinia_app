import { useNavigate } from "react-router";

import { signOut } from "@/lib/auth/api";

export function useSignOut() {
  const navigate = useNavigate();
  return async () => {
    await signOut();
    navigate("/login", { replace: true });
  };
}
