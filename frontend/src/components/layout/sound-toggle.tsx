import { Bell, BellOff } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { isMuted, setMuted } from "@/lib/sound";

export function SoundToggle() {
  const [muted, setMutedState] = useState(isMuted);
  const toggle = () => {
    setMuted(!muted);
    setMutedState(!muted);
  };
  return (
    <Button
      variant="outline"
      size="icon"
      className="size-11"
      onClick={toggle}
      aria-label={muted ? "Activar avisos sonoros" : "Silenciar avisos"}
      aria-pressed={!muted}
    >
      {muted ? <BellOff /> : <Bell />}
    </Button>
  );
}
