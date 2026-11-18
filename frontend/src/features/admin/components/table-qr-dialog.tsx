import { Download, QrCode } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { useRef } from "react";

import { SidePanel } from "@/components/feedback/side-panel";
import { Button } from "@/components/ui/button";
import type { Table } from "@/lib/resources/tables";

const QR_SIZE = 260;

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
    <SidePanel
      title={`QR de la mesa ${table.number}`}
      description="El comensal lo escanea para ver la carta, pedir y hablar con el asistente."
      trigger={
        <Button
          variant="outline"
          size="icon"
          className="size-11"
          aria-label={`Ver QR de la mesa ${table.number}`}
        >
          <QrCode />
        </Button>
      }
      footer={
        <Button size="lg" onClick={download}>
          <Download />
          Descargar PNG
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <div ref={wrapper} className="grid place-items-center rounded-lg border bg-card p-6">
          <QRCodeCanvas value={url} size={QR_SIZE} marginSize={2} level="M" />
        </div>
        <p className="text-sm font-semibold text-ink">
          Mesa {table.number} · {table.seats} asientos
        </p>
        <p className="break-all text-xs text-muted-foreground">{url}</p>
      </div>
    </SidePanel>
  );
}
