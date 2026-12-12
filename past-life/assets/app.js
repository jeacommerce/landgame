(function () {
  'use strict';
  var E = window.PLEngine;

  var THEMES = [
    { key: 'royal', name: '왕실·귀족', img: 'royal.jpg' },
    { key: 'warrior', name: '무관·영웅', img: 'warrior.jpg' },
    { key: 'scholar', name: '학자·천문', img: 'scholar.jpg' },
    { key: 'artist', name: '예술·악사', img: 'artist.jpg' },
    { key: 'artisan', name: '도공·장인', img: 'artisan.jpg' },
    { key: 'merchant', name: '거상·항해', img: 'merchant.jpg' },
    { key: 'healer', name: '의술·약초', img: 'healer.jpg' },
    { key: 'mystic', name: '신비·도인', img: 'mystic.jpg' },
    { key: 'alchemy', name: '서양 고전·연금술', img: 'alchemy.jpg' },
    { key: 'nature', name: '자연·수호', img: 'nature.jpg' },
    { key: 'strategist', name: '책략·암행', img: 'strategist.jpg' },
    { key: 'feast', name: '축제·미식', img: 'feast.jpg' }
  ];
  var EL_VAR = ['wood', 'fire', 'earth', 'metal', 'water'];
  var EL_WARN = [
    '목(木)이 강한 사람은 시작을 너무 많이 벌여 놓고 끝을 미룹니다. 하나를 접는 연습이 재능을 지켜 줍니다.',
    '화(火)가 강한 사람은 열기가 식는 순간을 견디지 못해 관계를 태웁니다. 식는 시간도 과정입니다.',
    '토(土)가 강한 사람은 안정을 지키려다 변해야 할 자리를 붙잡습니다. 흙은 원래 움직입니다.',
    '금(金)이 강한 사람은 정확함으로 사람을 자릅니다. 틀린 사람을 고치는 대신 쓸 곳을 찾아 주세요.',
    '수(水)가 강한 사람은 흐르며 결정을 미룹니다. 물도 언젠가는 방향을 정해야 강이 됩니다.'
  ];
  var GEN_NAME = { 0: '목', 1: '화', 2: '토', 3: '금', 4: '수' };

  var state = { calendar: 'solar', gender: 'none', chart: null, pick: null, entry: null, theme: null };

  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html !== undefined) n.innerHTML = html;
    return n;
  };

  /* ── 폼 초기화 ── */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function initSelects() {
    var now = new Date();
    var thisYear = now.getFullYear();
    var ySel = $('fYear'), mSel = $('fMonth'), dSel = $('fDay'), hSel = $('fHour');
    var i;
    for (i = thisYear; i >= 1900; i--) {
      var o = el('option', null, i + '년');
      o.value = String(i);
      ySel.appendChild(o);
    }
    ySel.value = '1990';
    for (i = 1; i <= 12; i++) {
      var mo = el('option', null, i + '월');
      mo.value = String(i);
      mSel.appendChild(mo);
    }
    mSel.value = '1';

    var ho = el('option', null, '모름 · 시진을 모르겠어요');
    ho.value = '-1';
    hSel.appendChild(ho);
    for (i = 0; i < 12; i++) {
      var hh = el('option', null, E.HOUR_LABEL[i] + ' (' + E.HOUR_RANGE[i] + ')');
      hh.value = String(i);
      hSel.appendChild(hh);
    }
    hSel.value = '-1';
    refreshDays(true);
  }

  function isLeapYear(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }

  function lunarLen(y, m) {
    var list = E.monthList ? E.monthList(y) : null;
    if (!list) return 30;
    var leap = $('fLeap') && $('fLeap').checked;
    for (var i = 0; i < list.length; i++) {
      if (list[i].m === m && list[i].leap === !!leap) return list[i].len;
    }
    return 29;
  }

  function refreshDays(keep) {
    var dSel = $('fDay');
    var prev = keep ? Number(dSel.value || 1) : 1;
    var y = Number($('fYear').value), m = Number($('fMonth').value);
    var max;
    if (state.calendar === 'solar') {
      max = [31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
    } else {
      max = lunarLen(y, m);
    }
    dSel.innerHTML = '';
    for (var d = 1; d <= max; d++) {
      var o = el('option', null, d + '일');
      o.value = String(d);
      dSel.appendChild(o);
    }
    dSel.value = String(Math.min(prev, max));
  }

  function setCalendar(cal) {
    state.calendar = cal;
    Array.prototype.forEach.call($('calSeg').children, function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-cal') === cal));
    });
    $('leapLine').classList.toggle('hidden', cal !== 'lunar');
    refreshDays(true);
  }

  /* ── 화면 ── */
  function show(id) {
    ['screen-form', 'screen-loading', 'screen-result'].forEach(function (s) {
      $(s).classList.toggle('hidden', s !== id);
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  /* ── 사주 → 전생 ── */
  function run(opt) {
    var name = ($('fName').value || '').trim();
    if (!name) {
      $('formHint').textContent = '이름을 먼저 적어 주세요. 이름의 소리가 전생의 문을 엽니다.';
      $('fName').focus();
      toast('이름을 적어 주세요');
      return;
    }
    var y = Number($('fYear').value), m = Number($('fMonth').value), d = Number($('fDay').value);
    var hourIdx = Number($('fHour').value);
    var c = E.chart({
      name: name, y: y, m: m, d: d,
      calendar: state.calendar,
      leap: $('fLeap').checked,
      hour: hourIdx < 0 ? null : hourIdx,
      gender: state.gender
    });
    if (!c) {
      toast('그 날짜는 달력에 없습니다. 다시 확인해 주세요.');
      return;
    }
    var p = E.pick(c);
    state.chart = c;
    state.pick = p;
    state.entry = p.life;
    state.theme = THEMES[p.theme];

    /* 로딩 연출 */
    show('screen-loading');
    var lines = ['여덟 글자를 펼치는 중…', '절기와 음력을 맞추는 중…', '오행의 무게를 재는 중…', '전생의 문을 여는 중…'];
    var i = 0;
    $('loadingLine').textContent = lines[0];
    var timer = setInterval(function () {
      i++;
      if (i < lines.length) $('loadingLine').textContent = lines[i];
    }, 380);
    setTimeout(function () {
      clearInterval(timer);
      var done = function () { show('screen-result'); };
      try {
        render().then(done).catch(function () { done(); });
      } catch (err) {
        done();
      }
    }, 1500);
  }

  function birthLabel() {
    var c = state.chart;
    var s = c.solar.y + '.' + pad2(c.solar.m) + '.' + pad2(c.solar.d);
    if (c.calendar === 'lunar') {
      var lp = $('fLeap').checked ? '윤' : '';
      var lu = c.lunar;
      s += lu ? ' (음력 ' + lu.y + '.' + lp + pad2(lu.m) + '.' + pad2(lu.d) + ')' : ' (음력)';
    }
    if (c.hourIdx !== null) s += ' · ' + E.HOUR_LABEL[c.hourIdx];
    else s += ' · 시진 모름';
    return s;
  }

  /* 한글 받침 여부로 조사를 고른다 */
  function hasJong(word) {
    var ch = word.charCodeAt(word.length - 1);
    if (ch < 0xAC00 || ch > 0xD7A3) return false;
    return (ch - 0xAC00) % 28 !== 0;
  }
  function josa(word, kind) {
    var fin = hasJong(word);
    if (kind === '이' || kind === '가') return fin ? '이' : '가';
    if (kind === '은' || kind === '는') return fin ? '은' : '는';
    if (kind === '을' || kind === '를') return fin ? '을' : '를';
    if (kind === '과' || kind === '와') return fin ? '과' : '와';
    if (kind === '으로' || kind === '로') return fin ? '으로' : '로';
    return '';
  }
  function fillReason(text) {
    var c = state.chart;
    var dayStem = E.STEM_KO[c.dayStem] + E.EL_NAME[c.dayEl];
    return text
      .replace(/\{(e1|e2)\}(이|가|은|는|을|를|과|와|으로|로)?/g, function (m, key, j) {
        var idx = key === 'e1' ? c.topEl : c.lackEl;
        return EL_HANJA_NAME(idx) + (j ? josa(E.EL_NAME[idx], j) : '');
      })
      .replace(/\{g\}/g, dayStem + '(' + E.STEM[c.dayStem] + ')')
      .replace(/\{st\}/g, c.strength);
  }
  function EL_HANJA_NAME(i) { return E.EL_NAME[i] + '(' + E.EL_HANJA[i] + ')'; }

  function render() {
    var c = state.chart, e = state.entry, th = state.theme;
    var img = $('cardImg');
    img.src = 'assets/img/' + th.img;
    img.alt = e.t + ' — ' + th.name + ' 계열 전생 일러스트';

    $('cardEra').textContent = e.e;
    $('cardTitle').textContent = e.t;

    var els = $('cardEls');
    els.innerHTML = '';
    els.appendChild(el('span', 'chip', '<span class="dot" style="background:var(--' + EL_VAR[c.topEl] + ')"></span><b>' + EL_HANJA_NAME(c.topEl) + '</b> 주 기운'));
    els.appendChild(el('span', 'chip', '<span class="dot" style="background:var(--' + EL_VAR[c.dayEl] + ')"></span><b>일간 ' + E.STEM_KO[c.dayStem] + E.EL_NAME[c.dayEl] + '</b>'));
    if (c.counts[c.lackEl] === 0) {
      els.appendChild(el('span', 'chip', '<span class="dot" style="background:transparent;border:1px solid var(--' + EL_VAR[c.lackEl] + ')"></span>' + EL_HANJA_NAME(c.lackEl) + ' 비어 있음'));
    }

    var mp = $('cardPillars');
    mp.innerHTML = '';
    c.eight.forEach(function (p, ix) {
      var box = el('div', 'p');
      box.innerHTML = '<span class="el-' + EL_VAR[p.elS] + '">' + p.s + '</span><span class="el-' + EL_VAR[p.elB] + '">' + p.b + '</span><em>' + c.pillars[ix].label + '</em>';
      mp.appendChild(box);
    });

    $('cardName').textContent = c.name + ' · ' + birthLabel();
    $('cardGz').textContent = c.gz;

    /* 사주 표 */
    var grid = $('sajuGrid');
    grid.innerHTML = '';
    c.eight.forEach(function (p, ix) {
      var col = el('div', 'saju-col');
      col.innerHTML = '<div class="lb">' + c.pillars[ix].label + '</div>' +
        '<div class="gz"><span class="el-' + EL_VAR[p.elS] + '">' + p.s + '</span><br><span class="el-' + EL_VAR[p.elB] + '">' + p.b + '</span></div>' +
        '<div class="el">' + p.sk + p.bk + '</div>';
      grid.appendChild(col);
    });

    /* 오행 바 */
    var bars = $('elBars');
    bars.innerHTML = '';
    for (var i = 0; i < 5; i++) {
      var row = el('div', 'bar-row');
      row.innerHTML = '<span class="nm el-' + EL_VAR[i] + '">' + E.EL_NAME[i] + '</span>' +
        '<span class="bar-track"><span class="bar-fill" style="width:0%;background:var(--' + EL_VAR[i] + ')"></span></span>' +
        '<span class="pc">' + c.pct[i] + '%</span>';
      bars.appendChild(row);
      (function (fill, pct) {
        requestAnimationFrame(function () { setTimeout(function () { fill.style.width = Math.max(4, pct) + '%'; }, 60); });
      })(row.querySelector('.bar-fill'), c.pct[i]);
    }

    /* 사주 요약 */
    var ilgan = E.STEM_KO[c.dayStem] + E.EL_NAME[c.dayEl] + '(' + E.STEM[c.dayStem] + ')';
    var topTxt = EL_HANJA_NAME(c.topEl), lackTxt = EL_HANJA_NAME(c.lackEl);
    $('sajuSummary').innerHTML =
      '일간은 <strong>' + ilgan + '</strong>, 여덟 글자 가운데 <strong>' + topTxt + '</strong>' + josa(E.EL_NAME[c.topEl], '이') + ' ' + c.counts[c.topEl] + '개로 가장 많습니다. ' +
      '기운의 균형은 <strong>' + c.strength + '</strong> 쪽이고, <strong>' + lackTxt + '</strong>' + josa(E.EL_NAME[c.lackEl], '이') + ' ' + (c.counts[c.lackEl] === 0 ? '완전히 비어' : '가장 얇아') + ' 있습니다. ' +
      (c.hourIdx === null ? '태어난 시진을 몰라 세 기둥으로 세웠습니다.' : E.HOUR_LABEL[c.hourIdx] + '에 태어난 것으로 세웠습니다.') +
      ' 태어난 때는 <strong>' + c.term + '</strong>' + josa(c.term, '이') + ' 지난 뒤, <strong>' + c.nextTerm + '</strong>' + josa(c.nextTerm, '이') + ' 오기 전입니다.';
    $('sajuReason').innerHTML = fillReason(e.w);

    /* 스토리·재능·업보 */
    $('storyText').textContent = e.s;
    var tl = $('talentList');
    tl.innerHTML = '';
    e.a.forEach(function (t) { tl.appendChild(el('li', null, t)); });
    var kl = $('karmaList');
    kl.innerHTML = '';
    kl.appendChild(el('li', null, e.k));
    kl.appendChild(el('li', null, EL_WARN[c.topEl]));

    /* 인연 */
    var lives = state.pick.lives;
    var idx = state.pick.idx;
    var goodTheme = (state.pick.theme + 6) % 12;
    var badTheme = (state.pick.theme + 4) % 12;
    var goodPool = window.PL_LIVES.filter(function (l) { return l.th === goodTheme; });
    var badPool = window.PL_LIVES.filter(function (l) { return l.th === badTheme; });
    var good = goodPool[(idx + 3) % goodPool.length];
    var bad = badPool[(idx + 5) % badPool.length];

    var mg = $('matchGrid');
    mg.innerHTML = '';
    mg.appendChild(matchCard('찰떡궁합 전생', good, goodTheme, false,
      THEMES[goodTheme].name + '의 기운은 당신의 ' + E.EL_NAME[c.topEl] + '(' + E.EL_HANJA[c.topEl] + ') 기운과 서로를 채웁니다. 이 전생을 기억하는 사람은 오래 곁에 남습니다.'));
    mg.appendChild(matchCard('피해야 할 전생', bad, badTheme, true,
      THEMES[badTheme].name + '의 결은 당신의 ' + E.EL_NAME[c.lackEl] + '(' + E.EL_HANJA[c.lackEl] + ') 기운을 자극해 서로의 빈 곳을 찌릅니다. 돈과 약속은 가볍게 섞지 않는 편이 좋습니다.'));

    $('resultFoot').innerHTML = '같은 사주라면 언제 열어도 같은 전생이 나옵니다.<br />전생 이야기는 사주를 바탕으로 지은 오락용 콘텐츠입니다.';

    return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
  }

  function matchCard(kind, life, themeId, bad, note) {
    var box = el('div', 'match' + (bad ? ' bad' : ''));
    box.innerHTML = '<img src="assets/img/' + THEMES[themeId].img + '" alt="' + life.t + ' 일러스트" loading="lazy" />' +
      '<div class="m-body"><div class="m-kind">' + kind + '</div>' +
      '<div class="m-title">' + life.t + '</div>' +
      '<div class="m-era">' + life.e + ' · ' + THEMES[themeId].name + '</div>' +
      '<p class="m-note">' + note + '</p></div>';
    return box;
  }

  /* ── 카드 이미지 저장 ── */
  function wrapText(ctx, text, maxW) {
    var words = text.split(' ');
    var lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var t = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = words[i]; }
      else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function buildCanvas() {
    var W = 1080, H = 1440;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var c = state.chart, e = state.entry, th = state.theme;
    var src = $('cardImg');

    function draw() {
      /* 배경 이미지 cover */
      var iw = src.naturalWidth || 720, ih = src.naturalHeight || 1080;
      var sc = Math.max(W / iw, H / ih);
      var dw = iw * sc, dh = ih * sc;
      ctx.drawImage(src, (W - dw) / 2, (H - dh) * 0.38, dw, dh);

      /* 어둡게 */
      var g1 = ctx.createLinearGradient(0, 0, 0, H);
      g1.addColorStop(0, 'rgba(6,8,15,0.38)');
      g1.addColorStop(0.30, 'rgba(6,8,15,0.04)');
      g1.addColorStop(0.55, 'rgba(6,8,15,0.30)');
      g1.addColorStop(0.78, 'rgba(6,8,15,0.90)');
      g1.addColorStop(1, 'rgba(6,8,15,1)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, W, H);
      var g2 = ctx.createRadialGradient(W / 2, H * 0.98, 40, W / 2, H * 0.98, W * 0.9);
      g2.addColorStop(0, 'rgba(6,8,15,0.92)');
      g2.addColorStop(1, 'rgba(6,8,15,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, W, H);

      /* 금박 프레임 */
      ctx.strokeStyle = 'rgba(227,189,124,0.62)';
      ctx.lineWidth = 2;
      roundRect(ctx, 30, 30, W - 60, H - 60, 22); ctx.stroke();
      ctx.strokeStyle = 'rgba(227,189,124,0.24)';
      ctx.lineWidth = 1;
      roundRect(ctx, 44, 44, W - 88, H - 88, 16); ctx.stroke();

      /* 인장 */
      ctx.fillStyle = 'rgba(150,32,32,0.62)';
      roundRect(ctx, 74, 74, 96, 96, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(247,230,189,0.85)';
      ctx.lineWidth = 2;
      roundRect(ctx, 74, 74, 96, 96, 10); ctx.stroke();
      ctx.fillStyle = '#f8ecd2';
      ctx.font = '34px "Song Myung", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('前世', 122, 124);

      /* 제목 */
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      var lineH = 72;
      var chipH = 44;
      var chipY = H - 300 - 24 - chipH;          /* 기둥 위에 칩 */
      var titleLast = chipY - 34;
      ctx.font = '600 62px "Song Myung", serif';
      var lines = wrapText(ctx, e.t, W - 170);
      if (lines.length > 2) { ctx.font = '600 54px "Song Myung", serif'; lines = wrapText(ctx, e.t, W - 170); }
      var titleFirst = titleLast - (lines.length - 1) * lineH;
      ctx.fillStyle = 'rgba(247,230,189,0.92)';
      ctx.font = '500 25px "Noto Sans KR", sans-serif';
      ctx.fillText(e.e.split('').join(' '), 78, titleFirst - 62);
      ctx.font = '600 62px "Song Myung", serif';
      ctx.fillStyle = '#fff8ea';
      lines.forEach(function (ln, i) { ctx.fillText(ln, 78, titleFirst + i * lineH); });

      /* 오행 칩 */
      var chips = [
        E.EL_HANJA[c.topEl] + ' 주 기운',
        '일간 ' + E.STEM_KO[c.dayStem] + E.EL_NAME[c.dayEl],
        E.EL_HANJA[c.lackEl] + (c.counts[c.lackEl] === 0 ? ' 없음' : ' 부족')
      ];
      ctx.font = '500 22px "Noto Sans KR", sans-serif';
      var cx = 78;
      chips.forEach(function (txt) {
        var w = ctx.measureText(txt).width + 44;
        ctx.fillStyle = 'rgba(10,13,24,0.55)';
        roundRect(ctx, cx, chipY, w, 44, 22); ctx.fill();
        ctx.strokeStyle = 'rgba(227,189,124,0.45)';
        ctx.lineWidth = 1.2;
        roundRect(ctx, cx, chipY, w, 44, 22); ctx.stroke();
        ctx.fillStyle = '#f2e9d8';
        ctx.fillText(txt, cx + 22, chipY + 30);
        cx += w + 14;
      });

      /* 사주 기둥 */
      var py = H - 300;
      var n = c.eight.length;
      var gap = 12, pw = (W - 156 - gap * (n - 1)) / n;
      c.eight.forEach(function (p, i) {
        var x = 78 + i * (pw + gap);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        roundRect(ctx, x, py, pw, 110, 12); ctx.fill();
        ctx.strokeStyle = 'rgba(227,189,124,0.28)';
        ctx.lineWidth = 1;
        roundRect(ctx, x, py, pw, 110, 12); ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f6eddd';
        ctx.font = '600 40px "Song Myung", serif';
        ctx.fillText(p.s, x + pw / 2, py + 44);
        ctx.fillText(p.b, x + pw / 2, py + 86);
        ctx.fillStyle = 'rgba(200,190,170,0.8)';
        ctx.font = '400 17px "Noto Sans KR", sans-serif';
        ctx.fillText(p.sk + p.bk, x + pw / 2, py + 106);
      });

      /* 이름 · 생년월일 */
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(240,232,216,0.95)';
      ctx.font = '500 26px "Noto Sans KR", sans-serif';
      ctx.fillText(c.name, 78, H - 130);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(190,182,166,0.9)';
      ctx.font = '400 21px "Noto Sans KR", sans-serif';
      ctx.fillText(birthLabel(), W - 78, H - 130);

      /* 하단 문구 */
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(227,189,124,0.55)';
      ctx.font = '400 18px "Noto Sans KR", sans-serif';
      ctx.fillText('사주로 찾은 나의 전생 · 前世', W / 2, H - 74);
    }

    return ensureFonts().then(draw).then(function () { return cv; });
  }

  function ensureFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load('600 62px "Song Myung"'),
      document.fonts.load('500 26px "Noto Sans KR"'),
      document.fonts.load('400 21px "Noto Sans KR"')
    ]).catch(function () {});
  }

  function saveCard() {
    toast('카드를 그리는 중…');
    buildCanvas().then(function (cv) {
      cv.toBlob(function (blob) {
        if (!blob) { toast('저장에 실패했습니다. 다시 시도해 주세요.'); return; }
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = '전생카드_' + (state.chart.name || '나') + '_' + state.chart.solar.y + pad2(state.chart.solar.m) + pad2(state.chart.solar.d) + '.jpg';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
        toast('전생 카드를 저장했습니다');
      }, 'image/jpeg', 0.92);
    });
  }

  /* ── 링크 ── */
  function buildLink() {
    var c = state.chart;
    var q = [
      'n=' + encodeURIComponent(c.name),
      'b=' + c.solar.y + '-' + pad2(c.solar.m) + '-' + pad2(c.solar.d),
      'c=' + (c.calendar === 'lunar' ? 'lunar' : 'solar'),
      'lp=' + ($('fLeap').checked ? 1 : 0),
      'h=' + (c.hourIdx === null ? -1 : c.hourIdx),
      'g=' + state.gender
    ].join('&');
    return location.origin + location.pathname + '?' + q;
  }

  function copyLink() {
    var link = buildLink();
    var done = function () { toast('링크를 복사했습니다'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link).then(done).catch(fallback);
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = link;
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (err) { toast(link); }
      ta.remove();
    }
  }

  /* ── URL 파라미터로 복원 ── */
  function fromQuery() {
    var q = new URLSearchParams(location.search);
    var n = q.get('n'), b = q.get('b');
    if (!n || !b) return false;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(b);
    if (!m) return false;
    $('fName').value = n;
    $('fYear').value = String(Number(m[1]));
    $('fMonth').value = String(Number(m[2]));
    setCalendar(q.get('c') === 'lunar' ? 'lunar' : 'solar');
    $('fLeap').checked = q.get('lp') === '1';
    refreshDays(false);
    $('fDay').value = String(Number(m[3]));
    var h = q.get('h');
    $('fHour').value = (h === null || h === '' ? '-1' : h);
    var g = q.get('g');
    state.gender = (g === 'f' || g === 'm') ? g : 'none';
    Array.prototype.forEach.call($('genderSeg').children, function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-g') === state.gender));
    });
    return true;
  }

  /* ── 이벤트 ── */
  function bind() {
    $('calSeg').addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (b) setCalendar(b.getAttribute('data-cal'));
    });
    $('genderSeg').addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (!b) return;
      state.gender = b.getAttribute('data-g');
      Array.prototype.forEach.call($('genderSeg').children, function (x) {
        x.setAttribute('aria-pressed', String(x === b));
      });
    });
    $('fYear').addEventListener('change', function () { refreshDays(true); });
    $('fMonth').addEventListener('change', function () { refreshDays(true); });
    $('fLeap').addEventListener('change', function () { refreshDays(true); });
    $('sajuForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      run();
    });
    $('saveBtn').addEventListener('click', saveCard);
    $('linkBtn').addEventListener('click', copyLink);
    $('againBtn').addEventListener('click', function () {
      var card = $('lifeCard');
      card.style.animation = 'none';
      void card.offsetWidth;
      card.style.animation = '';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      toast('전생 카드를 다시 엽니다');
    });
    $('backBtn').addEventListener('click', function () {
      show('screen-form');
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initSelects();
    bind();
    if (fromQuery()) run(true);
  });
})();
