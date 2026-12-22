(() => {
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = t => Math.max(0, Math.min(1, t));

  // Localise accessible labels without replacing buttons or losing focus.
  const labels = all("[data-label-en], [data-alt-en]").map(node => {
    const attr = node.hasAttribute("data-label-en") ? "aria-label" : "alt";
    return { node, attr, sq: node.getAttribute(attr), en: node.dataset.labelEn || node.dataset.altEn };
  });
  function localise() {
    const en = document.documentElement.lang === "en";
    labels.forEach(item => item.node.setAttribute(item.attr, en ? item.en : item.sq));
  }
  localise();
  document.addEventListener("languagechange", localise);

  // Keep native horizontal gestures and drive the same strip with page scroll.
  const gallery = one("#koleksioni");
  const stage = one(".gallery-stage");
  const strip = one(".filmstrip");
  const slides = all(".slide");
  const turns = all(".portfolio [data-turn]");
  const counter = one(".folio");
  const roomForGallery = matchMedia("(min-height: 480px), (min-width: 480px) and (min-height: 300px)");
  let selected = -1;
  let positions = [];
  let step = 0;
  let writtenX = 0;
  function measureStrip() {
    const start = slides[0].offsetLeft;
    const limit = strip.scrollWidth - strip.clientWidth;
    positions = slides.map(item => Math.min(limit, item.offsetLeft - start));
    const pin = roomForGallery.matches && !motion.matches && limit > 0;
    gallery.classList.toggle("tracking", pin);
    step = pin ? Math.round(Math.min(positions[1] * 1.1, stage.clientHeight * .48, 520)) : 0;
    gallery.style.setProperty("--gallery-run", step * (slides.length - 1) + "px");
    writtenX = strip.scrollLeft;
    schedule();
    readStrip();
  }
  // Slow down at each photo. Progress is reversible, with no wheel or touch capture.
  function trackStrip(changes) {
    if (!step) return;
    const last = slides.length - 1;
    const position = clamp(-gallery.getBoundingClientRect().top / (step * last)) * last;
    const i = Math.min(Math.floor(position), last - 1);
    const blend = (1 - Math.cos(Math.PI * (position - i))) / 2;
    const x = positions[i] + (positions[i + 1] - positions[i]) * blend;
    if (Math.abs(x - writtenX) < .5) return;
    changes.push(() => { strip.scrollLeft = writtenX = x; });
  }
  function seekGallery(position, behavior) {
    const top = scrollY + gallery.getBoundingClientRect().top + step * position;
    window.scrollTo({top, behavior});
  }
  function onStripScroll() {
    readStrip();
    const x = strip.scrollLeft;
    // Only a native swipe or trackpad movement needs to update the page position.
    if (!step || Math.abs(x - writtenX) < 1.5 || x < 0 || x > positions.at(-1)) return;
    // A resize or a sideways gesture outside the pinned range mustn't pull the page here.
    if (Math.abs(stage.getBoundingClientRect().top) > 1) return;
    const i = positions.findIndex((p, n) => n > 0 && p >= x) - 1;
    if (i < 0) return;
    const blend = clamp((x - positions[i]) / (positions[i + 1] - positions[i]));
    writtenX = x;
    seekGallery(i + Math.acos(1 - 2 * blend) / Math.PI, "instant");
  }
  function readStrip() {
    const x = strip.scrollLeft;
    const index = positions.reduce((a, p, i) =>
      Math.abs(p - x) < Math.abs(positions[a] - x) ? i : a, 0);
    if (selected === index) return;
    selected = index;
    const digits = n => String(n).padStart(2, "0");
    counter.textContent = digits(index + 1) + " / " + digits(slides.length);
    turns[0].disabled = index === 0;
    turns[1].disabled = index === slides.length - 1;
  }
  function moveTo(i, animate = true) {
    if (i < 0 || i >= slides.length) return;
    const behavior = animate && !motion.matches ? "smooth" : "instant";
    if (step) seekGallery(i, behavior);
    else strip.scrollTo({left: positions[i], behavior});
  }
  strip.addEventListener("scroll", onStripScroll, { passive: true });
  turns.forEach(btn => btn.addEventListener("click", () => moveTo(selected + Number(btn.dataset.turn))));
  strip.addEventListener("keydown", e => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const i = slides.indexOf(e.target) + (e.key === "ArrowRight" ? 1 : -1);
    if (slides[i]) {
      slides[i].focus({ preventScroll: true });
      moveTo(i);
    }
  });
  strip.addEventListener("focusin", e => {
    if (e.target.matches(":focus-visible")) moveTo(slides.indexOf(e.target));
  });

  // One accessible viewer for the two catalogue photos and the collection.
  const dialog = one("#galleryDialog");
  const photo = dialog.querySelector("img");
  const caption = dialog.querySelector(".photo-name");
  let current, group;
  function displayPhoto(button) {
    current = button;
    photo.alt = button.querySelector("img").alt;
    photo.src = button.dataset.gallery;
    caption.textContent = button.querySelector(".slide-title")?.textContent ||
      button.closest("article").querySelector("h3").textContent;
  }
  function advance(dir) {
    displayPhoto(group[(group.indexOf(current) + dir + group.length) % group.length]);
  }
  document.addEventListener("click", event => {
    const btn = event.target.closest("[data-gallery]");
    if (!btn) return;
    group = slides.includes(btn) ? slides : all("#profileCards [data-gallery]");
    displayPhoto(btn);
    dialog.showModal();
  });
  dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
    const control = event.target.closest("[data-turn]");
    if (control) advance(Number(control.dataset.turn));
  });
  dialog.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      advance(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
  let finger;
  photo.addEventListener("touchstart", e => {
    finger = e.touches.length === 1 ? e.touches[0] : null;
  }, { passive: true });
  photo.addEventListener("touchend", e => {
    if (!finger || window.visualViewport?.scale > 1) return;
    const dx = e.changedTouches[0].clientX - finger.clientX;
    const dy = e.changedTouches[0].clientY - finger.clientY;
    if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) advance(dx < 0 ? 1 : -1);
    finger = null;
  }, { passive: true });
  dialog.addEventListener("close", () => {
    if (group === slides && current !== slides[selected]) moveTo(slides.indexOf(current), false);
    current.focus({ preventScroll: true });
  });

  // All copy stays visible without JS. Start a reveal only on entry.
  const entrance = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      if (!motion.matches && !target.matches(":focus-within")) {
        target.classList.add("arriving");
        target.addEventListener("animationend", () => target.classList.remove("arriving"), {once:true});
      }
      entrance.unobserve(target);
    }
  });
  all("[data-enter]").forEach(node => entrance.observe(node));

  // Each packet holds 15 consecutive WebPs and a table of byte offsets.
  // Only the requested view is decoded. Fast swipes skip unneeded frames.
  const lock = one(".locking");
  const lockStage = one(".lock-stage");
  const lockCanvas = one(".lock-visual canvas");
  const lockCtx = lockCanvas.getContext("2d", {alpha: false});
  const lockNotes = all(".lock-captions p");
  const lockCounter = one(".lock-scale span");
  const lockRoom = matchMedia("(min-height:480px), (min-height:300px) and (min-width:480px)");
  const packets = new Map();
  const views = 120;
  const perPacket = 15;
  let requested = 0, shown = 0, decoding = false;
  let canTrack = false, nearLock = false, lastNote = -1;
  function labelLock(phase) {
    if (lastNote === phase) return;
    lastNote = phase;
    lockCounter.textContent = "0" + (phase + 1);
    lockNotes.forEach((p,i) => p.classList.toggle("current", i === phase));
  }
  function packet(index) {
    if (!packets.has(index)) {
      const task = fetch("lock-" + index + ".bin").then(async response => {
        if (!response.ok) throw new Error(response.statusText);
        const bytes = await response.arrayBuffer();
        const offsets = new Uint32Array(bytes, 0, perPacket + 1);
        if (offsets[perPacket] !== bytes.byteLength) throw new Error("Incomplete frames");
        const data = new Blob([bytes]);
        return Array.from(offsets.slice(0,-1), (start,i) => data.slice(start, offsets[i+1], "image/webp"));
      }).catch(() => {
        packets.delete(index);
        return null;
      });
      packets.set(index, task);
    }
    return packets.get(index);
  }
  function prepareLock() {
    if (!nearLock || !canTrack) return;
    const i = Math.max(0, Math.floor((requested - 1) / perPacket));
    packet(i);
    if (i < views / perPacket - 1) packet(i + 1);
    if (i > 0) packet(i - 1);
  }
  function setLockMode() {
    canTrack = !!lockCtx && !motion.matches && lockRoom.matches;
    lock.classList.toggle("has-travel", canTrack);
    if (!canTrack) {
      lockCanvas.hidden = true;
      requested = shown = 0;
      packets.clear();
    }
    if (canTrack) showLockFrame(shown);
    else labelLock(2);
    prepareLock();
    schedule();
  }
  new IntersectionObserver(([entry]) => {
    nearLock = entry.isIntersecting;
    prepareLock();
  }, {rootMargin: "1000px 0px"}).observe(lock);
  async function decodeLock(blob) {
    if (window.createImageBitmap) {
      try { return await createImageBitmap(blob); }
      catch { /* Use the browser's image decoder on older WebKit versions. */ }
    }
    const url = URL.createObjectURL(blob);
    try {
      const view = new Image();
      view.src = url;
      await view.decode();
      return view;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  function showLockFrame(id) {
    shown = id;
    lockCanvas.hidden = id === 0;
    labelLock(id < views * .4 ? 0 : id < views * .76 ? 1 : 2);
  }
  async function drawLock() {
    if (decoding || !canTrack || shown === requested) return;
    const id = requested;
    if (id === 0) {
      showLockFrame(0);
      return;
    }
    decoding = true;
    try {
      const frames = await packet(Math.floor((id - 1) / perPacket));
      if (!canTrack || requested !== id) return;
      if (!frames) throw new Error("Missing frames");
      const blob = frames[(id - 1) % perPacket];
      const view = await decodeLock(blob);
      try {
        if (canTrack && Math.abs(requested - id) < 8) {
          lockCtx.drawImage(view, 0, 0);
          showLockFrame(id);
        }
      } finally {
        view.close?.();
      }
    } catch {
      // A failed transfer still leaves a meaningful still and normal page scrolling.
      if (canTrack && requested === id) {
        canTrack = false;
        lock.classList.remove("has-travel");
        lockCanvas.hidden = true;
        one(".lock-visual img").src = "lock-closed.webp";
        labelLock(2);
      }
    } finally {
      decoding = false;
      if (canTrack && requested !== shown) drawLock();
    }
  }
  function trackLock(changes) {
    if (!canTrack) return;
    const rect = lock.getBoundingClientRect();
    const fraction = clamp(-rect.top / Math.max(1, rect.height - lockStage.offsetHeight));
    const id = Math.round(fraction * views);
    changes.push(() => {
      if (id === requested) return;
      requested = id;
      lock.style.setProperty("--travel", fraction.toFixed(4));
      prepareLock();
      drawLock();
    });
  }

  const progress = one(".scroll-progress");
  const quick = one(".quick-whatsapp");
  // Below the introduction, keep the fixed link clear of controls and text.
  const products = one("#profilet");
  let quickIsCompact = false;
  const sections = new Set();
  let frame = 0;
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function paint() {
    frame = 0;
    const vh = innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    const changes = [];
    trackStrip(changes);
    const compact = products.getBoundingClientRect().top < vh - 20;
    if (quickIsCompact !== compact) {
      quickIsCompact = compact;
      changes.push(() => quick.classList.toggle("below-intro", compact));
    }
    for (const node of sections) {
      if (node === lock) {
        trackLock(changes);
        continue;
      }
      if (motion.matches) continue;
      const rect = node.getBoundingClientRect();
      const travelled = clamp((vh - rect.top) / (vh + rect.height));
      const enter = clamp((vh - rect.top) / Math.min(rect.height, vh * .73));
      changes.push(() => {
        node.style.setProperty("--pan", travelled.toFixed(4));
        node.style.setProperty("--arrive", (1 - enter).toFixed(4));
      });
    }
    progress.style.transform = "scaleX(" + (max > 0 ? clamp(scrollY / max) : 0) + ")";
    changes.forEach(update => update());
  }
  const active = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting) sections.add(target);
      else sections.delete(target);
    }
    schedule();
  }, {rootMargin: "60px 0px"});
  all("[data-scene]").forEach(node => active.observe(node));
  setLockMode();
  lockRoom.addEventListener("change", setLockMode);
  motion.addEventListener("change", setLockMode);
  measureStrip();
  const galleryResize = new ResizeObserver(measureStrip);
  galleryResize.observe(stage);
  galleryResize.observe(strip);
  roomForGallery.addEventListener("change", measureStrip);
  addEventListener("scroll", schedule, {passive:true});
  addEventListener("resize", schedule);
  new ResizeObserver(schedule).observe(document.body);
  motion.addEventListener("change", measureStrip);
  schedule();
})();
