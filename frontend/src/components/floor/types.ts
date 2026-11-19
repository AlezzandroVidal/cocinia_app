export interface FloorTable {
  id: string;
  number: number;
  seats: number;
  shape: "square" | "round";
  pos_x: number;
  pos_y: number;
  width: number;
  height: number;
}

export interface TableLook {
  fill: string;
  stroke: string;
  text: string;
}

export type TablePatch = Partial<
  Pick<FloorTable, "pos_x" | "pos_y" | "width" | "height" | "shape">
>;
