/**
 * Balatro-style onboarding: one idea at a time, learn by doing.
 * Steps: welcome -> first spin -> chips x mult -> drag swap -> free play -> shop.
 */
export type TutorialStep = 'welcome' | 'spin' | 'score' | 'swap' | 'free' | 'shop' | 'done';

const STORAGE_KEY = 'mam-xoay-tutorial-done';

export class Tutorial {
  step: TutorialStep;
  private card: HTMLElement;
  private textEl: HTMLElement;
  private buttonEl: HTMLButtonElement;
  private onAdvance: () => void;

  constructor(root: HTMLElement, onAdvance: () => void) {
    this.onAdvance = onAdvance;
    this.step = localStorage.getItem(STORAGE_KEY) ? 'done' : 'welcome';
    const wrap = document.createElement('div');
    wrap.id = 'coach';
    wrap.innerHTML = `
      <div class="coach-face">🍺</div>
      <div class="coach-body">
        <p id="coach-text"></p>
        <div class="coach-actions">
          <button id="coach-next">Bắt đầu</button>
          <button id="coach-skip">Bỏ qua</button>
        </div>
      </div>`;
    root.appendChild(wrap);
    this.card = wrap;
    this.textEl = wrap.querySelector('#coach-text')!;
    this.buttonEl = wrap.querySelector('#coach-next')!;
    this.buttonEl.addEventListener('click', () => this.advance());
    wrap.querySelector('#coach-skip')!.addEventListener('click', () => this.finish());
    this.render();
  }

  get active(): boolean {
    return this.step !== 'done';
  }

  /** Early steps hide secondary HUD so the table stays readable. */
  get early(): boolean {
    return ['welcome', 'spin', 'score', 'swap'].includes(this.step);
  }

  get canSpin(): boolean {
    return this.step === 'spin' || this.step === 'free' || this.step === 'done' || this.step === 'shop';
  }

  get canDrag(): boolean {
    return this.step === 'swap' || this.step === 'free' || this.step === 'done' || this.step === 'shop';
  }

  restart(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.step = 'welcome';
    this.render();
    this.onAdvance();
  }

  private finish(): void {
    this.step = 'done';
    localStorage.setItem(STORAGE_KEY, '1');
    this.render();
    this.onAdvance();
  }

  private advance(): void {
    if (this.step === 'welcome') this.step = 'spin';
    else if (this.step === 'score') this.step = 'swap';
    else if (this.step === 'shop') { this.finish(); return; }
    else return;
    this.render();
    this.onAdvance();
  }

  /** Called by the app when gameplay events happen. */
  notify(event: 'spinDone' | 'swapDone' | 'shopOpened'): void {
    if (event === 'spinDone' && this.step === 'spin') this.step = 'score';
    else if (event === 'swapDone' && this.step === 'swap') this.step = 'free';
    else if (event === 'shopOpened' && this.step === 'free') this.step = 'shop';
    else return;
    this.render();
    this.onAdvance();
  }

  private render(): void {
    const copy: Partial<Record<TutorialStep, { text: string; button?: string }>> = {
      welcome: {
        text: 'Bàn nhậu 8 người, một chai bia. Việc của bạn đơn giản thôi: <strong>quay chai, gom điểm</strong>.',
        button: 'Vào bàn',
      },
      spin: {
        text: '<strong>Kéo đồng hồ SPIN</strong> ở góc dưới phải rồi thả ra. Vùng vàng trên bàn là nơi chai có thể dừng.',
      },
      score: {
        text: 'Thấy chưa? Điểm = số <strong class="chip-word">CỘNG</strong> × số <strong class="mult-word">NHÂN</strong>. Chai dừng ở ai, người đó say thêm. Say <strong>85–99%</strong> là vùng vàng nhân đôi — nhưng chạm <strong>100%</strong> là gục, mất sạch điểm lượt đó!',
        button: 'Hiểu rồi',
      },
      swap: {
        text: 'Trước khi quay, bạn được <strong>sắp bàn miễn phí</strong>. Kéo một vị khách sang ghế khác thử xem — vị trí quyết định chuỗi điểm.',
      },
      free: {
        text: 'Giờ tự chơi nhé: gom đủ điểm mục tiêu trong 3 lượt. Rê chuột lên từng khách để xem họ làm được gì.',
      },
      shop: {
        text: 'Qua màn! Tiền thưởng dùng sắm <strong>mề-đay, mồi, khách mới</strong> ở quầy này. Càng về sau đồ càng mạnh — như Joker vậy đó.',
        button: 'Chơi tiếp',
      },
    };
    const current = copy[this.step];
    if (!current) {
      this.card.classList.remove('show');
      return;
    }
    this.textEl.innerHTML = current.text;
    this.buttonEl.style.display = current.button ? '' : 'none';
    if (current.button) this.buttonEl.textContent = current.button;
    this.card.classList.add('show');
    document.body.classList.toggle('tut-early', this.early);
    document.body.classList.toggle('tut-spin', this.step === 'spin');
  }
}
