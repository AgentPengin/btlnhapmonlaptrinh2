export const SEAT_COUNT = 8;
export const MAX_RELICS = 5;
export const MAX_CONSUMABLES = 2;
export const DEFAULT_TURNS = 3;
export const PASS_DRUNK = 6;
export const LAND_DRUNK = 20;
export const BOUNCE_LAND_DRUNK = 10;
export const MAX_BOUNCES = 12;
export const SWEET_SPOT_RATIO = 0.85;
export const NGA_RATIO = 0.6;

/** Positive modulo for the circular table (safe for CCW negative steps). */
export function wrapIndex(i: number, n: number = SEAT_COUNT): number {
  return ((i % n) + n) % n;
}

export type Direction = 'CW' | 'CCW';
export type DrunkZone = 'TINH' | 'NGA' | 'SWEET';
export type RunPhase = 'STAGE' | 'SHOP' | 'RUN_WON' | 'RUN_LOST';
export type StageStatus = 'PLAYING' | 'CLEARED' | 'FAILED';

export type GuestId =
  | 'chu_ba_lo' | 'co_ao_hoa' | 'anh_ao_hong' | 'anh_kinh_den' | 'thang_dua_go'
  | 'ong_keu_bia' | 'cau_sinh_vien' | 'ong_cu_rot_tra' | 'co_ve_so' | 'dai_ca_bung_bia';
export type SnackId =
  | 'lac_rang' | 'xien_nuong' | 'chanh_muoi' | 'coc_bia_hoi' | 'lau_ot' | 'nem_chua';
export type RelicId =
  | 'do_khui_bia' | 'dong_xu_ho' | 'xu_co_lo_vuong' | 'chia_khoa_xe' | 'dieu_quat_tran'
  | 'coc_khac_vach' | 'tam_van_chan_gio' | 'mo_tron_day_chai' | 'binh_tra_da_bac' | 'den_tuyp_chap';
export type ConsumableId = 'chen_tra_da' | 'khan_lanh' | 'xi_ruou_lau' | 'phieu_chuyen_quan';
export type BossId =
  | 'vo_goi_ve' | 'ruou_gia' | 'quat_tran_hong' | 'chu_quan_duoi_khach' | 'kiem_tra_nong_do';

export interface Seat {
  guestId: GuestId | null;
  drunk: number;
  /** Turns remaining unconscious (0 = awake). */
  outTurns: number;
  snackId: SnackId | null;
}

export interface RunStats {
  bestSpinScore: number;
  totalSpins: number;
  totalBlackouts: number;
  totalBounces: number;
  sweetSpotHits: number;
}

export interface GameState {
  seed: number;
  stage: number;
  zone: number;
  targetScore: number;
  score: number;
  turnsLeft: number;
  baseMult: number;
  credits: number;
  /** Seat the bottle neck currently points at. */
  bottleSeat: number;
  seats: Seat[];
  relics: RelicId[];
  consumables: ConsumableId[];
  /** Boss telegraphed for the current zone (visible from stage 1 of the zone). */
  zoneBossId: BossId;
  activeBossId: BossId | null;
  stageStatus: StageStatus;
  runPhase: RunPhase;
  spinCount: number;
  /** Guests benched by the Vo Goi Ve boss, restored after the boss stage. */
  benchedGuests: Array<{ seat: number; guestId: GuestId; drunk: number }>;
  relicRuntime: Record<string, Record<string, unknown>>;
  stats: RunStats;
}

export interface StageConfig {
  stage: number;
  zone: number;
  zoneName: string;
  targetScore: number;
  isBoss: boolean;
}
