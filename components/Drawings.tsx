/* Both drawings describe the same building as the film, at 1 unit = 1 cm on a 1:30 sheet. */

const S = 20; // px per metre

/** Front elevation, generated from the building's real levels. */
export function Elevation() {
  const X = (m: number) => 400 + m * S;
  const Y = (m: number) => 470 - m * S;
  const plates = [
    [-15, 15, 0, 0.5],
    [-15.6, 15.6, 4.68, 5.1],
    [-15, 15, 8.38, 8.8],
    [-15, 8.6, 12.08, 12.5],
    [-11, 8.6, 15.58, 16],
  ];
  const bays: [number, number, number, number][] = [
    [-14.2, 14.2, 0.5, 4.68],
    [-13.6, 8, 8.8, 12.08],
    [-9.8, 8, 12.5, 15.58],
  ];
  const ln = (k: string, x1: number, y1: number, x2: number, y2: number, w = 1) => (
    <line key={k} className="dr" pathLength={1} x1={X(x1)} y1={Y(y1)} x2={X(x2)} y2={Y(y2)} strokeWidth={w} />
  );
  return (
    <svg viewBox="0 0 800 600" className="h-full w-full" role="img" aria-label="Front elevation drawing of a four-storey building with level heights">
      <rect width="800" height="600" fill="#1769aa" />
      <g stroke="#fff" strokeOpacity=".13" strokeWidth="1">
        {Array.from({ length: 39 }, (_, i) => <line key={i} x1={(i + 1) * 20} x2={(i + 1) * 20} y1="0" y2="600" />)}
        {Array.from({ length: 29 }, (_, i) => <line key={i} y1={(i + 1) * 20} y2={(i + 1) * 20} x1="0" x2="800" />)}
      </g>
      <g stroke="#fff" fill="none">
        {ln("g", -18.6, 0, 18.6, 0, 2.5)}
        {plates.map(([a, b, y0, y1], i) => (
          <rect key={i} className="dr" pathLength={1} x={X(a)} y={Y(y1)} width={(b - a) * S} height={(y1 - y0) * S} strokeWidth="1.8" />
        ))}
        <rect className="dr" pathLength={1} x={X(9.3)} y={Y(18)} width={4.3 * S} height={9.2 * S} strokeWidth="1.8" />
        {bays.flatMap(([a, b, y0, y1], f) => {
          const n = Math.round((b - a) / 1.85);
          return Array.from({ length: n + 1 }, (_, i) => {
            const x = a + (i * (b - a)) / n;
            return f === 0 && Math.abs(x) < 3.7 ? null : ln(`b${f}-${i}`, x, y0, x, y1, 0.9);
          });
        })}
        {Array.from({ length: 51 }, (_, i) => ln(`f${i}`, -14.75 + i * 0.59, 5.1, -14.75 + i * 0.59, 8.38, 1.1))}
        <rect className="dr" pathLength={1} x={X(-3.8)} y={Y(4.68)} width={7.6 * S} height={4.18 * S} strokeWidth="1.5" />
        <rect className="dr" pathLength={1} x={X(-2.8)} y={Y(4.1)} width={5.6 * S} height={3.6 * S} strokeWidth="1.5" />
        {[-1.4, 0, 1.4].map((x) => ln(`d${x}`, x, 0.5, x, 4.1, 0.9))}
        {ln("dim", -15, -2.6, 15, -2.6)}
        {ln("da", -15, -2.1, -15, -3.1)}
        {ln("db", 15, -2.1, 15, -3.1)}
        {[0.5, 5.1, 8.8, 12.5, 16].map((y) => ln(`l${y}`, -18.8, y, -16.2, y))}
      </g>
      <g className="ink" fill="#fff" fontFamily="var(--font-inter)" fontSize="13">
        <text x="400" y={Y(-3.9)} textAnchor="middle">30.0 m</text>
        {[0.5, 5.1, 8.8, 12.5, 16].map((y) => (
          <text key={y} x={X(-18.8)} y={Y(y) - 5}>+{y.toFixed(1)}</text>
        ))}
      </g>
    </svg>
  );
}

