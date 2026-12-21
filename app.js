import {
  XP_PER_ACTION,
  isFirebaseConfigured,
  registerUser,
  loginUser,
  logoutUser,
  subscribeAuthState,
  subscribeUserProfile,
  getGeminiConfigKey,
  addUserXP,
  subscribeLeaderboard,
  createSubject,
  updateSubject,
  toggleSubjectPublic,
  saveSubjectAiQuiz,
  saveSubjectAiSummary,
  deleteSubject,
  subscribeUserSubjects,
  subscribePublicSubjects
} from "./firebase-config.js";
import { parseDocument, parseOutline, filterOutlineHtml, normalizeAnswer, normalizeDocumentText } from "./parser.js";
import { initChatbot, syncChatbotSubject, callGeminiWithFallback, MAX_GEMINI_CHARS, getGeminiApiKey, setDefaultGeminiKey } from "./chatbot.js";

const MAX_FILE_BYTES = 900 * 1024;
const MAX_PDF_BYTES = 30 * 1024 * 1024;
const PDF_WORKER_CDN = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
const QUIZ_XP = 15;
const QUIZ_STATS_PREFIX = "studyhub_quiz_stats_";
const AI_QUIZ_CACHE_PREFIX = "studyhub_ai_quiz_";
const AI_SUMMARY_CACHE_PREFIX = "studyhub_ai_summary_";
const SUMMARY_MAX_CHARS = 20000;
const SUMMARY_AI_PROMPT = `Bạn là trợ lý học tập và chuyên gia hệ thống hóa kiến thức ôn thi. Hãy đọc kỹ tài liệu dưới đây và viết bản tóm tắt ý chính dạng Markdown thật rõ ràng, súc tích, dễ học thuộc.

QUY TẮC BẮT BUỘC:
1. Tự động khớp ngôn ngữ của tài liệu gốc: tài liệu tiếng Anh thì tóm tắt hoàn toàn bằng tiếng Anh; tiếng Việt thì tóm tắt hoàn toàn bằng tiếng Việt (tương tự với ngôn ngữ khác).
2. Hệ thống hóa toàn bộ ý cốt lõi theo từng mục/chương rõ ràng (dùng tiêu đề ##, ###, gạch đầu dòng ngắn gọn, in đậm **từ khóa quan trọng**).
3. Giữ đầy đủ các định nghĩa quan trọng, công thức toán/khoa học (viết chuẩn KaTeX bằng $$...$$ hoặc $...$) và lập bảng so sánh Markdown (| Tiêu chí | ... |) cho các khái niệm dễ nhầm lẫn.
4. Không thêm lời chào hay bình luận ngoài nội dung tóm tắt.`;
const LETTERS = ["A", "B", "C", "D"];
const QUIZ_AI_PROMPT = `Bạn là giảng viên đại học và chuyên gia ra đề thi trắc nghiệm. Hãy phân tích kỹ TỪNG ĐỀ MỤC, bảng biểu, công thức và khái niệm cốt lõi trong nội dung chương dưới đây. Đảm bảo mỗi ý quan trọng / mỗi mục con đều có ít nhất 1 câu hỏi kiểm tra chuyên sâu (không bỏ sót phần cuối chương, không sinh câu hỏi hời hợt).

QUY TẮC BẮT BUỘC:
1. Chỉ trả về DUY NHẤT một mảng JSON thuần túy (tuyệt đối KHÔNG bọc markdown \`\`\`json, KHÔNG thêm lời dẫn hay văn bản ngoài JSON) theo đúng cấu trúc:
[{"question": "...", "options": ["...", "...", "...", "..."], "answerIndex": 0, "explanation": "..."}]
("options" gồm đúng 4 đáp án A, B, C, D không lặp lại tiền tố "A.", "B.", "C.", "D." ở đầu chuỗi; "answerIndex" là số nguyên 0, 1, 2 hoặc 3 chỉ đáp án đúng).
2. Tự động điều chỉnh số lượng câu hỏi tỷ lệ thuận với lượng kiến thức thực tế: Chương ngắn khoảng 8–12 câu; chương dài và nhiều kiến thức chuyên sâu có thể lên tới 18–25 câu để bao quát trọn vẹn toàn bộ đề mục, bảng biểu, công thức và mục con đến tận cuối chương.
3. Tự động khớp ngôn ngữ: Tài liệu tiếng Anh thì viết câu hỏi, 4 đáp án và lời giải thích hoàn toàn bằng tiếng Anh; tiếng Việt thì dùng hoàn toàn tiếng Việt (tương tự với các ngôn ngữ khác).
4. Chất lượng chuẩn đề thi: Tập trung 100% vào kiến thức bản chất, so sánh, nguyên lý, công thức và các điểm dễ nhầm lẫn có khả năng ra thi cao; 4 đáp án A, B, C, D ngắn gọn, có tính gây nhiễu hợp lý, kèm lời giải thích súc tích, rõ ràng.`;
const TOAST_ICONS = { success: "✅", error: "⚠️", info: "ℹ️", xp: "⭐" };

const $ = (id) => document.getElementById(id);
const on = (el, evt, fn) => {
  if (el) {
    el.addEventListener(evt, fn);
  }
};
const show = (el, visible = true) => {
  if (el) {
    el.classList.toggle("is-hidden", !visible);
  }
};
const setText = (el, text) => {
  if (el) {
    el.textContent = text;
  }
};
const KATEX_DELIMITERS = [
  { left: "$$", right: "$$", display: true },
  { left: "$", right: "$", display: false },
  { left: "\\(", right: "\\)", display: false },
  { left: "\\[", right: "\\]", display: true }
];
function renderMath(el) {
  if (el && typeof window.renderMathInElement === "function") {
    window.renderMathInElement(el, { delimiters: KATEX_DELIMITERS, throwOnError: false });
  }
}

const state = {
  currentUser: null,
  currentSubject: null,
  activeTab: "outline",
  activeScope: "mine",
  flashcardIndex: 0,
  masteredCardIds: new Set(),
  solvedClozeIds: new Set(),
  solvedQuizIds: new Set(),
  flashChapter: "all",
  quiz: { questions: [], index: 0, correct: 0, xp: 0, answers: {} },
  quizLoading: false,
  quizAbort: null,
  outlineMode: "raw",
  summaryLoading: false,
  summaryAbort: null,
  quizStats: {},
  quizChart: null,
  analyticsOpen: false,
  parsed: null,
  cards: [],
  mySubjects: [],
  publicSubjects: [],
  loaded: { mine: false, public: false },
  authMode: "login",
  editingSubjectId: null,
  pendingOpenId: null,
  lastXp: null,
  unsubs: [],
  loadingCount: 0
};

function setLoading(active) {
  state.loadingCount = Math.max(0, state.loadingCount + (active ? 1 : -1));
  show($("loading-overlay"), state.loadingCount > 0);
}

async function withLoading(task) {
  setLoading(true);
  try {
    return await task();
  } finally {
    setLoading(false);
  }
}

function showToast(message, type = "info", duration = 2800) {
  const box = $("toast-container");
  if (!box) {
    return;
  }
  const variant = type === "xp" ? "success" : type;
  const toast = document.createElement("div");
  toast.className = `toast toast--${variant}`;
  toast.setAttribute("role", type === "error" ? "alert" : "status");
  Object.assign(toast.style, { display: "flex", alignItems: "center", gap: "10px" });

  const icon = document.createElement("span");
  icon.className = "toast-icon";
  icon.textContent = TOAST_ICONS[type] || TOAST_ICONS.info;
  icon.style.fontSize = type === "xp" ? "1.4em" : "1.1em";

  const msg = document.createElement("span");
  msg.className = "toast-message";
  msg.textContent = message;

  toast.append(icon, msg);
  box.appendChild(toast);

  toast.animate(
    [
      { opacity: 0, transform: "translateY(16px) scale(0.92)" },
      { opacity: 1, transform: "translateY(-4px) scale(1.03)", offset: 0.7 },
      { opacity: 1, transform: "translateY(0) scale(1)" }
    ],
    { duration: 380, easing: "cubic-bezier(.2,.9,.3,1.2)" }
  );
  if (type === "xp") {
    icon.animate(
      [{ transform: "rotate(0) scale(1)" }, { transform: "rotate(-20deg) scale(1.4)" }, { transform: "rotate(15deg) scale(1.2)" }, { transform: "rotate(0) scale(1)" }],
      { duration: 700, delay: 200, easing: "ease-out" }
    );
  }

  const close = () => {
    const anim = toast.animate(
      [{ opacity: 1, transform: "translateX(0)" }, { opacity: 0, transform: "translateX(40px)" }],
      { duration: 260, easing: "ease-in", fill: "forwards" }
    );
    anim.onfinish = () => toast.remove();
  };
  const timer = setTimeout(close, duration);
  toast.addEventListener("click", () => {
    clearTimeout(timer);
    close();
  });
}

function bumpXpBadge() {
  const el = $("header-user-xp");
  if (el) {
    el.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.35)", color: "#f59e0b" }, { transform: "scale(1)" }],
      { duration: 600, easing: "ease-out" }
    );
  }
}

function errorMessage(err) {
  const map = {
    "auth/email-already-in-use": "Email này đã được đăng ký.",
    "auth/invalid-email": "Email không hợp lệ.",
    "auth/weak-password": "Mật khẩu phải có ít nhất 6 ký tự.",
    "auth/missing-password": "Vui lòng nhập mật khẩu.",
    "auth/invalid-credential": "Email hoặc mật khẩu không đúng.",
    "auth/user-not-found": "Tài khoản không tồn tại.",
    "auth/wrong-password": "Mật khẩu không đúng.",
    "auth/too-many-requests": "Thử quá nhiều lần, vui lòng đợi một lát.",
    "auth/network-request-failed": "Lỗi mạng, kiểm tra kết nối Internet.",
    "auth/invalid-api-key": "Firebase API key không hợp lệ.",
    "auth/api-key-not-valid.-please-pass-a-valid-api-key.": "Firebase API key không hợp lệ.",
    "permission-denied": "Bạn không có quyền thực hiện thao tác này.",
    "unavailable": "Máy chủ tạm thời không khả dụng, thử lại sau."
  };
  return map[err?.code] || err?.message || "Đã xảy ra lỗi không xác định.";
}

function formatDate(date) {
  return date ? date.toLocaleDateString("vi-VN") : "Vừa xong";
}

function listChildTag(list) {
  return list && (list.tagName === "UL" || list.tagName === "OL") ? "li" : "div";
}

function setAuthMode(mode) {
  state.authMode = mode;
  const isReg = mode === "register";
  $("auth-tab-login")?.classList.toggle("is-active", !isReg);
  $("auth-tab-register")?.classList.toggle("is-active", isReg);
  show($("auth-name-group"), isReg);
  setText($("auth-submit-btn"), isReg ? "Đăng ký" : "Đăng nhập");
  const pwd = $("auth-password");
  if (pwd) {
    pwd.autocomplete = isReg ? "new-password" : "current-password";
  }
  setAuthError("");
}

