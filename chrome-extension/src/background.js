// Background service worker: receive tracking events, deliver to server, persist pending events
console.log("Heap Reading Tracker background running (MVP)");

const DEFAULT_SERVER_URL = "http://localhost:3000/api/events";

async function getServerUrl() {
  return new Promise((resolve) => {
    // Support either a top-level 'serverUrl' key or an 'env' object containing serverUrl
    chrome.storage.local.get(["serverUrl", "env"], (items) => {
      if (
        items?.env &&
        typeof items.env.serverUrl === "string" &&
        items.env.serverUrl.length
      ) {
        return resolve(items.env.serverUrl);
      }
      if (
        items?.serverUrl &&
        typeof items.serverUrl === "string" &&
        items.serverUrl.length
      ) {
        return resolve(items.serverUrl);
      }
      return resolve(DEFAULT_SERVER_URL);
    });
  });
}

const PENDING_KEY = "pendingEvents";

async function getClientId() {
  return new Promise((resolve) => {
    chrome.storage.local.get("clientId", (items) => {
      if (items.clientId) return resolve(items.clientId);
      const id = crypto?.randomUUID
        ? crypto.randomUUID()
        : Date.now().toString();
      chrome.storage.local.set({ clientId: id }, () => resolve(id));
    });
  });
}

async function loadPending() {
  return new Promise((resolve) => {
    chrome.storage.local.get(PENDING_KEY, (items) =>
      resolve(items[PENDING_KEY] || []),
    );
  });
}
async function savePending(arr) {
  return new Promise((resolve) => {
    const obj = {};
    obj[PENDING_KEY] = arr;
    chrome.storage.local.set(obj, () => resolve());
  });
}

async function trySendEvent(evt) {
  // attach client id if missing
  if (!evt.client_id) {
    evt.client_id = await getClientId();
  }

  const url = await getServerUrl();
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(evt),
      keepalive: true,
    });
    if (!r.ok) throw new Error("server " + r.status);
    const j = await r.json();
    return { ok: true, duplicate: !!j.duplicate };
  } catch (err) {
    console.warn("send to", url, "failed", err?.message || err);
    return { ok: false, error: err?.message || String(err) };
  }
}

async function enqueueEvent(evt) {
  const pending = await loadPending();
  pending.push(evt);
  await savePending(pending);
}

async function flushPending() {
  const pending = await loadPending();
  if (!pending.length) return;
  const remaining = [];
  for (const e of pending) {
    const res = await trySendEvent(e);
    if (!res.ok) remaining.push(e);
  }
  await savePending(remaining);
}

chrome.runtime.onInstalled.addListener(() => {
  // ensure client id exists
  getClientId().then((id) => console.log("clientId", id));
  // create periodic alarm for retry
  chrome.alarms.create("retryPending", { periodInMinutes: 1 });
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "retryPending") flushPending();
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === "TRACK_EVENT" && msg.payload) {
    // try immediate send, otherwise enqueue
    (async () => {
      const res = await trySendEvent(msg.payload);
      if (!res.ok) await enqueueEvent(msg.payload);
    })();
  }
});

// retry on startup
flushPending().catch((e) => console.warn("flush error", e));
