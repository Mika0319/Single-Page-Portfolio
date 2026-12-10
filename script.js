(() => {
  const pages = Array.from(document.querySelectorAll('.page'));
  const navLinks = Array.from(document.querySelectorAll('.sidenav a[data-page]'));
  const pageTriggers = Array.from(document.querySelectorAll('[data-page]'));
  const validPages = new Set(pages.map((section) => section.id));
  const pageAliases = {
    skills: 'about',
    experience: 'about',
  };

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let wheelRafId = null;
  let wheelCurrentY = window.scrollY;
  let wheelTargetY = window.scrollY;

  function cancelSmoothWheel() {
    if (wheelRafId) {
      cancelAnimationFrame(wheelRafId);
      wheelRafId = null;
    }
  }

  let scrollSpyTicking = false;
  let isProgrammaticScroll = false;
  let programmaticTimer = null;

  function setActiveNav(targetId) {
    navLinks.forEach((link) => {
      const isMatch = link.dataset.page === targetId;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function getCurrentSectionId() {
    if (!pages.length) return 'home';
    const reachedBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 20;
    if (reachedBottom) {
      return pages[pages.length - 1].id;
    }

    const triggerLine = window.innerHeight * 0.32;
    let activeId = pages[0].id;
    for (const section of pages) {
      if (section.getBoundingClientRect().top <= triggerLine) {
        activeId = section.id;
      }
    }
    return activeId;
  }

  function updateActiveNavOnScroll() {
    scrollSpyTicking = false;
    if (isProgrammaticScroll) return;
    setActiveNav(getCurrentSectionId());
  }

  function scrollToSection(targetId, { updateHash = true, smooth = true } = {}) {
    const resolvedId = pageAliases[targetId] || targetId;
    const nextId = validPages.has(resolvedId) ? resolvedId : 'home';
    const targetEl = document.getElementById(nextId);
    if (!targetEl) return;

    setActiveNav(nextId);

    if (updateHash && window.location.hash !== `#${nextId}`) {
      history.pushState(null, '', `#${nextId}`);
    }

    cancelSmoothWheel();
    const useSmooth = smooth && !prefersReducedMotion.matches;
    isProgrammaticScroll = useSmooth;
    if (programmaticTimer) {
      clearTimeout(programmaticTimer);
    }
    if (useSmooth) {
      programmaticTimer = setTimeout(() => {
        isProgrammaticScroll = false;
      }, 700);
    }

    targetEl.scrollIntoView({
      behavior: useSmooth ? 'smooth' : 'auto',
      block: 'start',
    });
  }

  /* 滑鼠滾輪平滑捲動（排除內層可捲動面板與減弱動態偏好） */
  function findScrollableAncestor(target) {
    let el = target instanceof Element ? target : null;
    while (el && el !== document.body && el !== document.documentElement) {
      const style = window.getComputedStyle(el);
      const canScrollY = style.overflowY === 'auto' || style.overflowY === 'scroll';
      if (canScrollY && el.scrollHeight > el.clientHeight) {
        return el;
      }
      el = el.parentElement;
    }
    return null;
  }

  function stepSmoothWheel() {
    wheelCurrentY += (wheelTargetY - wheelCurrentY) * 0.16;
    if (Math.abs(wheelTargetY - wheelCurrentY) < 0.5) {
      window.scrollTo({ top: wheelTargetY, behavior: 'instant' });
      wheelRafId = null;
      return;
    }
    window.scrollTo({ top: wheelCurrentY, behavior: 'instant' });
    wheelRafId = requestAnimationFrame(stepSmoothWheel);
  }

  window.addEventListener(
    'wheel',
    (event) => {
      if (prefersReducedMotion.matches || event.ctrlKey || event.metaKey) return;
      if (findScrollableAncestor(event.target)) return;

      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) return;

      let delta = event.deltaY;
      if (event.deltaMode === 1) delta *= 32;
      else if (event.deltaMode === 2) delta *= window.innerHeight;

      if (delta === 0) return;
      event.preventDefault();
      isProgrammaticScroll = false;

      if (!wheelRafId) {
        wheelCurrentY = window.scrollY;
        wheelTargetY = window.scrollY;
      }
      wheelTargetY = Math.max(0, Math.min(maxScroll, wheelTargetY + delta));

      if (!wheelRafId) {
        wheelRafId = requestAnimationFrame(stepSmoothWheel);
      }
    },
    { passive: false }
  );

  window.addEventListener(
    'scroll',
    () => {
      if (!scrollSpyTicking) {
        scrollSpyTicking = true;
        requestAnimationFrame(updateActiveNavOnScroll);
      }
    },
    { passive: true }
  );

  pageTriggers.forEach((trigger) => {
    trigger.addEventListener('click', (event) => {
      const targetId = trigger.dataset.page;
      if (!targetId) return;
      event.preventDefault();
      scrollToSection(targetId, { updateHash: true, smooth: true });
    });
  });

  function syncFromHash(smooth = true) {
    const hashId = window.location.hash.replace(/^#/, '');
    if (!hashId) {
      setActiveNav(getCurrentSectionId());
      return;
    }
    scrollToSection(hashId, { updateHash: false, smooth });
  }

  window.addEventListener('hashchange', () => syncFromHash(true));
  window.addEventListener('popstate', () => syncFromHash(true));

  syncFromHash(false);

  /* 右側可開收音樂播放清單 & 左上角靜音控制 */
  const SYNTH_DURATION = 24;
  const SYNTH_NOTE_INTERVAL = 0.56;

  const tracks = [
    {
      title: 'OMG',
      src: 'music/NewJeans OMG.mp3',
      notes: [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33],
    },
    {
      title: 'Five Flavor Berry',
      src: 'music/Five flavor berry - Mitsukiyo.mp3',
      notes: [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 523.25],
    },
    {
      title: 'Ditto',
      src: 'music/NewJeans Ditto.mp3',
      notes: [440.0, 523.25, 659.25, 587.33, 523.25, 493.88, 440.0, 392.0],
    },
    {
      title: 'プラチナ',
      src: 'music/プラチナ.mp3',
      notes: [392.0, 493.88, 587.33, 783.99, 659.25, 587.33, 493.88, 440.0],
    },
  ];

  const musicDrawer = document.getElementById('music-drawer');
  const drawerToggleBtn = document.getElementById('drawer-toggle-btn');
  const drawerCloseBtn = document.getElementById('drawer-close-btn');
  const quickMuteCheckbox = document.getElementById('quick-mute-checkbox');

  const playlistList = document.getElementById('playlist-list');
  const trackTitleEl = document.getElementById('track-title');
  const trackStatusEl = document.getElementById('track-status');
  const playPauseBtn = document.getElementById('play-pause');
  const playPauseCheckbox = document.getElementById('play-pause-checkbox');
  const prevBtn = document.getElementById('prev-track');
  const nextBtn = document.getElementById('next-track');
  const progressBar = document.getElementById('progress-bar');
  const currentTimeEl = document.getElementById('current-time');
  const totalTimeEl = document.getElementById('total-time');
  const modeButtons = Array.from(document.querySelectorAll('.mode-btn[data-mode]'));
  const muteCheckbox = document.getElementById('mute-checkbox');
  const volumeSlider = document.getElementById('volume-slider');
  const volumeValueEl = document.getElementById('volume-value');

  if (
    musicDrawer &&
    drawerToggleBtn &&
    drawerCloseBtn &&
    quickMuteCheckbox &&
    playlistList &&
    trackTitleEl &&
    trackStatusEl &&
    playPauseBtn &&
    prevBtn &&
    nextBtn &&
    progressBar &&
    currentTimeEl &&
    totalTimeEl &&
    muteCheckbox &&
    volumeSlider &&
    volumeValueEl
  ) {
    let currentIndex = 0;
    let isPlaying = false;
    let playMode = 'sequential';
    let playHistory = [];
    let volume = 0.8;
    let isMuted = false;
    let isSeeking = false;

    let synthNoteTimer = null;
    let synthProgressTimer = null;
    let synthStep = 0;
    let synthElapsed = 0;
    let audioCtx = null;

    const audioEl = new Audio();
    audioEl.preload = 'metadata';
    audioEl.volume = volume;

    function setDrawerOpen(open) {
      musicDrawer.classList.toggle('is-open', open);
      musicDrawer.setAttribute('aria-hidden', String(!open));
      drawerToggleBtn.setAttribute('aria-expanded', String(open));
      drawerToggleBtn.setAttribute('aria-label', open ? '收合音樂清單' : '展開音樂清單');
    }

    drawerToggleBtn.addEventListener('click', () => {
      const isOpen = musicDrawer.classList.contains('is-open');
      setDrawerOpen(!isOpen);
    });

    drawerCloseBtn.addEventListener('click', () => {
      setDrawerOpen(false);
    });

    function formatTime(seconds) {
      if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
      const totalSecs = Math.floor(seconds);
      const mins = Math.floor(totalSecs / 60);
      const secs = totalSecs % 60;
      return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    function setSliderFill(slider, percent) {
      const clamped = Math.max(0, Math.min(100, percent));
      slider.style.setProperty('--fill', `${clamped}%`);
    }

    function getActiveDuration() {
      const track = tracks[currentIndex];
      if (!track) return 0;
      if (track.src) {
        return Number.isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : 0;
      }
      return track.duration || SYNTH_DURATION;
    }

    function getActiveCurrentTime() {
      const track = tracks[currentIndex];
      if (!track) return 0;
      return track.src ? audioEl.currentTime || 0 : synthElapsed;
    }

    function updateProgressUI(customCurrent, customDuration) {
      const duration = customDuration !== undefined ? customDuration : getActiveDuration();
      const current = customCurrent !== undefined ? customCurrent : getActiveCurrentTime();
      const ratio = duration > 0 ? Math.min(1, Math.max(0, current / duration)) : 0;
      const sliderVal = Math.round(ratio * 1000);

      if (!isSeeking) {
        progressBar.value = String(sliderVal);
        setSliderFill(progressBar, ratio * 100);
      }
      currentTimeEl.textContent = formatTime(current);
      totalTimeEl.textContent = formatTime(duration);
    }

    function updateVolumeUI() {
      const effectiveVol = isMuted ? 0 : volume;
      const percent = Math.round(effectiveVol * 100);
      const mutedState = percent === 0;
      const isVoiceOn = !mutedState;

      audioEl.muted = isMuted || mutedState;
      audioEl.volume = effectiveVol;
      volumeSlider.value = String(percent);
      setSliderFill(volumeSlider, percent);
      volumeValueEl.textContent = `${percent}%`;

      const ariaLabel = mutedState ? '取消靜音' : '靜音';

      muteCheckbox.checked = isVoiceOn;
      muteCheckbox.setAttribute('aria-label', ariaLabel);

      quickMuteCheckbox.checked = isVoiceOn;
      quickMuteCheckbox.setAttribute('aria-label', ariaLabel);
      const quickMuteWrapper = quickMuteCheckbox.closest('.float-icon-btn');
      if (quickMuteWrapper) {
        quickMuteWrapper.classList.toggle('is-muted', mutedState);
      }
    }

    function handleMuteCheckboxChange(event) {
      const wantVoice = event.target.checked;
      if (wantVoice) {
        isMuted = false;
        if (volume === 0) {
          volume = 0.8;
        }
      } else {
        isMuted = true;
      }
      updateVolumeUI();
    }

    function updateModeUI() {
      modeButtons.forEach((btn) => {
        const isMatch = btn.dataset.mode === playMode;
        btn.classList.toggle('is-active', isMatch);
        btn.setAttribute('aria-pressed', String(isMatch));
      });
    }

    function ensureAudioContext() {
      if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
          audioCtx = new AudioContextClass();
        }
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      return audioCtx;
    }

    function playSynthNote(freq) {
      const ctx = ensureAudioContext();
      if (!ctx) return;

      const effectiveVol = isMuted ? 0 : volume;
      const peakGain = Math.max(0.0001, 0.08 * effectiveVol);
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.52);
    }

    function clearSynthTimers() {
      if (synthNoteTimer) {
        clearInterval(synthNoteTimer);
        synthNoteTimer = null;
      }
      if (synthProgressTimer) {
        clearInterval(synthProgressTimer);
        synthProgressTimer = null;
      }
    }

    function syncAudioSource(track) {
      if (track && track.src) {
        if (audioEl.getAttribute('data-src') !== track.src) {
          audioEl.src = track.src;
          audioEl.setAttribute('data-src', track.src);
          audioEl.load();
        }
      } else {
        audioEl.pause();
        audioEl.removeAttribute('data-src');
        audioEl.removeAttribute('src');
      }
    }

    function stopPlayback(statusText = '已暫停') {
      isPlaying = false;
      clearSynthTimers();
      audioEl.pause();
      renderPlayer(statusText);
    }

    function getRandomIndex() {
      if (tracks.length <= 1) return currentIndex;
      let nextIdx = currentIndex;
      while (nextIdx === currentIndex) {
        nextIdx = Math.floor(Math.random() * tracks.length);
      }
      return nextIdx;
    }

    function handleTrackEnded() {
      if (playMode === 'repeat') {
        selectTrack(currentIndex, true, false);
        return;
      }
      if (playMode === 'shuffle') {
        selectTrack(getRandomIndex(), true, true);
        return;
      }
      if (currentIndex < tracks.length - 1) {
        selectTrack(currentIndex + 1, true, true);
      } else {
        synthElapsed = 0;
        synthStep = 0;
        if (audioEl.readyState > 0) {
          audioEl.currentTime = 0;
        }
        stopPlayback('已播完清單');
        updateProgressUI(0);
      }
    }

    function startPlayback() {
      const track = tracks[currentIndex];
      if (!track) return;

      clearSynthTimers();

      if (track.src) {
        syncAudioSource(track);
        audioEl.muted = isMuted || volume === 0;
        audioEl.volume = isMuted ? 0 : volume;
        isPlaying = true;
        renderPlayer('播放中');
        audioEl.play().catch(() => {
          stopPlayback('無法播放音訊');
        });
        return;
      }

      audioEl.pause();
      const duration = track.duration || SYNTH_DURATION;
      const notes = track.notes && track.notes.length ? track.notes : [440, 523.25, 659.25];
      if (synthElapsed >= duration) {
        synthElapsed = 0;
        synthStep = 0;
      }

      isPlaying = true;
      renderPlayer('播放中');
      playSynthNote(notes[synthStep % notes.length]);
      synthStep += 1;

      synthNoteTimer = setInterval(() => {
        playSynthNote(notes[synthStep % notes.length]);
        synthStep += 1;
      }, SYNTH_NOTE_INTERVAL * 1000);

      synthProgressTimer = setInterval(() => {
        synthElapsed += 0.2;
        if (synthElapsed >= duration) {
          synthElapsed = duration;
          updateProgressUI();
          handleTrackEnded();
          return;
        }
        updateProgressUI();
      }, 200);
    }

    function selectTrack(index, autoPlay = isPlaying, recordHistory = false) {
      const nextIndex = (index + tracks.length) % tracks.length;
      if (recordHistory && nextIndex !== currentIndex) {
        playHistory.push(currentIndex);
        if (playHistory.length > 30) {
          playHistory.shift();
        }
      }

      currentIndex = nextIndex;
      synthStep = 0;
      synthElapsed = 0;

      const track = tracks[currentIndex];
      syncAudioSource(track);
      if (audioEl.readyState > 0) {
        audioEl.currentTime = 0;
      }

      if (autoPlay) {
        startPlayback();
      } else {
        stopPlayback('已暫停');
      }
      updateProgressUI(0);
    }

    function renderPlaylist() {
      playlistList.innerHTML = '';
      tracks.forEach((track, idx) => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'playlist-item';
        if (idx === currentIndex) {
          btn.classList.add('is-current');
        }

        const nameSpan = document.createElement('span');
        nameSpan.className = 'playlist-item-name';
        nameSpan.textContent = `${idx + 1}. ${track.title}`;

        const badgeSpan = document.createElement('span');
        badgeSpan.className = 'playlist-item-badge';
        badgeSpan.textContent = idx === currentIndex && isPlaying ? '♪' : '';

        btn.appendChild(nameSpan);
        btn.appendChild(badgeSpan);
        btn.addEventListener('click', () => {
          selectTrack(idx, true, true);
        });

        li.appendChild(btn);
        playlistList.appendChild(li);
      });
    }

    function renderPlayer(statusText) {
      const track = tracks[currentIndex];
      trackTitleEl.textContent = track ? track.title : '無曲目';
      trackStatusEl.textContent = statusText;
      if (playPauseCheckbox) {
        playPauseCheckbox.checked = isPlaying;
      } else {
        playPauseBtn.textContent = isPlaying ? '⏸' : '▶';
      }
      playPauseBtn.setAttribute('aria-label', isPlaying ? '暫停' : '播放');
      renderPlaylist();
    }

    playPauseBtn.addEventListener('click', (event) => {
      event.preventDefault();
      if (isPlaying) {
        stopPlayback('已暫停');
      } else {
        startPlayback();
      }
    });

    prevBtn.addEventListener('click', () => {
      if (playMode === 'shuffle' && playHistory.length > 0) {
        const prevIdx = playHistory.pop();
        selectTrack(prevIdx, isPlaying, false);
        return;
      }
      selectTrack(currentIndex - 1, isPlaying, false);
    });

    nextBtn.addEventListener('click', () => {
      if (playMode === 'shuffle') {
        selectTrack(getRandomIndex(), isPlaying, true);
        return;
      }
      selectTrack(currentIndex + 1, isPlaying, true);
    });

    modeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.mode;
        if (!nextMode) return;
        playMode = nextMode;
        updateModeUI();
      });
    });

    muteCheckbox.addEventListener('change', handleMuteCheckboxChange);
    quickMuteCheckbox.addEventListener('change', handleMuteCheckboxChange);

    function handleVolumeInput() {
      const nextVol = Number(volumeSlider.value) / 100;
      volume = Math.max(0, Math.min(1, nextVol));
      isMuted = volume === 0;
      updateVolumeUI();
    }

    volumeSlider.addEventListener('input', handleVolumeInput);
    volumeSlider.addEventListener('change', handleVolumeInput);

    progressBar.addEventListener('input', () => {
      isSeeking = true;
      const ratio = Number(progressBar.value) / 1000;
      const duration = getActiveDuration();
      const targetTime = ratio * duration;
      setSliderFill(progressBar, ratio * 100);
      currentTimeEl.textContent = formatTime(targetTime);
    });

    progressBar.addEventListener('change', () => {
      const ratio = Number(progressBar.value) / 1000;
      const track = tracks[currentIndex];
      const duration = getActiveDuration();
      const targetTime = ratio * duration;

      if (track && track.src) {
        if (duration > 0) {
          audioEl.currentTime = targetTime;
        }
      } else {
        synthElapsed = targetTime;
        synthStep = Math.floor(targetTime / SYNTH_NOTE_INTERVAL);
      }

      isSeeking = false;
      updateProgressUI(targetTime, duration);
    });

    audioEl.addEventListener('loadedmetadata', () => {
      updateProgressUI();
    });

    audioEl.addEventListener('timeupdate', () => {
      if (!isSeeking) {
        updateProgressUI();
      }
    });

    audioEl.addEventListener('ended', handleTrackEnded);

    syncAudioSource(tracks[currentIndex]);
    updateVolumeUI();
    updateModeUI();
    updateProgressUI(0);
    renderPlayer('已暫停');
  }

  /* 聯絡頁：一鍵複製電子郵件 */
  const copyEmailBtn = document.getElementById('copy-email');
  const copyEmailText = document.getElementById('copy-email-text');
  if (copyEmailBtn && copyEmailText) {
    let copyResetTimer = null;
    copyEmailBtn.addEventListener('click', () => {
      const email = copyEmailBtn.dataset.email;
      if (!email) return;

      const showCopied = () => {
        copyEmailText.textContent = '已複製！';
        if (copyResetTimer) {
          clearTimeout(copyResetTimer);
        }
        copyResetTimer = setTimeout(() => {
          copyEmailText.textContent = '複製信箱';
        }, 2000);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(showCopied).catch(() => { });
      }
    });
  }
})();
