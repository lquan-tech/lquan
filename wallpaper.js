(() => {
  const backgrounds = [
    { id: "twilight", name: "Phố hoàng hôn", poster: "assets/twilight.png", focus: "83%" },
    { id: "kiana", name: "Kiana", focus: "67%" },
    { id: "aha", name: "Góc vẽ · Aha", focus: "43%" },
    { id: "camp", name: "Lửa trại", focus: "60%" },
    { id: "acheron", name: "Acheron", focus: "26%" },
    { id: "ocean", name: "Biển sao" }
  ];
  const storageKey = "lquan.wallpaper";
  const wallpaper = document.querySelector(".wallpaper");
  const video = wallpaper.querySelector("video");
  const menu = document.querySelector("#desktop-menu");
  const gallery = document.querySelector("#gallery");
  const grid = gallery.querySelector(".wallpaper-grid");
  const picker = gallery.querySelector(".picker");
  const preview = gallery.querySelector(".preview-bar");
  const apply = preview.querySelector(".apply");
  const devices = picker.querySelectorAll('input[name="device"]');
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-width: 760px), (max-height: 500px) and (pointer: coarse)");
  const poster = item => item.poster || `assets/wallpapers/${item.id}.webp`;
  const screenType = () => mobile.matches ? "mobile" : "pc";
  const selected = { mobile: backgrounds[0], pc: backgrounds[0] };
  let category = screenType();
  let candidate;

  try {
    const legacy = localStorage.getItem(storageKey);
    for (const type of Object.keys(selected)) {
      const saved = localStorage.getItem(`${storageKey}.${type}`) || legacy;
      selected[type] = backgrounds.find(item => item.id === saved) || backgrounds[0];
    }
  } catch {
    // A blocked storage API only limits the choice to this visit.
  }

  function display() {
    const type = candidate ? category : screenType();
    const item = candidate || selected[type];
    const framed = type !== screenType();
    wallpaper.dataset.frame = framed ? type : "";
    if (candidate) {
      apply.textContent = framed ? (type === "pc" ? "Lưu cho PC" : "Lưu cho di động") : "Áp dụng";
    }
    const isVideo = item.id !== "twilight";
    wallpaper.classList.toggle("has-video", isVideo);
    wallpaper.style.setProperty("--poster", `url("${poster(item)}")`);
    wallpaper.style.setProperty("--focus", item.focus || "50%");

    // Only the current wallpaper gets a video source. Its poster stays behind
    // the player for reduced motion, slow networks or blocked autoplay.
    if (!isVideo || reduceMotion.matches) {
      if (video.hasAttribute("src")) {
        video.removeAttribute("src");
        video.load();
      }
      video.hidden = true;
      return;
    }
    const compact = type === "mobile" || navigator.connection?.saveData;
    const suffix = compact && item.id !== "ocean" ? "-mobile" : "";
    const src = `assets/wallpapers/${item.id}${suffix}.mp4`;
    if (video.getAttribute("src") === src && !video.paused) return;
    video.hidden = false;
    video.muted = true;
    video.src = src;
    video.play().catch(() => {
      if (video.getAttribute("src") === src && video.paused) video.hidden = true;
    });
  }

  function selectCategory(type) {
    category = type;
    grid.dataset.device = type;
    for (const input of devices) input.checked = input.value === type;
    for (const button of grid.children) {
      button.setAttribute("aria-pressed", button.value === selected[type].id);
    }
  }
  for (const input of devices) input.onchange = () => selectCategory(input.value);

  function showPicker() {
    const focusItem = candidate;
    candidate = null;
    picker.hidden = false;
    preview.hidden = true;
    gallery.classList.remove("previewing");
    gallery.setAttribute("aria-labelledby", "gallery-title");
    if (!gallery.open) {
      selectCategory(screenType());
      gallery.showModal();
    }
    const focused = focusItem || selected[category];
    grid.querySelector(`[value="${focused.id}"]`).focus();
    if (focusItem) display();
  }

  function previewItem(item) {
    candidate = item;
    picker.hidden = true;
    preview.hidden = false;
    preview.querySelector("span").textContent = item.name;
    gallery.classList.add("previewing");
    gallery.setAttribute("aria-labelledby", "preview-name");
    display();
    apply.focus();
  }

  for (const item of backgrounds) {
    const button = document.createElement("button");
    const thumbnail = new Image();
    const label = document.createElement("span");
    thumbnail.loading = "lazy";
    thumbnail.alt = "";
    thumbnail.src = poster(item);
    thumbnail.style.setProperty("--focus", item.focus || "50%");
    label.textContent = item.name;
    button.value = item.id;
    button.append(thumbnail, label);
    button.onclick = () => previewItem(item);
    grid.append(button);
  }

  document.querySelector("main").addEventListener("contextmenu", event => {
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    menu.showPopover();
    const x = Math.min(event.clientX, innerWidth - menu.offsetWidth - 6);
    const y = Math.min(event.clientY, innerHeight - menu.offsetHeight - 6);
    menu.style.left = `${Math.max(6, x)}px`;
    menu.style.top = `${Math.max(6, y)}px`;
    menu.querySelector("button").focus({ preventScroll: true });
  });

  for (const button of document.querySelectorAll(".open-gallery")) {
    button.onclick = () => {
      button.closest("[popover]")?.hidePopover();
      showPicker();
    };
  }
  picker.querySelector(".close-window").onclick = () => gallery.close();
  preview.querySelector(".back").onclick = showPicker;
  preview.querySelector(".cancel").onclick = () => gallery.close();
  apply.onclick = () => {
    selected[category] = candidate;
    try {
      localStorage.setItem(`${storageKey}.${category}`, candidate.id);
    } catch {
      // Keep the active wallpaper even if the browser disallows storage.
    }
    gallery.close();
  };
  gallery.onclose = () => {
    candidate = null;
    display();
  };
  gallery.onclick = event => {
    if (event.target === gallery && !picker.hidden) gallery.close();
  };
  mobile.addEventListener("change", () => {
    if (!candidate) selectCategory(screenType());
    display();
  });
  reduceMotion.addEventListener("change", display);
  display();
})();
