import { Html } from "@react-three/drei";
import type { RefObject } from "react";

import type { BoxPatch, ElementKind, FloorElement } from "@/components/floor/types";
import { UNIT, placement } from "@/components/floor3d/space";
import { useDrag } from "@/components/floor3d/use-drag";
import { ELEMENTS } from "@/lib/floor/elements";
import type { FloorTheme } from "@/lib/floor/theme";

// Alto en metros de cada elemento y su transparencia
const SHAPE: Record<ElementKind, { height: number; opacity?: number; base?: number }> = {
  wall: { height: 2.4 },
  window: { height: 1.0, opacity: 0.35, base: 0.9 },
  door: { height: 2.1, opacity: 0.85 },
  bar: { height: 1.1 },
  kitchen: { height: 1.2 },
  cashier: { height: 1.0 },
  restroom: { height: 2.2, opacity: 0.55 },
  stairs: { height: 1.6 },
  plant: { height: 1.0 },
  zone: { height: 0.01, opacity: 0.35 },
};
const STEPS = 7;

interface Element3DProps {
  element: FloorElement;
  theme: FloorTheme;
  overlay: RefObject<HTMLDivElement>;
  floorY: number;
  selected: boolean;
  editable: boolean;
  onSelect: () => void;
  onChange: (patch: BoxPatch) => void;
}

export function Element3D(props: Element3DProps) {
  const { element, theme, floorY, selected, editable } = props;
  const w = element.width * UNIT;
  const d = element.height * UNIT;
  const { height, opacity, base = 0 } = SHAPE[element.kind];
  const color = ELEMENTS[element.kind].fill(theme);
  const drag = useDrag(element, floorY, editable, props.onChange);
  const material = (
    <meshStandardMaterial
      color={color}
      transparent={opacity !== undefined}
      opacity={opacity ?? 1}
      emissive={selected ? theme.primary : "#000000"}
      emissiveIntensity={selected ? 0.35 : 0}
    />
  );

  let body;
  if (element.kind === "plant") {
    body = (
      <>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[w * 0.3, w * 0.22, 0.4, 20]} />
          <meshStandardMaterial color={theme.cream} />
        </mesh>
        <mesh position={[0, 0.65, 0]} castShadow>
          <sphereGeometry args={[w * 0.45, 20, 16]} />
          {material}
        </mesh>
      </>
    );
  } else if (element.kind === "stairs") {
    // Peldaños que suben a lo largo del lado más largo
    body = Array.from({ length: STEPS }, (_, i) => {
      const step = height / STEPS;
      const z = -d / 2 + (d / STEPS) * (i + 0.5);
      return (
        <mesh key={i} position={[0, (step * (i + 1)) / 2, z]} castShadow>
          <boxGeometry args={[w, step * (i + 1), d / STEPS]} />
          {material}
        </mesh>
      );
    });
  } else {
    body = (
      <mesh position={[0, base + height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, height, d]} />
        {material}
      </mesh>
    );
  }

  return (
    <group
      {...placement(element, floorY)}
      onClick={(event) => {
        event.stopPropagation();
        props.onSelect();
      }}
      {...drag}
    >
      {body}
      {element.label && (
        <Html
          portal={props.overlay}
          position={[0, base + height + 0.25, 0]}
          center
          zIndexRange={[10, 0]}
        >
          <span className="pointer-events-none rounded-full bg-popover/90 px-2 py-0.5 text-[0.6875rem] font-bold whitespace-nowrap text-muted-foreground">
            {element.label}
          </span>
        </Html>
      )}
    </group>
  );
}