function setAuthError(msg) {
  const el = $("auth-error");
  setText(el, msg);
  show(el, Boolean(msg));
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  if (!isFirebaseConfigured) {
    setAuthError("Chưa cấu hình Firebase. Hãy dán key vào firebase-config.js.");
    return;
  }
  const email = $("auth-email")?.value.trim() || "";
  const password = $("auth-password")?.value || "";
  const name = $("auth-display-name")?.value.trim() || "";
  const isReg = state.authMode === "register";

  if (!email || !password) {
    setAuthError("Vui lòng nhập đầy đủ email và mật khẩu.");
    return;
  }
  if (isReg && !name) {
    setAuthError("Vui lòng nhập tên hiển thị.");
    return;
  }
  setAuthError("");
  const btn = $("auth-submit-btn");
  if (btn) {
    btn.disabled = true;
  }
  try {
    const profile = await withLoading(() => (isReg ? registerUser(email, password, name) : loginUser(email, password)));
    if (state.currentUser && state.currentUser.uid === profile.uid) {
      state.currentUser = { ...state.currentUser, displayName: profile.displayName };
      setText($("header-user-name"), profile.displayName);
    }
    $("auth-form")?.reset();
    showToast(isReg ? `Chào mừng ${profile.displayName} đến với StudyHub!` : `Xin chào ${profile.displayName}!`, "success");
  } catch (err) {
    setAuthError(errorMessage(err));
  } finally {
    if (btn) {
      btn.disabled = false;
    }
  }
}

function onAuthChange(profile) {
  clearSubscriptions();
  if (!profile) {
    state.currentUser = null;
    state.mySubjects = [];
    state.publicSubjects = [];
    state.loaded = { mine: false, public: false };
    state.masteredCardIds.clear();
    state.solvedClozeIds.clear();
    state.solvedQuizIds.clear();
    state.lastXp = null;
    setDefaultGeminiKey("");
    closeWorkspace();
    show($("app-view"), false);
    show($("auth-view"), true);
    return;
  }
  state.currentUser = profile;
  state.lastXp = profile.xp;
  setText($("header-user-name"), profile.displayName);
  setText($("header-user-xp"), String(profile.xp));
  show($("auth-view"), false);
  show($("app-view"), true);

  getGeminiConfigKey().then((key) => {
    if (state.currentUser?.uid === profile.uid) {
      setDefaultGeminiKey(key);
    }
  });

  const subErr = (err) => showToast(errorMessage(err), "error");
  state.unsubs.push(
    subscribeUserProfile(profile.uid, handleProfileUpdate, subErr),
    subscribeLeaderboard(renderLeaderboard, 20, subErr),
    subscribeUserSubjects(profile.uid, (list) => {
      state.mySubjects = list;
      state.loaded.mine = true;
      syncSubjects();
    }, subErr),
    subscribePublicSubjects((list) => {
      state.publicSubjects = list;
      state.loaded.public = true;
      syncSubjects();
    }, subErr)
  );
}

function clearSubscriptions() {
  state.unsubs.forEach((fn) => {
    if (typeof fn === "function") {
      fn();
    }
  });
  state.unsubs = [];
}

function handleProfileUpdate(profile) {
  if (!profile || !state.currentUser) {
    return;
  }
  state.currentUser = { ...state.currentUser, ...profile };
  setText($("header-user-name"), profile.displayName);
  setText($("header-user-xp"), String(profile.xp));
  if (state.lastXp !== null && profile.xp > state.lastXp) {
    bumpXpBadge();
  }
  state.lastXp = profile.xp;
}

async function handleLogout() {
  try {
    await withLoading(logoutUser);
    showToast("Đã đăng xuất.", "info");
  } catch (err) {
    showToast(errorMessage(err), "error");
  }
}

function renderLeaderboard(users) {
  const list = $("leaderboard-list");
  if (!list) {
    return;
  }
  list.replaceChildren();
  show($("leaderboard-empty"), users.length === 0);
  const tag = listChildTag(list);
  const medals = ["🥇", "🥈", "🥉"];
  users.forEach((u, i) => {
    const item = document.createElement(tag);
    item.className = "leaderboard-item";
    if (state.currentUser && u.uid === state.currentUser.uid) {
      item.classList.add("is-current-user");
    }
    const rank = document.createElement("span");
    rank.className = "leaderboard-rank";
    rank.textContent = medals[i] || String(i + 1);
    const name = document.createElement("span");
    name.className = "leaderboard-name";
    name.textContent = u.displayName;
    const xp = document.createElement("span");
    xp.className = "leaderboard-xp";
    xp.textContent = `${u.xp} XP`;
    item.append(rank, name, xp);
    list.appendChild(item);
  });
}

function setScope(scope) {
  state.activeScope = scope;
  document.querySelectorAll("[data-scope]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.scope === scope);
  });
  renderSubjectList();
}

function findSubject(id) {
  return state.mySubjects.find((s) => s.id === id) || state.publicSubjects.find((s) => s.id === id) || null;
}

function syncSubjects() {
  renderSubjectList();
  if (state.pendingOpenId) {
    const fresh = findSubject(state.pendingOpenId);
    if (fresh) {
      state.pendingOpenId = null;
      openSubject(fresh);
      return;
    }
  }
  if (!state.currentSubject) {
    return;
  }
  const fresh = findSubject(state.currentSubject.id);
  if (fresh) {
    openSubject(fresh);
  } else if (state.loaded.mine && state.loaded.public) {
    closeWorkspace();
    showToast("Bộ đề đang mở không còn khả dụng.", "info");
  }
}

function renderSubjectList() {
  const list = $("subject-list");
  if (!list) {
    return;
  }
  const kw = ($("subject-search-input")?.value || "").trim().toLowerCase();
  const source = state.activeScope === "mine" ? state.mySubjects : state.publicSubjects;
  const items = kw ? source.filter((s) => s.title.toLowerCase().includes(kw) || s.ownerName.toLowerCase().includes(kw)) : source;

  list.replaceChildren();
  const hint = $("subject-empty-hint");
  if (hint) {
    hint.textContent = kw
      ? "Không tìm thấy bộ đề phù hợp."
      : state.activeScope === "mine"
        ? "Bạn chưa có bộ đề nào. Bấm \"+ Thêm tài liệu\" để bắt đầu!"
        : "Chưa có bộ đề công khai nào.";
  }
  show(hint, items.length === 0);

  const tag = listChildTag(list);
  items.forEach((s) => {
    const item = document.createElement(tag);
    item.className = "subject-item";
    item.dataset.subjectId = s.id;
    item.tabIndex = 0;
    if (state.currentSubject?.id === s.id) {
      item.classList.add("is-active");
    }
    const title = document.createElement("div");
    title.className = "subject-item-title";
    title.textContent = s.title;
    const meta = document.createElement("div");
    meta.className = "subject-item-meta";
    const badge = document.createElement("span");
    badge.className = s.isPublic ? "badge-public" : "badge-private";
    badge.textContent = s.isPublic ? "Công khai" : "Riêng tư";
    meta.append(`${s.ownerName} · ${formatDate(s.updatedAt)} `, badge);
    item.append(title, meta);
    list.appendChild(item);
  });
}

function handleSubjectListClick(e) {
  const item = e.target.closest(".subject-item");
  if (!item) {
    return;
  }
  const subject = findSubject(item.dataset.subjectId);
  if (subject) {
    openSubject(subject);
    $("subject-sidebar")?.classList.remove("is-open");
  }
}

function openSubject(subject) {
  const prev = state.currentSubject;
  const changed = !prev || prev.id !== subject.id || prev.content !== subject.content;
  state.currentSubject = subject;

  show($("workspace-empty"), false);
  show($("workspace-content"), true);
  setText($("subject-title"), subject.title);
  setText($("subject-author"), subject.ownerName);
  const badge = $("subject-visibility-badge");
  if (badge) {
    badge.textContent = subject.isPublic ? "Công khai" : "Riêng tư";
    badge.classList.toggle("badge-public", subject.isPublic);
    badge.classList.toggle("badge-private", !subject.isPublic);
  }
  const isOwner = state.currentUser?.uid === subject.ownerId;
  show($("subject-owner-actions"), isOwner);
  const chk = $("toggle-public-checkbox");
  if (chk) {
    chk.checked = subject.isPublic;
  }

  document.querySelectorAll(".subject-item").forEach((el) => {
    el.classList.toggle("is-active", el.dataset.subjectId === subject.id);
  });
  syncChatbotSubject(subject);

  if (changed) {
    state.parsed = parseDocument(subject.content);
    state.flashChapter = "all";
    state.cards = [...state.parsed.flashcards];
    state.flashcardIndex = 0;
    state.quizStats = loadQuizStats(subject.id);
    populateChapterSelects();
    resetQuiz();
    renderQuizAnalytics();
    const search = $("outline-search-input");
    if (search) {
      search.value = "";
    }
    renderOutline();
    setOutlineMode("raw");
    renderFlashcard();
    renderCloze();
    switchTab(prev && prev.id === subject.id ? state.activeTab : "outline");
  } else {
    refreshQuizChapterLabels();
  }
}

function closeWorkspace() {
  abortQuizRequest();
  abortSummaryRequest();
  state.currentSubject = null;
  state.parsed = null;
  state.cards = [];
  state.flashcardIndex = 0;
  state.quizStats = {};
  destroyQuizChart();
  toggleQuizAnalytics(false);
  show($("workspace-content"), false);
  show($("workspace-empty"), true);
  document.querySelectorAll(".subject-item.is-active").forEach((el) => el.classList.remove("is-active"));
  syncChatbotSubject(null);
}

function switchTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll(".study-tab-btn").forEach((btn) => {
    const active = btn.dataset.tab === tab;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll(".study-tab-panel").forEach((panel) => {
    const active = panel.id === `panel-${tab}`;
    panel.classList.toggle("is-active", active);
    panel.classList.toggle("is-hidden", !active);
  });
  if (tab === "quiz" && !state.quiz.questions.length && !state.quizLoading && $("quiz-chapter-select")?.options.length) {
    startQuiz(false);
  }
}

function abortSummaryRequest() {
  if (state.summaryAbort) {
    state.summaryAbort.abort();
    state.summaryAbort = null;
  }
  state.summaryLoading = false;
  const btn = $("btn-outline-resummary");
  if (btn) {
    btn.disabled = false;
  }
}

function getCachedAiSummary(subject) {
  if (!subject?.id || !subject?.content?.trim()) {
    return "";
  }
  const hash = hashText(subject.content);
  const storageKey = `${AI_SUMMARY_CACHE_PREFIX}${subject.id}`;
  const remote = subject.aiSummary;
  if (remote && typeof remote.text === "string" && remote.text.trim() && (!remote.hash || remote.hash === hash)) {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ hash, text: remote.text }));
    } catch {}
    return remote.text.trim();
  }
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const local = JSON.parse(raw);
      if (local && typeof local.text === "string" && local.text.trim() && (!local.hash || local.hash === hash)) {
        if (isFirebaseConfigured && state.currentUser?.uid === subject.ownerId && (!remote || remote.hash !== hash)) {
          saveSubjectAiSummary(subject.id, { hash, text: local.text }).catch(() => {});
        }
        return local.text.trim();
      }
    }
  } catch {}
  return "";
}

