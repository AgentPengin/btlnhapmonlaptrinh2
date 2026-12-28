import type { BossId } from '../core/types.ts';
import type { BossDef } from '../core/defs.ts';

export const BOSSES: Record<BossId, BossDef> = {
  vo_goi_ve: {
    id: 'vo_goi_ve', name: 'Vợ Gọi Về', emptyOppositeSeats: true,
    description: '2 ghế đối diện trống khách: chai lướt qua mất cầu nối.',
  },
  ruou_gia: {
    id: 'ruou_gia', name: 'Rượu Giả Vỉa Hè', effectiveMaxCap: 75,
    description: 'Ngưỡng gục tụt còn 75: vùng hấp hối là 60–74% say.',
  },
  quat_tran_hong: {
    id: 'quat_tran_hong', name: 'Quạt Trần Hỏng',
    offsetRange: [-1, 2], flipDirectionEachSpin: true,
    description: 'Sai số quay nới rộng và chiều quay bị lật mỗi lượt.',
  },
  chu_quan_duoi_khach: {
    id: 'chu_quan_duoi_khach', name: 'Chủ Quán Đuổi Khách',
    turnsOverride: 2, passBaseMultiplier: 2,
    description: 'Chỉ còn 2 lượt quay, đổi lại điểm lướt qua gấp đôi.',
  },
  kiem_tra_nong_do: {
    id: 'kiem_tra_nong_do', name: 'Kiểm Tra Nồng Độ', repeatLandDrunkPenalty: 15,
    description: 'Chai dừng ở cùng 1 ghế lần 2 trong chuỗi: ghế đó +15% say.',
  },
};
