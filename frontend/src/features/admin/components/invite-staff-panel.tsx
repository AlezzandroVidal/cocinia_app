import { Copy, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { SidePanel } from "@/components/feedback/side-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useInviteStaff, type StaffInvited } from "@/features/admin/api-operator";
import { ROLE_LABEL, type StaffRole } from "@/lib/auth/roles";

export function InviteStaffPanel() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<StaffRole>("waiter");
  const [invited, setInvited] = useState<StaffInvited | null>(null);
  const invite = useInviteStaff();

  const reset = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setInvited(null);
      setEmail("");
      setName("");
    }
  };

  return (
    <SidePanel
      open={open}
      onOpenChange={reset}
      title="Invitar al personal"
      description="Se crea la cuenta con una contraseña temporal; compártela en persona."
      trigger={
        <Button className="min-h-11">
          <UserPlus />
          Invitar
        </Button>
      }
      footer={
        invited ? (
          <Button size="lg" onClick={() => reset(false)}>
            Listo
          </Button>
        ) : (
          <Button
            type="submit"
            form="invite-form"
            size="lg"
            disabled={invite.isPending || !email || name.length < 2}
          >
            Crear cuenta
          </Button>
        )
      }
    >
      {invited ? (
        <div className="flex flex-col gap-3 text-sm">
          <p>
            <b>{invited.full_name}</b> ya puede ingresar con <b>{invited.email}</b>.
          </p>
          <div className="flex items-center gap-2 rounded-md border bg-muted p-3">
            <code className="flex-1 text-base font-bold">{invited.temporary_password}</code>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Copiar contraseña"
              onClick={() =>
                navigator.clipboard
                  .writeText(invited.temporary_password)
                  .then(() => toast.success("Copiada"))
              }
            >
              <Copy />
            </Button>
          </div>
          <p className="text-muted-foreground">
            La contraseña solo se muestra ahora. Pide que la cambie al ingresar.
          </p>
        </div>
      ) : (
        <form
          id="invite-form"
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            invite.mutate({ email, full_name: name, role }, { onSuccess: setInvited });
          }}
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="invite-name">Nombre</Label>
            <Input id="invite-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="invite-email">Correo</Label>
            <Input
              id="invite-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Rol</Label>
            <Select value={role} onValueChange={(v) => setRole(v as StaffRole)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(ROLE_LABEL) as StaffRole[]).map((r) => (
                  <SelectItem key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </form>
      )}
    </SidePanel>
  );
}
