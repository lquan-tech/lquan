(() => {
  const form = document.querySelector("#discord-message");
  const input = form.querySelector("textarea");
  const submit = form.querySelector('[type="submit"]');
  const status = form.querySelector("#message-status");
  const toggle = form.querySelector("#emoji-toggle");
  const emojis = form.querySelector("#emoji-list");
  let direct;

  function updateInput() {
    submit.disabled = direct === undefined || !input.value.trim() || input.readOnly;
    status.textContent = direct === undefined ? "" : direct
      ? "Gửi qua bot. Để lại @Discord nếu bạn muốn mình trả lời."
      : "Sao chép tin nhắn rồi dán vào Discord để gửi.";
  }

  function setDelivery(enabled) {
    direct = enabled;
    form.classList.toggle("copy-only", !direct);
    submit.title = direct ? "Gửi tin nhắn" : "Sao chép tin nhắn";
    submit.setAttribute("aria-label", submit.title);
    updateInput();
  }

  // Only check delivery when the Discord app is opened.
  const observer = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    try {
      const response = await fetch("/api/message", { signal: AbortSignal.timeout(5000) });
      setDelivery(response.ok && (await response.json()).enabled === true);
    } catch {
      setDelivery(false);
    }
  });
  observer.observe(form);

  function showEmojis(open) {
    emojis.hidden = !open;
    toggle.setAttribute("aria-expanded", open);
  }
  for (const emoji of ["👋", "😊", "😂", "🥹", "😎", "😭", "💜", "✨", "🎮", "🔥", "👍", "🎉"]) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = emoji;
    button.onclick = () => {
      const length = input.value.length - (input.selectionEnd - input.selectionStart);
      if (length + emoji.length <= input.maxLength) {
        input.setRangeText(emoji, input.selectionStart, input.selectionEnd, "end");
        updateInput();
      }
      showEmojis(false);
      input.focus();
    };
    emojis.append(button);
  }
  toggle.onclick = () => showEmojis(emojis.hidden);
  document.addEventListener("pointerdown", event => {
    if (!emojis.hidden && !form.contains(event.target)) showEmojis(false);
  });
  form.addEventListener("focusout", event => {
    if (event.relatedTarget && !form.contains(event.relatedTarget)) showEmojis(false);
  });
  form.onkeydown = event => {
    if (event.key === "Escape" && !emojis.hidden) {
      event.stopPropagation();
      showEmojis(false);
      toggle.focus();
    }
    if (event.target === input && event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      if (!submit.disabled) form.requestSubmit();
    }
  };
  input.oninput = updateInput;
  form.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled) return;
    showEmojis(false);
    const message = input.value.trim();
    if (!direct) {
      try {
        await navigator.clipboard.writeText(message);
        status.textContent = "Đã sao chép. Mở hồ sơ Discord, dán tin nhắn rồi gửi nhé!";
      } catch {
        input.select();
        status.textContent = "Hãy sao chép phần đã chọn rồi dán vào Discord.";
      }
      return;
    }

    input.readOnly = submit.disabled = toggle.disabled = true;
    status.textContent = "Đang gửi…";
    try {
      const response = await fetch("/api/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
        signal: AbortSignal.timeout(13000)
      });
      if (response.status === 429) {
        status.textContent = `Vui lòng chờ ${response.headers.get("Retry-After") || 30} giây rồi gửi lại.`;
      } else if (response.status === 503) {
        setDelivery(false);
      } else if (response.ok && (await response.json()).sent === true) {
        input.value = "";
        status.textContent = "Đã gửi tin nhắn đến Discord của lquan!";
      } else {
        status.textContent = "Không gửi được. Bạn có thể nhắn qua hồ sơ Discord bên dưới.";
      }
    } catch {
      status.textContent = "Mất kết nối. Chưa xác nhận được tin nhắn đã gửi.";
    } finally {
      input.readOnly = toggle.disabled = false;
      submit.disabled = !input.value.trim();
    }
  };
})();
