// Wishes and the optional family album share the same accessible full-screen viewer.
globalThis.setupGallery = function setupGallery(collections, openDialog) {
  const viewer = document.querySelector('#viewer');
  const frame = viewer.querySelector('#frame');
  const previous = viewer.querySelector('#previous');
  const next = viewer.querySelector('#next');
  let items;
  let current;
  let touch;

  // Keep the prints out of the initial request queue until they approach the viewport.
  const queue = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      queue.unobserve(target);
      target.src = target.dataset.src;
      delete target.dataset.src;
    }
  }, { rootMargin: '140px 0px' }) : null;

  function imageFor(item, thumbnail) {
    const image = new Image();
    image.alt = item.alt;
    image.decoding = 'async';
    if (thumbnail) {
      image.loading = 'lazy';
      image.fetchPriority = 'low';
      image.style.objectPosition = item.position || 'center';
    }
    image.addEventListener('error', () => {
      if (image.dataset.preview) {
        delete image.dataset.preview;
        image.src = item.src;
        return;
      }
      const fallback = document.createElement('span');
      fallback.className = 'unavailable';
      fallback.textContent = 'Image unavailable · ' + item.alt;
      image.replaceWith(fallback);
    });
    if (thumbnail && item.thumb) image.dataset.preview = 'true';
    const src = (thumbnail && item.thumb) || item.src;
    if (thumbnail && queue) {
      image.dataset.src = src;
      queue.observe(image);
    } else {
      image.src = src;
    }
    return image;
  }

  function show(index) {
    current = (index + items.length) % items.length;
    const item = items[current];
    frame.replaceChildren(imageFor(item, false));
    viewer.querySelector('#print-title').textContent = item.title;
    viewer.querySelector('#caption').textContent = item.caption;
    viewer.querySelector('#counter').textContent = (current + 1) + ' / ' + items.length;
    previous.hidden = next.hidden = items.length === 1;
  }

  for (const [id, entries] of Object.entries(collections)) {
    if (!entries.length) continue;
    const section = document.getElementById(id);
    section.hidden = false;
    document.querySelector('nav a[href="#' + id + '"]').hidden = false;
    const prints = section.querySelector('.prints');
    entries.forEach((item, index) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'print';
      card.setAttribute('aria-haspopup', 'dialog');
      const image = document.createElement('span');
      image.className = 'image';
      image.append(imageFor(item, true));
      const title = document.createElement('strong');
      title.textContent = item.title;
      const caption = document.createElement('span');
      caption.textContent = item.caption;
      card.append(image, title, caption);
      card.addEventListener('click', () => {
        items = entries;
        show(index);
        openDialog(viewer, card);
      });
      prints.append(card);
    });
  }

  previous.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') previous.click();
    if (event.key === 'ArrowRight') next.click();
  });
  frame.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  frame.addEventListener('touchend', event => {
    if (!touch || event.touches.length) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - touch.clientX;
    if (Math.abs(dx) > Math.max(45, Math.abs(end.clientY - touch.clientY))) {
      show(current + (dx < 0 ? 1 : -1));
    }
    touch = null;
  }, { passive: true });
  viewer.addEventListener('close', () => frame.replaceChildren());
};
