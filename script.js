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
    if (document.body.dataset.status === "unknown") refreshPresence();
  } else if (location.hash === "#discord") {
    const current = tabs.find(tab => tab.getAttribute("aria-selected") === "true");
    history.replaceState(null, "", current.hash);
  }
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
if (location.hash === "#discord") showPage("");
showPage(location.hash);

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
const discordGame = document.querySelector("#discord-game");
const discordSong = document.querySelector("#discord-song");
const discordRetry = document.querySelector("#discord-retry");
const statusLabels = { online: "Trực tuyến", idle: "Vắng mặt", dnd: "Không làm phiền", offline: "Ngoại tuyến" };
discordAvatar.onerror = () => {
  if (discordAvatar.src.startsWith("https://cdn.discordapp.com/")) discordAvatar.src = "assets/discord.svg";
};

function renderPresence(data) {
  const status = data?.discord_status;
  const label = statusLabels[status] || "Chưa lấy được trạng thái";
  const user = data?.discord_user;
  if (user) {
    document.querySelector("#discord-name").textContent = user.global_name || user.username;
    document.querySelector("#discord-handle").textContent = `@${user.username}`;
    const avatar = user.avatar
      ? `https://cdn.discordapp.com/avatars/${discordId}/${user.avatar}.webp?size=128`
      : "assets/discord.svg";
    if (discordAvatar.getAttribute("src") !== avatar) discordAvatar.src = avatar;
  }

  const activities = data?.activities || [];
  const custom = activities.find(activity => activity.type === 4);
  const emoji = custom?.emoji;
  const emojiText = emoji?.id ? `:${emoji.name}:` : emoji?.name;
  document.querySelector("#discord-custom").textContent = [emojiText, custom?.state].filter(Boolean).join(" ");

  const active = data && status !== "offline";
  const devices = [];
  if (active && data.active_on_discord_desktop) devices.push("Máy tính");
  if (active && data.active_on_discord_mobile) devices.push("Di động");
  if (active && data.active_on_discord_web) devices.push("Web");
  document.querySelector("#discord-device").textContent = devices.join(" · ");

  const game = active && activities.find(activity => activity.type === 0);
  const song = active && data.listening_to_spotify && data.spotify;
  discordGame.hidden = !game;
  discordSong.hidden = !song;
  if (game) discordGame.querySelector("span").textContent = `Đang chơi ${game.name}`;
  if (song) discordSong.querySelector("span").textContent = `Spotify: ${song.song} — ${song.artist}`;

  document.body.dataset.status = status || "unknown";
  const statusText = document.querySelector("#discord-status");
  if (statusText.textContent !== label) statusText.textContent = label;
  presence.title = `Discord: ${label}` + (game ? ` · Đang chơi ${game.name}` : "");
  presence.setAttribute("aria-label", presence.title);
}

// Prefer the last working route when the browser or network blocks one of them.
const presenceRoutes = ["/api/presence", `https://api.lanyard.rest/v1/users/${discordId}`];
async function loadPresence(url) {
  const response = await fetch(url, {
    cache: "no-store",
    credentials: "omit",
    signal: AbortSignal.timeout(6000)
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const { success, data } = await response.json();
  if (!success || !Object.hasOwn(statusLabels, data?.discord_status)) throw new Error("Invalid presence");
  return data;
}

async function refreshPresence() {
  if (document.hidden || discordRetry.disabled) return;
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
    renderPresence(data);
    discordRetry.hidden = Boolean(data);
  } finally {
    discordRetry.disabled = false;
    discordRetry.textContent = "Thử lại";
  }
}
discordRetry.onclick = refreshPresence;
refreshPresence();
document.addEventListener("visibilitychange", refreshPresence);
window.addEventListener("online", refreshPresence);
setInterval(refreshPresence, 30000);
