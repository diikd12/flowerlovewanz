(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.EnvelopeIntro = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const PHASE = {
    SEAL_IN: 'seal_in',
    WAIT_CLICK: 'wait_click',
    OPENING: 'opening',
    DISSOLVE: 'dissolve',
    DONE: 'done'
  };

  const SEAL_IN_DURATION = 1.9;
  const OPENING_DURATION = 1.25;
  const DISSOLVE_DURATION = 1.85;
  const EMERGE_START_RATIO = 0.4; // Buket mulai naik saat tutup amplop terbuka 40%

  const TWINKLE_RAMP = [' ', '·', '.', ':', '*', '+'];
  const BURST_CHARS = ['♥', '✦', '*', '+', 'o', '°'];

  function clamp01(t) {
    return t <= 0 ? 0 : (t >= 1 ? 1 : t);
  }

  function easeInOutSine(t) {
    t = clamp01(t);
    return -(Math.cos(Math.PI * t) - 1) / 2;
  }

  function easeInOutCubic(t) {
    t = clamp01(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutCubic(t) {
    t = clamp01(t);
    const u = 1 - t;
    return 1 - u * u * u;
  }

  function easeOutQuart(t) {
    t = clamp01(t);
    const u = 1 - t;
    return 1 - u * u * u * u;
  }

  function createStars(cols, rows, count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * cols,
        y: Math.random() * rows,
        vy: 0.45 + Math.random() * 1.15,
        vx: (Math.random() - 0.5) * 0.35,
        phase: Math.random() * Math.PI * 2,
        speed: 1.6 + Math.random() * 1.8,
        maxTier: i % 4 === 0 ? 5 : (i % 2 === 0 ? 4 : 3),
        bright: i % 4 === 0
      });
    }
    return stars;
  }

  function createIntroState(cols, rows) {
    return {
      cols,
      rows,
      phase: PHASE.SEAL_IN,
      phaseTime: 0,
      totalTime: 0,
      revealProgress: 0,
      flapProgress: 0,
      dissolveProgress: 0,
      hintProgress: 0,
      stars: createStars(cols, rows, 76),
      burstParticles: []
    };
  }

  function spawnBurstParticles(state) {
    const cx = state.cols * 0.5;
    const cy = state.rows * 0.5 + 1;
    const particles = [];
    const count = 88;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const speed = 7 + Math.random() * 24;
      particles.push({
        x: cx + (Math.random() - 0.5) * 7,
        y: cy + (Math.random() - 0.5) * 3.5,
        vx: Math.cos(angle) * speed * 1.75,
        vy: Math.sin(angle) * speed * 0.85 - 2.8,
        life: 0,
        maxLife: 1.2 + Math.random() * 1.2,
        ch: BURST_CHARS[i % BURST_CHARS.length]
      });
    }
    state.burstParticles = particles;
  }

  function triggerOpen(state) {
    if (state.phase !== PHASE.SEAL_IN && state.phase !== PHASE.WAIT_CLICK) {
      return false;
    }
    state.revealProgress = 1;
    state.phase = PHASE.OPENING;
    state.phaseTime = 0;
    state.flapProgress = 0;
    spawnBurstParticles(state);
    return true;
  }

  function stepIntro(state, dt) {
    const stepDt = Math.min(0.05, Math.max(0, dt || 0));
    state.totalTime += stepDt;
    state.phaseTime += stepDt;

    for (let i = 0; i < state.stars.length; i++) {
      const s = state.stars[i];
      const sway = Math.sin(state.totalTime * 0.8 + s.phase) * 0.15;
      s.x = (s.x + (s.vx + sway) * stepDt + state.cols) % state.cols;
      s.y = (s.y + s.vy * stepDt + state.rows) % state.rows;
    }

    for (let i = state.burstParticles.length - 1; i >= 0; i--) {
      const p = state.burstParticles[i];
      p.life += stepDt;
      p.x += p.vx * stepDt;
      p.y += p.vy * stepDt;
      p.vy += 3.2 * stepDt;
      p.vx *= Math.pow(0.44, stepDt);
      p.vy *= Math.pow(0.76, stepDt);
      if (p.life >= p.maxLife) {
        state.burstParticles.splice(i, 1);
      }
    }

    if (state.phase === PHASE.SEAL_IN) {
      state.revealProgress = clamp01(state.phaseTime / SEAL_IN_DURATION);
      if (state.phaseTime >= SEAL_IN_DURATION) {
        state.phase = PHASE.WAIT_CLICK;
        state.phaseTime = 0;
        state.revealProgress = 1;
      }
    } else if (state.phase === PHASE.WAIT_CLICK) {
      state.hintProgress = clamp01(state.hintProgress + stepDt * 2.2);
    } else if (state.phase === PHASE.OPENING) {
      state.hintProgress = clamp01(state.hintProgress - stepDt * 4.5);
      state.flapProgress = clamp01(state.phaseTime / OPENING_DURATION);
      if (state.phaseTime >= OPENING_DURATION) {
        state.phase = PHASE.DISSOLVE;
        state.phaseTime = 0;
        state.flapProgress = 1;
      }
    } else if (state.phase === PHASE.DISSOLVE) {
      state.hintProgress = 0;
      state.dissolveProgress = clamp01(state.phaseTime / DISSOLVE_DURATION);
      if (state.phaseTime >= DISSOLVE_DURATION) {
        state.phase = PHASE.DONE;
        state.phaseTime = 0;
        state.dissolveProgress = 1;
      }
    }

    return state;
  }

  // Kurva kontinu C1 dari OPENING (40%) hingga akhir DISSOLVE untuk kemunculan buket
  function getEmergenceProgress(state) {
    if (state.phase === PHASE.DONE) return 1;
    const leadIn = OPENING_DURATION * (1 - EMERGE_START_RATIO);
    const totalSpan = leadIn + DISSOLVE_DURATION;

    if (state.phase === PHASE.OPENING) {
      const activeTime = state.phaseTime - OPENING_DURATION * EMERGE_START_RATIO;
      if (activeTime <= 0) return 0;
      return easeInOutCubic(clamp01(activeTime / totalSpan));
    }

    if (state.phase === PHASE.DISSOLVE) {
      const activeTime = leadIn + state.phaseTime;
      return easeInOutCubic(clamp01(activeTime / totalSpan));
    }

    return 0;
  }

  function getBouquetBlend(state) {
    return getEmergenceProgress(state);
  }

  function getEnvelopeBounds(state) {
    const width = Math.min(76, Math.max(40, Math.floor(state.cols * 0.34)));
    const height = Math.min(32, Math.max(18, Math.floor(state.rows * 0.34)));
    const cx = Math.floor(state.cols / 2);
    const cy = Math.floor(state.rows / 2) + 2;
    const left = cx - Math.floor(width / 2);
    const right = left + width;
    const top = cy - Math.floor(height / 2);
    const bottom = top + height;
    return { cx, cy, width, height, left, right, top, bottom };
  }

  function isHeartHit(state, col, row) {
    const { cx, cy } = getEnvelopeBounds(state);
    const dx = (col - cx) / 14;
    const dy = (row - cy) / 7;
    return dx * dx + dy * dy <= 1.0;
  }

  function hashCell(c, r) {
    let h = (c * 374761393 + r * 668265263) | 0;
    h = ((h ^ (h >> 13)) * 1274126177) | 0;
    return ((h ^ (h >> 16)) >>> 0) / 4294967295;
  }

  function plot(state, charBuf, matBuf, col, row, ch, mat, onlyEmpty) {
    if (!ch || ch === ' ') return;
    const c = Math.round(col);
    const r = Math.round(row);
    if (c < 0 || c >= state.cols || r < 0 || r >= state.rows) return;
    const idx = r * state.cols + c;
    if (onlyEmpty && charBuf[idx] !== 32) return;
    charBuf[idx] = ch.charCodeAt(0);
    matBuf[idx] = mat;
  }

  // Filter kemunculan & dissolve terarah (dari atas ke bawah + tepi ke dalam)
  function applyVisibilityFilter(c, r, ch, radialNorm, topToBottomNorm, revealEase, dissolve) {
    if (revealEase < 1) {
      const margin = revealEase * 1.28 - radialNorm;
      if (margin <= 0) return null;
      if (margin < 0.05) return { ch: '·', thinning: true };
      if (margin < 0.11) return { ch: '.', thinning: true };
      if (margin < 0.18) return { ch: ':', thinning: true };
    }

    if (dissolve > 0) {
      // Bagian atas amplop menghilang lebih dulu agar bunga naik tanpa terhalang
      const directionalBias = topToBottomNorm * 0.45 + (1 - radialNorm) * 0.25;
      const threshold = hashCell(c, r) * 0.30 + directionalBias;
      const over = dissolve * 1.25 - threshold;
      if (over > 0.26) return null;
      if (over > 0.17) return { ch: '·', thinning: true };
      if (over > 0.09) return { ch: '.', thinning: true };
      if (over > 0.01) return { ch: ':', thinning: true };
    }

    return { ch, thinning: false };
  }

  function drawText(state, charBuf, matBuf, startCol, row, text, mat) {
    for (let i = 0; i < text.length; i++) {
      plot(state, charBuf, matBuf, startCol + i, row, text[i], mat, false);
    }
  }

  function renderIntro(state, charBuf, matBuf, MAT) {
    const { rows } = state;
    const isDissolve = state.phase === PHASE.DISSOLVE;
    const emerge = getEmergenceProgress(state);

    // 1. Starfield dengan shimmer bertingkat (tidak menimpa sel bunga yang sudah muncul)
    for (let i = 0; i < state.stars.length; i++) {
      const s = state.stars[i];
      const twinkle = 0.5 + 0.5 * Math.sin(state.totalTime * s.speed + s.phase);
      const tier = Math.round(twinkle * s.maxTier);
      const ch = TWINKLE_RAMP[tier];
      if (ch === ' ') continue;
      const mat = (s.bright && tier >= 4)
        ? (MAT.TULIP_PINK_SHADE || MAT.WRAP_CREAM_SHADE)
        : (MAT.WRAP_CREAM_SHADE || MAT.WRAP_MAUVE_SHADE);
      plot(state, charBuf, matBuf, s.x, s.y, ch, mat, emerge > 0);
    }

    if (state.phase === PHASE.DONE) return;

    const bounds = getEnvelopeBounds(state);
    const { cx, width, height, left, right } = bounds;
    const revealEase = easeOutQuart(state.revealProgress);
    const dissolve = isDissolve ? easeInOutSine(state.dissolveProgress) : 0;

    // Amplop turun perlahan saat menghilang sehingga buket terasa keluar dari dalamnya
    const settleOffset = (1 - easeOutCubic(state.revealProgress)) * 2.0 + dissolve * 8.5;
    const cy = Math.round(bounds.cy + settleOffset);
    const top = Math.round(bounds.top + settleOffset);
    const bottom = Math.round(bounds.bottom + settleOffset);

    const halfEnvW = Math.max(1, width * 0.5);
    const halfEnvH = Math.max(1, height * 0.5);
    const envSpanH = Math.max(1, bottom - top);

    function normDist(c, r) {
      const dx = (c - cx) / halfEnvW;
      const dy = (r - cy) / halfEnvH;
      return Math.min(1.2, Math.sqrt(dx * dx + dy * dy));
    }

    function verticalNorm(r) {
      return clamp01((r - (top - halfEnvH * 0.45)) / (envSpanH + halfEnvH * 0.45));
    }

    // Jika sel sedang menipis saat dissolve, biarkan bunga di depannya tetap terlihat bersih
    function plotEnvelopeCell(c, r, res, mat) {
      if (!res) return;
      const yieldToFlower = isDissolve && (res.thinning || dissolve > 0.32);
      const finalMat = res.thinning ? (MAT.WRAP_MAUVE_SHADE || MAT.WRAP_CREAM_SHADE) : mat;
      plot(state, charBuf, matBuf, c, r, res.ch, finalMat, yieldToFlower);
    }

    // 2. Cahaya hangat yang naik dari dalam mulut amplop saat mulai terbuka
    if ((state.phase === PHASE.OPENING || isDissolve) && dissolve < 0.75) {
      const glowStrength = state.phase === PHASE.OPENING
        ? clamp01((state.flapProgress - 0.25) / 0.75)
        : (1 - dissolve / 0.75);
      const glowHeight = Math.round(7 * glowStrength);
      for (let gy = 0; gy <= glowHeight; gy++) {
        const r = top - gy;
        const spread = Math.round((halfEnvW * 0.68) * (1 - gy / (glowHeight + 2)));
        for (let c = cx - spread; c <= cx + spread; c += 2) {
          const shimmer = Math.sin(state.totalTime * 6 + c * 0.7 - gy * 0.9);
          if (shimmer > 0.15) {
            const gCh = gy < 2 ? '*' : (gy < 5 ? '.' : '·');
            const gMat = gy < 3 ? (MAT.POLLEN || MAT.TULIP_RIM) : (MAT.TULIP_RIM || MAT.TULIP_PINK);
            plot(state, charBuf, matBuf, c, r, gCh, gMat, true);
          }
        }
      }
    }

    const bodyShadeChars = '.:-~=';

    // 3. Isi amplop & lipatan diagonal dengan anti-aliasing tepi
    for (let r = top + 1; r < bottom; r++) {
      const vNorm = (r - top) / envSpanH;
      const vDir = verticalNorm(r);
      for (let c = left + 1; c < right; c++) {
        const uNorm = (c - left) / width;
        const leftFold = Math.abs(uNorm * 0.5 - (1 - vNorm) * 0.5);
        const rightFold = Math.abs((1 - uNorm) * 0.5 - (1 - vNorm) * 0.5);

        let rawCh;
        let mat;
        if (vNorm > 0.48 && leftFold < 0.016) {
          rawCh = '/';
          mat = MAT.WRAP_CREAM;
        } else if (vNorm > 0.48 && leftFold < 0.028) {
          rawCh = ':';
          mat = MAT.WRAP_CREAM_SHADE || MAT.WRAP_CREAM;
        } else if (vNorm > 0.48 && rightFold < 0.016) {
          rawCh = '\\';
          mat = MAT.WRAP_CREAM;
        } else if (vNorm > 0.48 && rightFold < 0.028) {
          rawCh = ':';
          mat = MAT.WRAP_CREAM_SHADE || MAT.WRAP_CREAM;
        } else {
          rawCh = bodyShadeChars[(c + r * 2) % bodyShadeChars.length];
          mat = MAT.WRAP_MAUVE_SHADE || MAT.WRAP_CREAM_SHADE;
        }

        const res = applyVisibilityFilter(c, r, rawCh, normDist(c, r), vDir, revealEase, dissolve);
        plotEnvelopeCell(c, r, res, mat);
      }
    }

    // Bingkai luar amplop
    const topVDir = verticalNorm(top);
    const botVDir = verticalNorm(bottom);
    for (let c = left; c <= right; c++) {
      const edgeCh = (c === left || c === right) ? '+' : '-';
      plotEnvelopeCell(c, top, applyVisibilityFilter(c, top, edgeCh, normDist(c, top), topVDir, revealEase, dissolve), MAT.WRAP_CREAM);
      plotEnvelopeCell(c, bottom, applyVisibilityFilter(c, bottom, edgeCh, normDist(c, bottom), botVDir, revealEase, dissolve), MAT.WRAP_CREAM);
    }
    for (let r = top + 1; r < bottom; r++) {
      const vDir = verticalNorm(r);
      plotEnvelopeCell(left, r, applyVisibilityFilter(left, r, '|', normDist(left, r), vDir, revealEase, dissolve), MAT.WRAP_CREAM);
      plotEnvelopeCell(right, r, applyVisibilityFilter(right, r, '|', normDist(right, r), vDir, revealEase, dissolve), MAT.WRAP_CREAM);
    }

    // 4. Tutup amplop dengan rotasi engsel 3D & anti-aliasing garis miring
    const flapAngle = Math.PI * easeInOutCubic(state.flapProgress);
    const closedApexY = cy + 2;
    const flapReach = closedApexY - top;
    const apexY = top + flapReach * Math.cos(flapAngle);
    const spanY = apexY - top;

    if (Math.abs(spanY) >= 0.45) {
      const minFlapR = Math.min(top, Math.round(apexY));
      const maxFlapR = Math.max(top, Math.round(apexY));

      for (let r = minFlapR; r <= maxFlapR; r++) {
        const tRow = clamp01(Math.abs(r - top) / Math.abs(spanY));
        const halfW = halfEnvW * (1 - tRow);
        const startC = Math.floor(cx - halfW - 1);
        const endC = Math.ceil(cx + halfW + 1);
        const vDir = verticalNorm(r);

        for (let c = startC; c <= endC; c++) {
          const distFromCenter = Math.abs(c - cx);
          const edgeDelta = halfW - distFromCenter;
          if (edgeDelta < -0.65) continue;

          let rawCh;
          let mat;
          if (Math.abs(edgeDelta) <= 0.45) {
            const isLeft = c < cx;
            const pointingDown = spanY > 0;
            rawCh = (isLeft === pointingDown) ? '\\' : '/';
            mat = MAT.WRAP_CREAM;
          } else if (edgeDelta < 0) {
            rawCh = '.';
            mat = MAT.WRAP_CREAM_SHADE || MAT.WRAP_CREAM;
          } else {
            rawCh = (c + r) % 2 === 0 ? ':' : '~';
            mat = MAT.WRAP_CREAM_SHADE || MAT.WRAP_CREAM;
          }

          const res = applyVisibilityFilter(c, r, rawCh, normDist(c, r), vDir, revealEase, dissolve);
          plotEnvelopeCell(c, r, res, mat);
        }
      }
    } else {
      for (let c = left + 1; c < right; c++) {
        const res = applyVisibilityFilter(c, top, '=', normDist(c, top), topVDir, revealEase, dissolve);
        plotEnvelopeCell(c, top, res, MAT.WRAP_CREAM);
      }
    }

    // 5. Segel hati dengan sub-pixel anti-aliasing & transisi pecah halus saat dibuka
    const isOpeningHeart = state.phase === PHASE.OPENING && state.phaseTime < 0.45;
    if (state.phase === PHASE.SEAL_IN || state.phase === PHASE.WAIT_CLICK || isOpeningHeart) {
      const openRatio = isOpeningHeart ? clamp01(state.phaseTime / 0.45) : 0;
      const openEase = easeOutCubic(openRatio);
      const pulse = (1 + 0.055 * Math.sin(state.totalTime * 3.2)) * (1 + openEase * 0.55);

      for (let r = cy - 9; r <= cy + 9; r++) {
        for (let c = cx - 19; c <= cx + 19; c++) {
          const u = (c - cx) / (10.5 * pulse);
          const v = -(r - cy) / (5.2 * pulse);
          const eq = Math.pow(u * u + v * v - 1, 3) - u * u * v * v * v;

          const effectiveEq = eq + openEase * 0.65;
          if (effectiveEq <= 0.06) {
            let rawCh;
            if (effectiveEq > -0.02) rawCh = '·';
            else if (effectiveEq > -0.10) rawCh = '.';
            else if (effectiveEq > -0.20) rawCh = ':';
            else if (effectiveEq > -0.34) rawCh = '+';
            else if (effectiveEq > -0.50) rawCh = '*';
            else rawCh = (c + r) % 2 === 0 ? '@' : '#';

            const rim = effectiveEq > -0.22;
            const mat = rim
              ? (MAT.TULIP_RIM || MAT.TULIP_PINK)
              : (v > 0.15 ? MAT.TULIP_PINK : (MAT.TULIP_DEEP || MAT.TULIP_PINK));

            const res = applyVisibilityFilter(c, r, rawCh, normDist(c, r), verticalNorm(r), revealEase, 0);
            if (res) plot(state, charBuf, matBuf, c, r, res.ch, mat, false);
          }
        }
      }
    }

    // 6. Partikel ledakan yang mengecil halus sebelum menghilang
    for (let i = 0; i < state.burstParticles.length; i++) {
      const p = state.burstParticles[i];
      const lifeRatio = clamp01(p.life / p.maxLife);
      let ch = p.ch;
      if (lifeRatio > 0.88) ch = '·';
      else if (lifeRatio > 0.74) ch = '.';
      else if (lifeRatio > 0.58) ch = ':';

      const mat = lifeRatio < 0.35
        ? (MAT.POLLEN || MAT.TULIP_RIM)
        : (lifeRatio < 0.7 ? MAT.TULIP_RIM : MAT.TULIP_PINK_SHADE);
      plot(state, charBuf, matBuf, p.x, p.y, ch, mat, isDissolve);
    }

    // 7. Status & teks petunjuk yang memudar sebelum fase selesai
    if (!isDissolve || state.dissolveProgress < 0.38) {
      let statusText = 'letter sealed';
      if (state.phase === PHASE.OPENING) statusText = 'letter opening';
      else if (isDissolve) statusText = 'letter blooming';

      const statusRow = Math.min(rows - 3, bottom + 4);
      const statusChars = Math.round(statusText.length * easeOutCubic(Math.min(1, state.revealProgress * 1.4)));
      drawText(state, charBuf, matBuf, left, statusRow, statusText.slice(0, statusChars), MAT.WRAP_CREAM_SHADE || MAT.WRAP_CREAM);

      if (state.hintProgress > 0.02) {
        const hint = '[ klik hati untuk membuka ]';
        const hintEase = easeOutCubic(state.hintProgress);
        const visibleLen = Math.round(hint.length * hintEase);
        const startOffset = Math.floor((hint.length - visibleLen) / 2);
        const slicedHint = hint.slice(startOffset, startOffset + visibleLen);
        const hintCol = Math.max(0, cx - Math.floor(hint.length / 2) + startOffset);
        drawText(state, charBuf, matBuf, hintCol, statusRow, slicedHint, MAT.TULIP_RIM || MAT.TULIP_PINK);
      }
    }
  }

  return {
    PHASE,
    createIntroState,
    stepIntro,
    triggerOpen,
    getEmergenceProgress,
    getBouquetBlend,
    isHeartHit,
    renderIntro
  };
});