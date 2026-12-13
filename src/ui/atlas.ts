/** Map geometry helpers: dots per region sorted from the centre outwards, so the light spreads visibly from the heart of each region. */
import { REGION_DOTS, MAP_W, MAP_H } from '../content/mapdots';
import type { RegionId } from '../content/data';
export { MAP_W, MAP_H };
export interface RegionGeo { dots: [number, number][]; cx: number; cy: number; }
export const GEO: Record<string, RegionGeo> = {};
for (const id of Object.keys(REGION_DOTS)) {
  const f = REGION_DOTS[id]; const pts: [number, number][] = []; for (let i = 0; i < f.length; i += 2) pts.push([f[i], f[i + 1]]);
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length; const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  pts.sort((a, b) => (a[0] - cx) ** 2 + (a[1] - cy) ** 2 - ((b[0] - cx) ** 2 + (b[1] - cy) ** 2));
  const near = pts[0]; GEO[id] = { dots: pts, cx: near[0], cy: near[1] };
}
const R = 2.5;
export function dotsPath(id: RegionId, from: number, to: number): string {
  const d = GEO[id].dots; let s = ''; for (let i = from; i < Math.min(to, d.length); i++) { const [x, y] = d[i]; s += 'M' + (x - R) + ' ' + y + 'a' + R + ' ' + R + ' 0 1 0 ' + 2 * R + ' 0a' + R + ' ' + R + ' 0 1 0 ' + -2 * R + ' 0'; } return s;
}
export function litColour(f: number): string { const a = [212, 155, 42], b = [242, 193, 78]; const t = Math.min(1, f / 0.7); const c = a.map((v, i) => Math.round(v + (b[i] - v) * t)); return 'rgb(' + c.join(',') + ')'; }
