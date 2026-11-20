import { CircleAlert, CircleCheck, Info, LoaderCircle, TriangleAlert } from "lucide-react";
import { Toaster } from "sonner";

import { useTheme } from "@/lib/theme";
import { useMediaQuery } from "@/lib/use-media-query";

export function AppToaster() {
  // Arriba a la derecha tapaba la cabecera; en móvil abajo están el carrito y el asistente
  const desktop = useMediaQuery("(min-width: 1024px)");
  const theme = useTheme();
  return (
    <Toaster
      theme={theme}
      position={desktop ? "bottom-right" : "top-center"}
      offset={16}
      mobileOffset={12}
      gap={10}
      icons={{
        success: <CircleCheck className="size-5 text-success" />,
        error: <CircleAlert className="size-5 text-danger" />,
        warning: <TriangleAlert className="size-5 text-primary-600" />,
        info: <Info className="size-5 text-flame" />,
        loading: <LoaderCircle className="size-5 animate-spin text-muted-foreground" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full items-start gap-3 rounded-lg border bg-popover p-4 font-sans text-sm text-ink shadow-card sm:w-[22rem]",
          title: "font-bold",
          description: "text-muted-foreground",
          actionButton:
            "ml-auto rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground",
          cancelButton: "rounded-full bg-muted px-3 py-1.5 text-xs font-semibold",
          closeButton: "border bg-card",
        },
      }}
    />
  );
}
