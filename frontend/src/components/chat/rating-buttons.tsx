import { ThumbsDown, ThumbsUp } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Rating } from "@/lib/agent/chat-state";
import { cn } from "@/lib/utils";

interface RatingButtonsProps {
  rating?: Rating;
  onRate: (rating: Rating) => void;
}

export function RatingButtons({ rating, onRate }: RatingButtonsProps) {
  const toggle = (value: 1 | -1) => onRate(rating === value ? null : value);
  return (
    <div className="flex gap-1" role="group" aria-label="Valorar respuesta">
      <Button
        variant="ghost"
        size="icon"
        className={cn("size-8 text-muted-foreground", rating === 1 && "bg-success/10 text-success")}
        aria-label="Respuesta útil"
        aria-pressed={rating === 1}
        onClick={() => toggle(1)}
      >
        <ThumbsUp className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={cn("size-8 text-muted-foreground", rating === -1 && "bg-danger/10 text-danger")}
        aria-label="Respuesta no útil"
        aria-pressed={rating === -1}
        onClick={() => toggle(-1)}
      >
        <ThumbsDown className="size-4" />
      </Button>
    </div>
  );
}
