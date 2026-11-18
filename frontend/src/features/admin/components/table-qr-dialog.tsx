import { Download, QrCode } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { useRef } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Table } from "@/lib/resources/tables";

const QR_SIZE = 240;

export function tableUrl(slug: string, qrToken: string) {
  return `${window.location.origin}/r/${slug}/mesa/${qrToken}`;
}

export function TableQrDialog({ table, slug }: { table: Table; slug: string }) {
  const wrapper = useRef<HTMLDivElement>(null);
  const url = tableUrl(slug, table.qr_token);

  const download = () => {
    const canvas = wrapper.current?.querySelector("canvas");
    if (!canvas) return;
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `mesa-${table.number}.png`;
    link.click();
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="size-11"
          aria-label={`Ver QR de la mesa ${table.number}`}
        >
          <QrCode />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>QR de la mesa {table.number}</DialogTitle>
          <DialogDescription>El comensal lo escanea para ver la carta y pedir.</DialogDescription>
        </DialogHeader>
        <div ref={wrapper} className="grid place-items-center rounded-lg bg-card p-4">
          <QRCodeCanvas value={url} size={QR_SIZE} marginSize={2} level="M" />
        </div>
        <p className="break-all text-xs text-muted-foreground">{url}</p>
        <Button size="lg" onClick={download}>
          <Download />
          Descargar PNG
        </Button>
      </DialogContent>
    </Dialog>
  );
}
