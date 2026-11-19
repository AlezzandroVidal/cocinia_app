import type { ReactNode } from "react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface SidePanelProps {
  trigger?: ReactNode;
  title: string;
  description?: string;
  footer?: ReactNode;
  children: ReactNode;
  wide?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function SidePanel({
  trigger,
  title,
  description,
  footer,
  children,
  wide,
  open,
  onOpenChange,
}: SidePanelProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {trigger && <SheetTrigger asChild>{trigger}</SheetTrigger>}
      <SheetContent side="right" className={cn("w-full gap-0 sm:max-w-md", wide && "sm:max-w-lg")}>
        <SheetHeader className="border-b p-5 pr-12">
          <SheetTitle className="text-lg font-extrabold text-ink">{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <SheetFooter className="border-t p-5">{footer}</SheetFooter>}
      </SheetContent>
    </Sheet>
  );
}
