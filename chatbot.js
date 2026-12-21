import { escapeHtml } from "./parser.js";

const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";
export const MAX_GEMINI_CHARS = 12000;
export const GEMINI_MODELS = [
  { name: "gemini-flash-lite-latest", supportsBudgetZero: false },
  { name: "gemini-3.5-flash-lite", supportsBudgetZero: false },
  { name: "gemini-3-flash-preview", supportsBudgetZero: true },
  { name: "gemini-3.5-flash", supportsBudgetZero: true }
];
export const GEMINI_REASONING_MODELS = [
  { name: "gemini-3-flash-preview", supportsBudgetZero: true },
  { name: "gemini-3.5-flash", supportsBudgetZero: true },
  { name: "gemini-flash-lite-latest", supportsBudgetZero: false },
  { name: "gemini-3.5-flash-lite", supportsBudgetZero: false }
];

export async function callGeminiWithFallback(payload, apiKey, signal) {
  const requestedBudget = payload.generationConfig?.thinkingConfig?.thinkingBudget;
  const models = typeof requestedBudget === "number" && requestedBudget > 0 ? GEMINI_REASONING_MODELS : GEMINI_MODELS;
  let lastResult = null;
  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    const generationConfig = { ...(payload.generationConfig || {}) };
    if (requestedBudget === 0) {
      if (model.supportsBudgetZero) {
        generationConfig.thinkingConfig = { thinkingBudget: 0 };
      } else {
        delete generationConfig.thinkingConfig;
      }
    } else if (typeof requestedBudget === "number" && requestedBudget > 0) {
      generationConfig.thinkingConfig = { thinkingBudget: requestedBudget };
    }
    const res = await fetch(`${GEMINI_BASE_URL}/${model.name}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      signal,
      body: JSON.stringify({ ...payload, generationConfig })
    });
    const data = await res.json().catch(() => null);
    lastResult = { res, data, model: model.name };
    if (res.ok) {
      return lastResult;
    }
    const canFallback = res.status === 503 || res.status === 429 || res.status === 404;
    if (!canFallback || i === models.length - 1) {
      return lastResult;
    }
    console.warn(`Gemini model ${model.name} lỗi HTTP ${res.status}, tự chuyển sang model dự phòng...`);
  }
  return lastResult;
}
const STORAGE_KEY = "studyhub_gemini_api_key";
const SYSTEM_RULE = "Bạn là trợ lý ôn thi thông minh. Hãy trả lời ngắn gọn, dễ hiểu bằng tiếng Việt dựa trên tài liệu môn học được cung cấp dưới đây. Nếu ngoài tài liệu thì bổ sung kiến thức chuẩn xác và ghi chú rõ.";
const MAX_HISTORY = 12;

const $ = (id) => document.getElementById(id);

const bot = {
  getSubject: () => null,
  showToast: () => {},
  renderMath: () => {},
  subjectId: null,
  history: [],
  busy: false,
  abort: null,
  selectedText: "",
  defaultKey: ""
};

function readKey() {
  try {
    return (localStorage.getItem(STORAGE_KEY) || "").trim();
  } catch {
    return "";
  }
}

export function setDefaultGeminiKey(key) {
  bot.defaultKey = String(key || "").trim();
  updateKeyUi();
}

export function getGeminiApiKey() {
  return readKey() || bot.defaultKey;
}

function writeKey(key) {
  try {
    if (key) {
      localStorage.setItem(STORAGE_KEY, key);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
    return true;
  } catch {
    return false;
  }
}

function restoreTokens(text, stash) {
  return text.replace(/\u0000[BS](\d+)\u0000/g, (_, idx) => stash[Number(idx)] ?? "");
}

function formatInline(line, stash) {
  let out = line.replace(/`([^`\n]+)`/g, (_, code) => {
    const idx = stash.push(`<code>${escapeHtml(code)}</code>`) - 1;
    return `\u0000S${idx}\u0000`;
  });
  out = out.replace(/(\\\([\s\S]+?\\\)|\$(?!\s)[^$\n]+?(?<!\s)\$|\$[^\s$]\$)/g, (math) => {
    const idx = stash.push(escapeHtml(math)) - 1;
    return `\u0000S${idx}\u0000`;
  });
  out = escapeHtml(out);
  out = out.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(^|[^*\w])\*(?=\S)([^*\n]*?\S)\*(?![*\w])/g, "$1<em>$2</em>");
  return restoreTokens(out, stash);
}

function formatBotHtml(raw) {
  const stash = [];
  let text = String(raw ?? "").replace(/\r\n?/g, "\n").trim();
  text = text.replace(/```(?:\w*\n)?([\s\S]*?)```/g, (_, code) => {
    const idx = stash.push(`<pre class="chat-pre"><code>${escapeHtml(code.trim())}</code></pre>`) - 1;
    return `\n\u0000B${idx}\u0000\n`;
  });
  text = text.replace(/(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\])/g, (math) => {
    const idx = stash.push(escapeHtml(math)) - 1;
    return `\u0000S${idx}\u0000`;
  });

  const lines = text.split("\n");
  const blocks = [];
  let para = [];
  let listTag = "";
  let listItems = [];

  const flushPara = () => {
    if (para.length) {
      blocks.push(`<p>${para.join("<br>")}</p>`);
      para = [];
    }
  };

  const flushList = () => {
    if (listTag && listItems.length) {
      blocks.push(`<${listTag}>${listItems.join("")}</${listTag}>`);
    }
    listTag = "";
    listItems = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushPara();
      flushList();
      continue;
    }

    const blockMatch = line.match(/^\u0000B(\d+)\u0000$/);
    if (blockMatch) {
      flushPara();
      flushList();
      blocks.push(stash[Number(blockMatch[1])]);
      continue;
    }

    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      flushPara();
      flushList();
      blocks.push(`<div class="chat-heading">${formatInline(headingMatch[1], stash)}</div>`);
      continue;
    }

    const ulMatch = line.match(/^[-*+•]\s+(.+)$/);
    if (ulMatch) {
      flushPara();
      if (listTag && listTag !== "ul") {
        flushList();
      }
      listTag = "ul";
      listItems.push(`<li>${formatInline(ulMatch[1], stash)}</li>`);
      continue;
    }

    const olMatch = line.match(/^\d+[.)]\s+(.+)$/);
    if (olMatch) {
      flushPara();
      if (listTag && listTag !== "ol") {
        flushList();
      }
      listTag = "ol";
      listItems.push(`<li>${formatInline(olMatch[1], stash)}</li>`);
      continue;
    }

    flushList();
    para.push(formatInline(line, stash));
  }

  flushPara();
  flushList();
  return restoreTokens(blocks.join(""), stash);
}

