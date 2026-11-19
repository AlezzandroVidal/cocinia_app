import { Sparkles } from "lucide-react";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";

export function StaffAssistant() {
  return (
    <Button asChild variant="soft" className="min-h-11">
      <Link to="/staff/assistant">
        <Sparkles />
        <span className="hidden sm:inline">Asistente</span>
      </Link>
    </Button>
  );
}
