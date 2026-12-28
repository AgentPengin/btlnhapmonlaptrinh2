import type { RelicId } from '../core/types.ts';
import type { RelicDef } from '../core/defs.ts';

export const RELICS: Record<RelicId, RelicDef> = {
  do_khui_bia: {
    id: 'do_khui_bia', name: 'Đồ Khui Bia', rarity: 'COMMON', cost: 5,
    description: '+10 điểm gốc mỗi lần chai lướt qua hoặc dừng ở một ghế.',
    hooks: {
      ON_PASS: (ctx) => ctx.addBase(10, 'Đồ Khui Bia'),
      ON_LAND: (ctx) => ctx.addBase(10, 'Đồ Khui Bia'),
    },
  },
  dong_xu_ho: {
    id: 'dong_xu_ho', name: 'Đồng Xu Hổ', rarity: 'COMMON', cost: 6,
    description: '+0,5 hệ số mỗi lần một ghế vào vùng hấp hối 85–99%.',
    hooks: { ON_SWEET_SPOT: (ctx) => ctx.addMult(0.5, 'Đồng Xu Hổ') },
  },
  xu_co_lo_vuong: {
    id: 'xu_co_lo_vuong', name: 'Xu Cổ Lỗ Vuông', rarity: 'COMMON', cost: 5,
    description: 'Hết lượt quay không ai gục: +$2.',
    hooks: {
      ON_SPIN_END: (ctx) => {
        if (!ctx.blackoutHappened) ctx.addCredits(2, 'xu_co_lo_vuong');
      },
    },
  },
  chia_khoa_xe: {
    id: 'chia_khoa_xe', name: 'Chìa Khóa Xe', rarity: 'RARE', cost: 9,
    description: 'Cứu 1 lần gục mỗi ván: ghìm ghế ở sát ngưỡng, giữ nguyên điểm.',
    flags: { rescueBlackoutOncePerRun: true },
  },
  dieu_quat_tran: {
    id: 'dieu_quat_tran', name: 'Diều Quạt Trần', rarity: 'UNCOMMON', cost: 7,
    description: 'Mỗi lần đảo chiều: ×1,5 hệ số và thêm 1 lần nảy tối đa.',
    flags: { reverseExtendsBounceCap: true },
    hooks: { ON_BOUNCE: (ctx) => ctx.mulMult(1.5, 'Diều Quạt Trần') },
  },
  coc_khac_vach: {
    id: 'coc_khac_vach', name: 'Cốc Bia Khắc Vạch', rarity: 'UNCOMMON', cost: 7,
    description: 'Chai dừng chính ở 85–99%: +0,4 hệ số nền vĩnh viễn cả ván.',
    hooks: {
      ON_SWEET_SPOT: (ctx) => {
        if (ctx.bounceIndex === 0) ctx.state.baseMult += 0.4;
      },
    },
  },
  tam_van_chan_gio: {
    id: 'tam_van_chan_gio', name: 'Tấm Ván Chắn Gió', rarity: 'COMMON', cost: 6,
    description: 'Triệt tiêu sai số quay: chai dừng đúng ghế bạn nhắm.',
    flags: { zeroOffset: true },
  },
  mo_tron_day_chai: {
    id: 'mo_tron_day_chai', name: 'Mỡ Trơn Đáy Chai', rarity: 'UNCOMMON', cost: 7,
    description: 'Lướt qua ghế ≥60% say: +35 điểm gốc và trôi thêm 1 bước.',
    hooks: {
      ON_PASS: (ctx) => {
        if (ctx.drunkRatio(ctx.seat) >= 0.6) {
          ctx.addBase(35, 'Mỡ Trơn Đáy Chai');
          ctx.addDriftSteps(1);
        }
      },
    },
  },
  binh_tra_da_bac: {
    id: 'binh_tra_da_bac', name: 'Bình Trà Đá Bạc', rarity: 'RARE', cost: 8,
    description: 'Mỗi lần một ghế được giảm say trong lượt quay: +1 hệ số.',
    hooks: { ON_DRUNK_CHANGE: (ctx) => ctx.addMult(1, 'Bình Trà Đá Bạc') },
  },
  den_tuyp_chap: {
    id: 'den_tuyp_chap', name: 'Đèn Tuýp Chập', rarity: 'RARE', cost: 9,
    description: 'Có ≥3 ghế ở vùng 85–99%: hiệu ứng khi chai dừng kích hoạt 2 lần.',
    flags: { retriggerLandWhenSweetTable: true },
  },
};