function saveCachedAiSummary(subject, text) {
  if (!subject?.id || !text?.trim()) {
    return;
  }
  const hash = hashText(subject.content);
  const entry = { hash, text: text.trim() };
  try {
    localStorage.setItem(`${AI_SUMMARY_CACHE_PREFIX}${subject.id}`, JSON.stringify(entry));
  } catch {}
  subject.aiSummary = entry;
  if (isFirebaseConfigured && state.currentUser?.uid === subject.ownerId) {
    saveSubjectAiSummary(subject.id, entry).catch((err) => {
      console.warn("saveSubjectAiSummary:", err);
    });
  }
}

function renderOutlineSummary(text) {
  const box = $("outline-summary-content");
  if (!box) {
    return;
  }
  const parsed = parseOutline(normalizeDocumentText(text));
  box.innerHTML = parsed.html || "<p>Chưa có nội dung tóm tắt.</p>";
  renderMath(box);
}

async function generateAiSummaryForSubject(subject, signal) {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error("Chưa có Gemini API Key. Hãy nhập key riêng trong Cài đặt StudyBot hoặc cấu hình config/gemini trên Firestore.");
  }
  const docText = String(subject.content || "").slice(0, SUMMARY_MAX_CHARS);
  const userContent = `Môn học: ${subject.title}\n\n--- TÀI LIỆU GỐC ---\n${docText}\n--- HẾT TÀI LIỆU ---`;
  const { res, data } = await callGeminiWithFallback(
    {
      system_instruction: { parts: [{ text: SUMMARY_AI_PROMPT }] },
      contents: [{ role: "user", parts: [{ text: userContent }] }],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 8192,
        thinkingConfig: { thinkingBudget: 2048 }
      }
    },
    apiKey,
    signal
  );
  if (!res.ok) {
    const rawMsg = data?.error?.message || "";
    const detail = rawMsg ? ` (HTTP ${res.status}: ${rawMsg})` : ` (HTTP ${res.status})`;
    console.error("Gemini Summary API error:", res.status, data);
    throw new Error(`Không thể tạo tóm tắt AI${detail}.`);
  }
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const text = parts
    .filter((p) => typeof p?.text === "string" && !p.thought)
    .map((p) => p.text)
    .join("")
    .trim();
  if (!text) {
    throw new Error("AI chưa trả về nội dung tóm tắt. Vui lòng thử lại.");
  }
  return text;
}

async function setOutlineMode(mode, forceRegenerate = false) {
  state.outlineMode = mode;
  const isSummary = mode === "summary";
  const rawBtn = $("btn-outline-mode-raw");
  const sumBtn = $("btn-outline-mode-summary");
  if (rawBtn) {
    rawBtn.classList.toggle("btn-primary", !isSummary);
    rawBtn.classList.toggle("btn-secondary", isSummary);
    rawBtn.setAttribute("aria-selected", String(!isSummary));
  }
  if (sumBtn) {
    sumBtn.classList.toggle("btn-primary", isSummary);
    sumBtn.classList.toggle("btn-secondary", !isSummary);
    sumBtn.setAttribute("aria-selected", String(isSummary));
  }
  show($("btn-outline-resummary"), isSummary);
  show($("outline-toolbar"), !isSummary);
  show($("outline-layout"), !isSummary);

  if (!isSummary) {
    abortSummaryRequest();
    show($("outline-summary-loading"), false);
    show($("outline-summary-content"), false);
    return;
  }

  const subject = state.currentSubject;
  if (!subject || !subject.content?.trim()) {
    return;
  }

  abortSummaryRequest();

  if (!forceRegenerate) {
    const cached = getCachedAiSummary(subject);
    if (cached) {
      renderOutlineSummary(cached);
      show($("outline-summary-loading"), false);
      show($("outline-summary-content"), true);
      return;
    }
  }

  const controller = new AbortController();
  state.summaryAbort = controller;
  state.summaryLoading = true;
  const resBtn = $("btn-outline-resummary");
  if (resBtn) {
    resBtn.disabled = true;
  }
  show($("outline-summary-content"), false);
  show($("outline-summary-loading"), true);

  try {
    const text = await generateAiSummaryForSubject(subject, controller.signal);
    if (state.summaryAbort !== controller) {
      return;
    }
    saveCachedAiSummary(subject, text);
    renderOutlineSummary(text);
    show($("outline-summary-loading"), false);
    show($("outline-summary-content"), true);
    showToast("✨ AI đã tóm tắt cốt lõi & lưu lại!", "success", 2200);
  } catch (err) {
    if (err?.name === "AbortError" || state.summaryAbort !== controller) {
      return;
    }
    const msg = err?.message || "Lỗi kết nối khi gọi Gemini API.";
    show($("outline-summary-loading"), false);
    const box = $("outline-summary-content");
    if (box) {
      box.textContent = msg;
      show(box, true);
    }
    showToast(msg, "error", 3500);
  } finally {
    if (state.summaryAbort === controller) {
      state.summaryAbort = null;
      state.summaryLoading = false;
      if (resBtn) {
        resBtn.disabled = false;
      }
    }
  }
}

function renderOutline() {
  const toc = $("outline-toc");
  const content = $("outline-content");
  const { outline } = state.parsed;
  if (toc) {
    toc.replaceChildren();
    outline.toc.forEach((item) => {
      const a = document.createElement("a");
      a.className = `toc-item toc-level-${item.level}`;
      a.href = `#${item.id}`;
      a.dataset.headingId = item.id;
      a.textContent = item.text;
      toc.appendChild(a);
    });
    show(toc, outline.toc.length > 0);
  }
  if (content) {
    content.innerHTML = outline.html || "<p>Tài liệu trống.</p>";
    renderMath(content);
  }
  setText($("outline-search-count"), "");
}

function handleTocClick(e) {
  const link = e.target.closest(".toc-item");
  if (!link) {
    return;
  }
  e.preventDefault();
  document.querySelectorAll(".toc-item").forEach((el) => el.classList.toggle("is-active", el === link));
  const target = document.getElementById(link.dataset.headingId);
  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    target.animate([{ backgroundColor: "rgba(250,204,21,.35)" }, { backgroundColor: "transparent" }], { duration: 1200 });
  }
  const tocWrap = link.closest(".outline-toc-wrap");
  if (tocWrap) {
    tocWrap.classList.remove("is-toc-open");
  }
  $("btn-toc-toggle")?.setAttribute("aria-expanded", "false");
}

