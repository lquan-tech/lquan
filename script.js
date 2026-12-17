const profile = document.querySelector("#profile");
const task = document.querySelector("#task");
const shortcut = document.querySelector("#shortcut");
const maximize = document.querySelector("#maximize");
const startMenu = document.querySelector("#start-menu");
const tabs = [...document.querySelectorAll(".tabs a")];
const discord = document.querySelector("#discord");
const discordShortcut = document.querySelector("#discord-shortcut");
const discordTask = document.querySelector("#discord-task");
const discordBar = discord.querySelector(".titlebar");
const taskbar = document.querySelector(".taskbar");

function setDiscordVisible(visible) {
  discord.hidden = !visible;
  discordShortcut.setAttribute("aria-expanded", visible);
  discordTask.setAttribute("aria-pressed", visible);
  if (visible) {
    discordTask.hidden = false;
    discord.focus({ preventScroll: true });
    if (document.body.dataset.status) refreshPresence();
  } else if (location.hash === "#discord") {
    const current = tabs.find(tab => tab.getAttribute("aria-selected") === "true");
    history.replaceState(null, "", current.hash);
  }
  renderActivities();
}

function closeDiscord() {
  setDiscordVisible(false);
  discordTask.hidden = true;
  discord.style.removeProperty("inset");
  const target = document.body.classList.contains("expanded") && !profile.hidden ? task : discordShortcut;
  target.focus({ preventScroll: true });
}

discordShortcut.onclick = () => selectPage("#discord");
discordTask.onclick = () => discord.hidden ? selectPage("#discord") : setDiscordVisible(false);
document.querySelector("#discord-minimize").onclick = () => {
  setDiscordVisible(false);
  discordTask.focus();
};
document.querySelector("#discord-close").onclick = closeDiscord;
discord.onkeydown = event => {
  if (event.key === "Escape") closeDiscord();
};

// Keep a dragged window above the taskbar, even when the activity list grows.
function placeDiscord(left, top) {
  const maxLeft = document.documentElement.clientWidth - discord.offsetWidth;
  const maxTop = taskbar.getBoundingClientRect().top - discord.offsetHeight;
  const x = Math.max(0, Math.min(left, maxLeft));
  const y = Math.max(0, Math.min(top, maxTop));
  discord.style.inset = `${y}px auto auto ${x}px`;
}
let dragOffset;
discordBar.onpointerdown = event => {
  if (event.button !== 0 || !event.isPrimary || event.target.closest("button")) return;
  const rect = discord.getBoundingClientRect();
  dragOffset = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  discordBar.setPointerCapture(event.pointerId);
};
discordBar.onpointermove = event => {
  if (!discordBar.hasPointerCapture(event.pointerId) || !dragOffset) return;
  placeDiscord(event.clientX - dragOffset.x, event.clientY - dragOffset.y);
};
discordBar.onlostpointercapture = () => { dragOffset = null; };
function fitDiscord() {
  if (!discord.hidden && discord.style.inset) placeDiscord(discord.offsetLeft, discord.offsetTop);
}
new ResizeObserver(fitDiscord).observe(discord);
window.addEventListener("resize", fitDiscord);

function setVisible(visible) {
  profile.hidden = !visible;
  shortcut.setAttribute("aria-expanded", visible);
  task.setAttribute("aria-pressed", visible);
  if (visible) task.hidden = false;
  else task.focus();
}

function setExpanded(expanded) {
  document.body.classList.toggle("expanded", expanded);
  maximize.title = expanded ? "Khôi phục" : "Phóng to";
  maximize.setAttribute("aria-label", maximize.title);
}

function showPage(hash, focus = false) {
  if (hash === "#discord") return setDiscordVisible(true);
  if (!discord.hidden) setDiscordVisible(false);
  const active = tabs.find(tab => tab.hash === hash) || tabs[0];
  for (const tab of tabs) {
    const selected = tab === active;
    tab.tabIndex = selected ? 0 : -1;
    tab.setAttribute("aria-selected", selected);
    document.querySelector(tab.hash).hidden = !selected;
  }
  setVisible(true);
  if (focus) active.focus({ preventScroll: true });
}

function selectPage(hash) {
  if (location.hash !== hash) history.pushState(null, "", hash);
  showPage(hash, true);
}

document.querySelector(".tabs").setAttribute("role", "tablist");
tabs.forEach((tab, index) => {
  const panel = document.querySelector(tab.hash);
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-controls", panel.id);
  panel.setAttribute("role", "tabpanel");
  panel.tabIndex = 0;
  tab.addEventListener("keydown", event => {
    const next = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
      " ": index
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectPage(tabs[next].hash);
  });
});

