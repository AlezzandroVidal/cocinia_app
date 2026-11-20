import type { Schemas } from "@/lib/api";

export type ElementKind = Schemas["FloorElement"]["kind"];

interface Box {
  id: string;
  pos_x: number;
  pos_y: number;
  width: number;
  height: number;
  rotation?: number;
}

export interface FloorLevel {
  id: string;
  name: string;
  level: number;
}

export interface FloorTable extends Box {
  floor_id?: string | null;
  number: number;
  seats: number;
  shape: "square" | "round";
  area?: "indoor" | "terrace";
}

export interface FloorElement extends Box {
  floor_id?: string | null;
  kind: ElementKind;
  label?: string | null;
}

export interface TableLook {
  fill: string;
  stroke: string;
  text: string;
}

export type BoxPatch = Partial<Pick<Box, "pos_x" | "pos_y" | "width" | "height" | "rotation">>;