/** Ground-floor plan. */
export function FloorPlan() {
  const X = (m: number) => 400 + m * S;
  const Z = (m: number) => 290 + m * S;
  const wall = (k: string, x0: number, z0: number, x1: number, z1: number, w = 5) => (
    <line key={k} className="dr" pathLength={1} x1={X(x0)} y1={Z(z0)} x2={X(x1)} y2={Z(z1)} strokeWidth={w} />
  );
  const door = (k: string, x: number, z: number, r: number, sweep: string) => (
    <path key={k} className="dr" pathLength={1} d={`M${X(x)} ${Z(z)} ${sweep.replaceAll("R", String(r * S))}`} strokeWidth="1.2" />
  );
  const cols = [-13.4, -8.6, -3.7, 3.7, 8.2, 13.4];
  return (
    <svg viewBox="0 0 800 600" className="h-full w-full" role="img" aria-label="Ground-floor plan with lobby, studio, cafe, meeting rooms and stair core">
      <rect width="800" height="600" fill="#fff" />
      <g stroke="#1769aa" strokeOpacity=".4" strokeWidth="1" strokeDasharray="10 5 2 5">
        {cols.map((x) => <line key={x} x1={X(x)} x2={X(x)} y1={Z(-12)} y2={Z(11)} />)}
        {[-7.8, -0.4, 7].map((z) => <line key={z} y1={Z(z)} y2={Z(z)} x1={X(-17.6)} x2={X(17.6)} />)}
      </g>
      <g stroke="#092c50" fill="none" strokeLinecap="square">
        {wall("n", -14.2, -8.6, 14.6, -8.6)}
        {wall("e", 14.6, -8.6, 14.6, 5.8)}
        {wall("w", -14.2, -8.6, -14.2, 5.8, 2)}
        {wall("s1", -14.2, 5.8, -3.4, 5.8, 2)}
        {wall("s2", 3.4, 5.8, 14.6, 5.8, 2)}
        {wall("p1", -3.4, 5.8, -3.4, -1.6, 4)}
        {wall("p2", -3.4, -3, -3.4, -8.6, 4)}
        {wall("p3", 3.4, 5.8, 3.4, 1.4, 4)}
        {wall("p4", 3.4, 0, 3.4, -8.6, 4)}
        {wall("p5", -14.2, -1.6, -8.4, -1.6, 4)}
        {wall("p6", -7, -1.6, -3.4, -1.6, 4)}
        {wall("p7", -8.8, -1.6, -8.8, -8.6, 4)}
        <rect className="dr" pathLength={1} x={X(9.3)} y={Z(-6)} width={4.3 * S} height={9 * S} strokeWidth="5" />
        {wall("c1", 9.3, -1.6, 13.6, -1.6, 3)}
        {Array.from({ length: 8 }, (_, i) => wall(`st${i}`, 9.6, 2.6 - i * 0.48, 13.3, 2.6 - i * 0.48, 1))}
        <path className="dr" pathLength={1} d={`M${X(9.7)} ${Z(-5.6)}h${1.7 * S}v${3.4 * S}h-${1.7 * S}zl${1.7 * S} ${3.4 * S}M${X(11.6)} ${Z(-5.6)}h${1.7 * S}v${3.4 * S}h-${1.7 * S}zl${1.7 * S} ${3.4 * S}`} strokeWidth="1.2" />
        {wall("dl", -2.8, 5.95, -0.1, 5.95, 2)}
        {wall("dr", 0.1, 6.15, 2.8, 6.15, 2)}
        {door("a", -3.4, -3, 1.4, "a R R 0 0 1 R R")}
        {door("b", 3.4, 0, 1.4, "a R R 0 0 0 -R R")}
        {door("c", -8.4, -1.6, 1.4, "a R R 0 0 1 R R")}
        {/* Furniture */}
        <rect className="dr" pathLength={1} x={X(-1.9)} y={Z(-5.4)} width={3.8 * S} height={0.9 * S} strokeWidth="1.2" />
        <rect className="dr" pathLength={1} x={X(-2.5)} y={Z(0.4)} width={0.9 * S} height={2.6 * S} rx="4" strokeWidth="1.2" />
        <rect className="dr" pathLength={1} x={X(1.6)} y={Z(0.4)} width={0.9 * S} height={2.6 * S} rx="4" strokeWidth="1.2" />
        <circle className="dr" pathLength={1} cx={X(0)} cy={Z(1.7)} r={0.7 * S} strokeWidth="1.2" />
        {[[-12.2, 1.4], [-9.2, 1.4], [-6.2, 1.4], [-12.2, 3.9], [-9.2, 3.9], [-6.2, 3.9]].map(([x, z], i) => (
          <rect key={i} className="dr" pathLength={1} x={X(x - 0.9)} y={Z(z - 0.45)} width={1.8 * S} height={0.9 * S} strokeWidth="1.2" />
        ))}
        {[[5, 4], [7.4, 4], [5, 1.4], [7.4, 1.4]].map(([x, z], i) => (
          <circle key={i} className="dr" pathLength={1} cx={X(x)} cy={Z(z)} r={0.55 * S} strokeWidth="1.2" />
        ))}
        <rect className="dr" pathLength={1} x={X(-12.7)} y={Z(-6.2)} width={2.6 * S} height={1.2 * S} rx="4" strokeWidth="1.2" />
        <rect className="dr" pathLength={1} x={X(-7.5)} y={Z(-6.2)} width={2.6 * S} height={1.2 * S} rx="4" strokeWidth="1.2" />
        {wall("dim", -14.2, 10, 14.6, 10, 1)}
        {wall("da", -14.2, 9.6, -14.2, 10.4, 1)}
        {wall("db", 14.6, 9.6, 14.6, 10.4, 1)}
      </g>
      <g fill="#092c50">
        {cols.map((x) => [-7.8, -0.4, 7].map((z) => <rect key={`${x}${z}`} className="ink" x={X(x) - 5} y={Z(z) - 5} width="10" height="10" />))}
      </g>
      <g className="ink" fill="#222b38" fontFamily="var(--font-inter)" fontSize="14" fontWeight="500" textAnchor="middle">
        <text x={X(0)} y={Z(-1.4)}>Lobby</text>
        <text x={X(-9.2)} y={Z(5.25)}>Studio</text>
        <text x={X(-11.5)} y={Z(-3)}>Meeting</text>
        <text x={X(-6.1)} y={Z(-3.6)}>Meeting</text>
        <text x={X(6.2)} y={Z(-3.8)}>Cafe</text>
        <text x={X(0)} y={Z(10) - 7} fontSize="13">28.8 m</text>
      </g>
    </svg>
  );
}
