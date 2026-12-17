(() => {
  const desktop = document.querySelector(".desktop-apps");
  const icons = [...desktop.children];
  const compact = matchMedia("(max-width: 979px)");
  const clamp = (value, max) => Math.max(0, Math.min(value, max));

  // A short tap still activates a shortcut. Capture longer gestures even outside the handle.
  function draggable(handle, target, move, finish) {
    let start;
    let dragged = false;
    handle.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0 || event.target.closest(".controls")) return;
      if (target.id === "profile" && document.body.classList.contains("expanded")) return;
      const rect = target.getBoundingClientRect();
      start = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
      dragged = false;
      handle.setPointerCapture(event.pointerId);
    });
    handle.addEventListener("pointermove", event => {
      if (!start || !handle.hasPointerCapture(event.pointerId)) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (!dragged && Math.hypot(dx, dy) < 5) return;
      dragged = true;
      move(start.left + dx, start.top + dy);
    });
    handle.addEventListener("lostpointercapture", event => {
      if (!start || !event.isPrimary) return;
      start = null;
      if (dragged) finish?.();
    });
    if (!finish) return;
    handle.addEventListener("click", event => {
      if (!dragged || !event.detail) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      dragged = false;
    }, true);
  }

  const bar = document.querySelector(".taskbar");
  for (const win of document.querySelectorAll(".window, #gallery")) {
    function place(left, top) {
      win.classList.add("moved");
      const maxX = document.documentElement.clientWidth - win.offsetWidth;
      const maxY = bar.getBoundingClientRect().top - win.offsetHeight;
      win.style.setProperty("--left", `${clamp(left, maxX)}px`);
      win.style.setProperty("--top", `${clamp(top, maxY)}px`);
    }
    function fit() {
      if (!win.classList.contains("moved") || !win.offsetWidth || win.classList.contains("previewing")) return;
      if (win.id === "profile" && document.body.classList.contains("expanded")) return;
      const rect = win.getBoundingClientRect();
      place(rect.left, rect.top);
    }
    draggable(win.querySelector(".titlebar"), win, place);
    new ResizeObserver(fit).observe(win);
    window.addEventListener("resize", fit);
    win.addEventListener("close", () => win.classList.remove("moved"));
  }

  // Use separate desktop and compact grids. Only deliberate moves overwrite saved positions.
  const key = () => `lquan.shortcuts.${compact.matches ? "compact" : "pc"}`;
  let cells = [];
  let positions = [];
  let columns;
  let nearestSlot;
  let destination;
  function draw() {
    icons.forEach((icon, i) => {
      const cell = cells[positions[i]];
      icon.style.left = `${cell.x}px`;
      icon.style.top = `${cell.y}px`;
      icon.classList.remove("dragging", "swap-target");
    });
  }
  function layout() {
    if (!desktop.clientWidth) return;
    const style = getComputedStyle(desktop);
    const left = parseFloat(style.paddingLeft);
    const top = parseFloat(style.paddingTop);
    const width = icons[0].offsetWidth;
    const height = icons[0].offsetHeight;
    columns = Math.max(1, Math.floor((desktop.clientWidth - left) / width));
    const rows = Math.max(1, Math.floor((desktop.clientHeight - top) / height));
    const stepX = columns > 1 ? (desktop.clientWidth - left - width - 4) / (columns - 1) : width;
    nearestSlot = (x, y) => {
      const col = clamp(Math.round((x - left) / stepX), columns - 1);
      const row = clamp(Math.round((y - top) / height), rows - 1);
      return row * columns + col;
    };
    cells = Array.from({ length: columns * rows }, (_, i) => ({
      x: Math.round(left + i % columns * stepX),
      y: top + Math.floor(i / columns) * height
    }));
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key())); } catch {}
    positions = [];
    icons.forEach((icon, i) => {
      const point = saved?.[icon.id];
      const column = Number.isInteger(point?.column) ? clamp(point.column, columns - 1) : 0;
      const row = Number.isInteger(point?.row) ? clamp(point.row, rows - 1) : 0;
      let slot = point ? row * columns + column : compact.matches ? i : i * columns;
      if (!cells[slot] || positions.includes(slot)) {
        slot = cells.findIndex((_, j) => !positions.includes(j));
      }
      positions.push(Math.max(0, slot));
    });
    destination = null;
    draw();
  }
  function drop(i) {
    if (destination === null) return;
    const other = positions.indexOf(destination);
    if (other !== -1) positions[other] = positions[i];
    positions[i] = destination;
    draw();
    const saved = {};
    icons.forEach((icon, j) => {
      saved[icon.id] = { column: positions[j] % columns, row: Math.floor(positions[j] / columns) };
    });
    try { localStorage.setItem(key(), JSON.stringify(saved)); } catch {}
  }
  icons.forEach((icon, i) => {
    draggable(icon, icon, (left, top) => {
      icon.classList.add("dragging");
      icon.style.left = `${clamp(left, desktop.clientWidth - icon.offsetWidth)}px`;
      icon.style.top = `${clamp(top, desktop.clientHeight - icon.offsetHeight)}px`;
      destination = nearestSlot(left, top);
      desktop.style.setProperty("--slot-x", `${cells[destination].x}px`);
      desktop.style.setProperty("--slot-y", `${cells[destination].y}px`);
      icons.forEach((other, j) => other.classList.toggle("swap-target", i !== j && positions[j] === destination));
    }, () => drop(i));
  });
  document.querySelector("#reset-shortcuts").onclick = () => {
    document.querySelector("#desktop-menu").hidePopover();
    try { localStorage.removeItem(key()); } catch {}
    layout();
  };
  new ResizeObserver(layout).observe(desktop);
  layout();
})();
