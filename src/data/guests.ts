import { wrapIndex, type GuestId } from '../core/types.ts';
import type { GuestDef } from '../core/defs.ts';

export const GUESTS: Record<GuestId, GuestDef> = {
  chu_ba_lo: {
    id: 'chu_ba_lo', name: 'Chú Ba Lỗ', look: 'Áo ba lỗ trắng, cười cắn tăm',
    passBase: 15, landBase: 45, maxDrunk: 100, cost: 6,
    description: 'Chai dừng ở chú: +10 điểm gốc cho mỗi ghế còn lại nếu chưa ai gục.',
    hooks: {
      ON_LAND: (ctx) => {
        if (ctx.blackoutHappened) return;
        const others = ctx.state.seats.filter((s, i) => i !== ctx.seat && s.guestId && s.outTurns === 0).length;
        if (others > 0) ctx.addBase(10 * others, 'Chú Ba Lỗ hô hào cả bàn');
      },
    },
  },
  co_ao_hoa: {
    id: 'co_ao_hoa', name: 'Cô Áo Hoa', look: 'Pijama hoa, khoanh tay khó ở',
    passBase: 20, landBase: 40, maxDrunk: 100, cost: 6,
    description: 'Lướt qua lúc say ≥50%: +0,5 hệ số. Chai dừng ở cô: đảo chiều quay 2 bước.',
    hooks: {
      ON_PASS: (ctx) => {
        if (ctx.drunkRatio(ctx.seat) >= 0.5) ctx.addMult(0.5, 'Cô Áo Hoa lườm nguýt');
      },
      ON_LAND: (ctx) => ctx.queueReverse(2, 'Cô Áo Hoa đảo chiều!'),
    },
  },
  anh_ao_hong: {
    id: 'anh_ao_hong', name: 'Anh Áo Hồng', look: 'Áo hồng đỏ mặt, hoa mắt',
    passBase: 15, landBase: 50, maxDrunk: 100, cost: 7,
    description: 'Vào vùng hấp hối 85–99%: ×1,5 hệ số và nảy thêm 1 ghế cùng chiều.',
    hooks: {
      ON_SWEET_SPOT: (ctx) => {
        ctx.mulMult(1.5, 'Anh Áo Hồng hoa mắt');
        ctx.queueBounce(1, 'Anh Áo Hồng nảy tiếp');
      },
    },
  },
  anh_kinh_den: {
    id: 'anh_kinh_den', name: 'Anh Kính Đen', look: 'Áo da, kính râm ngầu',
    passBase: 15, landBase: 60, maxDrunk: 100, cost: 7,
    description: 'Vào vùng 85–99%: ×1,5 hệ số; nếu là cú nảy (không phải dừng chính) thêm +$2.',
    hooks: {
      ON_SWEET_SPOT: (ctx) => {
        ctx.mulMult(1.5, 'Anh Kính Đen gật gù');
        if (ctx.bounceIndex >= 1) ctx.addCredits(2, 'anh_kinh_den_chain');
      },
    },
  },
  thang_dua_go: {
    id: 'thang_dua_go', name: 'Cậu Đũa Gõ', look: 'Áo trắng, giơ đũa cười tươi',
    passBase: 15, landBase: 35, maxDrunk: 100, cost: 5,
    description: 'Chai dừng ở cậu: 2 ghế kề bên say thêm +8%.',
    hooks: {
      ON_LAND: (ctx) => {
        ctx.changeDrunk(wrapIndex(ctx.seat - 1), 8, 'dua_go');
        ctx.changeDrunk(wrapIndex(ctx.seat + 1), 8, 'dua_go');
      },
    },
  },
  ong_keu_bia: {
    id: 'ong_keu_bia', name: 'Ông Kêu Bia', look: 'Giơ cao vại bia bọt tràn',
    passBase: 15, landBase: 50, maxDrunk: 100, cost: 6,
    description: 'Chai dừng ở ông: hô ZÔ! Cả bàn +5% say, mỗi ghế ≥60% cho +15 điểm gốc.',
    hooks: {
      ON_LAND: (ctx) => {
        let hot = 0;
        ctx.state.seats.forEach((s, i) => {
          if (!s.guestId || s.outTurns > 0) return;
          if (ctx.drunkRatio(i) >= 0.6) hot += 1;
          if (i !== ctx.seat) ctx.changeDrunk(i, 5, 'keu_bia_zo');
        });
        if (hot > 0) ctx.addBase(15 * hot, 'ZÔ! ZÔ! ZÔ!');
      },
    },
  },
  cau_sinh_vien: {
    id: 'cau_sinh_vien', name: 'Cậu Sinh Viên', look: 'Mồ hôi hột, bám chặt mép bàn',
    passBase: 10, landBase: 30, maxDrunk: 80, cost: 5,
    description: 'Dễ say (tối đa 80) nhưng chai dừng lúc ≥60%: ×1,5 hệ số và +$1.',
    hooks: {
      ON_LAND: (ctx) => {
        if (ctx.drunkRatio(ctx.seat) >= 0.6) {
          ctx.mulMult(1.5, 'Sinh viên liều mình');
          ctx.addCredits(1, 'cau_sinh_vien');
        }
      },
    },
  },
  ong_cu_rot_tra: {
    id: 'ong_cu_rot_tra', name: 'Ông Cụ Rót Trà', look: 'Áo nâu, rót ấm trà nghi ngút',
    passBase: 10, landBase: 25, maxDrunk: 100, cost: 6,
    description: 'Chai lướt qua hay dừng ở cụ: 2 ghế kề bên tỉnh lại −15% say.',
    hooks: {
      ON_PASS: (ctx) => {
        ctx.changeDrunk(wrapIndex(ctx.seat - 1), -15, 'rot_tra');
        ctx.changeDrunk(wrapIndex(ctx.seat + 1), -15, 'rot_tra');
      },
      ON_LAND: (ctx) => {
        ctx.changeDrunk(wrapIndex(ctx.seat - 1), -15, 'rot_tra');
        ctx.changeDrunk(wrapIndex(ctx.seat + 1), -15, 'rot_tra');
      },
    },
  },
  co_ve_so: {
    id: 'co_ve_so', name: 'Cô Vé Số', look: 'Cầm xấp vé số', shopOnly: true,
    passBase: 15, landBase: 40, maxDrunk: 100, cost: 5,
    description: 'Chai dừng ở cô: nhận $ bằng chữ số hàng chục của % say (tối đa $4).',
    hooks: {
      ON_LAND: (ctx) => {
        const pct = Math.floor(ctx.drunkRatio(ctx.seat) * 100);
        const reward = Math.min(4, Math.floor(pct / 10));
        if (reward > 0) ctx.addCredits(reward, 'co_ve_so');
      },
    },
  },
  dai_ca_bung_bia: {
    id: 'dai_ca_bung_bia', name: 'Đại Ca Bụng Bia', look: 'Bụng phệ, dây chuyền vàng', shopOnly: true,
    passBase: 20, landBase: 55, maxDrunk: 130, cost: 7,
    description: 'Sức chứa 130. Gánh thay 1 lần gục của ghế đối diện mỗi lượt quay.',
  },
};

export const DEFAULT_GUEST_ORDER: GuestId[] = [
  'chu_ba_lo', 'co_ao_hoa', 'anh_ao_hong', 'anh_kinh_den',
  'thang_dua_go', 'ong_keu_bia', 'cau_sinh_vien', 'ong_cu_rot_tra',
];
