/* 本地存储层：多档案按 profileId 完全隔离。
 * 数据结构：
 * {
 *   activeProfileId: string,
 *   profiles: [{
 *     id, name, createdAt,
 *     settings: { gender, age, heightCm, weightKg, goal, activity },
 *     body: [ {date, weight, bodyFat, waist, hip} ],
 *     plan: [ {day, focus, exercises} ],
 *     food:    { 'YYYY-MM-DD': [ entry ] },
 *     exercise:{ 'YYYY-MM-DD': [ entry ] },
 *     water:   { 'YYYY-MM-DD': ml },
 *     photos:  [ { id, date, dataUrl } ]
 *   }]
 * }
 * 后续接云端时，只需替换本模块的读写实现（storage adapter），上层不变。
 */

const Store = {
  KEY: 'fitnessApp.v1',
  data: null,

  load() {
    let raw = null;
    try { raw = localStorage.getItem(this.KEY); } catch (e) { raw = null; }
    if (raw) {
      this.data = JSON.parse(raw);
    } else {
      this.data = { activeProfileId: null, profiles: [] };
    }
    if (!Array.isArray(this.data.profiles)) this.data.profiles = [];
    // 首次使用：自动建一份默认档案，可改名/增删
    if (this.data.profiles.length === 0) {
      const p = this._blankProfile('我的档案');
      this.data.profiles.push(p);
      this.data.activeProfileId = p.id;
      this.save();
    }
    if (!this.data.activeProfileId || !this.getProfile(this.data.activeProfileId)) {
      this.data.activeProfileId = this.data.profiles[0].id;
    }
    return this.data;
  },

  save() {
    try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch (e) { /* 存储不可用时静默 */ }
  },

  _blankProfile(name) {
    return {
      id: Calc.uid(),
      name: name || '未命名档案',
      createdAt: new Date().toISOString(),
      settings: { gender: 'female', age: '', heightCm: '', weightKg: '', goal: 'maintain', activity: 'light' },
      body: [],
      plan: [],
      food: {},
      exercise: {},
      water: {},
      photos: [],
    };
  },

  listProfiles() { return this.data.profiles; },
  getProfile(id) { return this.data.profiles.find(p => p.id === id) || null; },
  getActive() { return this.getProfile(this.data.activeProfileId); },

  createProfile(name) {
    const p = this._blankProfile((name || '').trim() || `档案 ${this.data.profiles.length + 1}`);
    this.data.profiles.push(p);
    this.data.activeProfileId = p.id;
    this.save();
    return p;
  },

  renameProfile(id, name) {
    const p = this.getProfile(id);
    const n = (name || '').trim();
    if (p && n) { p.name = n; this.save(); }
    return p;
  },

  deleteProfile(id) {
    if (this.data.profiles.length <= 1) return false; // 至少保留一份
    this.data.profiles = this.data.profiles.filter(p => p.id !== id);
    if (this.data.activeProfileId === id) this.data.activeProfileId = this.data.profiles[0].id;
    this.save();
    return true;
  },

  switchProfile(id) {
    if (this.getProfile(id)) { this.data.activeProfileId = id; this.save(); }
  },

  updateSettings(profileId, patch) {
    const p = this.getProfile(profileId);
    if (p) { Object.assign(p.settings, patch); this.save(); }
  },

  /* ---- 身体数据 ---- */
  getBodyEntries(profileId) {
    const p = this.getProfile(profileId);
    return p ? (p.body || []) : [];
  },
  addBodyEntry(profileId, entry) {
    const p = this.getProfile(profileId);
    if (!p) return;
    p.body = p.body || [];
    const idx = p.body.findIndex(b => b.date === entry.date);
    if (idx >= 0) p.body[idx] = Object.assign(p.body[idx], entry);
    else p.body.push(entry);
    p.body.sort((a, b) => a.date < b.date ? -1 : 1);
    this.save();
  },

  /* ---- 训练计划 ---- */
  getPlan(profileId) {
    const p = this.getProfile(profileId);
    return p ? (p.plan || []) : [];
  },
  setPlan(profileId, plan) {
    const p = this.getProfile(profileId);
    if (p) { p.plan = plan; this.save(); }
  },

  /* ---- 饮食记录 ---- */
  getFood(profileId, date) {
    const p = this.getProfile(profileId);
    return p && p.food && p.food[date] ? p.food[date] : [];
  },
  addFood(profileId, date, entry) {
    const p = this.getProfile(profileId);
    if (!p) return;
    p.food = p.food || {};
    p.food[date] = p.food[date] || [];
    p.food[date].push(entry);
    this.save();
  },
  removeFood(profileId, date, entryId) {
    const p = this.getProfile(profileId);
    if (!p || !p.food || !p.food[date]) return;
    p.food[date] = p.food[date].filter(e => e.id !== entryId);
    this.save();
  },

  /* ---- 训练记录 ---- */
  getExercise(profileId, date) {
    const p = this.getProfile(profileId);
    return p && p.exercise && p.exercise[date] ? p.exercise[date] : [];
  },
  addExercise(profileId, date, entry) {
    const p = this.getProfile(profileId);
    if (!p) return;
    p.exercise = p.exercise || {};
    p.exercise[date] = p.exercise[date] || [];
    p.exercise[date].push(entry);
    this.save();
  },
  removeExercise(profileId, date, entryId) {
    const p = this.getProfile(profileId);
    if (!p || !p.exercise || !p.exercise[date]) return;
    p.exercise[date] = p.exercise[date].filter(e => e.id !== entryId);
    this.save();
  },

  /* ---- 饮水记录（ml，按日期累计） ---- */
  getWater(profileId, date) {
    const p = this.getProfile(profileId);
    return p && p.water && p.water[date] ? Number(p.water[date]) : 0;
  },
  addWater(profileId, date, ml) {
    const p = this.getProfile(profileId);
    if (!p) return;
    p.water = p.water || {};
    p.water[date] = Math.max(0, Number((p.water[date] || 0) + ml));
    this.save();
  },
  removeWater(profileId, date) {
    const p = this.getProfile(profileId);
    if (!p || !p.water) return;
    delete p.water[date];
    this.save();
  },

  /* ---- 进度照片（本地 dataURL 归档） ---- */
  getPhotos(profileId) {
    const p = this.getProfile(profileId);
    return p ? (p.photos || []) : [];
  },
  addPhoto(profileId, date, dataUrl) {
    const p = this.getProfile(profileId);
    if (!p) return;
    p.photos = p.photos || [];
    p.photos.push({ id: Calc.uid(), date, dataUrl });
    this.save();
  },
  removePhoto(profileId, photoId) {
    const p = this.getProfile(profileId);
    if (!p) return;
    p.photos = (p.photos || []).filter(ph => ph.id !== photoId);
    this.save();
  },

  /** 列出某档案所有有记录的日期（用于历史） */
  listRecordDates(profileId) {
    const p = this.getProfile(profileId);
    if (!p) return [];
    const set = new Set();
    ['food', 'exercise'].forEach(k => {
      const bucket = p[k] || {};
      Object.keys(bucket).forEach(d => { if (bucket[d].length) set.add(d); });
    });
    return Array.from(set).sort().reverse();
  },

  /** 汇总某日饮食/运动 */
  daySummary(profileId, date) {
    const food = this.getFood(profileId, date);
    const exercise = this.getExercise(profileId, date);
    const sum = (arr, key) => arr.reduce((s, e) => s + (Number(e[key]) || 0), 0);
    return {
      foodKcal: Math.round(sum(food, 'kcal') * 10) / 10,
      protein: Math.round(sum(food, 'protein') * 10) / 10,
      fat: Math.round(sum(food, 'fat') * 10) / 10,
      carb: Math.round(sum(food, 'carb') * 10) / 10,
      exerciseKcal: Math.round(sum(exercise, 'kcal') * 10) / 10,
      waterMl: this.getWater(profileId, date),
      foodCount: food.length,
      exerciseCount: exercise.length,
    };
  },
};
