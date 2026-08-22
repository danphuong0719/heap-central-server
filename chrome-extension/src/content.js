// Content script: extractor + activity tracking + session lifecycle
(function () {
  const supportedSites = {
    "vnexpress.net": {
      titleSelectors: ["h1.title-detail", "h1"],
      contentSelectors: ["article.fck_detail", "article"],
    },
    "dantri.com.vn": {
      titleSelectors: ["h1", ".title-page"],
      contentSelectors: ["article", ".singular-content"],
    },
    "tuoitre.vn": {
      titleSelectors: ["h1", ".detail-title"],
      contentSelectors: ["article", ".detail-content"],
    },
  };

  function getDomain(hostname) {
    const parts = hostname.split(".").slice(-2);
    return parts.join(".");
  }

  const domain = getDomain(location.hostname);
  if (!Object.keys(supportedSites).includes(domain)) return;

  function selectText(selectors) {
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el && el.innerText && el.innerText.trim().length > 50)
        return el.innerText.trim();
    }
    return null;
  }

  const cfg = supportedSites[domain];
  const title = (selectText(cfg.titleSelectors) || document.title || "").trim();
  const content = (
    selectText(cfg.contentSelectors) ||
    document.querySelector("article")?.innerText ||
    document.body.innerText ||
    ""
  ).trim();
  const url = location.href;

  // Session and event ids
  const sessionId =
    crypto && crypto.randomUUID ? crypto.randomUUID() : "s-" + Date.now();
  let active = false;
  let activeStartedAt = 0;
  let idleTimer = null;
  const IDLE_THRESHOLD_MS = 60000; // 60s

  function makeEvent(event_type, extra = {}) {
    return {
      event_id:
        crypto && crypto.randomUUID
          ? crypto.randomUUID()
          : "e-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),
      event_type,
      // leave client_id undefined so the server can fill it if missing
      client_id: null, // background will fill client id
      session_id: sessionId,
      url,
      domain,
      title,
      content: event_type === "PAGE_ENTER" ? content : undefined,
      timestamp: new Date().toISOString(),
      active_duration_ms: extra.active_duration_ms ?? 0,
      reason: extra.reason ?? null,
    };
  }

  function sendMessageToBackground(evt) {
    chrome.runtime.sendMessage(
      { type: "TRACK_EVENT", payload: evt },
      (resp) => {
        // optional callback
      },
    );
  }

  // Emit PAGE_ENTER immediately
  sendMessageToBackground(makeEvent("PAGE_ENTER"));

  // Activity detection
  function onActive(reason) {
    if (!active) {
      active = true;
      activeStartedAt = Date.now();
      sendMessageToBackground(makeEvent("PAGE_ACTIVE", { reason }));
    }
    resetIdleTimer();
  }
  function onInactive(reason) {
    if (active) {
      const now = Date.now();
      const duration = now - activeStartedAt;
      active = false;
      activeStartedAt = 0;
      sendMessageToBackground(
        makeEvent("PAGE_INACTIVE", { active_duration_ms: duration, reason }),
      );
    }
    clearIdleTimer();
  }

  function resetIdleTimer() {
    clearIdleTimer();
    idleTimer = setTimeout(() => {
      onInactive("USER_IDLE");
    }, IDLE_THRESHOLD_MS);
  }
  function clearIdleTimer() {
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  }

  // Visibility
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") onActive("TAB_VISIBLE");
    else onInactive("TAB_HIDDEN");
  });

  // Window focus/blur
  window.addEventListener("focus", () => onActive("WINDOW_FOCUSED"));
  window.addEventListener("blur", () => onInactive("WINDOW_BLURRED"));

  // User interactions
  ["mousemove", "keydown", "scroll", "touchstart", "pointerdown"].forEach(
    (ev) => {
      window.addEventListener(ev, () => onActive("USER_ACTIVE"), {
        passive: true,
      });
    },
  );

  // Before unload -> PAGE_LEAVE
  window.addEventListener("beforeunload", () => {
    if (active) {
      const duration = Date.now() - activeStartedAt;
      sendMessageToBackground(
        makeEvent("PAGE_INACTIVE", {
          active_duration_ms: duration,
          reason: "NAVIGATION",
        }),
      );
    }
    sendMessageToBackground(makeEvent("PAGE_LEAVE", {}));
  });

  // Start active if visible and focused
  if (
    document.visibilityState === "visible" &&
    document.hasFocus &&
    document.hasFocus()
  ) {
    onActive("INITIAL");
  }
})();
