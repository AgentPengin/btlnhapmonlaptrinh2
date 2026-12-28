import type { ConsumableId } from '../core/types.ts';
import type { ConsumableDef } from '../core/defs.ts';

export const CONSUMABLES: Record<ConsumableId, ConsumableDef> = {
  chen_tra_da: {
    id: 'chen_tra_da', name: 'Chén Trà Đá Đậm', cost: 4, target: 'SEAT',
    description: 'Giảm −30% say cho 1 ghế, dựng dậy ngay nếu đang gục.',
    effect: { kind: 'SOBER_SEAT', amount: 30, wake: true },
  },
  khan_lanh: {
    id: 'khan_lanh', name: 'Khăn Lạnh', cost: 3, target: 'SEAT',
    description: 'Giảm −15% say cho 1 ghế và 2 ghế kề bên.',
    effect: { kind: 'SOBER_SEAT_AND_NEIGHBORS', amount: 15 },
  },
  xi_ruou_lau: {
    id: 'xi_ruou_lau', name: 'Xị Rượu Lậu', cost: 5, target: 'SEAT',
    description: 'Bơm +25% say cho 1 ghế để gài bẫy vùng hấp hối.',
    effect: { kind: 'DRUNK_SEAT', amount: 25 },
  },
  phieu_chuyen_quan: {
    id: 'phieu_chuyen_quan', name: 'Phiếu Chuyển Quán', cost: 8, target: 'SHOP',
    description: 'Dùng trong shop: đổi boss cuối zone thành boss khác.',
    effect: { kind: 'REROLL_BOSS' },
  },
};
