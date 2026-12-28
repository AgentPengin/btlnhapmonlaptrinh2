import type { SnackId } from '../core/types.ts';
import type { SnackDef } from '../core/defs.ts';

export const SNACKS: Record<SnackId, SnackDef> = {
  lac_rang: {
    id: 'lac_rang', name: 'Đĩa Lạc Rang', cost: 3,
    description: '+15 điểm gốc khi chai dừng; lướt qua giảm −3% say.',
    landBase: 15,
    hooks: { ON_PASS: (ctx) => ctx.changeDrunk(ctx.seat, -3, 'lac_rang') },
  },
  xien_nuong: {
    id: 'xien_nuong', name: 'Xiên Nướng', cost: 4,
    description: '+40 điểm gốc và +0,5 hệ số khi chai dừng.',
    landBase: 40,
    hooks: { ON_LAND: (ctx) => ctx.addMult(0.5, 'Xiên Nướng thơm lừng') },
  },
  chanh_muoi: {
    id: 'chanh_muoi', name: 'Chanh Lát & Muối', cost: 4,
    description: '+20 điểm gốc, giảm −12% say cho ghế đó khi chai dừng.',
    landBase: 20, landDrunkDelta: -12,
  },
  coc_bia_hoi: {
    id: 'coc_bia_hoi', name: 'Cốc Bia Hơi', cost: 5,
    description: '+15% say khi chai dừng nhưng ×1,5 hệ số. Ép vào vùng hấp hối!',
    landDrunkDelta: 15,
    hooks: { ON_LAND: (ctx) => ctx.mulMult(1.5, 'Cốc Bia Hơi sủi bọt') },
  },
  lau_ot: {
    id: 'lau_ot', name: 'Đĩa Lẩu Ớt Hiểm', cost: 6,
    description: 'Chai dừng lúc ghế ≥60% say: đảo chiều ngược 2 ghế!',
    hooks: {
      ON_LAND: (ctx) => {
        if (ctx.drunkRatio(ctx.seat) >= 0.6) ctx.queueReverse(2, 'Lẩu Ớt cay xè đảo chiều!');
      },
    },
  },
  nem_chua: {
    id: 'nem_chua', name: 'Đĩa Nem Chua', cost: 5,
    description: 'Chai dừng lúc 85–99% say: +$2 và +0,5 hệ số.',
    hooks: {
      ON_SWEET_SPOT: (ctx) => {
        ctx.addCredits(2, 'nem_chua');
        ctx.addMult(0.5, 'Nem Chua chua cay');
      },
    },
  },
};
