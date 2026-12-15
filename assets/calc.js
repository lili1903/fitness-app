/* 计算口径：运动消耗按 MET 法；食物按 Atwater 系数；BMR 用 Mifflin-St Jeor。 */

const Calc = {
  /** 运动消耗(kcal) = MET × 体重(kg) × 时长(h)；结果保留 1 位小数 */
  exerciseKcal(met, weightKg, minutes) {
    if (!met || !weightKg || weightKg <= 0 || !minutes || minutes <= 0) return 0;
    return Math.round(met * weightKg * (minutes / 60) * 10) / 10;
  },

  /** 由三大宏量推算食物热量(kcal)：蛋白4 脂肪9 碳水4 */
  foodKcal(protein, fat, carb) {
    return Math.round(((protein || 0) * 4 + (fat || 0) * 9 + (carb || 0) * 4) * 10) / 10;
  },

  /** 按每 100g 数值与克重折算 */
  scale100(base, grams) {
    if (!base || !grams) return 0;
    return Math.round((base * grams / 100) * 10) / 10;
  },

  /** Mifflin-St Jeor 基础代谢(kcal/天) */
  bmr(profile) {
    const s = profile.settings || {};
    const w = Number(s.weightKg) || 0, h = Number(s.heightCm) || 0, a = Number(s.age) || 0;
    if (!w || !h || !a) return null;
    const base = 10 * w + 6.25 * h - 5 * a;
    return Math.round(s.gender === 'male' ? base + 5 : base - 161);
  },

  /** 活动系数 */
  activityFactor: {
    sedentary: 1.2,    // 久坐，几乎不运动
    light: 1.375,     // 轻度活动（每周 1–3 次）
    moderate: 1.55,   // 中度活动（每周 3–5 次）
    active: 1.725,     // 高强度（每周 6–7 次）
  },

  /** 每日总消耗估算(kcal) */
  tdee(profile) {
    const b = this.bmr(profile);
    if (b == null) return null;
    const f = this.activityFactor[profile.settings.activity] || 1.375;
    return Math.round(b * f);
  },

  /** 目标热量：减重 -20% / 维持 0 / 增肌 +10% */
  targetKcal(profile) {
    const t = this.tdee(profile);
    if (t == null) return null;
    const g = profile.settings.goal;
    if (g === 'lose') return Math.round(t * 0.8);
    if (g === 'gain') return Math.round(t * 1.1);
    return t;
  },

  todayStr() { return this.dateStr(new Date()); },

  dateStr(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  },

  uid() {
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  },
};
