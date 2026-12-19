// A 32-second music-box loop. The buffer is made on the first press, with no network request.
globalThis.setupMusic = function setupMusic(button, track, slider, status) {
  const duration = 32;
  let context;
  let tune;
  let source;
  let startTime = 0;
  let offset = 0;
  let timer;
  let pending = false;
  slider.max = duration;

  function compose() {
    const rate = 22050;
    const buffer = context.createBuffer(1, rate * duration, rate);
    const samples = buffer.getChannelData(0);
    const melody = [
      76, 79, 83, 86, 84, 83, 79, 76, 74, 76, 79, 83, 81, 79, 76, 74,
      72, 76, 81, 84, 83, 81, 79, 76, 74, 79, 81, 83, 79, 76, 74, 71,
      76, 79, 84, 88, 86, 84, 83, 79, 78, 81, 86, 88, 86, 83, 81, 79,
      76, 79, 81, 84, 83, 79, 76, 74, 72, 76, 79, 83, 79, 76, 72
    ];
    const bass = [48, 55, 50, 55, 45, 52, 43, 50, 48, 55, 50, 55, 45, 52, 48, 55];
    function strike(note, time, gain) {
      const wave = 2 * Math.PI * 440 * 2 ** ((note - 69) / 12) / rate;
      for (let i = 0; i < 2 * rate; i++) {
        const attack = Math.min(1, i / 180);
        const decay = Math.exp(-4 * i / rate);
        const tone = Math.sin(wave * i) + 0.21 * decay * Math.sin(wave * i * 2.01);
        samples[(time * rate + i) % samples.length] += gain * attack * decay * tone;
      }
    }
    melody.forEach((note, i) => strike(note, i / 2, i % 4 ? 0.065 : 0.09));
    bass.forEach((note, i) => strike(note, i * 2, 0.085));
    return buffer;
  }

  function position() {
    return source ? (context.currentTime - startTime + offset) % duration : offset;
  }

  function display() {
    button.setAttribute('aria-pressed', String(Boolean(source)));
    button.querySelector('span').textContent = source ? 'Pause music' : 'Play music';
    track.hidden = !source;
  }

  function pause() {
    pending = false;
    if (!source) return;
    offset = position();
    source.stop();
    source.disconnect();
    source = null;
    clearInterval(timer);
    display();
  }

  function play() {
    source = context.createBufferSource();
    source.buffer = tune;
    source.loop = true;
    source.connect(context.destination);
    startTime = context.currentTime;
    source.start(0, offset);
    timer = setInterval(() => { slider.value = position(); }, 250);
    display();
  }

  button.addEventListener('click', async () => {
    if (source || pending) return pause();
    pending = true;
    try {
      context ??= new (window.AudioContext || window.webkitAudioContext)();
      await context.resume();
      if (!pending || document.hidden) return;
      tune ??= compose();
      play();
    } catch {
      pause();
      status.textContent = 'Music box unavailable. Try the birthday song below.';
      button.disabled = true;
    } finally {
      pending = false;
    }
  });
  slider.addEventListener('input', () => {
    const playing = Boolean(source);
    pause();
    offset = Number(slider.value) % duration;
    if (playing) play();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  window.addEventListener('pagehide', pause);
  return pause;
};