let searchTimer = null;
function handleOutlineSearch(e) {
  clearTimeout(searchTimer);
  const kw = e.target.value;
  searchTimer = setTimeout(() => {
    if (!state.parsed) {
      return;
    }
    const { html, matchCount } = filterOutlineHtml(state.parsed.outline.html, kw);
    const content = $("outline-content");
    if (content) {
      content.innerHTML = html;
      renderMath(content);
    }
    setText($("outline-search-count"), kw.trim() ? `${matchCount} kết quả` : "");
    content?.querySelector(".search-highlight")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, 200);
}

function cardKey(card) {
  return `${state.currentSubject.id}:${card.id}`;
}

function renderFlashcard() {
  const total = state.cards.length;
  show($("flashcard-empty"), total === 0);
  show($("flashcard-stage"), total > 0);
  const cardEl = $("flashcard-card");
  if (!total) {
    setText($("flashcard-progress"), "0 / 0");
    return;
  }
  state.flashcardIndex = Math.min(Math.max(state.flashcardIndex, 0), total - 1);
  const card = state.cards[state.flashcardIndex];
  const mastered = state.masteredCardIds.has(cardKey(card));
  const masteredCount = state.cards.filter((c) => state.masteredCardIds.has(cardKey(c))).length;

  setText($("flashcard-progress"), `${state.flashcardIndex + 1} / ${total} · Đã thuộc: ${masteredCount}`);
  ["flashcard-front", "flashcard-back"].forEach((id) => {
    const el = $(id);
    if (el) {
      el.style.whiteSpace = "pre-line";
    }
  });
  setText($("flashcard-front"), card.front);
  setText($("flashcard-back"), card.back);
  renderMath($("flashcard-front"));
  renderMath($("flashcard-back"));
  if (cardEl) {
    cardEl.classList.remove("is-flipped");
    cardEl.classList.toggle("is-mastered", mastered);
    cardEl.dataset.cardId = card.id;
  }
  const btn = $("btn-card-mastered");
  if (btn) {
    btn.classList.toggle("is-mastered", mastered);
    btn.textContent = mastered ? "✓ Đã thuộc" : `Đã thuộc (+${XP_PER_ACTION} XP)`;
  }
  const prev = $("btn-card-prev");
  const next = $("btn-card-next");
  if (prev) {
    prev.disabled = state.flashcardIndex === 0;
  }
  if (next) {
    next.disabled = state.flashcardIndex === total - 1;
  }
}

function flipCard() {
  if (state.cards.length) {
    $("flashcard-card")?.classList.toggle("is-flipped");
  }
}

function moveCard(step) {
  const next = state.flashcardIndex + step;
  if (next >= 0 && next < state.cards.length) {
    state.flashcardIndex = next;
    renderFlashcard();
  }
}

function shuffleCards() {
  if (state.cards.length < 2) {
    return;
  }
  for (let i = state.cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [state.cards[i], state.cards[j]] = [state.cards[j], state.cards[i]];
  }
  state.flashcardIndex = 0;
  renderFlashcard();
  showToast("Đã xáo trộn bộ thẻ.", "info", 1600);
}

async function awardXP(set, key, label, amount = XP_PER_ACTION) {
  if (!state.currentUser || set.has(key)) {
    return false;
  }
  set.add(key);
  try {
    await addUserXP(state.currentUser.uid, amount);
    showToast(`+${amount} XP · ${label}`, "xp");
    return true;
  } catch (err) {
    set.delete(key);
    showToast(`Không thể cộng XP: ${errorMessage(err)}`, "error");
    return false;
  }
}

async function markMastered() {
  const card = state.cards[state.flashcardIndex];
  if (!card) {
    return;
  }
  const key = cardKey(card);
  if (state.masteredCardIds.has(key)) {
    showToast("Thẻ này đã được tính điểm trong phiên học.", "info", 2000);
    return;
  }
  const ok = await awardXP(state.masteredCardIds, key, "Đã thuộc thẻ!");
  if (ok && state.cards[state.flashcardIndex] === card) {
    renderFlashcard();
  }
}

function hashText(str) {
  let h = 2166136261;
  const s = String(str || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function detectQuestionLang(text) {
  return /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(text) ? "vi" : "en";
}

function normalizeAiQuestions(rawList, chapterId) {
  if (!Array.isArray(rawList)) {
    return [];
  }
  const out = [];
  for (const item of rawList) {
    const question = String(item?.question || "").trim();
    if (!question || !Array.isArray(item?.options) || item.options.length < 4) {
      continue;
    }
    const options = item.options.slice(0, 4).map((opt, idx) => {
      const s = String(opt ?? "").trim();
      const prefixRe = new RegExp(`^${LETTERS[idx]}[\\.\\)\\:]\\s+`, "i");
      return s.replace(prefixRe, "").trim() || s;
    });
    if (options.some((o) => !o)) {
      continue;
    }
    let ans = item.answerIndex;
    if (typeof ans === "string") {
      const upper = ans.trim().toUpperCase();
      ans = LETTERS.includes(upper) ? LETTERS.indexOf(upper) : Number(upper);
    }
    if (!Number.isInteger(ans) || ans < 0 || ans > 3) {
      continue;
    }
    out.push({
      itemId: `${chapterId}:${hashText(question)}`,
      chapterId,
      question,
      options,
      answerIndex: ans,
      explanation: String(item?.explanation || "").trim(),
      lang: detectQuestionLang(question)
    });
  }
  return out;
}

function getCachedAiQuiz(subject, chapter) {
  if (!subject?.id || !chapter?.id || !chapter?.content) {
    return null;
  }
  const hash = hashText(chapter.content);
  const storageKey = `${AI_QUIZ_CACHE_PREFIX}${subject.id}_${chapter.id}`;
  const remote = subject.aiQuizzes?.[chapter.id];
  if (remote && (!remote.hash || remote.hash === hash)) {
    const qs = normalizeAiQuestions(remote.questions, chapter.id);
    if (qs.length) {
      try {
        localStorage.setItem(storageKey, JSON.stringify({ hash, questions: remote.questions }));
      } catch {}
      return qs;
    }
  }
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const local = JSON.parse(raw);
      if (local && (!local.hash || local.hash === hash)) {
        const qs = normalizeAiQuestions(local.questions, chapter.id);
        if (qs.length) {
          if (isFirebaseConfigured && state.currentUser?.uid === subject.ownerId && (!remote || remote.hash !== hash)) {
            saveSubjectAiQuiz(subject.id, chapter.id, { hash, questions: local.questions }).catch(() => {});
          }
          return qs;
        }
      }
    }
  } catch {}
  return null;
}

function saveCachedAiQuiz(subject, chapter, questions) {
  if (!subject?.id || !chapter?.id || !questions.length) {
    return;
  }
  const hash = hashText(chapter.content);
  const clean = questions.map(({ question, options, answerIndex, explanation }) => ({
    question,
    options,
    answerIndex,
    explanation
  }));
  const entry = { hash, questions: clean };
  try {
    localStorage.setItem(`${AI_QUIZ_CACHE_PREFIX}${subject.id}_${chapter.id}`, JSON.stringify(entry));
  } catch {}
  subject.aiQuizzes = { ...(subject.aiQuizzes || {}), [chapter.id]: entry };
  if (isFirebaseConfigured && state.currentUser?.uid === subject.ownerId) {
    saveSubjectAiQuiz(subject.id, chapter.id, entry).catch((err) => {
      console.warn("saveSubjectAiQuiz:", err);
    });
  }
}

function refreshQuizChapterLabels() {
  const qs = $("quiz-chapter-select");
  if (!qs || !state.parsed || !state.currentSubject) {
    return;
  }
  for (const opt of Array.from(qs.options)) {
    const ch = state.parsed.chapters.find((c) => c.id === opt.value);
    if (ch) {
      const cached = getCachedAiQuiz(state.currentSubject, ch);
      opt.textContent = cached ? `${ch.title} (✓ ${cached.length} câu AI)` : ch.title;
    }
  }
}

function populateChapterSelects() {
  const { chapters, flashcards, isSubTopics } = state.parsed;
  const unitLabel = isSubTopics ? "Chủ đề" : "Chương";
  const allLabel = isSubTopics ? "Tất cả chủ đề" : "Tất cả chương";

  const flashLabel = document.querySelector('label[for="flashcard-chapter-select"]');
  if (flashLabel) {
    flashLabel.textContent = `Lọc theo ${unitLabel}`;
  }
  const quizLabel = document.querySelector('label[for="quiz-chapter-select"]');
  if (quizLabel) {
    quizLabel.textContent = `Chọn ${unitLabel}`;
  }

  const fs = $("flashcard-chapter-select");
  if (fs) {
    fs.replaceChildren(new Option(`${allLabel} (${flashcards.length} thẻ)`, "all"));
    chapters
      .filter((c) => c.cardCount > 0)
      .forEach((c) => fs.appendChild(new Option(`${c.title} (${c.cardCount} thẻ)`, c.id)));
    fs.value = "all";
  }
  const qs = $("quiz-chapter-select");
  if (qs) {
    qs.replaceChildren();
    chapters
      .filter((c) => Boolean(c.content?.trim()))
      .forEach((c) => {
        const cached = getCachedAiQuiz(state.currentSubject, c);
        const label = cached ? `${c.title} (✓ ${cached.length} câu AI)` : c.title;
        qs.appendChild(new Option(label, c.id));
      });
  }
}

function applyFlashcardChapter(value) {
  if (!state.parsed) {
    return;
  }
  state.flashChapter = value;
  state.cards = state.parsed.flashcards.filter((c) => value === "all" || c.chapterId === value);
  state.flashcardIndex = 0;
  renderFlashcard();
}

function chapterTitle(id) {
  return state.parsed?.chapters.find((c) => c.id === id)?.title || "";
}

function setQuizButtonsBusy(busy) {
  const startBtn = $("btn-quiz-start");
  const regenBtn = $("btn-quiz-regenerate");
  if (startBtn) {
    startBtn.disabled = busy;
  }
  if (regenBtn) {
    regenBtn.disabled = busy;
  }
}

function abortQuizRequest() {
  if (state.quizAbort) {
    state.quizAbort.abort();
    state.quizAbort = null;
  }
  state.quizLoading = false;
  setQuizButtonsBusy(false);
}

function resetQuiz() {
  abortQuizRequest();
  state.quiz = { questions: [], index: 0, correct: 0, xp: 0, answers: {} };
  const available = Boolean($("quiz-chapter-select")?.options.length);
  setText($("quiz-idle-title"), 'Chọn một chương hoặc bấm "🔄 Tạo bộ đề mới bằng AI" để bắt đầu.');
  setText($("quiz-idle-desc"), "Mỗi câu đúng được +15 XP (tối đa 1 lần/câu trong phiên). Phím tắt: A-D hoặc 1-4.");
  show($("quiz-filter"), available);
  show($("quiz-empty"), !available);
  show($("quiz-loading"), false);
  show($("quiz-idle"), available);
  show($("quiz-stage"), false);
  show($("quiz-result"), false);
}

function parseAiQuizJson(rawText) {
  const cleaned = String(rawText || "")
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  if (!cleaned) {
    return [];
  }
  try {
    const direct = JSON.parse(cleaned);
    return Array.isArray(direct) ? direct : Array.isArray(direct?.questions) ? direct.questions : [];
  } catch {
    const start = cleaned.indexOf("[");
    const end = cleaned.lastIndexOf("]");
    if (start >= 0 && end > start) {
      const sliced = JSON.parse(cleaned.slice(start, end + 1));
      return Array.isArray(sliced) ? sliced : [];
    }
    throw new Error("Dữ liệu trả về từ AI không đúng định dạng JSON.");
  }
}

async function generateAiQuizForChapter(subject, chapter, signal) {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error("Chưa có Gemini API Key. Hãy nhập key riêng trong Cài đặt StudyBot hoặc cấu hình config/gemini trên Firestore.");
  }
  const chapterText = String(chapter.content || "").slice(0, MAX_GEMINI_CHARS);
  const userContent = `Môn học: ${subject.title}\nChương: ${chapter.title}\n\n--- NỘI DUNG CHƯƠNG ---\n${chapterText}\n--- HẾT NỘI DUNG CHƯƠNG ---`;
  const { res, data } = await callGeminiWithFallback(
    {
      system_instruction: { parts: [{ text: QUIZ_AI_PROMPT }] },
      contents: [{ role: "user", parts: [{ text: userContent }] }],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 8192,
        responseMimeType: "application/json",
        thinkingConfig: { thinkingBudget: 2048 }
      }
    },
    apiKey,
    signal
  );
  if (!res.ok) {
    const rawMsg = data?.error?.message || "";
    const detail = rawMsg ? ` (HTTP ${res.status}: ${rawMsg})` : ` (HTTP ${res.status})`;
    console.error("Gemini Quiz API error:", res.status, data);
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      throw new Error(`Gemini API Key không hợp lệ hoặc bị từ chối truy cập${detail}.`);
    }
    if (res.status === 429) {
      throw new Error(`Đã vượt giới hạn lượt gọi Gemini API (Quota)${detail}. Vui lòng đợi một lát rồi thử lại.`);
    }
    if (res.status >= 500) {
      throw new Error(`Máy chủ Gemini đang bận${detail}, vui lòng thử lại sau giây lát.`);
    }
    throw new Error(`Lỗi Gemini API${detail}.`);
  }

  const parts = data?.candidates?.[0]?.content?.parts || [];
  const rawText = parts
    .filter((p) => typeof p?.text === "string" && !p.thought)
    .map((p) => p.text)
    .join("")
    .trim();

  const parsedList = parseAiQuizJson(rawText);
  const questions = normalizeAiQuestions(parsedList, chapter.id);
  if (!questions.length) {
    throw new Error("AI chưa tạo được bộ câu hỏi hợp lệ cho chương này. Vui lòng bấm tạo lại.");
  }
  return questions;
}

async function startQuiz(forceRegenerate = false) {
  const chapterId = $("quiz-chapter-select")?.value;
  const subject = state.currentSubject;
  const chapter = state.parsed?.chapters.find((c) => c.id === chapterId);
  if (!subject || !chapter || !chapter.content?.trim()) {
    return;
  }

  abortQuizRequest();

  if (!forceRegenerate) {
    const cached = getCachedAiQuiz(subject, chapter);
    if (cached?.length) {
      state.quiz = { questions: cached, index: 0, correct: 0, xp: 0, answers: {} };
      show($("quiz-loading"), false);
      show($("quiz-idle"), false);
      show($("quiz-result"), false);
      show($("quiz-stage"), true);
      renderQuestion();
      return;
    }
  }

  const controller = new AbortController();
  state.quizAbort = controller;
  state.quizLoading = true;
  setQuizButtonsBusy(true);
  setText($("quiz-loading-text"), "✨ AI đang phân tích chương và biên soạn đề thi...");
  show($("quiz-idle"), false);
  show($("quiz-result"), false);
  show($("quiz-stage"), false);
  show($("quiz-loading"), true);

  try {
    const questions = await generateAiQuizForChapter(subject, chapter, controller.signal);
    if (state.quizAbort !== controller) {
      return;
    }
    saveCachedAiQuiz(subject, chapter, questions);
    refreshQuizChapterLabels();
    state.quiz = { questions, index: 0, correct: 0, xp: 0, answers: {} };
    show($("quiz-loading"), false);
    show($("quiz-stage"), true);
    renderQuestion();
    showToast(`✨ AI đã biên soạn & lưu ${questions.length} câu hỏi cho "${chapter.title}"!`, "success", 2400);
  } catch (err) {
    if (err?.name === "AbortError" || state.quizAbort !== controller) {
      return;
    }
    const msg = err?.message || "Lỗi kết nối mạng khi gọi Gemini API.";
    show($("quiz-loading"), false);
    setText($("quiz-idle-title"), msg);
    setText($("quiz-idle-desc"), 'Kiểm tra kết nối hoặc API Key rồi bấm "🔄 Tạo bộ đề mới bằng AI" để thử lại.');
    show($("quiz-idle"), true);
    showToast(msg, "error", 3500);
  } finally {
    if (state.quizAbort === controller) {
      state.quizAbort = null;
      state.quizLoading = false;
      setQuizButtonsBusy(false);
    }
  }
}

