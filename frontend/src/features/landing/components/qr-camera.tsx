import { Scanner } from "@yudiel/react-qr-scanner";
import { useState } from "react";
import { useNavigate } from "react-router";

import { tableLink } from "../lib/table-link";

/** Cámara trasera que busca el QR de la mesa; se carga solo al abrir el escáner */
export default function QrCamera() {
  const navigate = useNavigate();
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-fire-night">
        <Scanner
          formats={["qr_code"]}
          constraints={{ facingMode: "environment" }}
          sound={false}
          onScan={(codes) => {
            const path = codes.map((c) => tableLink(c.rawValue)).find(Boolean);
            if (path) navigate(path);
            else setProblem("Ese código no es el QR de una mesa. Busca el de tu mesa.");
          }}
          onError={() =>
            setProblem(
              "No pudimos abrir la cámara. Dale permiso o abre la cámara del celular y apunta al QR.",
            )
          }
          styles={{ container: { width: "100%", height: "100%" }, video: { objectFit: "cover" } }}
        />
      </div>
      <p role="status" className="min-h-10 text-center text-sm text-muted-foreground">
        {problem ?? "Apunta al código de la mesa. Te llevamos directo a la carta."}
      </p>
    </div>
  );
}