for (const link of document.querySelectorAll("nav a")) {
  link.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    startMenu.hidePopover?.();
    selectPage(link.hash);
  });
}
window.addEventListener("hashchange", () => showPage(location.hash));

document.querySelector("#minimize").onclick = () => setVisible(false);
maximize.onclick = () => setExpanded(!document.body.classList.contains("expanded"));
document.querySelector("#close").onclick = () => {
  setExpanded(false);
  history.replaceState(null, "", location.pathname + location.search);
  showPage("");
  setVisible(false);
  task.hidden = true;
  shortcut.focus();
};
function bringProfileForward() {
  if (!discord.hidden) setDiscordVisible(false);
}
profile.addEventListener("pointerdown", bringProfileForward);
profile.addEventListener("focusin", bringProfileForward);
task.onclick = () => {
  if (discord.hidden) return setVisible(profile.hidden);
  bringProfileForward();
  setVisible(true);
};
shortcut.onclick = () => {
  bringProfileForward();
  setVisible(true);
  document.querySelector('.tabs [aria-selected="true"]').focus({ preventScroll: true });
  profile.scrollIntoView({ block: "nearest" });
};

const kafka = document.querySelector(".kafka");
const greeting = kafka.querySelector("span");
let greetingTimer;
kafka.onclick = () => {
  clearTimeout(greetingTimer);
  kafka.classList.add("greeting");
  greeting.textContent = "Hi~";
  greetingTimer = setTimeout(() => {
    kafka.classList.remove("greeting");
    greeting.textContent = "";
  }, 1600);
};

const audio = document.querySelector("audio");
const music = document.querySelector("#music");
const volume = document.querySelector("#volume");
const speaker = document.querySelector(".speaker");
function updateVolume() {
  audio.volume = volume.valueAsNumber / 100;
  speaker.classList.toggle("muted", audio.volume === 0);
}
updateVolume();
volume.oninput = updateVolume;
function updatePlayer() {
  music.setAttribute("aria-pressed", !audio.paused);
  music.setAttribute("aria-label", audio.paused ? "Phát nhạc nền" : "Tạm dừng nhạc nền");
}
music.onclick = async () => {
  if (!audio.paused) return audio.pause();
  try {
    await audio.play();
    music.querySelector("span").textContent = "Nhạc nền";
  } catch {
    music.querySelector("span").textContent = "Thử lại";
    music.setAttribute("aria-label", "Không phát được nhạc, thử lại");
  }
};
audio.onplay = audio.onpause = updatePlayer;

const clock = document.querySelector("time");
const localTime = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh"
});
function tick() {
  clock.textContent = localTime.format(new Date());
  setTimeout(tick, 60000 - Date.now() % 60000);
}
tick();

const presence = document.querySelector("#presence");
const discordId = presence.pathname.split("/").pop();
const discordAvatar = document.querySelector("#discord-avatar");
const decoration = document.querySelector("#discord-decoration");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const discordRetry = document.querySelector("#discord-retry");
const statusLabels = { online: "Trực tuyến", idle: "Vắng mặt", dnd: "Không làm phiền", offline: "Ngoại tuyến" };
discordAvatar.onerror = () => {
  if (discordAvatar.src.startsWith("https://cdn.discordapp.com/")) discordAvatar.src = "assets/discord.svg";
};
decoration.onerror = () => { decoration.hidden = true; };

function updateDecoration() {
  const asset = decoration.dataset.asset;
  decoration.hidden = !asset;
  if (!asset) return decoration.removeAttribute("src");
  const url = `https://cdn.discordapp.com/avatar-decoration-presets/${asset}.png?size=128&passthrough=${!reducedMotion.matches}`;
  if (decoration.src !== url) decoration.src = url;
}
reducedMotion.addEventListener("change", updateDecoration);

// Discord Rich Presence
const activityList = document.querySelector("#discord-activities");
const activityTemplate = document.querySelector("#discord-activity");
const activityLabels = ["Đang chơi", "Đang phát trực tiếp", "Đang nghe", "Đang xem", null, "Đang thi đấu"];
const appIcons = new Map();
let currentActivities = [];
let activityTimer;

function activityImage(id, key) {
  if (typeof key !== "string") return "";
  if (key.startsWith("mp:")) return `https://media.discordapp.net/${key.slice(3)}`;
  if (key.startsWith("spotify:")) return `https://i.scdn.co/image/${key.slice(8)}`;
  if (key.startsWith("https://i.scdn.co/image/")) return key;
  if (id && /^\d+$/.test(key)) return `https://cdn.discordapp.com/app-assets/${id}/${key}.png?size=128`;
  return "";
}

