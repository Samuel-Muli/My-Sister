(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const { name, copy, photos, cover, wishes, media, birthday, letter, showMilliseconds } = window.gift;
  const fill = text => text.replaceAll('{name}', () => name);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 800px)');
  const menu = $('.menu');
  const nav = $('#links');

  function personalize() {
    document.title = fill(copy.title);
    $('meta[name="description"]').content = copy.description;
    $('#name').textContent = name;
    $('h1 em').style.setProperty('--letters', Math.max(8, name.length));
    all('[data-copy]').forEach(el => { el.textContent = fill(copy[el.dataset.copy]); });
    for (const line of letter) {
      const paragraph = document.createElement('p');
      paragraph.textContent = fill(line);
      $('#writing').append(paragraph);
    }

    const art = $('#art');
    const image = art.querySelector('img');
    const [mobile, small] = art.querySelectorAll('source:not([type])');
    const compact = art.querySelector('source[type="image/avif"]') || document.createElement('source');
    function setCover(entry) {
      art.classList.toggle('portrait', entry !== cover);
      if (entry.mobileAvif) {
        compact.type = 'image/avif';
        compact.media = mobile.media;
        if (compact.srcset !== entry.mobileAvif) compact.srcset = entry.mobileAvif;
        if (!compact.isConnected) mobile.before(compact);
      } else {
        compact.remove();
      }
      if (mobile.srcset !== (entry.mobile || entry.src)) mobile.srcset = entry.mobile || entry.src;
      if (small.srcset !== (entry.small || entry.src)) small.srcset = entry.small || entry.src;
      if (image.getAttribute('src') !== entry.src) image.src = entry.src;
      image.alt = entry.alt;
      image.style.objectPosition = entry.position || '';
    }
    image.addEventListener('error', () => {
      if (compact.isConnected && image.currentSrc.endsWith(compact.srcset)) {
        compact.remove(); // Retry the same crop in JPEG.
      } else if (art.classList.contains('portrait')) {
        setCover(cover);
      } else {
        art.hidden = true;
      }
    });
    setCover(photos[0] || cover);
    if (image.complete && !image.naturalWidth) image.dispatchEvent(new Event('error'));
    for (const element of [$('#seal'), nav, $('.tools'), $('.actions'), $('#birthday')]) {
      element.hidden = false;
    }
  }

  function toggleMenu(expanded) {
    menu.setAttribute('aria-expanded', String(expanded));
    nav.classList.toggle('expanded', expanded);
  }

  function navigation() {
    menu.addEventListener('click', () => {
      const open = !nav.classList.contains('expanded');
      toggleMenu(open);
      if (open) nav.querySelector('a').focus();
    });
    document.addEventListener('click', event => {
      if (!menu.contains(event.target)) toggleMenu(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && nav.classList.contains('expanded')) {
        toggleMenu(false);
        menu.focus();
      }
    });
    document.addEventListener('focusin', event => {
      if (!nav.contains(event.target) && event.target !== menu) toggleMenu(false);
    });
    narrow.addEventListener('change', () => toggleMenu(false));

    const links = all('nav a:not([hidden])');
    const sections = links.map(link => $(link.hash));
    let active;
    let queued = false;
    function update() {
      queued = false;
      const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      let index = 0;
      sections.forEach((section, i) => {
        if (atEnd || section.getBoundingClientRect().top <= innerHeight * 0.38) index = i;
      });
      if (links[index] !== active) {
        active?.removeAttribute('aria-current');
        active = links[index];
        active.setAttribute('aria-current', 'location');
      }
    }
    function schedule() {
      if (!queued) requestAnimationFrame(update);
      queued = true;
    }
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    update();
    if (!motion.matches && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('arrive');
          observer.unobserve(entry.target);
        }
      }, { threshold: 0.08 });
      all('.print, .collection h2, .cake').forEach(element => observer.observe(element));
    }
  }

  function openDialog(dialog, trigger) {
    const back = narrow.matches && nav.contains(trigger) ? menu : trigger;
    toggleMenu(false);
    dialog.showModal();
    dialog.scrollTop = 0;
    dialog.addEventListener('close', () => back.focus({ preventScroll: true }), { once: true });
  }

  function players() {
    const pause = setupMusic($('#music'), $('#track'), $('#progress'), $('#audio-status'));
    const dialog = $('#media');
    const slot = $('#player');
    const external = $('#external');
    all('[data-player]').forEach(button => {
      const item = media[button.dataset.player];
      if (!item) {
        button.hidden = true;
        return;
      }
      button.querySelector('span').textContent = item.title;
      button.addEventListener('click', () => {
        pause();
        $('#media-title').textContent = item.title;
        external.textContent = 'Open on ' + item.site + ' (new tab)';
        external.href = item.link;
        const frame = document.createElement('iframe');
        frame.title = item.title + ' on ' + item.site;
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        frame.allow = 'fullscreen; picture-in-picture; encrypted-media';
        frame.className = button.dataset.player;
        frame.src = item.player;
        slot.replaceChildren(frame);
        openDialog(dialog, button);
      });
    });
    dialog.addEventListener('close', () => slot.replaceChildren());
    window.addEventListener('pagehide', () => dialog.close());
  }

  function birthdayClock() {
    const units = all('#clock b');
    let celebrating;
    let timeout;
    function tick() {
      clearTimeout(timeout);
      if (document.hidden) return;
      const now = new Date();
      const fine = Boolean(showMilliseconds) && !motion.matches;
      const state = birthdayAt(now, birthday, fine);
      if ($('#fractions').hidden === fine) {
        $('#fractions').hidden = !fine;
        $('#clock').classList.toggle('fine', fine);
      }
      if (celebrating !== state.celebrating) {
        celebrating = state.celebrating;
        $('#clock').hidden = celebrating;
        $('#occasion').textContent = fill(celebrating ? copy.celebration : copy.birthdayHeading);
        $('#birthday').classList.toggle('today', celebrating);
        const date = state.date.toLocaleDateString('en-GB', { day: '2-digit', month: 'long' });
        all('[data-date]').forEach(el => { el.textContent = date; });
      }
      if (!celebrating) {
        state.parts.forEach((value, i) => {
          const label = String(value).padStart(i === 4 ? 3 : 2, '0');
          if (units[i].textContent !== label) units[i].textContent = label;
        });
      }
      const interval = celebrating ? 60000 : (fine ? 100 : 1000);
      timeout = setTimeout(tick, interval - now.getTime() % interval);
    }
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('pageshow', tick);
    window.addEventListener('pagehide', () => clearTimeout(timeout));
    tick();
  }

  function candles() {
    const cake = $('.cake');
    const button = $('#blow');
    button.addEventListener('click', () => {
      const out = cake.classList.toggle('out');
      button.textContent = out ? 'Relight the candles' : 'Make a wish';
      $('#blessing').textContent = out ? fill(copy.wishMade) : '';
      cake.querySelector('svg').setAttribute('aria-label', out ? 'Candles blown out' : 'Three lit birthday candles');
      cake.querySelectorAll('i').forEach(spark => spark.remove());
      if (!out || motion.matches || !cake.animate) return;
      for (let i = 0; i < 24; i++) {
        const petal = document.createElement('i');
        const angle = i * Math.PI / 12;
        const x = Math.cos(angle) * (i % 2 ? 125 : 99);
        const y = Math.sin(angle) * 79;
        cake.append(petal);
        const flight = petal.animate([
          { transform: 'scale(0.1)', opacity: 0 },
          { opacity: 1, offset: 0.15 },
          { transform: 'translate(' + x + 'px,' + y + 'px) rotate(250deg)', opacity: 0 }
        ], { duration: 1300, delay: (i % 4) * 65, easing: 'ease-out' });
        flight.onfinish = () => petal.remove();
      }
    });
  }

  personalize();
  all('[data-letter]').forEach(button => {
    button.addEventListener('click', () => openDialog($('#letter'), button));
  });
  all('dialog').forEach(dialog => {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  });
  setupGallery({ wishes, memories: photos }, openDialog);
  navigation();
  players();
  birthdayClock();
  candles();
})();
