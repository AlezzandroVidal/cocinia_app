import { Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateTables } from "@/features/admin/api";

export function CreateTablesDialog() {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(1);
  const [seats, setSeats] = useState(4);
  const create = useCreateTables();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    create.mutate({ count, seats }, { onSuccess: () => setOpen(false) });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="min-h-11">
          <Plus />
          Nuevas mesas
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Crear mesas</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="count">Cantidad</Label>
            <Input
              id="count"
              type="number"
              min={1}
              max={50}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="seats">Asientos por mesa</Label>
            <Input
              id="seats"
              type="number"
              min={1}
              max={20}
              value={seats}
              onChange={(e) => setSeats(Number(e.target.value))}
            />
          </div>
          <DialogFooter>
            <Button type="submit" size="lg" disabled={create.isPending || count < 1 || count > 50}>
              Crear {count} {count === 1 ? "mesa" : "mesas"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
