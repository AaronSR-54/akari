/** Geometría de la barra inferior móvil para colocar la píldora activa. */

export type MobileNavGeometry = {
  column: string;
  right: string;
  left: string;
  width: string;
  hidden: boolean;
  indicatorLeft: string;
  indicatorWidth: string;
};

export function mobileNavGeometry(activeIndex: number, addActive: boolean): MobileNavGeometry {
  // Tres columnas: dos destinos a la izquierda, el botón central y dos a la derecha.
  // En cada grupo el activo reparte 2 frente a 1 del inactivo, así que la píldora
  // mide dos tercios del grupo en ambos lados. La geometría es CSS puro:
  // 88 px = padding (16) + botón central (56) + márgenes (16).
  const column = '(100% - 5.5rem)';
  const right = `calc(0.5rem + ${column} / 2 + 4.5rem)`;
  const left =
    activeIndex === 0
      ? '0.5rem'
      : activeIndex === 1
        ? `calc(0.5rem + ${column} / 6)`
        : activeIndex === 2
          ? right
          : `calc(${right} + ${column} / 6)`;
  const width = `calc(${column} / 3)`;

  return {
    column,
    right,
    left,
    width,
    hidden: addActive || activeIndex < 0,
    indicatorLeft: activeIndex < 0 ? '0.5rem' : left,
    indicatorWidth: activeIndex < 0 ? `calc(${column} / 3)` : width,
  };
}
