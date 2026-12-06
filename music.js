// =========================================================================
// === PENGATURAN MUSIK (Pastikan file .mp3 berada satu folder dengan HTML) ==
// =========================================================================
const BGM_CANDIDATES = ['about_you.mp3'];

window.MusicEngine = (() => {
  const audioEl = document.getElementById('bgm');
  const toggleBtn = document.getElementById('audio-toggle');
  let ctx = null;
  let masterGain = null;
  let loopTimer = null;
  let noteIdx = 0;
  let hasStarted = false;
  let isPlaying = false;
  let candidateIdx = 0;
  let usingExternal = Boolean(BGM_CANDIDATES.length && audioEl);
  let fileLoadFailed = false;

  // Melodi cadangan (hanya aktif jika file MP3 benar-benar tidak ditemukan di server)
  const MELODY = [
    523.25, 659.25, 783.99, 987.77, 880.00, 783.99, 659.25, 587.33,
    587.33, 739.99, 880.00, 1046.50, 987.77, 880.00, 739.99, 659.25,
    493.88, 659.25, 783.99, 987.77, 880.00, 783.99, 659.25, 523.25,
    440.00, 523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 493.88
  ];

  function resolveAudioUrl(filename) {
    try {
      return new URL(filename, window.location.href).href;
    } catch (_) {
      return filename;
    }
  }

  function loadCandidate(idx) {
    if (!audioEl || idx >= BGM_CANDIDATES.length) {
      fileLoadFailed = true;
      usingExternal = false;
      console.warn('[MusicEngine] File audio tidak ditemukan di folder yang sama dengan HTML:', BGM_CANDIDATES);
      return;
    }
    candidateIdx = idx;
    audioEl.src = resolveAudioUrl(BGM_CANDIDATES[idx]);
    audioEl.preload = 'auto';
    audioEl.load();
  }

  if (BGM_CANDIDATES.length && audioEl) {
    audioEl.addEventListener('error', () => {
      if (candidateIdx + 1 < BGM_CANDIDATES.length) {
        loadCandidate(candidateIdx + 1);
      } else {
        fileLoadFailed = true;
        usingExternal = false;
        console.warn('[MusicEngine] Semua kandidat file audio gagal dimuat.');
      }
    });
    loadCandidate(0);
  }

  function updateLabel() {
    if (!toggleBtn) return;
    toggleBtn.textContent = isPlaying ? '♪ Musik: Nyala' : '♪ Musik: Jeda';
  }

  function ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.22;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playBellNote(freq) {
    if (!ctx || !masterGain || !isPlaying) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const noteGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(freq * 0.5, now);

    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.linearRampToValueAtTime(0.32, now + 0.03);
    noteGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.35);

    osc.connect(noteGain);
    sub.connect(noteGain);
    noteGain.connect(masterGain);

    osc.start(now);
    sub.start(now);
    osc.stop(now + 1.4);
    sub.stop(now + 1.4);
  }

  function startSynthLoop() {
    ensureContext();
    if (loopTimer) clearInterval(loopTimer);
    isPlaying = true;
    updateLabel();
    playBellNote(MELODY[noteIdx % MELODY.length]);
    noteIdx++;
    loopTimer = setInterval(() => {
      if (!isPlaying) return;
      playBellNote(MELODY[noteIdx % MELODY.length]);
      noteIdx++;
    }, 430);
  }

  function playExternalAudio(resetToStart) {
    if (!audioEl || fileLoadFailed) return;
    usingExternal = true;
    if (resetToStart) {
      try {
        audioEl.currentTime = 0;
      } catch (_) {}
    }
    audioEl.muted = false;
    audioEl.volume = 0.75;

    const p = audioEl.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        isPlaying = true;
        updateLabel();
      }).catch((err) => {
        // Abaikan jika hanya terinterupsi; beralih ke synth hanya jika file memang tidak didukung/gagal
        if (err && err.name === 'AbortError') return;
        if (fileLoadFailed) {
          usingExternal = false;
          startSynthLoop();
        } else {
          isPlaying = false;
          updateLabel();
        }
      });
    } else {
      isPlaying = true;
      updateLabel();
    }
  }

  return {
    unlock() {
      ensureContext();
    },
    start() {
      if (hasStarted) return;
      hasStarted = true;

      if (BGM_CANDIDATES.length && audioEl && !fileLoadFailed) {
        playExternalAudio(true);
      } else {
        startSynthLoop();
      }
    },
    toggle() {
      if (!hasStarted) return;
      isPlaying = !isPlaying;

      if (BGM_CANDIDATES.length && audioEl && !fileLoadFailed) {
        if (!usingExternal && isPlaying) {
          if (loopTimer) clearInterval(loopTimer);
          usingExternal = true;
        }
        if (isPlaying) {
          playExternalAudio(false);
        } else {
          audioEl.pause();
          updateLabel();
        }
      } else {
        if (ctx) {
          if (isPlaying) ctx.resume().catch(() => {});
          else ctx.suspend().catch(() => {});
        }
        updateLabel();
      }
    },
    getState() {
      return { hasStarted, isPlaying };
    }
  };
})();