function renderQuizNav() {
  const grid = $("quiz-nav-grid");
  if (!grid) {
    return;
  }
  const qz = state.quiz;
  grid.replaceChildren();
  qz.questions.forEach((q, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "quiz-nav-item";
    btn.dataset.index = String(i);
    btn.textContent = String(i + 1);
    const chosen = qz.answers[i];
    if (chosen !== undefined) {
      btn.classList.add(chosen === q.answerIndex ? "is-correct" : "is-wrong");
    }
    if (i === qz.index) {
      btn.classList.add("is-current");
      btn.setAttribute("aria-current", "true");
    }
    grid.appendChild(btn);
  });
  grid.querySelector(".quiz-nav-item.is-current")?.scrollIntoView({ block: "nearest", inline: "nearest" });
}

function updateQuizProgress() {
  const qz = state.quiz;
  const total = qz.questions.length || 1;
  const answeredCount = Object.keys(qz.answers).length;
  setText($("quiz-progress"), `Câu ${qz.index + 1} / ${total}`);
  setText($("quiz-score"), `Đúng: ${qz.correct}`);
  const fill = $("quiz-progress-fill");
  if (fill) {
    fill.style.width = `${(answeredCount / total) * 100}%`;
  }
}

function applyQuizFeedback(q, chosen, fresh = false) {
  const ok = chosen === q.answerIndex;
  document.querySelectorAll("#quiz-options .quiz-option").forEach((btn, i) => {
    btn.disabled = true;
    btn.classList.remove("is-correct", "is-wrong", "is-dim");
    if (i === q.answerIndex) {
      btn.classList.add("is-correct");
    } else if (i === chosen) {
      btn.classList.add("is-wrong");
    } else {
      btn.classList.add("is-dim");
    }
  });
  const title = document.createElement("strong");
  const isEn = q.lang === "en";
  if (ok) {
    title.textContent = isEn
      ? fresh
        ? `✅ Correct! +${QUIZ_XP} XP`
        : "✅ Correct! (already scored in this session)"
      : fresh
        ? `✅ Chính xác! +${QUIZ_XP} XP`
        : "✅ Chính xác! (câu này đã được tính điểm trước đó)";
  } else {
    title.textContent = isEn
      ? `❌ Incorrect. The correct answer is ${LETTERS[q.answerIndex]}.`
      : `❌ Chưa đúng. Đáp án đúng là ${LETTERS[q.answerIndex]}.`;
  }
  const note = document.createElement("span");
  note.textContent = q.explanation;
  const fb = $("quiz-feedback");
  if (fb) {
    fb.className = `quiz-feedback ${ok ? "is-correct" : "is-wrong"}`;
    fb.replaceChildren(title, note);
    show(fb, true);
    renderMath(note);
  }
}

function goToQuiz(index) {
  const qz = state.quiz;
  if (index < 0 || index >= qz.questions.length) {
    return;
  }
  qz.index = index;
  renderQuestion();
}

function renderQuestion() {
  const qz = state.quiz;
  const q = qz.questions[qz.index];
  if (!q) {
    return;
  }
  const chosen = qz.answers[qz.index];
  const last = qz.index === qz.questions.length - 1;
  updateQuizProgress();
  const chTitle = chapterTitle(q.chapterId);
  setText($("quiz-chapter-tag"), q.typeLabel ? `${chTitle} · ${q.typeLabel}` : chTitle);
  setText($("quiz-question"), q.question);
  renderMath($("quiz-question"));
  document.querySelectorAll("#quiz-options .quiz-option").forEach((btn, i) => {
    btn.className = "quiz-option";
    btn.disabled = false;
    const optText = btn.querySelector(".quiz-option-text");
    optText.textContent = q.options[i];
    renderMath(optText);
  });
  if (chosen !== undefined) {
    applyQuizFeedback(q, chosen, false);
  } else {
    show($("quiz-feedback"), false);
  }
  const prevBtn = $("btn-quiz-prev");
  if (prevBtn) {
    prevBtn.disabled = qz.index === 0;
  }
  const nextBtn = $("btn-quiz-next");
  if (nextBtn) {
    setText(nextBtn, last ? "Xem kết quả" : "Câu sau →");
    show(nextBtn, true);
  }
  renderQuizNav();
  $("quiz-stage")?.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 220 });
}

async function answerQuiz(idx) {
  const qz = state.quiz;
  const q = qz.questions[qz.index];
  if (!q || qz.answers[qz.index] !== undefined || !state.currentSubject) {
    return;
  }
  qz.answers[qz.index] = idx;
  const ok = idx === q.answerIndex;
  const key = `${state.currentSubject.id}:${q.itemId}`;
  const fresh = ok && !state.solvedQuizIds.has(key);

  applyQuizFeedback(q, idx, fresh);
  if (ok) {
    qz.correct++;
  }
  recordQuizStat(q.chapterId, ok);
  updateQuizProgress();
  renderQuizNav();

  if (ok) {
    if (await awardXP(state.solvedQuizIds, key, "Trả lời đúng!", QUIZ_XP)) {
      qz.xp += QUIZ_XP;
    }
  }
}

function prevQuiz() {
  goToQuiz(state.quiz.index - 1);
}

function nextQuiz() {
  const qz = state.quiz;
  if (qz.index + 1 < qz.questions.length) {
    goToQuiz(qz.index + 1);
    return;
  }
  const total = qz.questions.length;
  const pct = Math.round((qz.correct / total) * 100);
  show($("quiz-stage"), false);
  show($("quiz-result"), true);
  setText($("quiz-result-emoji"), pct >= 80 ? "🏆" : pct >= 50 ? "👍" : "💪");
  setText($("quiz-result-text"), `Đúng ${qz.correct} / ${total} câu (${pct}%) · Nhận được +${qz.xp} XP`);
  if (Object.keys(state.quizStats).length) {
    toggleQuizAnalytics(true);
  }
}

function loadQuizStats(subjectId) {
  if (!subjectId) {
    return {};
  }
  try {
    const raw = localStorage.getItem(`${QUIZ_STATS_PREFIX}${subjectId}`);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveQuizStats(subjectId, stats) {
  if (!subjectId) {
    return;
  }
  try {
    if (Object.keys(stats).length) {
      localStorage.setItem(`${QUIZ_STATS_PREFIX}${subjectId}`, JSON.stringify(stats));
    } else {
      localStorage.removeItem(`${QUIZ_STATS_PREFIX}${subjectId}`);
    }
  } catch {}
}

function destroyQuizChart() {
  if (state.quizChart) {
    state.quizChart.destroy();
    state.quizChart = null;
  }
}

function recordQuizStat(chapterId, ok) {
  if (!state.currentSubject || !chapterId) {
    return;
  }
  const cur = state.quizStats[chapterId] || { correct: 0, wrong: 0 };
  if (ok) {
    cur.correct += 1;
  } else {
    cur.wrong += 1;
  }
  state.quizStats[chapterId] = cur;
  saveQuizStats(state.currentSubject.id, state.quizStats);
  renderQuizAnalytics();
}

function getAnalyticsRows() {
  const chapters = state.parsed?.chapters || [];
  const rows = [];
  const used = new Set();

  for (const ch of chapters) {
    const stat = state.quizStats[ch.id];
    const correct = Number(stat?.correct || 0);
    const wrong = Number(stat?.wrong || 0);
    const done = correct + wrong;
    if (done > 0) {
      used.add(ch.id);
      rows.push({
        chapterId: ch.id,
        title: ch.title,
        done,
        correct,
        wrong,
        pct: Math.round((correct / done) * 100),
        canRetry: Boolean(ch.content?.trim())
      });
    }
  }

  for (const [id, stat] of Object.entries(state.quizStats)) {
    if (used.has(id)) {
      continue;
    }
    const correct = Number(stat?.correct || 0);
    const wrong = Number(stat?.wrong || 0);
    const done = correct + wrong;
    if (done > 0) {
      rows.push({
        chapterId: id,
        title: chapterTitle(id) || id,
        done,
        correct,
        wrong,
        pct: Math.round((correct / done) * 100),
        canRetry: false
      });
    }
  }
  return rows;
}

function getThemeChartPalette() {
  const cs = getComputedStyle(document.documentElement);
  const dark = Boolean($("theme-toggle")?.checked || document.documentElement.dataset.theme === "dark");
  return {
    text: cs.getPropertyValue("--text-primary").trim() || (dark ? "#f8fafc" : "#0f172a"),
    muted: cs.getPropertyValue("--text-secondary").trim() || (dark ? "#cbd5e1" : "#475569"),
    grid: cs.getPropertyValue("--border-color").trim() || (dark ? "#1f2937" : "#e2e8f0"),
    surface: cs.getPropertyValue("--bg-surface").trim() || (dark ? "#111827" : "#ffffff"),
    weak: dark ? "#f87171" : "#ef4444",
    mid: dark ? "#fbbf24" : "#f59e0b",
    strong: dark ? "#34d399" : "#10b981",
    wrongBar: dark ? "rgba(251, 146, 60, 0.8)" : "rgba(234, 88, 12, 0.78)"
  };
}

function shortLabel(text, maxLen = 28) {
  return text.length > maxLen ? `${text.slice(0, maxLen - 1).trim()}…` : text;
}

function renderQuizChart(rows) {
  const canvas = $("quiz-analytics-chart");
  const wrap = $("quiz-chart-wrap");
  if (!canvas || !wrap || !state.analyticsOpen || !rows.length || typeof window.Chart !== "function") {
    if (!rows.length) {
      destroyQuizChart();
    }
    return;
  }

  wrap.style.height = `${Math.max(220, rows.length * 54 + 68)}px`;
  const p = getThemeChartPalette();
  const labels = rows.map((r) => shortLabel(r.title));
  const pctData = rows.map((r) => r.pct);
  const wrongData = rows.map((r) => r.wrong);
  const pctColors = rows.map((r) => (r.pct < 50 ? p.weak : r.pct >= 80 ? p.strong : p.mid));
  const maxWrong = Math.max(4, ...wrongData);

  const options = {
    indexAxis: "y",
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: {
        position: "bottom",
        labels: { color: p.text, boxWidth: 12, padding: 14, font: { family: "Inter, sans-serif", size: 12, weight: "600" } }
      },
      tooltip: {
        backgroundColor: p.surface,
        titleColor: p.text,
        bodyColor: p.muted,
        borderColor: p.grid,
        borderWidth: 1,
        padding: 10,
        callbacks: {
          title: (items) => {
            const idx = items[0]?.dataIndex ?? 0;
            return rows[idx]?.title || "";
          },
          label: (ctx) => {
            const r = rows[ctx.dataIndex];
            if (!r) {
              return "";
            }
            if (ctx.datasetIndex === 0) {
              return ` Tỷ lệ đúng: ${r.pct}% (${r.correct}/${r.done} câu)`;
            }
            return ` Số câu sai: ${r.wrong} câu`;
          }
        }
      }
    },
    scales: {
      y: {
        ticks: { color: p.text, font: { family: "Inter, sans-serif", size: 12, weight: "500" } },
        grid: { display: false }
      },
      x: {
        position: "bottom",
        min: 0,
        max: 100,
        title: { display: true, text: "Tỷ lệ chính xác (%)", color: p.muted, font: { size: 11.5 } },
        ticks: { color: p.muted, callback: (v) => `${v}%` },
        grid: { color: p.grid }
      },
      xWrong: {
        position: "top",
        min: 0,
        suggestedMax: maxWrong,
        title: { display: true, text: "Số câu làm sai", color: p.muted, font: { size: 11.5 } },
        ticks: { color: p.muted, stepSize: 1, precision: 0 },
        grid: { drawOnChartArea: false }
      }
    }
  };

  if (state.quizChart) {
    state.quizChart.data.labels = labels;
    state.quizChart.data.datasets[0].data = pctData;
    state.quizChart.data.datasets[0].backgroundColor = pctColors;
    state.quizChart.data.datasets[1].data = wrongData;
    state.quizChart.data.datasets[1].backgroundColor = p.wrongBar;
    state.quizChart.options = options;
    state.quizChart.update("active");
    return;
  }

  state.quizChart = new window.Chart(canvas, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Tỷ lệ đúng (%)",
          data: pctData,
          backgroundColor: pctColors,
          borderRadius: 6,
          barThickness: 16,
          xAxisID: "x"
        },
        {
          label: "Số câu sai",
          data: wrongData,
          backgroundColor: p.wrongBar,
          borderRadius: 6,
          barThickness: 12,
          xAxisID: "xWrong"
        }
      ]
    },
    options
  });
}

