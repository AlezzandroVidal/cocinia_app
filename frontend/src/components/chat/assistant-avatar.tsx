import { motion } from "motion/react";

import { Fueguito, type FueguitoPose } from "@/components/brand/fueguito";
import type { ChatMessage } from "@/lib/agent/chat-state";

// Fueguito "actúa" lo que hizo en cada respuesta
export function assistantPose(message: ChatMessage, pending: boolean): FueguitoPose {
  if (message.error) return "stressed";
  if (pending && !message.text) return "thinking";
  if (message.cart.length || message.confirm) return "checklist";
  if (message.dishes.length) return "serving";
  if (message.actions.length) return "laptop";
  return "cheer";
}

export function AssistantAvatar({ pose }: { pose: FueguitoPose }) {
  return (
    <motion.div
      key={pose}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
      className="w-9 shrink-0 pt-1"
    >
      <Fueguito pose={pose} className="h-10 w-auto" alt="" />
    </motion.div>
  );
}
