// Local media is the default. An external player is mounted only by an explicit tap.
globalThis.setupPlayers = function setupPlayers({ media, copy, fill, motion, openDialog, pauseMusic }) {
  const $ = selector => document.querySelector(selector);
  const dialog = $('#media');
  const slot = $('#player');
  const note = $('#playback-note');
  const change = $('#switch-player');
  const retry = $('#retry');
  const preview = $('#preview');
  const reveal = $('#reveal');
  const stage = $('#premiere');
  const hint = $('#premiere-note');
  let selection;
  let embedded = false;

  function stopPlayer() {
    const local = slot.querySelector('audio,video');
    if (local) {
      local.pause();
      local.removeAttribute('src');
      local.load();
    }
    slot.replaceChildren();
    retry.hidden = true;
    note.textContent = '';
  }

  function playbackProblem(element, error) {
    if (!slot.contains(element) || error?.name === 'AbortError') return;
    note.textContent = error?.name === 'NotAllowedError'
      ? 'Tap the player’s play button to start.'
      : 'This file couldn’t play. Try again or choose another version below.';
    retry.hidden = false;
  }

  function playLocal(element) {
    if (element.error) element.load();
    element.play().catch(error => playbackProblem(element, error));
  }

  function showPlayer(useEmbed) {
    stopPlayer();
    const item = media[selection];
    embedded = useEmbed;
    dialog.dataset.kind = selection;
    dialog.classList.toggle('embedded', embedded);
    change.hidden = !item.player;
    change.textContent = embedded
      ? 'Play the local ' + selection
      : 'Play original here · ' + item.site;

    if (embedded) {
      const frame = document.createElement('iframe');
      frame.title = item.title + ' on ' + item.site;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.allow = 'fullscreen; picture-in-picture; encrypted-media';
      // Restrict third-party navigation, including links that request another tab.
      frame.sandbox = 'allow-scripts allow-same-origin allow-presentation';
      frame.className = selection;
      frame.src = item.player;
      slot.append(frame);
      note.textContent = 'If the online player is unavailable, switch back below.';
      return;
    }

    const isFilm = selection === 'video';
    const element = document.createElement(isFilm ? 'video' : 'audio');
    element.controls = true;
    element.preload = 'none';
    element.setAttribute('aria-label', item.title);
    if (isFilm) {
      element.playsInline = true;
      if (item.poster) element.poster = item.poster;
      element.setAttribute('aria-describedby', 'film-description');
    }
    element.addEventListener('error', () => playbackProblem(element, element.error));
    element.addEventListener('playing', () => {
      retry.hidden = true;
      note.textContent = '';
    });
    element.addEventListener('ended', () => {
      retry.textContent = 'Play again';
      retry.hidden = false;
    });
    retry.textContent = 'Try again';
    element.src = item.src;
    slot.append(element);
    // Keep play() inside the tap, even on browsers that require user activation.
    playLocal(element);
  }

  for (const button of document.querySelectorAll('[data-player]')) {
    const type = button.dataset.player;
    const item = media[type];
    button.hidden = !item;
    if (!item) continue;
    button.querySelector('span').textContent = item.title;
    button.addEventListener('click', () => {
      pauseMusic();
      preview.pause();
      selection = type;
      $('#media-title').textContent = item.title;
      openDialog(dialog, button);
      showPlayer(false);
    });
  }

  change.addEventListener('click', () => showPlayer(!embedded));
  retry.addEventListener('click', () => {
    const element = slot.querySelector('video,audio');
    if (element) playLocal(element);
  });
  dialog.addEventListener('close', stopPlayer);
  $('#music').addEventListener('click', () => preview.pause(), true);
  document.addEventListener('focusin', event => {
    if (event.target.closest('dialog')) preview.pause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      preview.pause();
      slot.querySelector('video,audio')?.pause();
    }
  });
  window.addEventListener('pagehide', () => {
    preview.pause();
    if (dialog.open) dialog.close();
    stopPlayer();
  });

  function label() {
    let action = 'Play birthday film';
    if (preview.ended) action = 'Replay birthday film';
    else if (preview.muted && !preview.paused) action = 'Play with sound';
    else if (!preview.paused) action = 'Pause film';
    else if (preview.currentTime > 0 && !preview.muted) action = 'Continue film';
    const icon = reveal.querySelector('use');
    icon.setAttribute('href', action === 'Pause film' ? '#pause' : '#sound');
    reveal.querySelector('span').textContent = action;
  }

  function launch(withSound) {
    if (withSound) {
      pauseMusic();
      if (preview.error) preview.load();
      if (preview.muted || preview.ended) preview.currentTime = 0;
    }
    preview.muted = !withSound;
    hint.textContent = '';
    preview.play().catch(error => {
      if (error.name !== 'AbortError' && !stage.hidden) {
        hint.textContent = preview.error ? 'Film unavailable. Try the birthday song below.'
          : 'Tap play to start the film.';
        label();
      }
    });
  }

  reveal.addEventListener('click', () => {
    if (!preview.muted && !preview.paused) preview.pause();
    else launch(true);
  });
  preview.addEventListener('play', () => {
    pending = false;
    if (!preview.muted) pauseMusic();
    label();
  });
  preview.addEventListener('volumechange', () => {
    label();
    if (!preview.muted && !preview.paused) pauseMusic();
    label();
  });
  preview.addEventListener('playing', () => { hint.textContent = ''; });
  for (const event of ['pause', 'ended']) preview.addEventListener(event, label);
  motion.addEventListener('change', () => {
    if (motion.matches && preview.muted) preview.pause();
  });

  // Only a new birthday gets a silent preview. Scrolling back never restarts a paused film.
  let pending = false;
  function tryPreview() {
    if (!pending || stage.hidden || document.hidden || motion.matches) return;
    const box = stage.getBoundingClientRect();
    if (box.top >= innerHeight || box.bottom < 0) return;
    pending = false;
    if (!document.querySelector('dialog[open]') && $('#music').getAttribute('aria-pressed') !== 'true') {
      launch(false);
    }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) tryPreview();
      else if (!stage.hidden) preview.pause();
    }).observe(stage);
  }

  $('#film-description').textContent = media.video?.description || '';
  return (today, previous) => {
    const active = today && Boolean(media.video);
    $('#home').classList.toggle('celebrating', active);
    $('#greeting > span').textContent = fill(today ? copy.birthdayGreeting : copy.greeting);
    $('#punctuation').textContent = today ? '!' : ',';
    $('.introduction').textContent = fill(active ? copy.birthdayIntro : copy.introduction);
    stage.hidden = reveal.hidden = !active;
    pending = active && !motion.matches;
    if (!active) {
      if (preview.hasAttribute('src')) {
        preview.pause();
        preview.removeAttribute('src');
        preview.removeAttribute('poster');
        preview.load();
      }
      return;
    }
    preview.muted = true;
    if (media.video.poster) preview.poster = media.video.poster;
    preview.src = media.video.src;
    // Move from the last second of the countdown to the film without interrupting a letter.
    const atCountdown = $('#birthday').getBoundingClientRect().top < innerHeight / 2;
    if (previous === false && atCountdown && !document.querySelector('dialog[open]')) {
      $('#home').scrollIntoView({ behavior: 'instant' });
    }
    label();
    tryPreview();
  };
};
