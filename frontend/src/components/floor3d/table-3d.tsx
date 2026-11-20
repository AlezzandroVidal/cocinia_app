import { Html } from "@react-three/drei";
import type { RefObject } from "react";

import type { BoxPatch, FloorTable, TableLook } from "@/components/floor/types";
import { UNIT, placement } from "@/components/floor3d/space";
import { useDrag } from "@/components/floor3d/use-drag";
import { chairPositions } from "@/lib/floor/geometry";
import type { FloorTheme } from "@/lib/floor/theme";

const TOP = 0.74;

interface Table3DProps {
  table: FloorTable;
  look: TableLook;
  theme: FloorTheme;
  overlay: RefObject<HTMLDivElement>;
  floorY: number;
  selected: boolean;
  editable: boolean;
  onSelect: () => void;
  onChange: (patch: BoxPatch) => void;
}

function Chair({ x, z, color }: { x: number; z: number; color: string }) {
  // El respaldo mira hacia afuera de la mesa
  return (
    <group position={[x, 0, z]} rotation={[0, Math.atan2(x, z), 0]}>
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[0.38, 0.05, 0.38]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.7, 0.17]} castShadow>
        <boxGeometry args={[0.38, 0.45, 0.05]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.44]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}

export function Table3D(props: Table3DProps) {
  const { table, look, theme, floorY, selected, editable } = props;
  const w = table.width * UNIT;
  const d = table.height * UNIT;
  const drag = useDrag(table, floorY, editable, props.onChange);
  const chairs = chairPositions(table).map((c) => ({
    x: (c.x - table.width / 2) * UNIT,
    z: (c.y - table.height / 2) * UNIT,
  }));

  return (
    <group
      {...placement(table, floorY)}
      onClick={(event) => {
        event.stopPropagation();
        props.onSelect();
      }}
      {...drag}
    >
      <mesh position={[0, TOP, 0]} castShadow receiveShadow>
        {table.shape === "round" ? (
          <cylinderGeometry args={[w / 2, w / 2, 0.06, 40]} />
        ) : (
          <boxGeometry args={[w, 0.06, d]} />
        )}
        <meshStandardMaterial
          color={look.fill}
          emissive={selected ? theme.primary : "#000000"}
          emissiveIntensity={selected ? 0.35 : 0}
        />
      </mesh>
      <mesh position={[0, TOP / 2, 0]}>
        <cylinderGeometry args={[0.06, 0.12, TOP]} />
        <meshStandardMaterial color={look.stroke} />
      </mesh>
      {chairs.map((chair, i) => (
        <Chair key={i} x={chair.x} z={chair.z} color={theme.cream} />
      ))}
      <Html portal={props.overlay} position={[0, TOP + 0.35, 0]} center zIndexRange={[20, 0]}>
        <span
          className="pointer-events-none rounded-full border bg-popover px-2 py-0.5 text-xs font-extrabold whitespace-nowrap text-ink shadow-card"
          style={selected ? { borderColor: theme.primary } : undefined}
        >
          {table.number}
        </span>
      </Html>
    </group>
  );
}
