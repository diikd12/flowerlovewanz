(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.LoveHeartBg = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const PHRASES = [
    "I love you", "Aku cinta kamu", "Te amo", "Seni seviyorum",
    "Je t'aime", "Ich liebe dich", "Ti amo", "Eu te amo",
    "愛してる", "사랑해", "我爱你", "Ik hou van jou",
    "Jag älskar dig", "Kocham cię", "Anh yêu em", "Я тебя люблю",
    "Σ'αγαπώ", "Te quiero", "Səni sevirəm", "Maite haut",
    "T'estimo", "Miluji tě", "Jeg elsker dig", "Mi amas vin",
    "Ma armastan sind", "Eg elski teg", "Rakastan sinua", "Ámote",
    "Asavakkit", "Rohayhu", "Ina sonki", "Szeretlek",
    "Ég elska þig", "Me amoras tu", "Io te ama", "Mi love yuh",
    "大好き", "Kaluguran daka", "Мен сени сүйөм", "Es mīlu tevi",
    "Aš tave myliu", "Mi do prami", "Mo laime toi", "Ik leev di",
    "Aheri", "Те сакам", "Inħobbok", "Kei te aroha au",
    "Konoronhkwa", "Келькте", "Mam nonga fo", "Eg elskar deg",
    "Me ama vu", "T'aimi", "Gizaagi'in", "Mi stima bo",
    "عاشقتم", "Te iubesc", "A luive ye", "Ndinokuda",
    "Ľúbim ťa", "Ljubim te", "Kea u rata", "Nakupenda",
    "Ich lieb dich", "Mahal kita", "Saya cintakan mu", "ผมรักคุณ",
    "Mi lavim yu", "Ke a go rata", "Nkhukutemwa", "Oroaûsub",
    "Löfob oli", "Kuv hlub koj", "Ndiyakuthanda", "Mo nife e",
    "Kenkamken", "Mena tanda wena", "Aloha wau iāʻoe", "אני אוהב אותך",
    "Mwen renmen ou", "Tá grá agam duit", "Waan ku jeclahay", "Ua here vau ia oe",
    "Ik hâld fan dy", "Ek het jou lief", "Mo dow", "Të dua",
    "Qunukamken", "እወድሃለሁ", "Ես քեզ սիրում եմ", "Оби́чам те",
    "ခင်ဗျားချစ်တယ်", "Te camelo", "Gihigugma ko ikaw", "Ndimakukonda",
    "Chiholloli", "我愛你", "My a'th kar", "ti tengu cara",
    "Ik houd van je", "Вечктян", "Ma ding wa", "მე შენ მიყვარხარ",
    "Би чамд дуртай", "당신을 사랑해요", "ຂ້ອຍຮັກເຈົ້າ", "Nalingí yɔ̌",
    "Би чамд хайртай", "Iċ lufie þē", "ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ", "qanta munani",
    "Я вас люблю́", "මම ඔයාට ආදරෙයි", "Ман туро дӯст медорам", "Kula tresna sampeyan"
  ];

  const SHORT_PHRASES = [
    "I love you", "Te amo", "Ti amo", "愛してる",
    "사랑해", "我爱你", "T'aimi", "Aheri", "Mo dow", "Të dua"
  ];

  const EDGE_COLORS = ['#FF4D6D', '#FF2A4B', '#FF6680'];
  const FILL_COLORS = ['#E61E32', '#FF334B', '#CC1629', '#F0243C'];
  const HEART_NORM = 17.5;
  const REF_SCALE = 450;
  const DEFAULT_FONT_SIZE = 13.5;

  let _measureCtx = null;

  function getTextWidthNorm(text, fontSize, isBold) {
    if (!_measureCtx && typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      _measureCtx = canvas.getContext('2d');
    }
    if (_measureCtx) {
      const weight = isBold ? 700 : 600;
      _measureCtx.font = `${weight} ${fontSize}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
      return _measureCtx.measureText(text).width / REF_SCALE;
    }
    const hasWide = /[^\u0000-\u024F]/.test(text);
    const charW = hasWide ? fontSize * 0.94 : fontSize * 0.56;
    return (text.length * charW) / REF_SCALE;
  }

  function heartPoint(t) {
    const s = Math.sin(t);
    const x = 16 * s * s * s;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    return { x: x / HEART_NORM, y: y / HEART_NORM };
  }

  function isInsideHeart(nx, ny) {
    const x = nx * 1.08;
    const y = -ny * 1.12 + 0.08;
    const eq = Math.pow(x * x + y * y - 1, 3) - x * x * y * y * y;
    return eq <= 0;
  }

  function buildBoundarySampler() {
    const samples = 2400;
    const pts = [];
    let peakIdx = 0;
    let minY = Infinity;

    for (let i = 0; i <= samples; i++) {
      const t = (i / samples) * Math.PI;
      const pt = heartPoint(t);
      pts.push(pt);
      if (pt.y < minY) {
        minY = pt.y;
        peakIdx = i;
      }
    }

    const cleftY = pts[0].y;
    const tipY = pts[pts.length - 1].y;
    const innerWall = pts.slice(0, peakIdx + 1);
    const outerWall = pts.slice(peakIdx);

    function interpX(arr, targetY, descending) {
      for (let i = 0; i < arr.length - 1; i++) {
        const a = arr[i];
        const b = arr[i + 1];
        const inRange = descending
          ? (targetY >= a.y && targetY <= b.y)
          : (targetY <= a.y && targetY >= b.y);
        if (inRange) {
          const dy = b.y - a.y;
          const ratio = Math.abs(dy) < 1e-7 ? 0 : (targetY - a.y) / dy;
          return a.x + (b.x - a.x) * ratio;
        }
      }
      return null;
    }

    return function getIntervals(ny) {
      if (ny < minY + 0.028 || ny > tipY - 0.035) return [];
      const xOuterRaw = interpX(outerWall, ny, true);
      if (xOuterRaw == null) return [];

      const xOuter = Math.max(0.04, xOuterRaw - 0.015);

      if (ny < cleftY) {
        const xInner = interpX(innerWall, ny, false);
        if (xInner != null && xInner >= 0.045 && xOuter - xInner > 0.09) {
          return [
            [-xOuter, -xInner],
            [xInner, xOuter]
          ];
        }
      }

      return [[-xOuter, xOuter]];
    };
  }

  function createHeartState(options) {
    const opts = options || {};
    const rows = opts.rows || 24;
    const baseFontSize = opts.fontSize || DEFAULT_FONT_SIZE;
    const items = [];
    const getIntervals = buildBoundarySampler();
    let phraseIdx = 0;
    let shortIdx = 0;

    const yStart = -0.62;
    const yEnd = 0.89;
    const yStep = (yEnd - yStart) / (rows - 1);
    const minGap = 0.032;
    const maxGap = 0.068;

    for (let r = 0; r < rows; r++) {
      const ny = yStart + r * yStep;
      const intervals = getIntervals(ny);

      for (let iv = 0; iv < intervals.length; iv++) {
        const [xLeft, xRight] = intervals[iv];
        const availW = xRight - xLeft;
        if (availW < 0.07) continue;

        const rowEntries = [];
        let usedW = 0;
        let attempts = 0;

        while (attempts < PHRASES.length) {
          const candidate = PHRASES[phraseIdx % PHRASES.length];
          const isFirstOrLast = rowEntries.length === 0;
          const w = getTextWidthNorm(candidate, baseFontSize, isFirstOrLast);
          const needed = rowEntries.length === 0 ? w : w + minGap;

          if (usedW + needed <= availW) {
            rowEntries.push({ text: candidate, w });
            usedW += needed;
            phraseIdx++;
            attempts = 0;
          } else {
            phraseIdx++;
            attempts++;
            if (availW - usedW < 0.13) break;
          }
        }

        if (rowEntries.length === 0) {
          const shortText = SHORT_PHRASES[shortIdx % SHORT_PHRASES.length];
          shortIdx++;
          const tipSize = baseFontSize * 0.88;
          const w = getTextWidthNorm(shortText, tipSize, true);
          rowEntries.push({ text: shortText, w, isTip: true, tipSize });
        }

        const count = rowEntries.length;
        const totalTextW = rowEntries.reduce((acc, item) => acc + item.w, 0);

        if (count === 1) {
          const entry = rowEntries[0];
          const cx = (xLeft + xRight) * 0.5;
          items.push({
            nx: cx,
            ny,
            text: entry.text,
            size: entry.isTip ? entry.tipSize : baseFontSize,
            color: EDGE_COLORS[(r + iv) % EDGE_COLORS.length],
            alpha: 0,
            isEdge: true
          });
        } else {
          const rawGap = (availW - totalTextW) / (count - 1);
          const gap = Math.min(maxGap, Math.max(minGap, rawGap));
          const blockW = totalTextW + gap * (count - 1);
          let cursorX = xLeft + (availW - blockW) * 0.5;

          for (let i = 0; i < count; i++) {
            const entry = rowEntries[i];
            const isEdge = i === 0 || i === count - 1 || r <= 1 || r >= rows - 2;
            const palette = isEdge ? EDGE_COLORS : FILL_COLORS;
            items.push({
              nx: cursorX + entry.w * 0.5,
              ny,
              text: entry.text,
              size: baseFontSize,
              color: palette[(r + i) % palette.length],
              alpha: 0,
              isEdge
            });
            cursorX += entry.w + gap;
          }
        }
      }
    }

    return {
      items,
      revealedCount: 0,
      revealCursor: 0,
      totalTime: 0,
      captionAlpha: 0,
      captionText: opts.captionText || 'Semangattt Sofia Nuraisyah!'
    };
  }

  function stepHeart(state, dt) {
    const stepDt = Math.max(0, dt || 0);
    state.totalTime += stepDt;

    const itemsPerSec = 38;
    if (state.revealedCount < state.items.length) {
      state.revealCursor = Math.min(state.items.length, state.revealCursor + stepDt * itemsPerSec);
      state.revealedCount = Math.floor(state.revealCursor);
    }

    for (let i = 0; i < state.revealedCount; i++) {
      const item = state.items[i];
      if (item.alpha < 1) {
        item.alpha = Math.min(1, item.alpha + stepDt * 3.8);
      }
    }

    if (state.revealedCount >= state.items.length) {
      state.captionAlpha = Math.min(1, state.captionAlpha + stepDt * 1.6);
    }

    return state;
  }

  function renderHeartCanvas(ctx, state, width, height, options) {
    if (!ctx || !state || width <= 0 || height <= 0) return;
    const opts = options || {};
    const baseOpacity = opts.opacity != null ? opts.opacity : 1;

    ctx.clearRect(0, 0, width, height);
    if (baseOpacity <= 0 || state.revealedCount <= 0) return;

    const cx = width * 0.5;
    const cy = height * 0.445;
    const pulse = 1 + 0.01 * Math.sin(state.totalTime * 2.2);

    // Skala menyesuaikan lebar layar portrait HP maupun desktop tanpa terpotong
    const baseRadius = Math.min(width * 0.48, height * 0.39);
    const scale = baseRadius * pulse;

    // Wajib proporsional 1:1 terhadap scale/REF_SCALE agar jarak antar-kata tidak bertabrakan di HP
    const sizeFactor = scale / REF_SCALE;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < state.revealedCount; i++) {
      const item = state.items[i];
      const alpha = item.alpha * baseOpacity;
      if (alpha <= 0.01) continue;

      const easeOffset = (1 - item.alpha) * (4 * sizeFactor);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = item.color;
      ctx.shadowColor = item.isEdge ? 'rgba(255, 77, 109, 0.55)' : 'rgba(255, 36, 36, 0.25)';
      ctx.shadowBlur = (item.isEdge ? 4 : 1.5) * Math.max(0.5, sizeFactor);

      const weight = item.isEdge ? 700 : 600;
      const fontSize = Math.max(3.2, item.size * sizeFactor);
      ctx.font = `${weight} ${fontSize.toFixed(2)}px "Segoe UI", "Helvetica Neue", Arial, "Apple Color Emoji", sans-serif`;
      ctx.fillText(item.text, cx + item.nx * scale, cy + item.ny * scale + easeOffset);
    }

    if (state.captionAlpha > 0.01) {
      const captionY = Math.min(height - 56, cy + scale * 1.08);
      const captionSize = Math.max(15, Math.min(28, width * 0.052, height * 0.036));
      ctx.globalAlpha = state.captionAlpha * Math.max(0.6, baseOpacity);
      ctx.fillStyle = '#FFE4F0';
      ctx.shadowColor = 'rgba(96, 165, 250, 0.85)';
      ctx.shadowBlur = 14;
      ctx.font = `700 ${captionSize.toFixed(1)}px "Space Mono", "Segoe UI", "Apple Color Emoji", sans-serif`;
      ctx.fillText(state.captionText, cx, captionY);
    }

    ctx.restore();
  }

  return {
    PHRASES,
    heartPoint,
    isInsideHeart,
    createHeartState,
    stepHeart,
    renderHeartCanvas
  };
});