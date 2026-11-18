import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { DAYS, type Day, type DayHours, type WeekHours } from "@/features/admin/lib/opening-hours";

interface HoursEditorProps {
  value: WeekHours;
  onChange: (value: WeekHours) => void;
}

export function HoursEditor({ value, onChange }: HoursEditorProps) {
  const set = (day: Day, patch: Partial<DayHours>) =>
    onChange({ ...value, [day]: { ...value[day], ...patch } });

  return (
    <div className="flex flex-col gap-2">
      {DAYS.map(([day, label]) => (
        <div key={day} className="flex flex-wrap items-center gap-3">
          <span className="w-24 text-sm font-medium">{label}</span>
          <Switch
            checked={!value[day].closed}
            aria-label={`Abierto el ${label.toLowerCase()}`}
            onCheckedChange={(open) => set(day, { closed: !open })}
          />
          {value[day].closed ? (
            <span className="text-sm text-muted-foreground">Cerrado</span>
          ) : (
            <div className="flex items-center gap-2">
              <Input
                type="time"
                className="w-32"
                aria-label={`Abre el ${label.toLowerCase()}`}
                value={value[day].open}
                onChange={(e) => set(day, { open: e.target.value })}
              />
              <span className="text-sm text-muted-foreground">a</span>
              <Input
                type="time"
                className="w-32"
                aria-label={`Cierra el ${label.toLowerCase()}`}
                value={value[day].close}
                onChange={(e) => set(day, { close: e.target.value })}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
