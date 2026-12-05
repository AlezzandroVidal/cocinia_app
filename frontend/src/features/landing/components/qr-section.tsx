import { QrCode, ScanLine, Smartphone, Utensils } from "lucide-react";
import { motion } from "motion/react";
import { lazy, Suspense } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

const QrCamera = lazy(() => import("./qr-camera"));
const STEPS = [
  { icon: ScanLine, title: "Escanea", text: "El QR de tu mesa abre la carta al instante." },
  { icon: Utensils, title: "Pide", text: "Elige platos o pídeselos a Fueguito." },
  { icon: Smartphone, title: "Sigue tu pedido", text: "Ves cuándo se prepara y cuándo llega." },
];

interface QrSectionProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QrSection({ open, onOpenChange }: QrSectionProps) {
  return (
    <section id="mesa" className="scroll-mt-16 bg-background py-24">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-10 px-5 text-center">
        <div className="flex flex-col items-center gap-3">
          <span className="text-sm font-bold tracking-widest text-primary uppercase">
            Ya en tu mesa
          </span>
          <h2 className="text-4xl font-extrabold text-ink md:text-5xl">
            Escanea y pide sin esperar
          </h2>
        </div>
        <button
          onClick={() => onOpenChange(true)}
          aria-label="Abrir la cámara para escanear el QR de la mesa"
          className="group relative grid size-48 place-items-center rounded-xl bg-ink text-background shadow-card active:scale-[0.97]"
        >
          <QrCode className="size-24" />
          <motion.span
            aria-hidden
            className="absolute inset-x-6 top-1/2 h-0.5 rounded-full bg-fire-orange shadow-[0_0_16px_var(--color-fire-orange)]"
            animate={{ y: [-60, 60, -60] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          />
          <span className="absolute -bottom-3 rounded-full bg-primary px-4 py-1 text-sm font-bold text-primary-foreground transition-transform group-hover:scale-105">
            Abrir cámara
          </span>
        </button>
        <ol className="grid w-full gap-4 pt-4 sm:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="flex flex-col items-center gap-2 rounded-xl bg-card p-6">
              <span className="grid size-11 place-items-center rounded-full bg-primary-50 text-primary-600">
                <Icon className="size-5" />
              </span>
              <span className="font-extrabold text-ink">
                {i + 1}. {title}
              </span>
              <span className="text-sm text-muted-foreground">{text}</span>
            </li>
          ))}
        </ol>
      </div>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Escanea el QR de tu mesa</DialogTitle>
            <DialogDescription>
              Usamos la cámara solo mientras esta ventana está abierta.
            </DialogDescription>
          </DialogHeader>
          {open && (
            <Suspense fallback={<Skeleton className="aspect-square rounded-xl" />}>
              <QrCamera />
            </Suspense>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        </DialogContent>
      </Dialog>
    </section>
  );
}
