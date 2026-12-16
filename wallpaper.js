(() => {
  const backgrounds = [
    { id: "twilight", name: "Phố hoàng hôn", poster: "assets/twilight.png" },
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
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-width: 760px), (max-height: 500px) and (pointer: coarse)");
  const poster = item => item.poster || `assets/wallpapers/${item.id}.webp`;
  let selected = backgrounds[0];
  let current;

  try {
    const saved = localStorage.getItem(storageKey);
    selected = backgrounds.find(item => item.id === saved) || selected;
  } catch {
    // A blocked storage API only limits the choice to this visit.
  }

  function display(item) {
    current = item;
    const isVideo = item.id !== "twilight";
    wallpaper.classList.toggle("has-video", isVideo);
    wallpaper.style.setProperty("--poster", `url("${poster(item)}")`);
    wallpaper.style.setProperty("--focus", item.focus || "50%");

    // Only the current wallpaper gets a video source. Its poster stays behind
    // the player for reduced motion, slow networks or blocked autoplay.
    if (!isVideo || reduceMotion.matches) {
      video.removeAttribute("src");
      video.load();
      video.hidden = true;
      return;
    }
    const compact = mobile.matches || navigator.connection?.saveData;
    const suffix = compact && item.id !== "ocean" ? "-mobile" : "";
    video.hidden = false;
    video.muted = true;
    video.src = `assets/wallpapers/${item.id}${suffix}.mp4`;
    video.play().catch(() => {
      if (current === item && video.paused) video.hidden = true;
    });
  }

  function showPicker() {
    picker.hidden = false;
    preview.hidden = true;
    gallery.classList.remove("previewing");
    gallery.setAttribute("aria-labelledby", "gallery-title");
    for (const button of grid.children) {
      button.setAttribute("aria-pressed", button.value === selected.id);
    }
    if (!gallery.open) gallery.showModal();
    grid.querySelector(`[value="${current.id}"]`).focus();
    if (current !== selected) display(selected);
  }

  function previewItem(item) {
    picker.hidden = true;
    preview.hidden = false;
    preview.querySelector("span").textContent = item.name;
    gallery.classList.add("previewing");
    gallery.setAttribute("aria-labelledby", "preview-name");
    if (item !== current) display(item);
    preview.querySelector(".apply").focus();
  }

  for (const item of backgrounds) {
    const button = document.createElement("button");
    const thumbnail = new Image();
    const label = document.createElement("span");
    thumbnail.loading = "lazy";
    thumbnail.alt = "";
    thumbnail.src = poster(item);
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
  preview.querySelector(".apply").onclick = () => {
    selected = current;
    try {
      localStorage.setItem(storageKey, selected.id);
    } catch {
      // Keep the active wallpaper even if the browser disallows storage.
    }
    gallery.close();
  };
  gallery.onclose = () => {
    if (current !== selected) display(selected);
  };
  gallery.onclick = event => {
    if (event.target === gallery && !picker.hidden) gallery.close();
  };
  reduceMotion.addEventListener("change", () => display(current));
  display(selected);
})();