function scrollToBottom() {
  const box = $("studybot-messages");
  if (box) {
    box.scrollTop = box.scrollHeight;
  }
}

function appendMessage(role, text) {
  const box = $("studybot-messages");
  if (!box) {
    return null;
  }
  const el = document.createElement("div");
  el.className = `chat-msg chat-msg--${role}`;
  if (role === "user") {
    el.textContent = text;
  } else {
    el.innerHTML = formatBotHtml(text);
  }
  box.appendChild(el);
  bot.renderMath(el);
  scrollToBottom();
  return el;
}

function appendThinking() {
  const box = $("studybot-messages");
  if (!box) {
    return null;
  }
  const el = document.createElement("div");
  el.className = "chat-msg chat-msg--bot";
  el.innerHTML = `<span class="chat-thinking"><span class="chat-dots" aria-hidden="true"><span></span><span></span><span></span></span><span>Đang suy nghĩ...</span></span>`;
  box.appendChild(el);
  scrollToBottom();
  return el;
}

function renderWelcome() {
  const box = $("studybot-messages");
  if (!box) {
    return;
  }
  box.replaceChildren();
  const subject = bot.getSubject();
  if (subject) {
    appendMessage("bot", `Xin chào! Mình đã sẵn sàng hỗ trợ bạn ôn tập bộ đề **${subject.title}**. Hãy chọn gợi ý bên dưới hoặc đặt câu hỏi nhé!`);
  } else {
    appendMessage("bot", "Xin chào! Hãy chọn một môn học ở danh sách bên trái, sau đó đặt câu hỏi để mình giải đáp bám sát tài liệu nhé.");
  }
}

