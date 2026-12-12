/* 전생 찾기 — 사주 계산 엔진
 * 만세력 없이도 동작하도록 대한민국 표준시(KST) 기준 절기 표와
 * 한국천문연구원 음력 데이터(1900~2050)를 내장했다.
 */
(function (w) {
  var STEM = '甲乙丙丁戊己庚辛壬癸';
  var STEM_KO = '갑을병정무기경신임계';
  var BRANCH = '子丑寅卯辰巳午未申酉戌亥';
  var BRANCH_KO = '자축인묘진사오미신유술해';
  var STEM_EL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4]; /* 목 화 토 금 수 */
  var BRANCH_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var EL_NAME = ['목', '화', '토', '금', '수'];
  var EL_HANJA = ['木', '火', '土', '金', '水'];
  var EL_EN = ['wood', 'fire', 'earth', 'metal', 'water'];
  /* 상생: 0목→1화→2토→3금→4수→0목  (gen[x] = x를 낳는 오행) */
  var GEN = [4, 0, 1, 2, 3];
  /* 상극: 0목→2토→4수→1화→3금→0목  (ctrl[x] = x를 극하는 오행) */
  var CTRL = [3, 4, 0, 1, 2];
  /* 24절기 이름 (0=소한 … 23=동지) */
  var TERM_NAME = ['소한', '대한', '입춘', '우수', '경칩', '춘분', '청명', '곡우', '입하', '소만', '망종', '하지', '소서', '대서', '입추', '처서', '백로', '추분', '한로', '상강', '입동', '소설', '대설', '동지'];
  var HOUR_LABEL = ['자시', '축시', '인시', '묘시', '진시', '사시', '오시', '미시', '신시', '유시', '술시', '해시'];
  var HOUR_RANGE = ['23:00~00:59', '01:00~02:59', '03:00~04:59', '05:00~06:59', '07:00~08:59', '09:00~10:59', '11:00~12:59', '13:00~14:59', '15:00~16:59', '17:00~18:59', '19:00~20:59', '21:00~22:59'];

  /* ── 음력 데이터: 연도별 7글자(mask3+윤달1+윤달크기1+설날오프셋2) ── */
  var CAL = w.PL_CAL || {};
  var LUNAR = CAL.lunar || '';
  var TERMS = CAL.terms || '';
  var Y0 = CAL.y0 || 1900;
  var Y1 = CAL.y1 || 2050;
  var TY0 = 1900;

  function b36(s) { return parseInt(s, 36); }

  function lunarRec(y) {
    if (y < Y0 || y > Y1) return null;
    var s = LUNAR.substr((y - Y0) * 7, 7);
    if (s.length < 7) return null;
    return { mask: b36(s.substr(0, 3)), leap: b36(s[3]), leapBig: b36(s[4]), off: b36(s.substr(5, 2)) };
  }
  function monthList(rec) {
    var out = [], m;
    for (m = 1; m <= 12; m++) {
      out.push({ m: m, leap: false, len: (rec.mask >> (m - 1)) & 1 ? 30 : 29 });
      if (rec.leap === m) out.push({ m: m, leap: true, len: rec.leapBig ? 30 : 29 });
    }
    return out;
  }
  /* 음력 → 양력 (KST 날짜만) */
  function lunarToSolar(y, m, d, isLeap) {
    var rec = lunarRec(y);
    if (!rec) return null;
    var list = monthList(rec), i, acc = 0, found = false;
    for (i = 0; i < list.length; i++) {
      if (list[i].m === m && list[i].leap === !!isLeap) { found = true; break; }
      acc += list[i].len;
    }
    if (!found) return null;
    if (d < 1 || d > list[i].len) return null;
    var t = Date.UTC(y, 0, 1) / 86400000 + rec.off + acc + (d - 1);
    var dt = new Date(t * 86400000);
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
  }
  /* 양력 → 음력 */
  function solarToLunar(y, m, d) {
    var t = Date.UTC(y, m - 1, d) / 86400000;
    var ly = y, rec = lunarRec(ly);
    if (!rec) return null;
    if (t < Date.UTC(ly, 0, 1) / 86400000 + rec.off) { ly = y - 1; rec = lunarRec(ly); if (!rec) return null; }
    var start = Date.UTC(ly, 0, 1) / 86400000 + rec.off;
    var list = monthList(rec), i, acc = 0;
    for (i = 0; i < list.length; i++) {
      if (t < start + acc + list[i].len) {
        return { y: ly, m: list[i].m, d: t - start - acc + 1, leap: list[i].leap };
      }
      acc += list[i].len;
    }
    return null;
  }

  /* ── 절기: 연도별 24개, 각 4글자 base36 (1월 1일 00:00 KST부터 분) ── */
  var termCache = {};
  function termMins(y, i) {
    var s = TERMS.substr(((y - TY0) * 24 + i) * 4, 4);
    if (s.length < 4) return null;
    return b36(s);
  }
  function termEpoch(y, i) {
    var k = y + ':' + i;
    if (termCache[k] !== undefined) return termCache[k];
    var mins = termMins(y, i);
    var v = mins === null ? null : Date.UTC(y, 0, 1, 0, 0, 0) - 9 * 3600000 + mins * 60000;
    termCache[k] = v;
    return v;
  }
  function lichunEpoch(y) { return termEpoch(y, 2); }

  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }

  function latestJie(ep, y) {
    for (var yy = y; yy >= y - 1; yy--) {
      for (var i = 22; i >= 0; i -= 2) {
        var e = termEpoch(yy, i);
        if (e !== null && e <= ep) return { y: yy, i: i };
      }
    }
    return { y: y, i: 2 };
  }

  function fmtGb(si, bi, opt) {
    var s = STEM[si], b = BRANCH[bi];
    if (opt && opt.ko) return STEM_KO[si] + BRANCH_KO[bi];
    return s + b;
  }

  /* ── 사주 계산 ── */
  function chart(o) {
    var name = (o.name || '').trim();
    var y = o.y, m = o.m, d = o.d;
    var solar = { y: y, m: m, d: d };
    if (o.calendar === 'lunar') {
      var s = lunarToSolar(y, m, d, o.leap);
      if (!s) return null;
      solar = s;
    }
    var hourIdx = (o.hour === undefined || o.hour === null || o.hour < 0) ? null : o.hour;
    var repHour = hourIdx === null ? 12 : (hourIdx === 0 ? 0 : hourIdx * 2 - 1); /* 시진 중 대표 시각 */
    var hourMid = repHour + 0.5;
    var ep = Date.UTC(solar.y, solar.m - 1, solar.d) - 9 * 3600000 + hourMid * 3600000;

    /* 연주: 입춘 기준 */
    var lc = lichunEpoch(solar.y);
    var ly = (lc !== null && ep < lc) ? solar.y - 1 : solar.y;
    var yIdx = (ly - 4) % 60; if (yIdx < 0) yIdx += 60;

    /* 월주: 절기 기준 */
    var jie = latestJie(ep, solar.y);
    var mb = ((jie.i / 2) + 1) % 12;
    var yStem = yIdx % 10;
    var mStem = (yStem * 2 + 2 + ((mb - 2 + 12) % 12)) % 10;

    /* 일주 */
    var dIdx = (jdn(solar.y, solar.m, solar.d) + 49) % 60;

    /* 시주 */
    var pillars = [
      { label: '연주', s: yIdx % 10, b: yIdx % 12 },
      { label: '월주', s: mStem, b: mb },
      { label: '일주', s: dIdx % 10, b: dIdx % 12 }
    ];
    if (hourIdx !== null) {
      pillars.push({ label: '시주', s: (dIdx % 10 * 2 + hourIdx) % 10, b: hourIdx });
    }

    /* 오행 분포 */
    var cnt = [0, 0, 0, 0, 0], i;
    for (i = 0; i < pillars.length; i++) {
      cnt[STEM_EL[pillars[i].s]]++;
      cnt[BRANCH_EL[pillars[i].b]]++;
    }
    var total = pillars.length * 2;
    var pct = cnt.map(function (c) { return Math.round(c / total * 100); });
    var order = cnt.map(function (c, ix) { return { el: ix, c: c }; })
      .sort(function (a, b) { return b.c - a.c || a.el - b.el; });
    var top = order[0].el, lack = order[4].el;

    var dayEl = STEM_EL[dIdx % 10];
    var support = cnt[dayEl] + cnt[GEN[dayEl]];
    var ratio = support / total;
    var strength = ratio >= 0.5 ? '강함' : (ratio >= 0.36 ? '중화' : '부드러움');

    var prevTerm = TERM_NAME[jie.i] ;
    var nextTermIdx = (jie.i + 1) % 24, nextTermYear = jie.y + (jie.i === 23 ? 1 : 0);

    var res = {
      name: name,
      solar: solar,
      lunar: solarToLunar(solar.y, solar.m, solar.d),
      calendar: o.calendar || 'solar',
      hourIdx: hourIdx,
      gender: o.gender || '',
      pillars: pillars,
      eight: pillars.map(function (p) { return { s: STEM[p.s], b: BRANCH[p.b], sk: STEM_KO[p.s], bk: BRANCH_KO[p.b], elS: STEM_EL[p.s], elB: BRANCH_EL[p.b] }; }),
      counts: cnt,
      pct: pct,
      total: total,
      topEl: top,
      lackEl: lack,
      dayEl: dayEl,
      dayStem: dIdx % 10,
      strength: strength,
      supportRatio: ratio,
      term: prevTerm,
      nextTerm: TERM_NAME[nextTermIdx],
      yearGanji: ly,
      gz: pillars.map(function (p) { return fmtGb(p.s, p.b); }).join(' ')
    };
    return res;
  }

  /* ── 전생 매핑 ── */
  function hashStr(s) {
    var h = 2166136261, i;
    for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    /* murmur3 fmix32: FNV의 약한 하위 비트를 고르게 섞는다 */
    h ^= h >>> 16; h = Math.imul(h, 2246822507) >>> 0;
    h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0;
    h ^= h >>> 16;
    return h >>> 0;
  }
  var PREF = [
    [3, 9, 6, 4],   /* 목 */
    [0, 3, 11, 2],  /* 화 */
    [4, 11, 6, 10], /* 토 */
    [1, 10, 8, 5],  /* 금 */
    [7, 2, 5, 9]    /* 수 */
  ];
  function pick(c) {
    var key = (c.name + '|' + c.solar.y + '-' + c.solar.m + '-' + c.solar.d + '|' + (c.hourIdx === null ? 'x' : c.hourIdx));
    var h = hashStr(key);
    var list = PREF[c.topEl];
    var theme = list[h % list.length];
    var h2 = hashStr(key + '#life');
    var lives = (w.PL_LIVES || []).filter(function (l) { return l.th === theme; });
    lives.sort(function (a, b) { return a.i - b.i; });
    var idx = h2 % lives.length;
    return { theme: theme, life: lives[idx], lives: lives, idx: idx };
  }

  w.PLEngine = {
    STEM: STEM, STEM_KO: STEM_KO, BRANCH: BRANCH, BRANCH_KO: BRANCH_KO,
    STEM_EL: STEM_EL, BRANCH_EL: BRANCH_EL, EL_NAME: EL_NAME, EL_HANJA: EL_HANJA, EL_EN: EL_EN,
    GEN: GEN, CTRL: CTRL, TERM_NAME: TERM_NAME, HOUR_LABEL: HOUR_LABEL, HOUR_RANGE: HOUR_RANGE,
    chart: chart, pick: pick, hashStr: hashStr,
    monthList: function (y) { var r = lunarRec(y); return r ? monthList(r) : null; },
    lunarToSolar: lunarToSolar, solarToLunar: solarToLunar,
    termEpoch: termEpoch, jdn: jdn, lichunEpoch: lichunEpoch
  };
})(window);
