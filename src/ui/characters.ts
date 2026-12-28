import type { GuestId } from '../core/types.ts';

interface Look {
  skin: string;
  shirt: string;
  hair: string;
  accessory: 'tank' | 'bun' | 'pink' | 'shades' | 'chopsticks' | 'mug' | 'sweat' | 'teapot' | 'tickets' | 'chain';
}

const LOOKS: Record<GuestId, Look> = {
  chu_ba_lo: { skin: '#e8b08a', shirt: '#f2ede2', hair: '#3a2c22', accessory: 'tank' },
  co_ao_hoa: { skin: '#f0c09a', shirt: '#d98cb3', hair: '#4a2f28', accessory: 'bun' },
  anh_ao_hong: { skin: '#e8a07a', shirt: '#e58aa5', hair: '#2c211c', accessory: 'pink' },
  anh_kinh_den: { skin: '#d99a72', shirt: '#3b3f4a', hair: '#181818', accessory: 'shades' },
  thang_dua_go: { skin: '#f2c49b', shirt: '#f5f2ea', hair: '#241a14', accessory: 'chopsticks' },
  ong_keu_bia: { skin: '#e0a878', shirt: '#7a9e7e', hair: '#55504a', accessory: 'mug' },
  cau_sinh_vien: { skin: '#f4cda6', shirt: '#e8e4da', hair: '#1e1712', accessory: 'sweat' },
  ong_cu_rot_tra: { skin: '#e6b48c', shirt: '#8a6f52', hair: '#cfc8bd', accessory: 'teapot' },
  co_ve_so: { skin: '#eebd94', shirt: '#c96f4a', hair: '#33241c', accessory: 'tickets' },
  dai_ca_bung_bia: { skin: '#dfa171', shirt: '#5d4a7a', hair: '#201812', accessory: 'chain' },
};

/** Draw one guest bust facing the table centre. `ratio` = drunkness 0..1. */
export function drawGuest(
  ctx: CanvasRenderingContext2D,
  guestId: GuestId,
  x: number,
  y: number,
  scale: number,
  ratio: number,
  out: boolean,
  timeMs: number,
): void {
  const look = LOOKS[guestId];
  const bob = out ? 0 : Math.sin(timeMs / 420 + x) * 1.6 * scale;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  if (out) ctx.rotate(0.5);

  // Plastic stool
  ctx.fillStyle = '#b03a3a';
  ctx.beginPath();
  ctx.roundRect(-26, 30, 52, 12, 5);
  ctx.fill();
  ctx.fillRect(-22, 42, 8, 20);
  ctx.fillRect(14, 42, 8, 20);

  // Body
  ctx.fillStyle = look.shirt;
  ctx.beginPath();
  ctx.roundRect(-30, 2, 60, 36, 16);
  ctx.fill();
  if (look.accessory === 'tank') {
    ctx.fillStyle = look.skin;
    ctx.beginPath(); ctx.ellipse(-30, 14, 9, 15, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(30, 14, 9, 15, -0.3, 0, Math.PI * 2); ctx.fill();
  }
  if (look.accessory === 'chain') {
    ctx.strokeStyle = '#e8b93c';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 6, 17, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }

  // Head
  ctx.fillStyle = look.skin;
  ctx.beginPath(); ctx.arc(0, -18, 21, 0, Math.PI * 2); ctx.fill();
  // Drunk flush
  if (ratio > 0.35) {
    ctx.fillStyle = `rgba(214, 64, 64, ${Math.min(0.55, (ratio - 0.35) * 0.9)})`;
    ctx.beginPath(); ctx.arc(0, -16, 19, 0, Math.PI * 2); ctx.fill();
  }
  // Hair
  ctx.fillStyle = look.hair;
  ctx.beginPath(); ctx.arc(0, -26, 20, Math.PI, Math.PI * 2); ctx.fill();
  if (look.accessory === 'bun') {
    ctx.beginPath(); ctx.arc(14, -40, 9, 0, Math.PI * 2); ctx.fill();
  }

  // Face
  ctx.strokeStyle = '#33241c';
  ctx.fillStyle = '#33241c';
  ctx.lineWidth = 2.4;
  if (out) {
    for (const ex of [-8, 8]) {
      ctx.beginPath();
      ctx.moveTo(ex - 4, -22); ctx.lineTo(ex + 4, -14);
      ctx.moveTo(ex + 4, -22); ctx.lineTo(ex - 4, -14);
      ctx.stroke();
    }
  } else if (look.accessory === 'shades') {
    ctx.fillRect(-17, -24, 34, 9);
  } else {
    ctx.beginPath(); ctx.arc(-8, -19, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(8, -19, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath();
  if (out) ctx.arc(0, -2, 6, Math.PI * 1.1, Math.PI * 1.9);
  else if (ratio >= 0.85) ctx.arc(0, -6, 7, 0, Math.PI * 2);
  else ctx.arc(0, -10, 8, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Accessories
  ctx.lineWidth = 3;
  if (look.accessory === 'chopsticks') {
    ctx.strokeStyle = '#8a5a33';
    ctx.beginPath(); ctx.moveTo(24, 6); ctx.lineTo(44, -26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(30, 8); ctx.lineTo(50, -20); ctx.stroke();
  } else if (look.accessory === 'mug') {
    ctx.fillStyle = '#e8a93c';
    ctx.fillRect(26, -34, 18, 24);
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath(); ctx.arc(35, -36, 11, 0, Math.PI * 2); ctx.fill();
  } else if (look.accessory === 'teapot') {
    ctx.fillStyle = '#9a7b5f';
    ctx.beginPath(); ctx.ellipse(34, 16, 15, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath(); ctx.moveTo(30, 2); ctx.quadraticCurveTo(26, -12, 32, -22); ctx.stroke();
  } else if (look.accessory === 'tickets') {
    ctx.fillStyle = '#f2d06b';
    ctx.save(); ctx.rotate(-0.3); ctx.fillRect(22, -6, 14, 26); ctx.restore();
  } else if (look.accessory === 'sweat') {
    ctx.fillStyle = '#9fd4e8';
    for (const [sx, sy] of [[-26, -30], [24, -36], [-20, -8]] as const) {
      ctx.beginPath(); ctx.ellipse(sx, sy, 3.4, 5.4, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Sweet-spot stars
  if (!out && ratio >= 0.85) {
    ctx.fillStyle = '#ffd94d';
    for (let i = 0; i < 3; i += 1) {
      const a = timeMs / 300 + (i * Math.PI * 2) / 3;
      const sx = Math.cos(a) * 27;
      const sy = -34 + Math.sin(a) * 7;
      ctx.beginPath(); ctx.arc(sx, sy, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}