function updateKeyUi() {
  const customKey = readKey();
  const hasDefault = Boolean(bot.defaultKey);
  const status = $("studybot-key-status");
  const input = $("studybot-api-key");
  if (status) {
    status.textContent = customKey
      ? "✓ Đang dùng key riêng"
      : hasDefault
        ? "✓ Đang dùng key mặc định"
        : "Chưa có key";
    status.classList.toggle("is-saved", Boolean(customKey || hasDefault));
  }
  if (input) {
    input.value = customKey;
  }
}

function toggleSettings(force) {
  const box = $("studybot-settings");
  const btn = $("btn-studybot-settings");
  if (!box) {
    return;
  }
  const open = typeof force === "boolean" ? force : box.classList.contains("is-hidden");
  box.classList.toggle("is-hidden", !open);
  btn?.classList.toggle("is-active", open);
  if (open) {
    updateKeyUi();
  }
}

function togglePanel(force) {
  const panel = $("studybot-panel");
  const fab = $("btn-studybot-toggle");
  if (!panel) {
    return;
  }
  const open = typeof force === "boolean" ? force : panel.classList.contains("is-hidden");
  panel.classList.toggle("is-hidden", !open);
  fab?.setAttribute("aria-expanded", String(open));
  if (open) {
    setTimeout(() => $("studybot-input")?.focus(), 40);
    scrollToBottom();
  }
}

function setBusy(active) {
  bot.busy = active;
  const sendBtn = $("btn-studybot-send");
  if (sendBtn) {
    sendBtn.disabled = active;
  }
  document.querySelectorAll("#studybot-suggestions .studybot-chip").forEach((chip) => {
    chip.disabled = active;
  });
}