// Detected games often have an application ID but no Rich Presence artwork.
async function appIcon(id) {
  if (!/^\d+$/.test(id)) return "";
  if (appIcons.has(id)) return appIcons.get(id);
  try {
    const response = await fetch(`https://discord.com/api/v10/applications/${id}/rpc`, {
      signal: AbortSignal.timeout(5000)
    });
    if (!response.ok) return "";
    const { icon } = await response.json();
    const url = icon ? `https://cdn.discordapp.com/app-icons/${id}/${icon}.png?size=128` : "";
    appIcons.set(id, url);
    return url;
  } catch {
    return "";
  }
}

function createActivity(activity) {
  const card = activityTemplate.content.firstElementChild.cloneNode(true);
  const { application_id: id, assets, type, timestamps } = activity;
  card.querySelector(".rpc-label").textContent = activityLabels[type];
  card.querySelector(".rpc-name").textContent = activity.name;
  card.querySelector(".rpc-details").textContent = activity.details || "";
  card.querySelector(".rpc-state").textContent = activity.state || "";

  const large = card.querySelector(".rpc-large");
  const small = card.querySelector(".rpc-small");
  const fallback = type === 2 ? "assets/note.png" : "assets/game.png";
  const cover = activityImage(id, assets?.large_image);
  large.onerror = () => {
    large.onerror = null;
    large.src = fallback;
  };
  large.src = cover || fallback;
  if (!cover && id) appIcon(id).then(url => { if (url) large.src = url; });
  if (assets?.large_text) large.title = assets.large_text;
  const badge = activityImage(id, assets?.small_image);
  if (badge) {
    small.onerror = () => { small.hidden = true; };
    small.src = badge;
    small.hidden = false;
    if (assets.small_text) small.title = assets.small_text;
  }
  const clock = card.querySelector(".rpc-clock");
  if (Number.isFinite(timestamps?.end) && timestamps.end > 0) clock.dataset.end = timestamps.end;
  else if (Number.isFinite(timestamps?.start) && timestamps.start > 0) clock.dataset.start = timestamps.start;
  else clock.remove();
  return card;
}

function renderActivities() {
  clearInterval(activityTimer);
  if (discord.hidden) return;
  activityList.replaceChildren(...currentActivities.map(createActivity));
  const clocks = activityList.querySelectorAll(".rpc-clock");
  if (!clocks.length) return;
  function tickActivities() {
    const now = Date.now();
    for (const clock of clocks) {
      const { start, end } = clock.dataset;
      const ms = end ? end - now : now - start;
      const seconds = Math.max(0, Math.floor(ms / 1000));
      const duration = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
        .map(part => String(part).padStart(2, "0")).join(":");
      clock.textContent = (end ? "Còn " : "Đã qua ") + duration;
    }
  }
  tickActivities();
  activityTimer = setInterval(tickActivities, 1000);
}

function renderPresence(data) {
  const status = data?.discord_status;
  const label = statusLabels[status] || "Chưa lấy được trạng thái";
  const user = data?.discord_user;
  if (user) {
    document.querySelector("#discord-name").textContent = user.global_name || user.username;
    document.querySelector("#discord-handle").textContent = `@${user.username}`;
    document.querySelector("#discord-message textarea").placeholder = `Tin nhắn @${user.username}`;
    const avatar = user.avatar
      ? `https://cdn.discordapp.com/avatars/${discordId}/${user.avatar}.webp?size=128`
      : "assets/discord.svg";
    if (discordAvatar.getAttribute("src") !== avatar) discordAvatar.src = avatar;
    decoration.dataset.asset = user.avatar_decoration_data?.asset || "";
    updateDecoration();
  }

  const activities = data?.activities || [];
  const custom = activities.find(activity => activity.type === 4);
  const emoji = custom?.emoji;
  const emojiText = emoji?.id ? `:${emoji.name}:` : emoji?.name;
  document.querySelector("#discord-custom").textContent = [emojiText, custom?.state].filter(Boolean).join(" ");

  const active = data && status !== "offline";
  const game = active && activities.find(activity => activity.type === 0);
  const song = active && data.listening_to_spotify && data.spotify;
  currentActivities = active ? activities.filter(activity =>
    activityLabels[activity.type] && !(song && activity.type === 2 && activity.name === "Spotify")
  ) : [];
  if (song) {
    currentActivities.push({
      type: 2, name: "Spotify", details: song.song, state: song.artist, timestamps: song.timestamps,
      assets: { large_image: song.album_art_url }
    });
  }
  renderActivities();

  document.body.dataset.status = status || "unknown";
  document.querySelector("#discord-status").setAttribute("aria-label", `Discord: ${label}`);
  document.querySelector("#discord-error").hidden = Boolean(data);
  presence.title = `Discord: ${label}` + (game ? ` · Đang chơi ${game.name}` : "");
  presence.setAttribute("aria-label", presence.title);
}

