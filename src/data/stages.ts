// Targets tuned by bot simulation (scripts/balance.ts, 2026-12-28):
// the GDD curve outran actual scoring by ~8x in late zones.
import type { StageConfig } from '../core/types.ts';

export const STAGES: StageConfig[] = [
  { stage: 1, zone: 1, zoneName: 'Vỉa Hè Ngõ Nhỏ', targetScore: 800, isBoss: false },
  { stage: 2, zone: 1, zoneName: 'Vỉa Hè Ngõ Nhỏ', targetScore: 1400, isBoss: false },
  { stage: 3, zone: 1, zoneName: 'Vỉa Hè Ngõ Nhỏ', targetScore: 2000, isBoss: true },
  { stage: 4, zone: 2, zoneName: 'Quán Lẩu Đêm', targetScore: 3800, isBoss: false },
  { stage: 5, zone: 2, zoneName: 'Quán Lẩu Đêm', targetScore: 6500, isBoss: false },
  { stage: 6, zone: 2, zoneName: 'Quán Lẩu Đêm', targetScore: 8500, isBoss: true },
  { stage: 7, zone: 3, zoneName: 'Tiệc Cưới Quê', targetScore: 12000, isBoss: false },
  { stage: 8, zone: 3, zoneName: 'Tiệc Cưới Quê', targetScore: 17000, isBoss: false },
  { stage: 9, zone: 3, zoneName: 'Tiệc Cưới Quê', targetScore: 20000, isBoss: true },
];