function resizeInput() {
  const input = $("studybot-input");
  if (!input) {
    return;
  }
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 96)}px`;
}

function resetConversation() {
  if (bot.abort) {
    bot.abort.abort();
    bot.abort = null;
  }
  setBusy(false);
  bot.history = [];
  renderWelcome();
}

function resolveApiError(status, errData) {
  const rawMsg = errData?.error?.message || "";
  const detail = rawMsg ? ` (HTTP ${status}: ${rawMsg})` : ` (HTTP ${status})`;
  console.error("Gemini API error:", status, errData);
  if (status === 400 || status === 401 || status === 403) {
    if (/api[_ ]?key|permission|unauthenticated|credential/i.test(rawMsg) || status === 401 || status === 403) {
      return { keyError: true, text: `Gemini API Key không hợp lệ hoặc bị từ chối truy cập${detail}. Vui lòng kiểm tra lại trong mục Cài đặt (⚙️).` };
    }
  }
  if (status === 429) {
    return { keyError: false, text: `Đã vượt giới hạn lượt gọi Gemini API (Quota)${detail}. Vui lòng đợi ít phút rồi thử lại.` };
  }
  if (status >= 500) {
    return { keyError: false, text: `Máy chủ Gemini đang bận${detail}, vui lòng thử lại sau giây lát.` };
  }
  return { keyError: false, text: `Lỗi từ Gemini API${detail}.` };
}

async function sendQuestion(rawQuestion) {
  const question = String(rawQuestion ?? "").trim();
  if (!question || bot.busy) {
    return;
  }

  togglePanel(true);

  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    toggleSettings(true);
    $("studybot-api-key")?.focus();
    appendMessage("error", "Chưa có **Gemini API Key**. Vui lòng nhập key riêng vào Cài đặt (⚙️) hoặc cấu hình `config/gemini` trên Firestore.");
    bot.showToast("Chưa có Gemini API Key.", "error");
    return;
  }

  const subject = bot.getSubject();
  if (!subject || !subject.content?.trim()) {
    appendMessage("error", "Bạn chưa mở môn học nào. Hãy chọn một bộ đề ở cột bên trái để StudyBot đọc tài liệu và trả lời chính xác nhé!");
    return;
  }

  const input = $("studybot-input");
  if (input && input.value.trim() === question) {
    input.value = "";
    resizeInput();
  }

  appendMessage("user", question);
  setBusy(true);
  const thinkingEl = appendThinking();

  const controller = new AbortController();
  bot.abort = controller;

  const docText = String(subject.content || "").slice(0, MAX_GEMINI_CHARS);
  const systemPrompt = `${SYSTEM_RULE}\n\nTên môn học: ${subject.title}\n\n--- TÀI LIỆU MÔN HỌC ---\n${docText}\n--- HẾT TÀI LIỆU ---`;
  const contents = [...bot.history, { role: "user", parts: [{ text: question }] }];

  try {
    const { res, data } = await callGeminiWithFallback(
      {
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          temperature: 0.4,
          thinkingConfig: { thinkingBudget: 0 }
        }
      },
      apiKey,
      controller.signal
    );
    thinkingEl?.remove();

    if (!res.ok) {
      const info = resolveApiError(res.status, data);
      if (info.keyError) {
        toggleSettings(true);
      }
      appendMessage("error", info.text);
      return;
    }

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const reply = parts
      .filter((p) => typeof p?.text === "string" && !p.thought)
      .map((p) => p.text)
      .join("")
      .trim();

    if (!reply) {
      appendMessage("error", "StudyBot chưa thể tạo câu trả lời cho câu hỏi này. Bạn hãy thử hỏi theo cách khác nhé.");
      return;
    }

    appendMessage("bot", reply);
    bot.history.push(
      { role: "user", parts: [{ text: question }] },
      { role: "model", parts: [{ text: reply }] }
    );
    if (bot.history.length > MAX_HISTORY) {
      bot.history = bot.history.slice(-MAX_HISTORY);
    }
  } catch (err) {
    thinkingEl?.remove();
    if (err?.name === "AbortError") {
      return;
    }
    appendMessage("error", "Lỗi kết nối mạng khi gọi Gemini API. Vui lòng kiểm tra Internet và thử lại.");
  } finally {
    if (bot.abort === controller) {
      bot.abort = null;
      setBusy(false);
      $("studybot-input")?.focus();
    }
  }
}

function hideSelectionBtn() {
  const btn = $("btn-ask-selection");
  if (btn) {
    btn.classList.add("is-hidden");
  }
  bot.selectedText = "";
}

function isNodeInWorkspace(node) {
  const workspace = $("workspace-content");
  if (!workspace || !node || workspace.classList.contains("is-hidden")) {
    return false;
  }
  const el = node.nodeType === 1 ? node : node.parentElement;
  if (!el || !workspace.contains(el)) {
    return false;
  }
  return !el.closest("input, textarea, select, #studybot");
}

function positionSelectionBtn(btn, range) {
  const rect = range.getBoundingClientRect();
  if (!rect.width && !rect.height) {
    hideSelectionBtn();
    return;
  }
  btn.classList.remove("is-hidden");
  const btnW = btn.offsetWidth || 140;
  const btnH = btn.offsetHeight || 34;
  let top = rect.top - btnH - 8;
  if (top < 12) {
    top = rect.bottom + 8;
  }
  const maxTop = window.innerHeight - btnH - 12;
  top = Math.min(Math.max(top, 12), Math.max(12, maxTop));
  const rawLeft = rect.left + rect.width / 2 - btnW / 2;
  const left = Math.min(Math.max(rawLeft, 12), Math.max(12, window.innerWidth - btnW - 12));
  btn.style.top = `${Math.round(top)}px`;
  btn.style.left = `${Math.round(left)}px`;
}

function updateSelectionBtn() {
  const btn = $("btn-ask-selection");
  if (!btn) {
    return;
  }
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
    hideSelectionBtn();
    return;
  }
  const text = sel.toString().replace(/\s+/g, " ").trim();
  if (text.length < 3) {
    hideSelectionBtn();
    return;
  }
  const range = sel.getRangeAt(0);
  if (!isNodeInWorkspace(range.commonAncestorContainer)) {
    hideSelectionBtn();
    return;
  }
  bot.selectedText = text;
  positionSelectionBtn(btn, range);
}

export function syncChatbotSubject(subject) {
  const label = $("studybot-subject-label");
  if (label) {
    label.textContent = subject ? `Môn: ${subject.title}` : "Chưa chọn môn học";
  }
  const nextId = subject ? subject.id : null;
  if (nextId !== bot.subjectId) {
    bot.subjectId = nextId;
    resetConversation();
  }
}

export function initChatbot({ getSubject, showToast, renderMath }) {
  if (typeof getSubject === "function") {
    bot.getSubject = getSubject;
  }
  if (typeof showToast === "function") {
    bot.showToast = showToast;
  }
  if (typeof renderMath === "function") {
    bot.renderMath = renderMath;
  }

  updateKeyUi();
  renderWelcome();

  $("btn-studybot-toggle")?.addEventListener("click", () => togglePanel());
  $("btn-studybot-close")?.addEventListener("click", () => togglePanel(false));
  $("btn-studybot-settings")?.addEventListener("click", () => toggleSettings());
  $("btn-studybot-clear")?.addEventListener("click", () => {
    resetConversation();
    bot.showToast("Đã làm mới đoạn chat StudyBot.", "info", 1600);
  });

  $("btn-studybot-save-key")?.addEventListener("click", () => {
    const val = ($("studybot-api-key")?.value || "").trim();
    if (!val) {
      writeKey("");
      updateKeyUi();
      toggleSettings(false);
      bot.showToast("Đã chuyển về dùng API Key mặc định.", "info", 1800);
      $("studybot-input")?.focus();
      return;
    }
    if (writeKey(val)) {
      updateKeyUi();
      toggleSettings(false);
      bot.showToast("Đã lưu Gemini API Key riêng trên trình duyệt.", "success", 2000);
      $("studybot-input")?.focus();
    } else {
      bot.showToast("Không thể lưu API Key vào localStorage.", "error");
    }
  });

  $("btn-studybot-clear-key")?.addEventListener("click", () => {
    writeKey("");
    updateKeyUi();
    bot.showToast("Đã xóa key riêng, chuyển về API Key mặc định.", "info", 1800);
    $("studybot-api-key")?.focus();
  });

  $("studybot-api-key")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      $("btn-studybot-save-key")?.click();
    }
  });

  $("studybot-suggestions")?.addEventListener("click", (e) => {
    const chip = e.target.closest(".studybot-chip");
    if (chip && chip.dataset.prompt) {
      sendQuestion(chip.dataset.prompt);
    }
  });

  $("studybot-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    sendQuestion($("studybot-input")?.value || "");
  });

  $("studybot-input")?.addEventListener("input", resizeInput);
  $("studybot-input")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      sendQuestion($("studybot-input")?.value || "");
    }
  });

  const askSelBtn = $("btn-ask-selection");
  askSelBtn?.addEventListener("mousedown", (e) => {
    e.preventDefault();
  });
  askSelBtn?.addEventListener("click", () => {
    const text = bot.selectedText;
    hideSelectionBtn();
    window.getSelection()?.removeAllRanges();
    if (!text) {
      return;
    }
    const prompt = `Hãy giải thích rõ và dễ hiểu đoạn kiến thức này trong tài liệu: "${text}"`;
    togglePanel(true);
    const input = $("studybot-input");
    if (input) {
      input.value = prompt;
      resizeInput();
    }
    sendQuestion(prompt);
  });

  document.addEventListener("mousedown", (e) => {
    if (!e.target.closest("#btn-ask-selection")) {
      hideSelectionBtn();
    }
  });
  document.addEventListener("mouseup", (e) => {
    if (e.target.closest("#btn-ask-selection")) {
      return;
    }
    setTimeout(updateSelectionBtn, 10);
  });
  let selTimer = null;
  document.addEventListener("selectionchange", () => {
    clearTimeout(selTimer);
    selTimer = setTimeout(() => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.toString().trim().length < 3) {
        hideSelectionBtn();
      }
    }, 80);
  });
  window.addEventListener("scroll", hideSelectionBtn, true);
  window.addEventListener("resize", hideSelectionBtn);

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") {
      return;
    }
    hideSelectionBtn();
    const panel = $("studybot-panel");
    const modal = $("subject-modal");
    if (!panel || panel.classList.contains("is-hidden") || modal?.classList.contains("is-open")) {
      return;
    }
    const settings = $("studybot-settings");
    if (settings && !settings.classList.contains("is-hidden")) {
      toggleSettings(false);
    } else {
      togglePanel(false);
    }
  });
}