function validPresence(data) {
  return data?.discord_user?.id === discordId && Object.hasOwn(statusLabels, data.discord_status);
}

// Lanyard pushes the initial state and subsequent changes over one subscription.
let stopPresence;
let liveRevision = 0;
let lastPresenceAt = 0;
let receivingPresence = false;
function connectPresence() {
  if (document.hidden || stopPresence) return;
  let socket;
  try {
    socket = new WebSocket("wss://api.lanyard.rest/socket");
  } catch {
    return refreshPresence();
  }

  let heartbeat;
  const timeout = setTimeout(fallback, 5000);
  function disconnect() {
    clearTimeout(timeout);
    clearInterval(heartbeat);
    socket.onmessage = socket.onclose = null;
    socket.close();
    receivingPresence = false;
    stopPresence = null;
  }
  function fallback() {
    disconnect();
    refreshPresence();
  }
  stopPresence = disconnect;
  socket.onclose = fallback;
  socket.onmessage = event => {
    let packet;
    try {
      packet = JSON.parse(event.data);
    } catch {
      return fallback();
    }
    const { op, t, d } = packet;
    if (op === 1) {
      if (!(d?.heartbeat_interval > 0)) return fallback();
      socket.send(JSON.stringify({ op: 2, d: { subscribe_to_id: discordId } }));
      heartbeat = setInterval(() => {
        if (socket.readyState === WebSocket.OPEN) socket.send('{"op":3}');
      }, d.heartbeat_interval);
    } else if (op === 0 && (t === "INIT_STATE" || t === "PRESENCE_UPDATE")) {
      if (!validPresence(d)) return fallback();
      clearTimeout(timeout);
      liveRevision++;
      receivingPresence = true;
      lastPresenceAt = Date.now();
      renderPresence(d);
    }
  };
}

// HTTP fallback for networks that block WebSockets.
const presenceRoutes = ["/api/presence", `https://api.lanyard.rest/v1/users/${discordId}`];
async function loadPresence(url) {
  const response = await fetch(url, {
    cache: "no-store",
    credentials: "omit",
    signal: AbortSignal.timeout(6000)
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const { success, data } = await response.json();
  if (!success || !validPresence(data)) throw new Error("Invalid presence");
  return data;
}

async function refreshPresence() {
  if (document.hidden || discordRetry.disabled) return;
  const revision = liveRevision;
  discordRetry.disabled = true;
  discordRetry.textContent = "Đang thử…";
  let data = null;
  try {
    for (const url of presenceRoutes) {
      try {
        data = await loadPresence(url);
        if (url !== presenceRoutes[0]) presenceRoutes.reverse();
        break;
      } catch (error) {
        console.warn("Không tải được trạng thái Discord:", url, error.message);
      }
    }
    // Don't replace a newer push, or clear a live card on a failed cross-check.
    if (revision !== liveRevision || document.hidden) return;
    if (data) lastPresenceAt = Date.now();
    if (receivingPresence && (!data || data.discord_status === document.body.dataset.status)) return;
    renderPresence(data);
  } finally {
    discordRetry.disabled = false;
    discordRetry.textContent = "Thử lại";
  }
}
discordRetry.onclick = refreshPresence;
if (location.hash === "#discord") showPage("");
showPage(location.hash);
connectPresence();
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopPresence?.();
  else connectPresence();
});
window.addEventListener("pagehide", () => stopPresence?.());
window.addEventListener("pageshow", connectPresence);
window.addEventListener("offline", () => stopPresence?.());
window.addEventListener("online", connectPresence);
window.addEventListener("focus", () => {
  if (receivingPresence && Date.now() - lastPresenceAt > 2000) refreshPresence();
});
setInterval(connectPresence, 30000);
// Lanyard heartbeats have no acknowledgement. An open socket can miss a change.
setInterval(() => {
  const maxAge = discord.hidden ? 30000 : 10000;
  if (receivingPresence && Date.now() - lastPresenceAt >= maxAge) refreshPresence();
}, 5000);