function renderQuizAnalytics() {
  const rows = getAnalyticsRows();
  const hasData = rows.length > 0;
  show($("quiz-analytics-empty"), !hasData);
  show($("quiz-analytics-body"), hasData);
  show($("btn-quiz-reset-stats"), hasData);

  if (!hasData) {
    setText($("quiz-analytics-summary"), "Chưa có dữ liệu làm bài.");
    destroyQuizChart();
    return;
  }

  const totalDone = rows.reduce((sum, r) => sum + r.done, 0);
  const totalCorrect = rows.reduce((sum, r) => sum + r.correct, 0);
  const totalWrong = rows.reduce((sum, r) => sum + r.wrong, 0);
  const overallPct = Math.round((totalCorrect / totalDone) * 100);
  const weakCount = rows.filter((r) => r.pct < 50).length;
  const weakNote = weakCount ? ` · ⚠️ ${weakCount} chương cần ôn gấp` : "";
  setText($("quiz-analytics-summary"), `Tổng đã làm: ${totalDone} câu · Đúng: ${totalCorrect} (${overallPct}%) · Sai: ${totalWrong}${weakNote}`);

  const tbody = $("quiz-stats-tbody");
  if (tbody) {
    tbody.replaceChildren();
    for (const r of rows) {
      const tr = document.createElement("tr");

      const tdName = document.createElement("td");
      const nameWrap = document.createElement("div");
      nameWrap.className = "quiz-chapter-cell";
      const nameSpan = document.createElement("span");
      nameSpan.textContent = r.title;
      nameWrap.appendChild(nameSpan);
      if (r.pct < 50) {
        const tag = document.createElement("span");
        tag.className = "quiz-weak-tag";
        tag.textContent = "Cần ôn gấp";
        nameWrap.appendChild(tag);
      }
      tdName.appendChild(nameWrap);

      const tdDone = document.createElement("td");
      tdDone.textContent = String(r.done);

      const tdCorrect = document.createElement("td");
      tdCorrect.className = "quiz-stat-correct";
      tdCorrect.textContent = String(r.correct);

      const tdWrong = document.createElement("td");
      tdWrong.className = "quiz-stat-wrong";
      tdWrong.textContent = String(r.wrong);

      const tdPct = document.createElement("td");
      const pill = document.createElement("span");
      pill.className = `accuracy-pill ${r.pct < 50 ? "is-weak" : r.pct >= 80 ? "is-strong" : "is-mid"}`;
      pill.textContent = `${r.pct}%`;
      tdPct.appendChild(pill);

      const tdAct = document.createElement("td");
      const retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "btn btn-secondary btn-sm quiz-retry-chapter-btn";
      retryBtn.dataset.chapterId = r.chapterId;
      retryBtn.textContent = "Luyện lại chương này";
      retryBtn.disabled = !r.canRetry;
      tdAct.appendChild(retryBtn);

      tr.append(tdName, tdDone, tdCorrect, tdWrong, tdPct, tdAct);
      tbody.appendChild(tr);
    }
  }

  renderQuizChart(rows);
}

function toggleQuizAnalytics(force) {
  const sec = $("quiz-analytics");
  const btn = $("btn-quiz-analytics");
  if (!sec) {
    return;
  }
  const open = typeof force === "boolean" ? force : !state.analyticsOpen;
  state.analyticsOpen = open;
  show(sec, open);
  if (btn) {
    btn.classList.toggle("is-active", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = open ? "📊 Ẩn phân tích điểm yếu" : "📊 Xem phân tích điểm yếu từng chương";
  }
  if (open) {
    renderQuizAnalytics();
  }
}

function retryChapterFromStats(chapterId) {
  const select = $("quiz-chapter-select");
  if (!select || !chapterId) {
    return;
  }
  const hasOpt = Array.from(select.options).some((opt) => opt.value === chapterId);
  if (!hasOpt) {
    showToast("Chương này không có đủ câu hỏi để luyện lại.", "error");
    return;
  }
  select.value = chapterId;
  startQuiz(false);
  $("panel-quiz")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function resetQuizStats() {
  if (!state.currentSubject) {
    return;
  }
  if (!confirm("Xóa toàn bộ thống kê đúng/sai từng chương của môn học này?")) {
    return;
  }
  state.quizStats = {};
  saveQuizStats(state.currentSubject.id, state.quizStats);
  renderQuizAnalytics();
  showToast("Đã xóa thống kê trắc nghiệm của môn này.", "info", 2000);
}

function handleQuizKey(e) {
  if (state.quizLoading || $("quiz-stage")?.classList.contains("is-hidden")) {
    return;
  }
  const k = e.key.toLowerCase();
  const idx = k.length === 1 ? Math.max("1234".indexOf(k), "abcd".indexOf(k)) : -1;
  if (idx >= 0) {
    answerQuiz(idx);
  } else if (e.key === "ArrowLeft") {
    prevQuiz();
  } else if (e.key === "ArrowRight" || (e.key === "Enter" && document.activeElement?.tagName !== "BUTTON")) {
    nextQuiz();
  }
}

function renderCloze() {
  const { cloze } = state.parsed;
  const content = $("cloze-content");
  show($("cloze-empty"), cloze.items.length === 0);
  show(content, cloze.items.length > 0);
  if (content) {
    content.innerHTML = cloze.items.length ? cloze.html : "";
    renderMath(content);
  }
  updateClozeStats();
}

function updateClozeStats() {
  const total = state.parsed?.cloze.items.length || 0;
  const correct = document.querySelectorAll("#cloze-content .cloze-item.is-correct").length;
  setText($("cloze-stats"), `Đúng: ${correct} / ${total}`);
}

function closeClozeEditor(item) {
  item.classList.remove("is-editing", "is-wrong");
  item.querySelector(".cloze-input-wrap")?.remove();
}

function revealCloze(item) {
  closeClozeEditor(item);
  item.classList.add("is-revealed");
  const blank = item.querySelector(".cloze-blank");
  if (blank) {
    blank.textContent = item.dataset.answer;
    blank.disabled = true;
    renderMath(blank);
  }
}

function openClozeEditor(item) {
  if (item.classList.contains("is-revealed") || item.classList.contains("is-editing")) {
    return;
  }
  document.querySelectorAll("#cloze-content .cloze-item.is-editing").forEach(closeClozeEditor);
  item.classList.add("is-editing");

  const wrap = document.createElement("span");
  wrap.className = "cloze-input-wrap";
  const input = document.createElement("input");
  input.type = "text";
  input.className = "cloze-input";
  input.placeholder = "Nhập từ khóa...";
  input.autocomplete = "off";
  input.size = Math.min(Math.max(item.dataset.answer.length, 6), 24);
  const check = document.createElement("button");
  check.type = "button";
  check.className = "cloze-check-btn";
  check.textContent = "✓";
  check.title = "Kiểm tra (Enter)";
  const reveal = document.createElement("button");
  reveal.type = "button";
  reveal.className = "cloze-reveal-btn";
  reveal.textContent = "👁";
  reveal.title = "Xem đáp án (không cộng XP)";
  wrap.append(input, check, reveal);
  item.appendChild(wrap);
  input.focus();
}

async function checkCloze(item) {
  const input = item.querySelector(".cloze-input");
  if (!input || !state.currentSubject) {
    return;
  }
  if (!input.value.trim()) {
    input.focus();
    return;
  }
  if (normalizeAnswer(input.value) !== normalizeAnswer(item.dataset.answer)) {
    item.classList.add("is-wrong");
    input.animate(
      [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-4px)" }, { transform: "translateX(0)" }],
      { duration: 320 }
    );
    input.select();
    return;
  }
  item.classList.remove("is-wrong");
  revealCloze(item);
  item.classList.add("is-correct");
  updateClozeStats();
  const key = `${state.currentSubject.id}:${item.dataset.clozeId}`;
  if (state.solvedClozeIds.has(key)) {
    showToast("Chính xác! (Ô này đã được tính điểm trước đó)", "info", 2000);
    return;
  }
  await awardXP(state.solvedClozeIds, key, "Điền đúng từ khóa!");
}

function handleClozeClick(e) {
  const item = e.target.closest(".cloze-item");
  if (!item) {
    return;
  }
  if (e.target.closest(".cloze-blank")) {
    openClozeEditor(item);
  } else if (e.target.closest(".cloze-check-btn")) {
    checkCloze(item);
  } else if (e.target.closest(".cloze-reveal-btn")) {
    revealCloze(item);
  }
}

function handleClozeKeydown(e) {
  if (!e.target.classList.contains("cloze-input")) {
    return;
  }
  const item = e.target.closest(".cloze-item");
  if (e.key === "Enter") {
    e.preventDefault();
    checkCloze(item);
  } else if (e.key === "Escape") {
    closeClozeEditor(item);
    item.querySelector(".cloze-blank")?.focus();
  } else if (item.classList.contains("is-wrong")) {
    item.classList.remove("is-wrong");
  }
}

function revealAllCloze() {
  const items = document.querySelectorAll("#cloze-content .cloze-item:not(.is-revealed)");
  items.forEach(revealCloze);
  if (items.length) {
    showToast("Đã mở toàn bộ từ khóa (không cộng XP).", "info", 2000);
  }
}

function resetCloze() {
  if (state.parsed) {
    renderCloze();
    showToast("Đã che lại toàn bộ từ khóa.", "info", 1600);
  }
}

function openModal(subject = null) {
  state.editingSubjectId = subject ? subject.id : null;
  $("subject-form")?.reset();
  setText($("modal-title"), subject ? "Chỉnh sửa bộ đề" : "Tạo bộ đề mới");
  if (subject) {
    $("input-subject-title").value = subject.title;
    $("input-subject-content").value = subject.content;
    $("input-subject-public").checked = subject.isPublic;
  }
  setModalError("");
  const modal = $("subject-modal");
  modal?.classList.add("is-open");
  modal?.classList.remove("is-hidden");
  setTimeout(() => $("input-subject-title")?.focus(), 50);
}

function closeModal() {
  const modal = $("subject-modal");
  modal?.classList.remove("is-open");
  modal?.classList.add("is-hidden");
  state.editingSubjectId = null;
}

function isModalOpen() {
  const modal = $("subject-modal");
  return Boolean(modal && modal.classList.contains("is-open"));
}

function openGuideModal() {
  const modal = $("guide-modal");
  modal?.classList.add("is-open");
  modal?.classList.remove("is-hidden");
}

function closeGuideModal() {
  const modal = $("guide-modal");
  modal?.classList.remove("is-open");
  modal?.classList.add("is-hidden");
}

function isGuideModalOpen() {
  const modal = $("guide-modal");
  return Boolean(modal && modal.classList.contains("is-open"));
}

function setModalError(msg) {
  const el = $("modal-error");
  setText(el, msg);
  show(el, Boolean(msg));
}

function setLoadingMessage(msg = "Đang tải dữ liệu...") {
  const el = document.querySelector("#loading-overlay .loading-text");
  if (el) {
    el.textContent = msg;
  }
}

function readTextFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Không đọc được file."));
    reader.readAsText(file, "UTF-8");
  });
}

