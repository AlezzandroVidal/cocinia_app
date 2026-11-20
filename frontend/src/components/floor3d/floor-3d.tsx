import { Html, OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useRef, type RefObject } from "react";

import type {
  BoxPatch,
  FloorElement,
  FloorLevel,
  FloorTable,
  TableLook,
} from "@/components/floor/types";
import { Element3D } from "@/components/floor3d/element-3d";
import { FLOOR_GAP, UNIT } from "@/components/floor3d/space";
import { Table3D } from "@/components/floor3d/table-3d";
import { PLAN_HEIGHT, PLAN_WIDTH } from "@/lib/floor/geometry";
import { useFloorTheme, type FloorTheme } from "@/lib/floor/theme";

export interface Floor3DProps {
  floors: FloorLevel[];
  tables: FloorTable[];
  elements: FloorElement[];
  /** Piso de lo que no tiene piso asignado */
  firstFloorId: string;
  label: string;
  look?: (table: FloorTable, theme: FloorTheme) => TableLook;
  editable?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onChange?: (id: string, patch: BoxPatch) => void;
}

const defaultLook = (_: FloorTable, theme: FloorTheme): TableLook => ({
  fill: theme.card,
  stroke: theme.mutedForeground,
  text: theme.ink,
});
const SLAB_W = PLAN_WIDTH * UNIT;
const SLAB_D = PLAN_HEIGHT * UNIT;

export default function Floor3D(props: Floor3DProps) {
  const { floors, firstFloorId, look = defaultLook, selectedId } = props;
  const theme = useFloorTheme();
  // Las etiquetas viven en una capa propia para desmontarse sin tocar el DOM del lienzo
  const overlay = useRef<HTMLDivElement>(null) as RefObject<HTMLDivElement>;
  const stacked = floors.length > 1;
  // Arrastrar solo tiene sentido con un piso a la vista
  const editable = Boolean(props.editable) && !stacked;
  const top = (floors.length - 1) * FLOOR_GAP;
  const floorOf = (item: { floor_id?: string | null }) => item.floor_id ?? firstFloorId;

  return (
    <div
      role="img"
      aria-label={props.label}
      className="relative h-[30rem] w-full overflow-hidden rounded-lg border bg-canvas lg:h-[36rem]"
    >
      <Canvas
        shadows
        frameloop="demand"
        dpr={[1, 2]}
        camera={{ position: [0, 7 + top, 8.5 + top * 0.6], fov: 45 }}
        onPointerMissed={() => props.onSelect?.(null)}
      >
        <color attach="background" args={[theme.canvas]} />
        <ambientLight intensity={0.75} />
        <directionalLight position={[6, 12 + top, 6]} intensity={1.4} castShadow />
        <OrbitControls
          makeDefault
          target={[0, top / 2, 0]}
          maxPolarAngle={Math.PI / 2.1}
          minDistance={3}
          maxDistance={30}
        />
        {floors.map((floor, index) => {
          const y = index * FLOOR_GAP;
          return (
            <group key={floor.id}>
              <mesh position={[0, y - 0.05, 0]} receiveShadow>
                <boxGeometry args={[SLAB_W, 0.1, SLAB_D]} />
                <meshStandardMaterial
                  color={theme.card}
                  transparent={stacked}
                  opacity={stacked && index > 0 ? 0.55 : 1}
                />
              </mesh>
              {stacked && (
                <Html
                  portal={overlay}
                  position={[-SLAB_W / 2, y + 0.2, -SLAB_D / 2]}
                  zIndexRange={[30, 0]}
                >
                  <span className="pointer-events-none rounded-full bg-primary px-3 py-1 text-xs font-bold whitespace-nowrap text-primary-foreground">
                    {floor.name}
                  </span>
                </Html>
              )}
              {props.elements
                .filter((e) => floorOf(e) === floor.id)
                .map((element) => (
                  <Element3D
                    key={element.id}
                    element={element}
                    theme={theme}
                    overlay={overlay}
                    floorY={y}
                    editable={editable}
                    selected={element.id === selectedId}
                    onSelect={() => props.onSelect?.(element.id)}
                    onChange={(patch) => props.onChange?.(element.id, patch)}
                  />
                ))}
              {props.tables
                .filter((t) => floorOf(t) === floor.id)
                .map((table) => (
                  <Table3D
                    key={table.id}
                    table={table}
                    look={look(table, theme)}
                    theme={theme}
                    overlay={overlay}
                    floorY={y}
                    editable={editable}
                    selected={table.id === selectedId}
                    onSelect={() => props.onSelect?.(table.id)}
                    onChange={(patch) => props.onChange?.(table.id, patch)}
                  />
                ))}
            </group>
          );
        })}
      </Canvas>
      <div ref={overlay} className="pointer-events-none absolute inset-0 overflow-hidden" />
    </div>
  );
}
