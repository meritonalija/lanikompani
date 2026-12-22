(() => {
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = t => Math.max(0, Math.min(1, t));

  // Keep native horizontal gestures and drive the same strip with page scroll.
  const gallery = one("#koleksioni");
  const stage = one(".gallery-stage");
  const strip = one(".filmstrip");
  const slides = all(".slide");
  const turns = all(".portfolio [data-turn]");
  const counter = one(".folio");
  // Follow the same layout height as the CSS. A toolbar or keyboard resize
  // must not insert/remove whole sections of scroll travel above the reader.
  function sceneHeight() {
    return parseFloat(document.documentElement.style.getPropertyValue("--scene-height")) || innerHeight;
  }
  function hasRoom() {
    return sceneHeight() >= (innerWidth >= 480 ? 300 : 480);
  }
  let room = hasRoom();
  let selected = -1;
  let positions = [];
  let step = 0;
  let writtenX = 0;
  function measureStrip() {
    const start = slides[0].offsetLeft;
    const limit = strip.scrollWidth - strip.clientWidth;
    positions = slides.map(item => Math.min(limit, item.offsetLeft - start));
    const pin = room && !motion.matches && limit > 0;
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

  // One lightweight sheet covers the whole movement while the full-resolution
  // WebPs arrive. A slow packet never blocks a later frame or changes the layout.
  const lock = one(".locking");
  const lockStage = one(".lock-stage");
  const lockCanvas = one(".lock-visual canvas");
  const lockCtx = lockCanvas.getContext("2d", { alpha: false });
  const views = 120, perPacket = 15;
  const packets = new Map(), ready = new Map(), decoding = new Set();
  const failed = new Set();
  let sheet, sheetReady = false, canTrack = false, nearLock = false;
  let settling = 0;
  let wanted = -1, direction = 1, shown = 0, sharp = true;
  let plan = [], progressFrame = NaN, lastTick = 0;

  function loadSheet() {
    if (sheet) return;
    const image = new Image();
    sheet = image;
    image.decoding = "async";
    image.src = "lock-scrub.webp";
    image.decode().then(() => {
      if (image !== sheet) return;
      sheetReady = true;
      schedule();
    }, () => {
      // The original frames can also play independently.
      if (sheet === image) sheet = null;
    });
  }

  async function fetchPacket(index) {
    if (index < 0 || index >= views / perPacket || packets.has(index)) return;
    packets.set(index, null);
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch("lock-" + index + ".bin");
        if (!response.ok) throw new Error(response.statusText);
        const bytes = await response.arrayBuffer();
        const offsets = new Uint32Array(bytes, 0, perPacket + 1);
        if (offsets[perPacket] !== bytes.byteLength) throw new Error("Incomplete frames");
        const data = new Blob([bytes]);
        const frames = Array.from(offsets.slice(0, -1), (start, i) =>
          data.slice(start, offsets[i + 1], "image/webp"));
        packets.set(index, frames);
        decodeAhead();
        return;
      } catch {
        if (!nearLock || !canTrack) break;
      }
    }
    // Keep the motion sheet and the sticky section if the connection drops.
    // Try the original frames again on the next visit to this section.
    packets.set(index, false);
  }

  async function decodeLock(blob) {
    if (window.createImageBitmap) {
      try { return await createImageBitmap(blob); }
      catch { /* Older WebKit can decode the same WebP as an image. */ }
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

  // Only two decoders may run at once. Completion populates the cache, never
  // the canvas, so a late frame cannot overwrite a more recent scroll position.
  function decodeAhead() {
    if (settling) return;
    for (const id of plan) {
      if (decoding.size >= 2) return;
      if (ready.has(id) || decoding.has(id) || failed.has(id)) continue;
      const frames = packets.get(Math.floor((id - 1) / perPacket));
      if (!frames) continue;
      decoding.add(id);
      decodeLock(frames[(id - 1) % perPacket]).then(view => {
        if (plan.includes(id)) {
          ready.set(id, view);
          if (wanted === id) schedule();
        } else view.close?.();
      }, () => failed.add(id)).finally(() => {
        decoding.delete(id);
        decodeAhead();
      });
    }
  }

  function planFrames(id) {
    if (wanted === id) return;
    if (wanted >= 0) direction = Math.sign(id - wanted);
    else direction = id === views ? -1 : 1;
    wanted = id;
    // On a fast fling use a consistent resolution instead of alternating
    // between sharp and soft views. The sheet still follows every paint.
    const fast = sheetReady && id > 0 && id < views && (settling || !ready.has(id));
    clearTimeout(settling);
    settling = fast ? setTimeout(() => {
      settling = 0;
      decodeAhead();
      schedule();
    }, 80) : 0;
    // Keep nearby frames in both directions, with a bias toward the swipe.
    plan = [0, 1, 2, -1, 3, -2].map(d => id + d * direction)
      .filter(n => n > 0 && n <= views);
    for (const [n, view] of ready) {
      if (!plan.includes(n)) {
        view.close?.();
        ready.delete(n);
      }
    }
    const i = Math.max(0, Math.floor((id - 1) / perPacket));
    fetchPacket(i);
    fetchPacket(i + direction);
    fetchPacket(i - direction);
    decodeAhead();
  }

  function releaseLock() {
    clearTimeout(settling);
    settling = 0;
    plan = [];
    wanted = -1;
    progressFrame = NaN;
    for (const view of ready.values()) view.close?.();
    ready.clear();
    failed.clear();
    for (const [i, frames] of packets) if (frames === false) packets.delete(i);
    sheet = null;
    sheetReady = false;
  }

  function setLockMode() {
    canTrack = !!lockCtx && !motion.matches && room;
    lock.classList.toggle("has-travel", canTrack);
    if (!canTrack) {
      lockCanvas.hidden = true;
      shown = 0;
      releaseLock();
    } else if (nearLock) loadSheet();
    schedule();
  }

  new IntersectionObserver(entries => {
    nearLock = entries[entries.length - 1].isIntersecting;
    if (nearLock && canTrack) {
      one(".lock-visual img").loading = "eager";
      loadSheet();
    } else releaseLock();
    schedule();
  }, { rootMargin: "1700px 0px" }).observe(lock);

  function paintLock(id) {
    planFrames(id);
    if (shown === id && sharp) return;
    if (!id) {
      lockCanvas.hidden = true;
      shown = 0;
      sharp = true;
      return;
    }
    const view = !settling && ready.get(id);
    if (view) {
      lockCtx.drawImage(view, 0, 0);
    } else if (shown !== id && sheetReady) {
      const cell = sheet.naturalWidth / 10;
      const x = (id - 1) % 10, y = Math.floor((id - 1) / 10);
      lockCtx.drawImage(sheet, x * cell, y * cell, cell, cell,
        0, 0, lockCanvas.width, lockCanvas.height);
    } else return;
    shown = id;
    sharp = !!view;
    lockCanvas.hidden = false;
  }

  function trackLock(changes, now) {
    if (!canTrack || !nearLock) return;
    const rect = lock.getBoundingClientRect();
    const travel = Math.max(1, rect.height - lockStage.offsetHeight);
    const target = clamp(-rect.top / travel) * views;
    const elapsed = now - lastTick;
    lastTick = now;
    // Soften wheel steps without capturing gestures or replaying skipped frames.
    if (!Number.isFinite(progressFrame) || elapsed > 100 || Math.abs(target - progressFrame) > 28 ||
        rect.bottom < 0 || rect.top > innerHeight) {
      progressFrame = target;
    } else {
      progressFrame += (target - progressFrame) * (1 - Math.exp(-elapsed / 32));
      if (Math.abs(target - progressFrame) < .08) progressFrame = target;
      else schedule();
    }
    const id = Math.round(progressFrame);
    changes.push(() => paintLock(id));
  }

  lockCanvas.addEventListener("contextlost", () => { lockCanvas.hidden = true; });
  lockCanvas.addEventListener("contextrestored", () => {
    shown = 0;
    schedule();
  });

  const progress = one(".scroll-progress");
  const quick = one(".quick-whatsapp");
  // Reveal the shortcut once it fits entirely over the first product section.
  const products = one("#profilet");
  let quickVisible = false;
  const sections = new Set();
  let frame = 0;
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function paint(now) {
    frame = 0;
    const vh = sceneHeight();
    const max = document.documentElement.scrollHeight - innerHeight;
    const changes = [];
    trackStrip(changes);
    trackLock(changes, now);
    const showQuick = products.getBoundingClientRect().top <= innerHeight - 96;
    if (quickVisible !== showQuick) {
      quickVisible = showQuick;
      changes.push(() => quick.classList.toggle("below-intro", showQuick));
    }
    for (const node of sections) {
      if (node === lock || motion.matches) continue;
      const rect = node.getBoundingClientRect();
      const travelled = clamp((vh - rect.top) / (vh + rect.height));
      const enter = clamp((vh - rect.top) / Math.min(rect.height, vh * .73));
      changes.push(() => {
        node.style.setProperty("--pan", travelled.toFixed(4));
        node.style.setProperty("--arrive", (1 - enter).toFixed(4));
      });
    }
    progress.style.visibility = sections.has(lock) ? "hidden" : "";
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
  motion.addEventListener("change", setLockMode);
  measureStrip();
  const galleryResize = new ResizeObserver(measureStrip);
  galleryResize.observe(stage);
  galleryResize.observe(strip);
  addEventListener("scroll", schedule, {passive:true});
  addEventListener("resize", () => {
    const nextRoom = hasRoom();
    if (nextRoom !== room) {
      room = nextRoom;
      setLockMode();
      measureStrip();
    }
    schedule();
  });
  new ResizeObserver(schedule).observe(document.body);
  motion.addEventListener("change", measureStrip);
  schedule();
})();