let pdfWorkerReady = false;
function ensurePdfWorker(pdfjs) {
  if (pdfWorkerReady || pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfWorkerReady = true;
    return;
  }
  try {
    const blob = new Blob([`importScripts("${PDF_WORKER_CDN}");`], { type: "application/javascript" });
    pdfjs.GlobalWorkerOptions.workerSrc = URL.createObjectURL(blob);
  } catch {
    pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER_CDN;
  }
  pdfWorkerReady = true;
}

function formatPdfLineSegments(segs) {
  const merged = [];
  for (const s of segs) {
    if (!s.text) {
      continue;
    }
    const prev = merged[merged.length - 1];
    if (prev && prev.isBold === s.isBold) {
      prev.text += s.text;
    } else {
      merged.push({ text: s.text, isBold: s.isBold });
    }
  }
  const hasBold = merged.some((m) => m.isBold && /[\p{L}\d]/u.test(m.text));
  const hasNormal = merged.some((m) => !m.isBold && /[\p{L}\d]/u.test(m.text));
  if (!hasBold || !hasNormal) {
    return merged.map((m) => m.text).join("").trim();
  }
  return merged
    .map((m) => {
      if (!m.isBold) {
        return m.text;
      }
      const lead = (m.text.match(/^\s*/) || [""])[0];
      const trail = (m.text.match(/\s*$/) || [""])[0];
      const core = m.text.trim();
      if (core.length < 2 || !/[\p{L}\d]/u.test(core) || core.includes("**")) {
        return m.text;
      }
      const bulletMatch = core.match(/^([•●○◦▪▫■□➢➣➤►▸▹‣⁃❖✦✧➔➜➝\-*+\uE000-\uF8FF]+\s*)(.+)$/u);
      if (bulletMatch) {
        return `${lead}${bulletMatch[1]}**${bulletMatch[2].trim()}**${trail}`;
      }
      return `${lead}**${core}**${trail}`;
    })
    .join("")
    .trim();
}

async function readPdfFile(file) {
  const pdfjs = window.pdfjsLib;
  if (!pdfjs) {
    throw new Error("Thư viện PDF.js chưa sẵn sàng. Vui lòng kiểm tra kết nối mạng và thử lại.");
  }
  ensurePdfWorker(pdfjs);

  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  const pagesLines = [];
  const allFontSizes = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    setLoadingMessage(`Đang trích xuất slide PDF (${p}/${pdf.numPages})...`);
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const styles = content.styles || {};
    const lines = [];
    let cur = null;
    let forceNew = false;

    const pushCur = () => {
      if (!cur) {
        return;
      }
      const plainText = cur.segs.map((s) => s.text).join("").trim();
      if (plainText) {
        const boldChars = cur.segs.filter((s) => s.isBold).reduce((acc, s) => acc + s.text.trim().length, 0);
        const totalChars = plainText.replace(/\s+/g, "").length || 1;
        const entry = {
          plainText,
          richText: formatPdfLineSegments(cur.segs),
          fontSize: cur.fontSize,
          allBold: boldChars / totalChars >= 0.75
        };
        lines.push(entry);
        if (plainText.length >= 4) {
          allFontSizes.push(cur.fontSize);
        }
      }
      cur = null;
    };

    for (const item of content.items || []) {
      const raw = String(item.str ?? "");
      if (!raw.trim()) {
        if (cur && raw.includes(" ")) {
          cur.endSpace = true;
        }
        if (item.hasEOL) {
          forceNew = true;
        }
        continue;
      }
      const tx = item.transform || [0, 0, 0, 12, 0, 0];
      const x = tx[4] || 0;
      const y = tx[5] || 0;
      const fontSize = Math.max(1, Math.round((item.height || Math.hypot(tx[2], tx[3]) || Math.abs(tx[0]) || 12) * 10) / 10);
      const width = item.width || raw.length * fontSize * 0.5;
      const fontMeta = `${item.fontName || ""} ${styles[item.fontName]?.fontFamily || ""}`;
      const isBold = /bold|black|heavy|semibold|demi/i.test(fontMeta);

      const sameLine =
        !forceNew &&
        cur &&
        Math.abs(y - cur.y) <= Math.max(2.5, Math.min(fontSize, cur.fontSize) * 0.48) &&
        x >= cur.endX - fontSize * 1.6;

      if (!sameLine) {
        pushCur();
        cur = { y, endX: x + width, fontSize, endSpace: /\s$/.test(raw), segs: [{ text: raw, isBold }] };
      } else {
        const dx = x - cur.endX;
        const needSpace = (cur.endSpace || dx > fontSize * 0.18) && !/\s$/.test(cur.segs[cur.segs.length - 1].text) && !/^\s/.test(raw);
        cur.segs.push({ text: `${needSpace ? " " : ""}${raw}`, isBold });
        cur.endX = Math.max(cur.endX, x + width);
        cur.fontSize = Math.max(cur.fontSize, fontSize);
        cur.endSpace = /\s$/.test(raw);
      }
      forceNew = Boolean(item.hasEOL);
    }
    pushCur();
    if (lines.length) {
      pagesLines.push({ pageNum: p, lines });
    }
  }

  if (!pagesLines.length) {
    throw new Error("File PDF này không có lớp văn bản (có thể là ảnh scan) nên không thể trích xuất.");
  }

  const sortedSizes = [...allFontSizes].sort((a, b) => a - b);
  const bodySize = sortedSizes[Math.floor(sortedSizes.length * 0.5)] || 12;

  const edgeCounts = new Map();
  if (pagesLines.length >= 3) {
    for (const pg of pagesLines) {
      const candidates = new Set([pg.lines[0]?.plainText, pg.lines[pg.lines.length - 1]?.plainText]);
      for (const c of candidates) {
        const norm = normalizeAnswer(c || "");
        if (norm && norm.length <= 85) {
          edgeCounts.set(norm, (edgeCounts.get(norm) || 0) + 1);
        }
      }
    }
  }
  const repeatThreshold = Math.max(3, Math.ceil(pagesLines.length * 0.4));
  const repeatedEdges = new Set(
    [...edgeCounts.entries()].filter(([, cnt]) => cnt >= repeatThreshold).map(([norm]) => norm)
  );

  const preparedPages = [];
  let pagesWithTitles = 0;

  for (const pg of pagesLines) {
    const filtered = pg.lines.filter((l, idx) => {
      if (idx === 0 || idx === pg.lines.length - 1) {
        return !repeatedEdges.has(normalizeAnswer(l.plainText));
      }
      return true;
    });
    if (!filtered.length) {
      continue;
    }
    const first = filtered[0];
    const t = first.plainText;
    const isBullet = /^(?:[-*+•●○◦▪▫■□➢➣➤►▸▹‣⁃❖✦✧➔➜➝]|[\uE000-\uF8FF]|\d+[.)])\s*/u.test(t);
    const hasTitle =
      !isBullet &&
      t.length >= 3 &&
      t.length <= 88 &&
      !/[.,;]$/.test(t) &&
      (first.fontSize >= bodySize * 1.15 || (pagesLines.length >= 2 && first.allBold && !t.includes(": ")));
    if (hasTitle) {
      pagesWithTitles++;
    }
    preparedPages.push({ pageNum: pg.pageNum, filtered, hasTitle });
  }

  const fallbackSlideHeadings = preparedPages.length >= 2 && pagesWithTitles < 2;
  const outputBlocks = [];

  for (const pg of preparedPages) {
    const slideLines = [];
    pg.filtered.forEach((line, idx) => {
      if (idx === 0 && pg.hasTitle) {
        const t = line.plainText;
        const isMajor = line.fontSize >= bodySize * 1.45 || /^(?:chương|chapter)\s+(?:\d+|[IVXLCDM]+)/iu.test(t);
        slideLines.push(`${isMajor ? "##" : "###"} ${t.replace(/[:：]\s*$/, "")}`);
      } else {
        slideLines.push(line.richText);
      }
    });
    if (fallbackSlideHeadings && !pg.hasTitle) {
      slideLines.unshift(`### Slide ${pg.pageNum}`);
    }
    outputBlocks.push(slideLines.join("\n"));
  }

  return normalizeDocumentText(outputBlocks.join("\n\n"));
}

