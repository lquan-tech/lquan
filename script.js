const profile = document.querySelector(".window");
const task = document.querySelector("#task");
const shortcut = document.querySelector("#shortcut");
const maximize = document.querySelector("#maximize");
const startMenu = document.querySelector("#start-menu");
const tabs = [...document.querySelectorAll(".tabs a")];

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
task.onclick = () => setVisible(profile.hidden);
shortcut.onclick = () => {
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

  document.querySelector(".content").dataset.status = status || "unknown";
  const statusText = document.querySelector("#discord-status");
  if (statusText.textContent !== label) statusText.textContent = label;
  presence.title = `Discord: ${label}` + (game ? ` · Đang chơi ${game.name}` : "");
  presence.setAttribute("aria-label", presence.title);
}

let refreshing = false;
async function refreshPresence() {
  if (document.hidden || refreshing) return;
  refreshing = true;
  try {
    const response = await fetch(`https://api.lanyard.rest/v1/users/${discordId}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(6000)
    });
    if (!response.ok) throw new Error();
    const { success, data } = await response.json();
    if (!success || !Object.hasOwn(statusLabels, data?.discord_status)) throw new Error();
    renderPresence(data);
  } catch {
    renderPresence(null);
  } finally {
    refreshing = false;
  }
}
refreshPresence();
document.addEventListener("visibilitychange", refreshPresence);
setInterval(refreshPresence, 30000);