async function loadFile(file) {
  if (!file) {
    return;
  }
  const isPdf = /\.pdf$/i.test(file.name) || file.type === "application/pdf";
  const isText = /\.(md|txt)$/i.test(file.name);
  if (!isPdf && !isText) {
    setModalError("Chỉ hỗ trợ file .md, .txt hoặc .pdf.");
    return;
  }
  const maxAllowed = isPdf ? MAX_PDF_BYTES : MAX_FILE_BYTES;
  if (file.size > maxAllowed) {
    setModalError(isPdf ? "File PDF quá lớn (tối đa 30MB)." : "File quá lớn (tối đa 900KB).");
    return;
  }
  setModalError("");
  try {
    const rawText = await withLoading(async () => {
      try {
        return isPdf ? await readPdfFile(file) : await readTextFile(file);
      } finally {
        setLoadingMessage();
      }
    });
    const text = isPdf ? rawText : normalizeDocumentText(rawText);
    if (!text.trim()) {
      setModalError("Không tìm thấy nội dung văn bản hợp lệ trong file.");
      return;
    }
    if (new Blob([text]).size > MAX_FILE_BYTES) {
      setModalError("Văn bản trích xuất vượt quá giới hạn lưu trữ 900KB. Hãy tách nhỏ tài liệu.");
      return;
    }
    $("input-subject-content").value = text;
    const titleInput = $("input-subject-title");
    if (titleInput && !titleInput.value.trim()) {
      titleInput.value = file.name.replace(/\.(md|txt|pdf)$/i, "");
    }
    const { flashcards, cloze, outline, chapters, isSubTopics } = parseDocument(text);
    const groupUnit = isSubTopics ? "chủ đề" : "chương";
    showToast(
      `Đã đọc "${file.name}": ${chapters.length} ${groupUnit}, ${outline.toc.length} mục, ${flashcards.length} thẻ, ${cloze.items.length} từ khóa.`,
      "success",
      4000
    );
  } catch (err) {
    setModalError(errorMessage(err));
  }
}

async function handleSubjectSubmit(e) {
  e.preventDefault();
  if (!state.currentUser) {
    return;
  }
  const title = $("input-subject-title")?.value.trim() || "";
  const content = $("input-subject-content")?.value || "";
  const isPublic = Boolean($("input-subject-public")?.checked);

  if (!title) {
    setModalError("Vui lòng nhập tên bộ đề.");
    return;
  }
  if (!content.trim()) {
    setModalError("Vui lòng tải file hoặc nhập nội dung tài liệu.");
    return;
  }
  if (new Blob([content]).size > MAX_FILE_BYTES) {
    setModalError("Nội dung quá dài (tối đa 900KB).");
    return;
  }
  setModalError("");
  const btn = $("btn-save-subject");
  if (btn) {
    btn.disabled = true;
  }
  try {
    const editingId = state.editingSubjectId;
    await withLoading(async () => {
      if (editingId) {
        await updateSubject(editingId, { title, content, isPublic });
      } else {
        const id = await createSubject(state.currentUser.uid, state.currentUser.displayName, { title, content, isPublic });
        state.pendingOpenId = id;
        setScope("mine");
        syncSubjects();
      }
    });
    closeModal();
    showToast(editingId ? "Đã cập nhật bộ đề." : "Đã tạo bộ đề mới!", "success");
  } catch (err) {
    setModalError(errorMessage(err));
  } finally {
    if (btn) {
      btn.disabled = false;
    }
  }
}

async function handleTogglePublic(e) {
  const subject = state.currentSubject;
  if (!subject) {
    return;
  }
  const isPublic = e.target.checked;
  try {
    await toggleSubjectPublic(subject.id, isPublic);
    showToast(isPublic ? "Bộ đề đã được công khai." : "Bộ đề đã chuyển về riêng tư.", "success", 2000);
  } catch (err) {
    e.target.checked = !isPublic;
    showToast(errorMessage(err), "error");
  }
}

async function handleDeleteSubject() {
  const subject = state.currentSubject;
  if (!subject || !confirm(`Xóa bộ đề "${subject.title}"? Thao tác này không thể hoàn tác.`)) {
    return;
  }
  try {
    await withLoading(() => deleteSubject(subject.id));
    closeWorkspace();
    showToast("Đã xóa bộ đề.", "success");
  } catch (err) {
    showToast(errorMessage(err), "error");
  }
}

function closeDrawers() {
  $("subject-sidebar")?.classList.remove("is-open");
  $("leaderboard-panel")?.classList.remove("is-open");
}

function handleGlobalKeydown(e) {
  if (e.key === "Escape") {
    if (isGuideModalOpen()) {
      closeGuideModal();
      return;
    }
    if (isModalOpen()) {
      closeModal();
      return;
    }
    if ($("subject-sidebar")?.classList.contains("is-open") || $("leaderboard-panel")?.classList.contains("is-open")) {
      closeDrawers();
      return;
    }
  }
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || isModalOpen() || isGuideModalOpen()) {
    return;
  }
  if (state.currentSubject && state.activeTab === "quiz") {
    handleQuizKey(e);
    return;
  }
  if (!state.currentSubject || state.activeTab !== "flashcard") {
    return;
  }
  if (e.key === "ArrowLeft") {
    moveCard(-1);
  } else if (e.key === "ArrowRight") {
    moveCard(1);
  } else if (e.key === " " || e.key === "Enter") {
    if (tag === "BUTTON" || tag === "A") {
      return;
    }
    e.preventDefault();
    flipCard();
  }
}

function bindEvents() {
  on($("auth-tab-login"), "click", () => setAuthMode("login"));
  on($("auth-tab-register"), "click", () => setAuthMode("register"));
  on($("auth-form"), "submit", handleAuthSubmit);
  on($("btn-logout"), "click", handleLogout);
  on($("btn-toggle-leaderboard"), "click", () => {
    $("subject-sidebar")?.classList.remove("is-open");
    $("leaderboard-panel")?.classList.toggle("is-open");
  });
  on($("btn-toggle-sidebar"), "click", () => {
    if (window.innerWidth <= 860) {
      $("leaderboard-panel")?.classList.remove("is-open");
      $("subject-sidebar")?.classList.toggle("is-open");
    } else {
      document.body.classList.toggle("is-sidebar-collapsed");
    }
  });
  on($("btn-close-sidebar"), "click", closeDrawers);
  on($("btn-close-leaderboard"), "click", closeDrawers);
  on($("drawer-backdrop"), "click", closeDrawers);
  on($("btn-empty-open-sidebar"), "click", () => $("subject-sidebar")?.classList.add("is-open"));
  on($("btn-toc-toggle"), "click", (e) => {
    const wrap = e.currentTarget.closest(".outline-toc-wrap");
    if (wrap) {
      const open = wrap.classList.toggle("is-toc-open");
      e.currentTarget.setAttribute("aria-expanded", String(open));
    }
  });

  on($("btn-new-subject"), "click", () => {
    closeDrawers();
    openModal();
  });
  document.querySelectorAll("[data-scope]").forEach((btn) => on(btn, "click", () => setScope(btn.dataset.scope)));
  on($("subject-search-input"), "input", renderSubjectList);
  on($("subject-list"), "click", handleSubjectListClick);
  on($("subject-list"), "keydown", (e) => {
    if (e.key === "Enter") {
      handleSubjectListClick(e);
    }
  });

  document.querySelectorAll(".study-tab-btn").forEach((btn) => on(btn, "click", () => switchTab(btn.dataset.tab)));
  on($("toggle-public-checkbox"), "change", handleTogglePublic);
  on($("btn-edit-subject"), "click", () => {
    if (state.currentSubject) {
      openModal(state.currentSubject);
    }
  });
  on($("btn-delete-subject"), "click", handleDeleteSubject);

  on($("outline-toc"), "click", handleTocClick);
  on($("outline-search-input"), "input", handleOutlineSearch);
  on($("btn-outline-mode-raw"), "click", () => setOutlineMode("raw"));
  on($("btn-outline-mode-summary"), "click", () => setOutlineMode("summary"));
  on($("btn-outline-resummary"), "click", () => setOutlineMode("summary", true));

  on($("flashcard-card"), "click", flipCard);
  on($("btn-card-flip"), "click", flipCard);
  on($("btn-card-prev"), "click", () => moveCard(-1));
  on($("btn-card-next"), "click", () => moveCard(1));
  on($("btn-card-shuffle"), "click", shuffleCards);
  on($("btn-card-mastered"), "click", markMastered);
  on($("flashcard-chapter-select"), "change", (e) => applyFlashcardChapter(e.target.value));

  on($("quiz-chapter-select"), "change", () => startQuiz(false));
  on($("btn-quiz-start"), "click", () => startQuiz(true));
  on($("btn-quiz-analytics"), "click", () => toggleQuizAnalytics());
  on($("btn-quiz-reset-stats"), "click", resetQuizStats);
  on($("quiz-stats-tbody"), "click", (e) => {
    const btn = e.target.closest(".quiz-retry-chapter-btn");
    if (btn && btn.dataset.chapterId) {
      retryChapterFromStats(btn.dataset.chapterId);
    }
  });
  on($("theme-toggle"), "change", () => {
    if (state.analyticsOpen) {
      renderQuizAnalytics();
    }
  });
  on($("btn-quiz-restart"), "click", () => startQuiz(false));
  on($("btn-quiz-regenerate"), "click", () => startQuiz(true));
  on($("btn-quiz-prev"), "click", prevQuiz);
  on($("btn-quiz-next"), "click", nextQuiz);
  on($("quiz-nav-grid"), "click", (e) => {
    const btn = e.target.closest(".quiz-nav-item");
    if (btn) {
      goToQuiz(Number(btn.dataset.index));
    }
  });
  on($("quiz-options"), "click", (e) => {
    const btn = e.target.closest(".quiz-option");
    if (btn) {
      answerQuiz(Number(btn.dataset.option));
    }
  });

  on($("cloze-content"), "click", handleClozeClick);
  on($("cloze-content"), "keydown", handleClozeKeydown);
  on($("btn-cloze-reveal-all"), "click", revealAllCloze);
  on($("btn-cloze-reset"), "click", resetCloze);

  on($("btn-guide-modal"), "click", openGuideModal);
  on($("btn-close-guide"), "click", closeGuideModal);
  on($("btn-done-guide"), "click", closeGuideModal);
  on($("guide-modal"), "click", (e) => {
    if (e.target === e.currentTarget) {
      closeGuideModal();
    }
  });

  on($("btn-close-modal"), "click", closeModal);
  on($("btn-cancel-modal"), "click", closeModal);
  on($("subject-modal"), "click", (e) => {
    if (e.target === e.currentTarget) {
      closeModal();
    }
  });
  on($("subject-form"), "submit", handleSubjectSubmit);
  on($("input-subject-file"), "change", (e) => loadFile(e.target.files?.[0]));
  const textarea = $("input-subject-content");
  on(textarea, "dragover", (e) => e.preventDefault());
  on(textarea, "drop", (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      e.preventDefault();
      loadFile(file);
    }
  });

  document.addEventListener("keydown", handleGlobalKeydown);
}

function init() {
  bindEvents();
  initChatbot({ getSubject: () => state.currentSubject, showToast, renderMath });
  setAuthMode("login");
  closeWorkspace();
  if (!isFirebaseConfigured) {
    show($("app-view"), false);
    show($("auth-view"), true);
    setAuthError("Chưa cấu hình Firebase. Hãy dán key vào firebase-config.js.");
    showToast("Thiếu cấu hình Firebase trong firebase-config.js.", "error", 6000);
    return;
  }
  setLoading(true);
  let first = true;
  subscribeAuthState((profile) => {
    if (first) {
      first = false;
      setLoading(false);
    }
    onAuthChange(profile);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
