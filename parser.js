const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const HTML_UNESCAPES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };

const HEADING_RE = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/;
const UL_RE = /^\s*[-*+]\s+(.*)$/;
const OL_RE = /^\s*\d+[.)]\s+(.*)$/;
const QUOTE_RE = /^\s*>\s?(.*)$/;
const FENCE_RE = /^\s*```/;
const HR_RE = /^\s*([-*_])(\s*\1){2,}\s*$/;
const BOLD_RE = /\*\*(.+?)\*\*/g;
const ITALIC_RE = /(^|[^*\w])\*(?=\S)([^*\n]*?\S)\*(?![*\w])/g;
const MATH_TOKEN_RE = /(\$\$[\s\S]+?\$\$|\$(?!\s)[^$\n]+?(?<!\s)\$|\$[^\s$]\$)/g;
const FRONT_RE = /^(?:Câu hỏi|Mặt trước|Question|Front|Hỏi|Q)\s*\d*\s*[:：]\s*(.*)$/iu;
const BACK_RE = /^(?:Câu trả lời|Trả lời|Mặt sau|Đáp án|Answer|Back|Đáp|A)\s*\d*\s*[:：]\s*(.*)$/iu;
const TERM_RE = /^(.+?)\s+::\s+(.+)$/;
const BOLD_TERM_RE = /^\*\*([^*]+?)\*\*\s*[:：]\s*(.*)$/;
const BOLD_TERM_IN_RE = /^\*\*([^*]+?)\s*[:：]\s*\*\*\s*(.*)$/;
const TABLE_ROW_RE = /^\s*\|.*\|\s*$/;
const COLON_RE = /[:：](?=\s|\*|$)/;
const CHAPTER_RE = /^(?:chương|chapter|bài\s+giảng|lecture|module)(?![\p{L}])/iu;
const FORMULA_RE = /[=≈≠≤≥∑∫√^]|\\(?:frac|sum|int|sqrt|log|lim|ge|le|approx|equiv)|\$[^$]+\$/;
const GENERIC_LABEL_RE = /^(?:ví dụ|vd|lưu ý|chú ý|ghi chú|nhận xét|ưu điểm|nhược điểm|hạn chế|ý nghĩa|vai trò|chức năng|đặc điểm|công thức|cấu tạo|phân loại|gồm|bao gồm|ứng dụng|nguyên lý|định nghĩa|khái niệm)$/iu;
const TRAILING_MATH_RE = /^([^$]{3,72}?)\s+(\$\$[\s\S]+?\$\$|\$(?!\s)[^$\n]+?(?<!\s)\$|\$[^\s$]\$)\s*[.。]?$/;

const PAGE_NOISE_RE = /^\s*(?:(?:trang|page|slide)\s*\d+(?:\s*[/|-]\s*\d+)?|\d{1,3}\s*\/\s*\d{1,3}|-\s*\d{1,3}\s*-)\s*$/iu;
const SUB_BULLET_RE = /^(\s*)(?:[○◦▫□▹⁃])\s+(.+)$/u;
const EXOTIC_BULLET_RE = /^(\s*)(?:[•●▪■➢➣➤►▸‣❖✦✧➔➜➝]|[\uE000-\uF8FF])+\s*(.+)$/u;
const INLINE_BULLET_SPLIT_RE = /\s{2,}(?:[•●▪■➢➣➤►❖]|[\uE000-\uF8FF])\s+/g;
const CONTINUATION_END_RE = /(?:,|—|–|\(|\/|\b(?:và|hoặc|hay|của|cho|với|trong|là|gồm|như|để|từ|đến|khi|theo|bằng|qua|trên|dưới|giữa|về|bởi|do|tại))\s*$/iu;

const EXPLICIT_CHAPTER_LINE_RE = /^(?:chương|chapter)\s+(?:\d+|[IVXLCDM]+)\b[^\n]{0,75}$/iu;
const EXPLICIT_TOPIC_LINE_RE = /^(?:phần|bài|mục|chủ\s+đề|slide)\s+(?:\d+|[IVXLCDM]+)\b[^\n]{0,75}$/iu;
const ROMAN_HEADING_RE = /^(?:I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII)\.\s+\S[^\n]{1,75}$/u;
const MULTI_NUM_HEADING_RE = /^\d+(?:\.\d+)+\.?\s+\S[^\n]{1,75}$/u;
const TOP_NUM_HEADING_RE = /^(\d{1,2})\.\s+([A-ZÀ-Ỹ\p{Lu}][^\n]{2,72})$/u;
const STRUCTURAL_LABEL_RE = /^(?:chương|chapter|phần|bài|mục|chủ\s+đề|slide)\s+(?:\d+|[IVXLCDM]+)$/iu;

const SHORT_OPTION_MAX = 85;
const QUIZ_OPTION_MAX = 89;
const QUIZ_QUESTION_MAX = 170;
const QUIZ_CLOZE_SOURCE_MAX = 110;
const QUIZ_MAX_DEF_RATIO = 0.3;
const QUIZ_MOCK_SIZE = 40;
const AUTO_CHUNK_SIZE = 14;
const BLANK_TOKEN = "_______";

const VI_DIACRITIC_RE = /[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]/gi;
const VI_HINT_RE = /\b(?:chương|khái niệm|định nghĩa|gồm|bao gồm|chức năng|vai trò|so sánh|khác với|dùng để|công thức|thành phần)\b/iu;
const UNIT_RULE_RE = /\b\d+(?:[.,]\d+)?\s*(?:bit|bits|byte|bytes|kb|mb|gb|tb|hz|khz|mhz|ghz|bps|kbps|mbps|gbps|ms|ns|μs)\b|\bO\([^)]{1,24}\)/i;
const COMPARE_HEADER_RE = /^(?:tiêu\s*chí|đặc\s*điểm|thuộc\s*tính|khía\s*cạnh|so\s*sánh|nội\s*dung|yếu\s*tố|criteria|criterion|feature|aspect|property|attribute|metric|parameter|dimension)$/iu;
const COMPARE_INLINE_RE = /^(.{2,42}?)\s+(?:vs\.?|khác\s+với|khác\s+so\s+với|so\s+với|trái\s+ngược\s+với|differs\s+from|compared\s+to|versus)\s+(.{2,42}?)(?:\s*[:：–—-]\s*|\s+(?:ở\s+chỗ|ở|là|by|in\s+that|in)\s+)(.+)$/iu;
const COMPARE_UNLIKE_RE = /^(?:khác\s+với|so\s+với|unlike|compared\s+to|in\s+contrast\s+to)\s+(.{2,42}?),\s*(.{2,42}?)\s+(.+)$/iu;
const COMPARE_WHEREAS_RE = /^(.{2,36}?)\s+(.{8,85}?)[,;]\s*(?:còn|trong\s+khi|ngược\s+lại|whereas|while)\s+(.{2,36}?)\s+(.{8,85})$/iu;
const CLASSIFY_TRIGGER_RE = /(?:bao\s+gồm|gồm\s+có|gồm|chia\s+làm|chia\s+thành|được\s+chia\s+(?:làm|thành)|phân\s+(?:loại|thành)|có\s+\d+\s+(?:loại|thành\s+phần|nhóm|tầng|lớp|phần)|consists?\s+of|includes?|comprises?|is\s+divided\s+into|are\s+divided\s+into|divided\s+into|categorized\s+into|classified\s+into|made\s+up\s+of)\s*[:：]?\s*(.*)$/iu;
const CLASSIFY_LABEL_RE = /(?:phân\s+loại|thành\s+phần|cấu\s+tạo|các\s+loại|các\s+nhóm|các\s+tầng|types\s+of|components\s+of|categories\s+of|classification\s+of)/iu;
const FUNCTION_RE = /\b(?:dùng\s+để|được\s+dùng\s+để|được\s+sử\s+dụng\s+để|sử\s+dụng\s+để|giúp|nhiệm\s+vụ|chức\s+năng|vai\s+trò|ứng\s+dụng|cho\s+phép|đảm\s+nhiệm|có\s+tác\s+dụng|phục\s+vụ|used\s+to|used\s+for|helps?\s+to|helps?|responsible\s+for|primary\s+function|main\s+function|role\s+is\s+to|purpose\s+is\s+to|enables?|allows?|serves?\s+to|designed\s+to|performs?)\b/iu;
const FUNCTION_LABEL_RE = /(?:chức\s+năng|vai\s+trò|nhiệm\s+vụ|ứng\s+dụng|công\s+dụng|tác\s+dụng|function|role|purpose|application|responsibility)/iu;
const STOP_WORDS = new Set([
  "là", "của", "và", "các", "để", "trong", "với", "cho", "từ", "một", "những", "được", "có", "khi", "theo", "tại", "về", "như", "này", "đó", "hay", "hoặc", "trên", "dưới", "giữa", "bằng", "qua", "ra", "vào",
  "the", "and", "for", "with", "that", "this", "from", "are", "was", "were", "have", "has", "been", "into", "onto", "over", "under", "between", "through", "about", "which", "used", "using"
]);

const QUIZ_TYPE_LABELS = {
  vi: { compare: "So sánh", classify: "Phân loại", function: "Chức năng", formula: "Công thức", definition: "Định nghĩa" },
  en: { compare: "Comparison", classify: "Classification", function: "Function", formula: "Formula", definition: "Definition" }
};

const QUIZ_FLUFF_LABEL_RE = /^(?:ví\s*dụ|vd|minh\s*họa|lưu\s*ý|chú\s*ý|ghi\s*chú|nhận\s*xét|cảnh\s*báo|mẹo|gợi\s*ý|tham\s*khảo|tóm\s*lại|kết\s*luận|tổng\s*kết|mở\s*đầu|giới\s*thiệu|đặt\s*vấn\s*đề|mục\s*tiêu|bài\s*tập|câu\s*hỏi\s*ôn\s*tập|example|note|tip|hint|summary|introduction|overview|conclusion|exercise)(?:\s*\d+)?$/iu;
const QUIZ_FLUFF_LINE_RE = /^(?:ví\s*dụ|vd|minh\s*họa|lưu\s*ý|chú\s*ý|ghi\s*chú|nhận\s*xét|cảnh\s*báo|mẹo|gợi\s*ý|tham\s*khảo|for\s+example|e\.g\.|note|tip|hint|remark)\b(?:\s*\d+)?\s*[:：.,-]/iu;
const QUIZ_INTRO_RE = /^(?:trong\s+(?:chương|phần|bài|mục)\s+này|chương\s+này|phần\s+này|bài\s+này|dưới\s+đây\s+là|sau\s+đây\s+là|như\s+(?:đã|ta\s+đã)\s+biết|chúng\s+ta\s+(?:sẽ|cùng)|ta\s+(?:xét|có\s+thể\s+thấy)|xét\s+(?:bài\s+toán|ví\s+dụ|trường\s+hợp)|để\s+hiểu\s+rõ\s+hơn|có\s+thể\s+thấy\s+rằng|cụ\s+thể\s+như\s+sau|bao\s+gồm\s+các\s+(?:ý|mục|phần|bước)\s+sau|các\s+nội\s+dung\s+chính\s+gồm|in\s+this\s+(?:chapter|section|lesson|module)|this\s+(?:chapter|section)\s+(?:covers|introduces|discusses)|as\s+shown\s+below|below\s+are|the\s+following\s+(?:are|lists)|let\s+us\s+consider|we\s+will\s+(?:learn|study|explore))\b/iu;
const EXAM_PRO_CON_RE = /\b(?:ưu\s*điểm|nhược\s*điểm|hạn\s*chế|lợi\s*ích|ưu\/nhược|pros|cons|advantages?|disadvantages?|limitations?|trade-?offs?)\b/iu;
const EXAM_PROCESS_RE = /\b(?:quy\s*trình|các\s+bước|bước\s*\d+|giai\s*đoạn|chu\s*trình|trình\s*tự|process|steps?|workflow|stages?|phases?|lifecycle|cycle|pipeline)\b/iu;
const EXAM_COMPARE_RE = /\b(?:so\s+sánh|khác\s+biệt|khác\s+với|trái\s+ngược|vs\.?|versus|compare|differs?|different|unlike|whereas|contrast)\b/iu;
const EXAM_FORMULA_RE = /\b(?:công\s*thức|đơn\s*vị|tính\s+toán|formula|equation|units?)\b/iu;
const QUIZ_WEAK_KEYWORD_RE = /^(?:ví\s*dụ|vd|minh\s*họa|lưu\s*ý|chú\s*ý|ghi\s*chú|như\s+sau|sau\s+đây|dưới\s+đây|trên\s+đây|hình|bảng|mục|phần|chương|bài|câu|bước|loại|dạng|nhóm|đặc\s+điểm|ưu\s+điểm|nhược\s+điểm|khái\s+niệm|định\s+nghĩa|công\s+thức|ứng\s+dụng|vai\s+trò|ý\s+nghĩa|kết\s+luận|tóm\s*lại)(?:\s*\d+)?$/iu;
const TRAILING_EXAMPLE_RE = /(?:\s*\((?:ví\s*dụ|vd|chẳng\s*hạn|minh\s*họa|e\.g\.|for\s+example|such\s+as)[^)]*\)|\s*[,;–—-]\s*(?:ví\s*dụ|vd|chẳng\s*hạn|minh\s*họa|e\.g\.|for\s+example)\b.*)$/iu;

const LIGATURES = {
  "\uFB00": "ff",
  "\uFB01": "fi",
  "\uFB02": "fl",
  "\uFB03": "ffi",
  "\uFB04": "ffl"
};

export function escapeHtml(text) {
  return String(text ?? "").replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
}

function unescapeHtml(text) {
  return String(text ?? "").replace(/&(?:amp|lt|gt|quot|#39);/g, (e) => HTML_UNESCAPES[e]);
}

export function normalizeAnswer(text) {
  return String(text ?? "").normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
}

function isUpperHeadingCandidate(trimmed) {
  if (trimmed.length < 4 || trimmed.length > 78) {
    return false;
  }
  if (/^[-*+|>$`\d]/.test(trimmed) || /[.,;!?]$/.test(trimmed)) {
    return false;
  }
  if (findTopLevelColon(trimmed) > 0 && !/:\s*$/.test(trimmed)) {
    return false;
  }
  const letters = trimmed.match(/\p{L}/gu) || [];
  if (letters.length < 4) {
    return false;
  }
  const words = trimmed.trim().split(/\s+/);
  if (words.length < 2 && letters.length < 6) {
    return false;
  }
  return trimmed === trimmed.toUpperCase() && trimmed !== trimmed.toLowerCase();
}

function isStandaloneHeadingLine(trimmed) {
  if (!trimmed || HEADING_RE.test(trimmed) || TABLE_ROW_RE.test(trimmed) || HR_RE.test(trimmed)) {
    return false;
  }
  if (EXPLICIT_CHAPTER_LINE_RE.test(trimmed) || EXPLICIT_TOPIC_LINE_RE.test(trimmed)) {
    return !/[.!]$/.test(trimmed);
  }
  if (ROMAN_HEADING_RE.test(trimmed) || MULTI_NUM_HEADING_RE.test(trimmed)) {
    const cIdx = findTopLevelColon(trimmed);
    return !/[.,;]$/.test(trimmed) && (cIdx < 0 || cIdx === trimmed.length - 1);
  }
  return isUpperHeadingCandidate(trimmed);
}

function splitInlineBulletsSafe(line) {
  if (!INLINE_BULLET_SPLIT_RE.test(line)) {
    INLINE_BULLET_SPLIT_RE.lastIndex = 0;
    return [line];
  }
  INLINE_BULLET_SPLIT_RE.lastIndex = 0;
  if (line.includes("$") || line.includes("`")) {
    return [line];
  }
  const parts = line.split(INLINE_BULLET_SPLIT_RE).map((s) => s.trim()).filter(Boolean);
  if (parts.length <= 1) {
    return [line];
  }
  const indent = (line.match(/^(\s*)/) || ["", ""])[1];
  return parts.map((p, i) => (i === 0 && UL_RE.test(p) ? `${indent}${p}` : `${indent}- ${stripListMarker(p)}`));
}

function shouldMergeWrappedLine(prev, next) {
  const pt = prev.trim();
  const nt = next.trim();
  if (!pt || !nt) {
    return false;
  }
  if (
    HEADING_RE.test(pt) ||
    HEADING_RE.test(nt) ||
    TABLE_ROW_RE.test(pt) ||
    TABLE_ROW_RE.test(nt) ||
    HR_RE.test(pt) ||
    HR_RE.test(nt) ||
    QUOTE_RE.test(pt) ||
    QUOTE_RE.test(nt)
  ) {
    return false;
  }
  if (pt.startsWith("$$") || pt.endsWith("$$") || nt.startsWith("$$")) {
    return false;
  }
  if (UL_RE.test(nt) || OL_RE.test(nt) || /^[a-zA-Z][.)]\s+/.test(nt)) {
    return false;
  }
  if (FRONT_RE.test(nt) || BACK_RE.test(nt) || BOLD_TERM_RE.test(nt) || BOLD_TERM_IN_RE.test(nt)) {
    return false;
  }
  if (isStandaloneHeadingLine(pt) || isStandaloneHeadingLine(nt) || TOP_NUM_HEADING_RE.test(nt)) {
    return false;
  }
  const nextColon = findTopLevelColon(nt);
  if (nextColon > 0 && nextColon <= 42 && /^[\p{Lu}\d]/u.test(nt)) {
    return false;
  }
  if (/[\p{L}]-\s*$/u.test(pt) && /^[\p{Ll}]/u.test(nt)) {
    return true;
  }
  if (CONTINUATION_END_RE.test(pt)) {
    return true;
  }
  if (/^[\p{Ll})\]}]/u.test(nt)) {
    return true;
  }
  if (/[:：]\s*$/.test(pt) && UL_RE.test(prev) && pt.length <= 65) {
    return true;
  }
  if (!/[.?!:：;”"']$/.test(pt) && pt.length >= 42) {
    return true;
  }
  return false;
}

function hasBodyUnderHeading(lines, idx) {
  for (let j = idx + 1; j < lines.length && j <= idx + 5; j++) {
    const t = lines[j].trim();
    if (!t) {
      continue;
    }
    if (HEADING_RE.test(t) || isStandaloneHeadingLine(t)) {
      return false;
    }
    if (TOP_NUM_HEADING_RE.test(t)) {
      const cIdx = findTopLevelColon(t);
      if (cIdx < 0 && !/[.,;]$/.test(t)) {
        return false;
      }
    }
    return true;
  }
  return false;
}

function normalizeTopicKey(title) {
  return normalizeAnswer(
    String(title ?? "")
      .replace(/\s*\((?:tiếp(?:\s+theo)?|tt|cont\.?|continued|\d+)\)\s*$/iu, "")
      .replace(/\s*[-–—]\s*(?:tiếp|phần\s*\d+)\s*$/iu, "")
  );
}

export function normalizeDocumentText(rawText) {
  const cleaned = String(rawText ?? "")
    .replace(/^\uFEFF/, "")
    .normalize("NFC")
    .replace(/[\uFB00-\uFB04]/g, (m) => LIGATURES[m] || m)
    .replace(/\u00A0/g, " ")
    .replace(/[\u200B-\u200D\u00AD]/g, "")
    .replace(/\r\n?/g, "\n");

  const rawLines = cleaned.split("\n");
  const stage1 = [];
  let inCode = false;

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    if (FENCE_RE.test(line)) {
      inCode = !inCode;
      stage1.push(line);
      continue;
    }
    if (inCode) {
      stage1.push(line);
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      if (stage1.length && stage1[stage1.length - 1] !== "") {
        stage1.push("");
      }
      continue;
    }

    if (PAGE_NOISE_RE.test(trimmed)) {
      continue;
    }
    if (/^\d{1,3}$/.test(trimmed)) {
      const prevBlank = !stage1.length || stage1[stage1.length - 1] === "";
      const nextLine = (rawLines[i + 1] || "").trim();
      const nextBlankOrHead = !nextLine || HEADING_RE.test(nextLine) || PAGE_NOISE_RE.test(nextLine);
      if (prevBlank && nextBlankOrHead) {
        continue;
      }
    }

    const leadSpaces = (line.match(/^(\s*)/) || ["", ""])[1].replace(/\t/g, "  ");
    const indent = leadSpaces.length >= 2 ? "  " : "";
    let norm = `${indent}${trimmed.replace(/[ \t]{2,}/g, " ")}`;

    const subBullet = norm.match(SUB_BULLET_RE);
    if (subBullet) {
      norm = `  - ${subBullet[2].trim()}`;
    } else {
      const exo = norm.match(EXOTIC_BULLET_RE);
      if (exo) {
        norm = `${exo[1].length >= 2 ? "  " : ""}- ${exo[2].trim()}`;
      }
    }

    for (const piece of splitInlineBulletsSafe(norm)) {
      stage1.push(piece);
    }
  }

  const merged = [];
  inCode = false;
  for (const line of stage1) {
    if (FENCE_RE.test(line)) {
      inCode = !inCode;
      merged.push(line);
      continue;
    }
    if (inCode || !line || !merged.length || !merged[merged.length - 1]) {
      merged.push(line);
      continue;
    }
    const prev = merged[merged.length - 1];
    if (!FENCE_RE.test(prev) && shouldMergeWrappedLine(prev, line)) {
      if (/[\p{L}]-\s*$/u.test(prev) && /^[\p{Ll}]/u.test(line.trim())) {
        merged[merged.length - 1] = `${prev.replace(/-\s*$/, "")}${line.trim()}`;
      } else {
        merged[merged.length - 1] = `${prev.trimEnd()} ${line.trim()}`;
      }
    } else {
      merged.push(line);
    }
  }

  const mdHeadingCount = merged.filter((l) => HEADING_RE.test(l)).length;
  const result = [];
  let lastTopicKey = "";
  inCode = false;

  for (let i = 0; i < merged.length; i++) {
    const line = merged[i];
    if (FENCE_RE.test(line)) {
      inCode = !inCode;
      result.push(line);
      continue;
    }
    if (inCode || !line) {
      result.push(line);
      continue;
    }

    const hm = line.match(HEADING_RE);
    if (hm) {
      const key = normalizeTopicKey(plain(hm[2]));
      if (hm[1].length >= 3 && key && key === lastTopicKey) {
        continue;
      }
      lastTopicKey = key;
      result.push(line);
      continue;
    }

    const t = line.trim();
    const hasFollowingLines = merged.slice(i + 1).some((l) => Boolean(l.trim()));
    if (!line.startsWith("  ") && hasFollowingLines) {
      if (EXPLICIT_CHAPTER_LINE_RE.test(t) && !/[.!]$/.test(t) && t.length <= 88) {
        lastTopicKey = normalizeTopicKey(t);
        result.push(`## ${t.replace(/[:：]\s*$/, "")}`);
        continue;
      }
      if (EXPLICIT_TOPIC_LINE_RE.test(t) && !/[.!]$/.test(t) && t.length <= 88) {
        const cleanTitle = t.replace(/[:：]\s*$/, "");
        const key = normalizeTopicKey(cleanTitle);
        if (key !== lastTopicKey) {
          lastTopicKey = key;
          result.push(`### ${cleanTitle}`);
        }
        continue;
      }
    }
    if (!line.startsWith("  ") && hasBodyUnderHeading(merged, i)) {
      if (mdHeadingCount <= 2) {
        const cIdx = findTopLevelColon(t);
        const noInlineDef = cIdx < 0 || cIdx === t.length - 1;
        if (noInlineDef && !/[.,;]$/.test(t)) {
          if (ROMAN_HEADING_RE.test(t) || MULTI_NUM_HEADING_RE.test(t) || TOP_NUM_HEADING_RE.test(t) || isUpperHeadingCandidate(t)) {
            const cleanTitle = t.replace(/[:：]\s*$/, "");
            const key = normalizeTopicKey(cleanTitle);
            if (key !== lastTopicKey) {
              lastTopicKey = key;
              result.push(`### ${cleanTitle}`);
              continue;
            }
          }
        }
      }
    }

    result.push(line);
  }

  return result.join("\n").trim();
}

function toLines(rawText) {
  return normalizeDocumentText(rawText).split("\n");
}

function plainNonMath(seg) {
  return String(seg ?? "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(BOLD_RE, "$1")
    .replace(ITALIC_RE, "$1$2")
    .replace(/`([^`]+)`/g, "$1");
}

function plain(text) {
  return String(text ?? "")
    .split(MATH_TOKEN_RE)
    .map((part, i) => (i % 2 ? part : plainNonMath(part)))
    .join("")
    .trim();
}

function stripListMarker(line) {
  return line.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, "");
}

function fmtNonMath(raw) {
  return String(raw)
    .split(/(`[^`]+`)/)
    .map((p, i) => {
      if (i % 2) {
        return `<code>${escapeHtml(p.slice(1, -1))}</code>`;
      }
      return escapeHtml(p).replace(ITALIC_RE, "$1<em>$2</em>");
    })
    .join("");
}

function inlineOutline(text) {
  return String(text)
    .split(MATH_TOKEN_RE)
    .map((chunk, idx) => {
      if (idx % 2) {
        return escapeHtml(chunk);
      }
      return chunk
        .split(BOLD_RE)
        .map((p, i) => (i % 2 ? `<strong>${fmtNonMath(p)}</strong>` : fmtNonMath(p)))
        .join("");
    })
    .join("");
}

function makeClozeSpan(items, answer) {
  const id = `cloze-${items.length}`;
  items.push({ id, answer });
  const blank = "_".repeat(Math.min(Math.max(answer.length, 3), 16));
  return `<span class="cloze-item" data-cloze-id="${id}" data-answer="${escapeHtml(answer)}"><button type="button" class="cloze-blank" aria-label="Ô từ khóa bị che">${blank}</button></span>`;
}

function createClozeInline(items) {
  return (text, kind) => {
    const src = String(text);
    const colon = kind === "text" ? src.match(COLON_RE) : null;
    const cut = colon ? colon.index : -1;
    const wholeBold = /^\*\*[^*]+\*\*\s*[:：]?$/.test(src.trim());
    let out = "";
    let pos = 0;

    for (const part of src.split(MATH_TOKEN_RE)) {
      if (!part) {
        continue;
      }
      if (part.startsWith("$")) {
        out += escapeHtml(part);
        pos += part.length;
        continue;
      }
      let last = 0;
      for (const m of part.matchAll(BOLD_RE)) {
        out += fmtNonMath(part.slice(last, m.index));
        last = m.index + m[0].length;
        const globalIdx = pos + m.index;
        const answer = plain(m[1]);
        const afterColon = cut >= 0 ? globalIdx > cut : !wholeBold;
        if (kind !== "text" || !afterColon || !answer || /[:：]$/.test(answer)) {
          out += `<strong>${fmtNonMath(m[1])}</strong>`;
          continue;
        }
        out += makeClozeSpan(items, answer);
      }
      out += fmtNonMath(part.slice(last));
      pos += part.length;
    }
    return out;
  };
}

function createAutoClozeInline(items) {
  return (text, kind) => {
    const src = String(text);
    if (kind !== "text") {
      return inlineOutline(src);
    }
    const bt = src.match(BOLD_TERM_RE) || src.match(BOLD_TERM_IN_RE);
    if (bt) {
      const term = plain(bt[1]);
      const rest = bt[2].trim();
      if (term.length >= 2 && term.length <= 48 && rest.length >= 8) {
        return `${makeClozeSpan(items, term)}: ${inlineOutline(rest)}`;
      }
    }
    const cIdx = findTopLevelColon(src);
    if (cIdx > 0 && cIdx <= 48) {
      const term = plain(src.slice(0, cIdx));
      const rest = src.slice(cIdx + 1).trim();
      if (
        term.length >= 2 &&
        term.length <= 48 &&
        rest.length >= 8 &&
        !GENERIC_LABEL_RE.test(term) &&
        !STRUCTURAL_LABEL_RE.test(term) &&
        !/^(?:https?|ftp)$/i.test(term)
      ) {
        return `${makeClozeSpan(items, term)}: ${inlineOutline(rest)}`;
      }
    }
    const rel = findPlainRelation(src);
    if (rel && rel.index > 0) {
      const lhs = src.slice(0, rel.index).trim();
      const rhsRaw = src.slice(rel.index + rel.length).trim().replace(/[.。]+$/, "");
      const rhsAns = plain(rhsRaw);
      if (lhs.length >= 2 && rhsAns.length >= 2 && rhsAns.length <= 36 && !rhsAns.includes("$")) {
        const op = src.slice(rel.index, rel.index + rel.length);
        return `${inlineOutline(lhs)} ${escapeHtml(op)} ${makeClozeSpan(items, rhsAns)}`;
      }
    }
    return inlineOutline(src);
  };
}

const isSepRow = (cells) => cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));

function splitCells(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split(/(?<!\\)\|/)
    .map((c) => c.replace(/\\\|/g, "|").trim());
}

function parseTable(lines) {
  const rows = lines.map(splitCells);
  let header = null;
  let body = rows;
  if (rows.length > 1 && isSepRow(rows[1])) {
    header = rows[0];
    body = rows.slice(2);
  }
  body = body.filter((r) => !isSepRow(r) && r.some(Boolean));
  return { header, rows: body };
}

function tableToCards(lines) {
  const { header, rows } = parseTable(lines);
  return rows.map((cells) => {
    const rest = cells.slice(1);
    let back = "";
    if (rest.length <= 1) {
      back = plain(rest[0] || "");
    } else {
      back = rest
        .map((c, i) => {
          const v = plain(c);
          const h = header ? plain(header[i + 1] || "") : "";
          if (!v) {
            return "";
          }
          return h ? `${h}: ${v}` : v;
        })
        .filter(Boolean)
        .join("\n");
    }
    return { front: plain(cells[0]), back, kind: "table" };
  });
}

function renderBlocks(rawText, inline, withToc) {
  const toc = [];
  const html = [];
  let para = [];
  let list = null;
  let quote = [];
  let code = null;
  let tbl = [];

  const text = (t) => inline(t, "text");
  const flushPara = () => {
    if (para.length) {
      html.push(`<p>${para.map(text).join("<br>")}</p>`);
      para = [];
    }
  };
  const flushList = () => {
    if (list) {
      html.push(`<${list.tag}>${list.items.map((it) => `<li>${text(it)}</li>`).join("")}</${list.tag}>`);
      list = null;
    }
  };
  const flushQuote = () => {
    if (quote.length) {
      html.push(`<blockquote>${quote.map(text).join("<br>")}</blockquote>`);
      quote = [];
    }
  };
  const flushTable = () => {
    if (!tbl.length) {
      return;
    }
    const { header, rows } = parseTable(tbl);
    tbl = [];
    const head = header ? `<thead><tr>${header.map((c) => `<th>${inline(c, "title")}</th>`).join("")}</tr></thead>` : "";
    const body = rows
      .map((r) => `<tr>${r.map((c, i) => `<td>${inline(c, i === 0 ? "title" : "text")}</td>`).join("")}</tr>`)
      .join("");
    html.push(`<div class="table-wrap"><table class="outline-table">${head}<tbody>${body}</tbody></table></div>`);
  };
  const flushAll = () => {
    flushPara();
    flushList();
    flushQuote();
    flushTable();
  };

  for (const line of toLines(rawText)) {
    if (code) {
      if (FENCE_RE.test(line)) {
        html.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
        code = null;
      } else {
        code.push(line);
      }
      continue;
    }
    if (FENCE_RE.test(line)) {
      flushAll();
      code = [];
      continue;
    }
    if (!line.trim()) {
      flushAll();
      continue;
    }
    if (TABLE_ROW_RE.test(line)) {
      flushPara();
      flushList();
      flushQuote();
      tbl.push(line);
      continue;
    }
    flushTable();
    const h = line.match(HEADING_RE);
    if (h) {
      flushAll();
      const level = Math.min(h[1].length, 3);
      if (withToc) {
        const id = `heading-${toc.length}`;
        toc.push({ id, level, text: plain(h[2]) });
        html.push(`<h${level} id="${id}" class="outline-heading">${inline(h[2], "title")}</h${level}>`);
      } else {
        html.push(`<h${level}>${inline(h[2], "title")}</h${level}>`);
      }
      continue;
    }
    if (HR_RE.test(line)) {
      flushAll();
      html.push("<hr>");
      continue;
    }
    const ul = line.match(UL_RE);
    const ol = ul ? null : line.match(OL_RE);
    if (ul || ol) {
      flushPara();
      flushQuote();
      const tag = ul ? "ul" : "ol";
      if (!list || list.tag !== tag) {
        flushList();
        list = { tag, items: [] };
      }
      list.items.push((ul || ol)[1]);
      continue;
    }
    const q = line.match(QUOTE_RE);
    if (q) {
      flushPara();
      flushList();
      quote.push(q[1]);
      continue;
    }
    if (list && /^\s{2,}\S/.test(line)) {
      list.items[list.items.length - 1] += ` ${line.trim()}`;
      continue;
    }
    flushList();
    flushQuote();
    para.push(line.trim());
  }
  if (code) {
    html.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
  }
  flushAll();
  return { toc, html: html.join("\n") };
}

export function parseOutline(rawText) {
  return renderBlocks(rawText, inlineOutline, true);
}

function cleanLabelLine(line) {
  return stripListMarker(line.trim()).replace(/^\*\*([^*]+?)\*\*/, "$1").trim();
}

function mergeDisplayMathLines(lines) {
  const out = [];
  let mathBuf = null;
  let inCode = false;

  for (const line of lines) {
    if (FENCE_RE.test(line)) {
      if (mathBuf) {
        out.push(mathBuf.join(" "));
        mathBuf = null;
      }
      inCode = !inCode;
      out.push(line);
      continue;
    }
    if (inCode) {
      out.push(line);
      continue;
    }
    if (mathBuf) {
      mathBuf.push(line.trim());
      if (line.includes("$$")) {
        out.push(mathBuf.join(" "));
        mathBuf = null;
      }
      continue;
    }
    const trimmed = line.trim();
    const count = (trimmed.match(/\$\$/g) || []).length;
    if (count === 1 && trimmed.startsWith("$$")) {
      mathBuf = [trimmed];
      continue;
    }
    out.push(line);
  }
  if (mathBuf) {
    out.push(mathBuf.join(" "));
  }
  return out;
}

function findTopLevelColon(body) {
  let inSingleMath = false;
  let inDoubleMath = false;
  let paren = 0;
  let bracket = 0;
  let brace = 0;

  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === "\\") {
      i++;
      continue;
    }
    if (!inSingleMath && body.startsWith("$$", i)) {
      inDoubleMath = !inDoubleMath;
      i++;
      continue;
    }
    if (!inDoubleMath && ch === "$") {
      inSingleMath = !inSingleMath;
      continue;
    }
    if (inSingleMath || inDoubleMath) {
      continue;
    }
    if (ch === "(") {
      paren++;
    } else if (ch === ")" && paren > 0) {
      paren--;
    } else if (ch === "[") {
      bracket++;
    } else if (ch === "]" && bracket > 0) {
      bracket--;
    } else if (ch === "{") {
      brace++;
    } else if (ch === "}" && brace > 0) {
      brace--;
    } else if ((ch === ":" || ch === "：") && paren === 0 && bracket === 0 && brace === 0) {
      const next = body[i + 1];
      if (!next || /\s/.test(next)) {
        return i;
      }
    }
  }
  return -1;
}

function withContextTerm(term, contextLabel) {
  const clean = plain(term);
  if (GENERIC_LABEL_RE.test(clean) && contextLabel && normalizeAnswer(contextLabel) !== normalizeAnswer(clean)) {
    const combined = `${contextLabel} — ${clean}`;
    if (combined.length <= SHORT_OPTION_MAX) {
      return combined;
    }
  }
  return clean;
}

function wrapMathFragment(raw) {
  const trimmed = String(raw ?? "")
    .trim()
    .replace(/^(?:\\;|\\,|\\quad|\\qquad)+|(?:\\;|\\,|\\quad|\\qquad)+$/g, "")
    .trim();
  if (!trimmed) {
    return "";
  }
  const pureText = trimmed.match(/^\\text\{([^{}]+)\}$/);
  if (pureText) {
    return pureText[1].trim();
  }
  return `$${trimmed}$`;
}

function findMathRelation(inner) {
  const ops = ["\\Leftrightarrow", "\\leftrightarrow", "\\Rightarrow", "\\approx", "\\equiv", "\\geq", "\\leq", "\\ge", "\\le"];
  let brace = 0;
  let paren = 0;

  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (ch === "\\") {
      if (brace === 0 && paren === 0) {
        const hit = ops.find((op) => inner.startsWith(op, i) && !/[a-zA-Z]/.test(inner[i + op.length] || ""));
        if (hit) {
          return { index: i, length: hit.length, keepOp: true };
        }
      }
      i++;
      continue;
    }
    if (ch === "{") {
      brace++;
    } else if (ch === "}" && brace > 0) {
      brace--;
    } else if (ch === "(") {
      paren++;
    } else if (ch === ")" && paren > 0) {
      paren--;
    } else if (brace === 0 && paren === 0) {
      if (ch === "=" && inner[i - 1] !== "!" && inner[i - 1] !== "<" && inner[i - 1] !== ">" && inner[i + 1] !== "=") {
        return { index: i, length: 1, keepOp: false };
      }
      if ("≈≡↔⇔≥≤".includes(ch)) {
        return { index: i, length: 1, keepOp: ch === "≥" || ch === "≤" || ch === "≈" };
      }
    }
  }
  return null;
}

function splitTopLevelByDelims(text, delims) {
  const parts = [];
  let start = 0;
  let inSingle = false;
  let inDouble = false;
  let paren = 0;
  let brace = 0;
  let bracket = 0;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "\\") {
      i++;
      continue;
    }
    if (!inSingle && text.startsWith("$$", i)) {
      inDouble = !inDouble;
      i++;
      continue;
    }
    if (!inDouble && ch === "$") {
      inSingle = !inSingle;
      continue;
    }
    if (inSingle || inDouble) {
      continue;
    }
    if (ch === "(") {
      paren++;
    } else if (ch === ")" && paren > 0) {
      paren--;
    } else if (ch === "{") {
      brace++;
    } else if (ch === "}" && brace > 0) {
      brace--;
    } else if (ch === "[") {
      bracket++;
    } else if (ch === "]" && bracket > 0) {
      bracket--;
    } else if (paren === 0 && brace === 0 && bracket === 0 && delims.includes(ch)) {
      parts.push(text.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(text.slice(start).trim());
  return parts.filter(Boolean);
}

function findPlainRelation(text) {
  let inSingle = false;
  let inDouble = false;
  let paren = 0;
  let brace = 0;
  let bracket = 0;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "\\") {
      i++;
      continue;
    }
    if (!inSingle && text.startsWith("$$", i)) {
      inDouble = !inDouble;
      i++;
      continue;
    }
    if (!inDouble && ch === "$") {
      inSingle = !inSingle;
      continue;
    }
    if (inSingle || inDouble) {
      continue;
    }
    if (ch === "(") {
      paren++;
    } else if (ch === ")" && paren > 0) {
      paren--;
    } else if (ch === "{") {
      brace++;
    } else if (ch === "}" && brace > 0) {
      brace--;
    } else if (ch === "[") {
      bracket++;
    } else if (ch === "]" && bracket > 0) {
      bracket--;
    } else if (paren === 0 && brace === 0 && bracket === 0) {
      if (text.startsWith("<->", i) || text.startsWith("<=>", i)) {
        return { index: i, length: 3, keepOp: false };
      }
      if (
        ch === "=" &&
        text[i - 1] !== "!" &&
        text[i - 1] !== "<" &&
        text[i - 1] !== ">" &&
        text[i + 1] !== "=" &&
        text[i + 1] !== ">"
      ) {
        return { index: i, length: 1, keepOp: false };
      }
      if ("≈≡↔⇔≥≤".includes(ch)) {
        return { index: i, length: 1, keepOp: ch === "≥" || ch === "≤" || ch === "≈" };
      }
    }
  }
  return null;
}

function extractFormulaItems(rawBody, contextLabel) {
  const trimmed = rawBody.trim().replace(/[.。]+$/, "").trim();
  if (!trimmed) {
    return [];
  }

  const blockMatch = trimmed.match(/^\$\$([\s\S]+)\$\$$/) || trimmed.match(/^\$([^$]+)\$$/);
  if (blockMatch) {
    const inner = blockMatch[1].trim();
    const rel = findMathRelation(inner);
    if (rel) {
      const front = wrapMathFragment(inner.slice(0, rel.index));
      const back = wrapMathFragment(rel.keepOp ? inner.slice(rel.index) : inner.slice(rel.index + rel.length));
      if (front && back && (front.length <= SHORT_OPTION_MAX || back.length <= SHORT_OPTION_MAX)) {
        return [{ front, back, kind: "formula" }];
      }
    }
    if (contextLabel && contextLabel.length <= SHORT_OPTION_MAX) {
      return [{ front: contextLabel, back: `$${inner}$`, kind: "formula" }];
    }
    return [];
  }

  const semiParts = splitTopLevelByDelims(trimmed, ";");
  const candidateSegments = [];
  for (const sp of semiParts) {
    const commaParts = splitTopLevelByDelims(sp, ",");
    if (commaParts.length > 1 && commaParts.every((cp) => Boolean(findPlainRelation(cp)))) {
      candidateSegments.push(...commaParts);
    } else {
      candidateSegments.push(sp);
    }
  }

  const results = [];
  for (const seg of candidateSegments) {
    const rel = findPlainRelation(seg);
    if (!rel) {
      continue;
    }
    const lhs = withContextTerm(seg.slice(0, rel.index), contextLabel);
    const rhsRaw = rel.keepOp ? seg.slice(rel.index) : seg.slice(rel.index + rel.length);
    const rhs = plain(rhsRaw).replace(/[.。]+$/, "").trim();
    if (lhs.length >= 2 && rhs.length >= 1 && (lhs.length <= SHORT_OPTION_MAX || rhs.length <= SHORT_OPTION_MAX)) {
      results.push({ front: lhs, back: rhs, kind: "formula" });
    }
  }
  if (results.length) {
    return results;
  }

  const trail = trimmed.match(TRAILING_MATH_RE);
  if (trail) {
    const lhs = withContextTerm(trail[1], contextLabel);
    const rhs = trail[2].trim();
    if (lhs.length >= 2 && lhs.length <= SHORT_OPTION_MAX && rhs.length >= 3) {
      return [{ front: lhs, back: rhs, kind: "formula" }];
    }
  }
  return [];
}

function isFluffTerm(term) {
  const clean = plain(term);
  if (!clean || QUIZ_FLUFF_LABEL_RE.test(clean)) {
    return true;
  }
  const parts = clean.split(/\s+[—–-]\s+/);
  return parts.some((p) => QUIZ_FLUFF_LABEL_RE.test(p.trim()));
}

function isFluffSentence(text) {
  const clean = plain(text);
  if (!clean || QUIZ_FLUFF_LINE_RE.test(clean) || QUIZ_INTRO_RE.test(clean)) {
    return true;
  }
  return /[:：]\s*$/.test(clean);
}

function isProtectedMathPos(text, idx) {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < idx && i < text.length; i++) {
    if (text[i] === "\\") {
      i++;
      continue;
    }
    if (!inSingle && text.startsWith("$$", i)) {
      inDouble = !inDouble;
      i++;
      continue;
    }
    if (!inDouble && text[i] === "$") {
      inSingle = !inSingle;
    }
  }
  return inSingle || inDouble;
}

function truncateClean(text, maxLen) {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) {
    return clean;
  }
  const budget = Math.max(16, maxLen - 3);
  let cut = budget;
  while (cut > 12 && isProtectedMathPos(clean, cut)) {
    cut--;
  }
  const slice = clean.slice(0, cut);
  const commaIdx = slice.lastIndexOf(",");
  if (commaIdx >= Math.floor(budget * 0.55) && !isProtectedMathPos(clean, commaIdx)) {
    return `${slice.slice(0, commaIdx).trim()}...`;
  }
  const spaceIdx = slice.lastIndexOf(" ");
  if (spaceIdx >= Math.floor(budget * 0.5)) {
    return `${slice.slice(0, spaceIdx).trim()}...`;
  }
  return `${slice.trim()}...`;
}

function extractFirstDefinition(text, maxLen = 96) {
  const cleaned = String(text ?? "").replace(/\s+/g, " ").trim();
  if (!cleaned) {
    return "";
  }
  let inSingle = false;
  let inDouble = false;
  let paren = 0;
  let bracket = 0;
  let brace = 0;
  const cuts = [];

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (ch === "\\") {
      i++;
      continue;
    }
    if (!inSingle && cleaned.startsWith("$$", i)) {
      inDouble = !inDouble;
      i++;
      continue;
    }
    if (!inDouble && ch === "$") {
      inSingle = !inSingle;
      continue;
    }
    if (inSingle || inDouble) {
      continue;
    }
    if (ch === "(") {
      paren++;
    } else if (ch === ")" && paren > 0) {
      paren--;
    } else if (ch === "[") {
      bracket++;
    } else if (ch === "]" && bracket > 0) {
      bracket--;
    } else if (ch === "{") {
      brace++;
    } else if (ch === "}" && brace > 0) {
      brace--;
    } else if (paren === 0 && bracket === 0 && brace === 0) {
      if (ch === ";") {
        cuts.push(i);
      } else if (ch === "." || ch === "。") {
        const prev = cleaned[i - 1] || "";
        const next = cleaned[i + 1] || "";
        const isDecimal = /\d/.test(prev) && /\d/.test(next);
        const isEllipsis = prev === "." || next === ".";
        const isAbbrev = /(?:^|[\s(])(?:vd|tp|st|dr|mr|mrs|vs|v\.v|etc)$/iu.test(cleaned.slice(0, i));
        if (!isDecimal && !isEllipsis && !isAbbrev && (!next || /\s/.test(next))) {
          cuts.push(i);
        }
      }
    }
  }

  let picked = cleaned;
  for (const idx of cuts) {
    const candidate = cleaned.slice(0, idx).trim();
    if (candidate.length >= 12) {
      picked = candidate;
      break;
    }
  }

  picked = picked.replace(TRAILING_EXAMPLE_RE, "").replace(/[.。;:,]+$/, "").trim();
  return truncateClean(picked, maxLen);
}

function extractInlineClozeQuizItems(rawBody, hasLeadingBoldTerm) {
  const fullText = plain(rawBody);
  if (fullText.length < 25 || fullText.length >= QUIZ_CLOZE_SOURCE_MAX || isFluffSentence(fullText)) {
    return [];
  }

  const matches = [];
  let pos = 0;

  for (const part of rawBody.split(MATH_TOKEN_RE)) {
    if (!part) {
      continue;
    }
    if (!part.startsWith("$")) {
      for (const m of part.matchAll(BOLD_RE)) {
        matches.push({ start: pos + m.index, end: pos + m.index + m[0].length, rawKeyword: m[1] });
      }
    }
    pos += part.length;
  }

  if (!matches.length) {
    return [];
  }

  let best = null;
  for (let idx = 0; idx < matches.length; idx++) {
    const m = matches[idx];
    if (idx === 0 && hasLeadingBoldTerm && m.start === 0) {
      continue;
    }
    const keyword = plain(m.rawKeyword).replace(/[:：]+$/, "").trim();
    if (keyword.length < 3 || keyword.length > QUIZ_OPTION_MAX || QUIZ_WEAK_KEYWORD_RE.test(keyword)) {
      continue;
    }
    if (matches.length >= 3) {
      const prevGap = idx > 0 ? rawBody.slice(matches[idx - 1].end, m.start) : null;
      const nextGap = idx + 1 < matches.length ? rawBody.slice(m.end, matches[idx + 1].start) : null;
      const bareSep = /^\s*(?:,|\/|;|\||hoặc|hay)\s*$/iu;
      if ((prevGap !== null && bareSep.test(prevGap)) || (nextGap !== null && bareSep.test(nextGap))) {
        continue;
      }
    }
    const blankedRaw = `${rawBody.slice(0, m.start)}${BLANK_TOKEN}${rawBody.slice(m.end)}`;
    const stem = plain(blankedRaw);
    if (stem.split(BLANK_TOKEN).length !== 2) {
      continue;
    }
    const contextOnly = stem.replace(BLANK_TOKEN, "").trim();
    if (contextOnly.length < 20) {
      continue;
    }
    if (!best || keyword.length > best.front.length) {
      best = { front: keyword, back: fullText, shortBack: fullText, stem, kind: "cloze" };
    }
  }
  return best ? [best] : [];
}

function extractCards(lines) {
  const cards = [];
  let cur = null;
  let field = null;
  let last = null;
  let inCode = false;
  let tbl = [];
  let headingLabel = "";
  let parentTerm = "";

  const commit = () => {
    if (cur) {
      cards.push(cur);
    }
    cur = null;
    field = null;
  };
  const flushTable = () => {
    if (tbl.length) {
      cards.push(...tableToCards(tbl));
      tbl = [];
    }
  };

  for (const line of mergeDisplayMathLines(lines)) {
    if (FENCE_RE.test(line)) {
      flushTable();
      inCode = !inCode;
      field = null;
      last = null;
      continue;
    }
    if (inCode) {
      continue;
    }
    if (TABLE_ROW_RE.test(line)) {
      commit();
      last = null;
      tbl.push(line);
      continue;
    }
    flushTable();
    const hm = line.match(HEADING_RE);
    if (!line.trim() || hm || HR_RE.test(line)) {
      if (hm) {
        headingLabel = plain(hm[2]);
        parentTerm = "";
      }
      field = null;
      last = null;
      continue;
    }

    const isIndented = /^(?:\s{2,}|\t)\S/.test(line);
    const isList = UL_RE.test(line) || OL_RE.test(line);
    const text = cleanLabelLine(line);

    const fm = text.match(FRONT_RE);
    if (fm) {
      commit();
      last = null;
      cur = { front: fm[1], back: "", kind: "qa" };
      field = "front";
      continue;
    }
    const bm = text.match(BACK_RE);
    if (bm) {
      if (cur && !cur.back) {
        cur.back = bm[1];
        field = "back";
      }
      continue;
    }

    const body = stripListMarker(line.trim()).replace(/^>\s?/, "").trim();
    const context = isIndented && parentTerm ? parentTerm : headingLabel;

    const bt = body.match(BOLD_TERM_RE) || body.match(BOLD_TERM_IN_RE);
    if (bt) {
      commit();
      const term = withContextTerm(bt[1], context);
      if (!isIndented) {
        parentTerm = plain(bt[1]);
      }
      last = { front: term, back: bt[2], ownBack: bt[2], kind: "term", isBold: true, isTopLevel: !isIndented };
      cards.push(last);
      continue;
    }

    const tm = text.match(TERM_RE);
    if (tm) {
      commit();
      last = null;
      const term = withContextTerm(tm[1], context);
      if (!isIndented) {
        parentTerm = plain(tm[1]);
      }
      cards.push({ front: term, back: tm[2], ownBack: tm[2], kind: "term", isBold: false, isTopLevel: !isIndented });
      continue;
    }

    const colonIdx = findTopLevelColon(body);
    if (colonIdx > 0) {
      const rawLhs = plain(body.slice(0, colonIdx));
      const rawRhs = body.slice(colonIdx + 1).trim();
      const maxLhs = isList ? SHORT_OPTION_MAX : 48;
      if (
        rawLhs.length >= 2 &&
        rawLhs.length <= maxLhs &&
        !STRUCTURAL_LABEL_RE.test(rawLhs) &&
        !/^(?:https?|ftp|mailto)$/i.test(rawLhs) &&
        (isList || rawRhs.length >= 6)
      ) {
        commit();
        const term = withContextTerm(rawLhs, context);
        if (!isIndented) {
          parentTerm = rawLhs;
        }
        last = { front: term, back: rawRhs, ownBack: rawRhs, kind: "term", isBold: false, isTopLevel: !isIndented };
        cards.push(last);
        continue;
      }
    }

    const formulas = extractFormulaItems(body, parentTerm || headingLabel);
    if (formulas.length) {
      commit();
      formulas.forEach((f) => cards.push({ front: f.front, back: f.back, ownBack: f.back, kind: "formula" }));
      continue;
    }

    if (last && isIndented) {
      const piece = isList ? `• ${stripListMarker(line).trim()}` : line.trim();
      last.back = last.back ? `${last.back}\n${piece}` : piece;
      continue;
    }
    last = null;
    if (cur && field) {
      cur[field] = cur[field] ? `${cur[field]}\n${line.trim()}` : line.trim();
    }
  }
  commit();
  flushTable();
  return cards;
}

function detectDocumentLanguage(rawText) {
  const sample = String(rawText ?? "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(MATH_TOKEN_RE, " ");
  const viCount = (sample.match(VI_DIACRITIC_RE) || []).length;
  const letterCount = (sample.match(/[a-zA-ZÀ-ỹ]/g) || []).length;
  if (viCount >= 6 && viCount / Math.max(letterCount, 1) >= 0.02) {
    return "vi";
  }
  if (viCount >= 3 && VI_HINT_RE.test(sample)) {
    return "vi";
  }
  return "en";
}

function capitalizeFirst(text) {
  const s = String(text ?? "").trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
}

function cleanOptionText(text, maxLen = QUIZ_OPTION_MAX) {
  let s = plain(text)
    .replace(/\s+/g, " ")
    .replace(TRAILING_EXAMPLE_RE, "")
    .replace(/[.。;:,]+$/, "")
    .trim();
  if (!s || /(?:\.{2,}|…)\s*$/.test(s)) {
    return "";
  }
  if (s.length <= maxLen) {
    return s;
  }

  let inSingle = false;
  let inDouble = false;
  let paren = 0;
  let bracket = 0;
  let brace = 0;
  const strongCuts = [];
  const softCuts = [];

  for (let i = 0; i < s.length && i <= maxLen; i++) {
    const ch = s[i];
    if (ch === "\\") {
      i++;
      continue;
    }
    if (!inSingle && s.startsWith("$$", i)) {
      inDouble = !inDouble;
      i++;
      continue;
    }
    if (!inDouble && ch === "$") {
      inSingle = !inSingle;
      continue;
    }
    if (inSingle || inDouble) {
      continue;
    }
    if (ch === "(") {
      paren++;
    } else if (ch === ")" && paren > 0) {
      paren--;
    } else if (ch === "[") {
      bracket++;
    } else if (ch === "]" && bracket > 0) {
      bracket--;
    } else if (ch === "{") {
      brace++;
    } else if (ch === "}" && brace > 0) {
      brace--;
    } else if (paren === 0 && bracket === 0 && brace === 0) {
      if (ch === ";" || ch === "—" || ch === "–") {
        strongCuts.push(i);
      } else if (ch === "." || ch === "。") {
        const prev = s[i - 1] || "";
        const next = s[i + 1] || "";
        const isDecimal = /\d/.test(prev) && /\d/.test(next);
        const isAbbrev = /(?:^|[\s(])(?:vd|tp|st|dr|mr|mrs|vs|v\.v|e\.g|i\.e|etc)$/iu.test(s.slice(0, i));
        if (!isDecimal && !isAbbrev && (!next || /\s/.test(next))) {
          strongCuts.push(i);
        }
      } else if (ch === ",") {
        softCuts.push(i);
      }
    }
  }

  const pickCut = (cuts, minLen) => {
    for (let i = cuts.length - 1; i >= 0; i--) {
      const cand = s.slice(0, cuts[i]).replace(/[.。;:,—–-]+$/, "").trim();
      if (cand.length >= minLen && cand.length <= maxLen && !/(?:\.{2,}|…)\s*$/.test(cand)) {
        return cand;
      }
    }
    return "";
  };

  return pickCut(strongCuts, 12) || pickCut(softCuts, 20) || "";
}

function tokenizeMeaningful(text) {
  const words = normalizeAnswer(text).match(/[\p{L}\p{N}]+/gu) || [];
  return new Set(words.filter((w) => w.length >= 2 && !STOP_WORDS.has(w)));
}

function isOptionTooSimilar(a, b) {
  const na = normalizeAnswer(a);
  const nb = normalizeAnswer(b);
  if (!na || !nb || na === nb) {
    return true;
  }
  const shorter = na.length < nb.length ? na : nb;
  const longer = na.length < nb.length ? nb : na;
  if (shorter.length >= 6 && longer.includes(shorter)) {
    return true;
  }
  const ta = tokenizeMeaningful(na);
  const tb = tokenizeMeaningful(nb);
  if (ta.size >= 2 && tb.size >= 2) {
    let inter = 0;
    for (const w of ta) {
      if (tb.has(w)) {
        inter++;
      }
    }
    if (inter > 0) {
      const overlap = inter / Math.min(ta.size, tb.size);
      const jaccard = inter / (ta.size + tb.size - inter);
      if (overlap >= 0.75 || jaccard >= 0.6) {
        return true;
      }
    }
  }
  return false;
}

function splitListMembers(rawList) {
  const cleaned = String(rawList ?? "").replace(/[.。]+$/, "").trim();
  if (!cleaned) {
    return [];
  }
  const primary = splitTopLevelByDelims(cleaned, ";").length >= 2
    ? splitTopLevelByDelims(cleaned, ";")
    : splitTopLevelByDelims(cleaned, ",");
  const out = [];
  for (const part of primary) {
    const subParts = part.split(/\s+(?:và|and)\s+/iu);
    for (const sp of subParts) {
      const item = cleanOptionText(sp.replace(/^\d+[.)]\s*/, ""), QUIZ_OPTION_MAX);
      if (item.length >= 2 && item.length <= QUIZ_OPTION_MAX && !isFluffTerm(item) && !QUIZ_WEAK_KEYWORD_RE.test(item)) {
        out.push(item);
      }
    }
  }
  const dedup = [];
  for (const it of out) {
    if (!dedup.some((d) => isOptionTooSimilar(d, it))) {
      dedup.push(it);
    }
  }
  return dedup;
}

function extractTableCompareItems(tableLines) {
  const { header, rows } = parseTable(tableLines);
  if (rows.length < 2) {
    return [];
  }
  const items = [];
  const headCells = header ? header.map((h) => plain(h)) : [];
  const isCriteriaTable = headCells.length >= 3 && COMPARE_HEADER_RE.test(headCells[0]);
  const tableTraits = [];
  for (const r of rows) {
    for (let col = 1; col < r.length; col++) {
      const colName = !isCriteriaTable && headCells[col] && !COMPARE_HEADER_RE.test(headCells[col])
        ? cleanOptionText(headCells[col], 34)
        : "";
      const raw = cleanOptionText(r[col], QUIZ_OPTION_MAX);
      if (!raw) {
        continue;
      }
      const trait = raw.length < 10 && colName && `${colName}: ${raw}`.length <= QUIZ_OPTION_MAX ? `${colName}: ${raw}` : raw;
      if (trait.length >= 4) {
        tableTraits.push(trait);
      }
    }
  }

  if (isCriteriaTable) {
    for (const row of rows) {
      const criterion = cleanOptionText(row[0], 45);
      if (!criterion || isFluffTerm(criterion)) {
        continue;
      }
      for (let c1 = 1; c1 < Math.min(headCells.length, row.length); c1++) {
        const c2 = c1 + 1 < Math.min(headCells.length, row.length) ? c1 + 1 : 1;
        if (c1 === c2) {
          continue;
        }
        const subjectA = cleanOptionText(headCells[c1], 42);
        const subjectB = cleanOptionText(headCells[c2], 42);
        const traitA = cleanOptionText(row[c1], QUIZ_OPTION_MAX);
        const traitB = cleanOptionText(row[c2], QUIZ_OPTION_MAX);
        if (!subjectA || !subjectB || !traitA || !traitB || isOptionTooSimilar(traitA, traitB)) {
          continue;
        }
        items.push({
          kind: "compare",
          front: subjectA,
          subjectA,
          subjectB,
          criterion,
          traitA,
          traitB,
          tableTraits,
          shortBack: traitA,
          back: `${subjectA} (${criterion}): ${traitA} | ${subjectB}: ${traitB}`
        });
      }
    }
    return items;
  }

  for (let i = 0; i < rows.length; i++) {
    const rowA = rows[i];
    const rowB = rows[(i + 1) % rows.length];
    const subjectA = cleanOptionText(rowA[0], 42);
    const subjectB = cleanOptionText(rowB[0], 42);
    if (!subjectA || !subjectB || isOptionTooSimilar(subjectA, subjectB) || isFluffTerm(subjectA) || isFluffTerm(subjectB)) {
      continue;
    }
    let best = null;
    for (let col = 1; col < Math.min(rowA.length, rowB.length); col++) {
      const colName = headCells[col] && !COMPARE_HEADER_RE.test(headCells[col]) ? cleanOptionText(headCells[col], 34) : "";
      const rawA = cleanOptionText(rowA[col], QUIZ_OPTION_MAX);
      const rawB = cleanOptionText(rowB[col], QUIZ_OPTION_MAX);
      if (!rawA || !rawB || isOptionTooSimilar(rawA, rawB)) {
        continue;
      }
      const traitA = rawA.length < 10 && colName && `${colName}: ${rawA}`.length <= QUIZ_OPTION_MAX ? `${colName}: ${rawA}` : rawA;
      const traitB = rawB.length < 10 && colName && `${colName}: ${rawB}`.length <= QUIZ_OPTION_MAX ? `${colName}: ${rawB}` : rawB;
      if (traitA.length >= 6 && (!best || traitA.length > best.traitA.length)) {
        best = { criterion: colName, traitA, traitB };
      }
    }
    if (best) {
      items.push({
        kind: "compare",
        front: subjectA,
        subjectA,
        subjectB,
        criterion: best.criterion,
        traitA: best.traitA,
        traitB: best.traitB,
        tableTraits,
        shortBack: best.traitA,
        back: `${subjectA}: ${best.traitA} | ${subjectB}: ${best.traitB}`
      });
    }
  }
  return items;
}

function extractInlineCompareItems(body) {
  const cleanBody = plain(body);
  if (cleanBody.length < 18 || isFluffSentence(cleanBody)) {
    return [];
  }

  const mUnlike = cleanBody.match(COMPARE_UNLIKE_RE);
  if (mUnlike) {
    const subjectB = cleanOptionText(mUnlike[1], 42);
    const subjectA = cleanOptionText(mUnlike[2], 42);
    const traitA = cleanOptionText(capitalizeFirst(mUnlike[3]), QUIZ_OPTION_MAX);
    if (subjectA && subjectB && traitA.length >= 10 && !isOptionTooSimilar(subjectA, subjectB)) {
      return [{
        kind: "compare",
        front: subjectA,
        subjectA,
        subjectB,
        criterion: "",
        traitA,
        traitB: "",
        shortBack: traitA,
        back: cleanBody
      }];
    }
  }

  const mInline = cleanBody.match(COMPARE_INLINE_RE);
  if (mInline) {
    const subjectA = cleanOptionText(mInline[1].replace(/^(?:so\s+sánh|compare)\s+/iu, ""), 42);
    const subjectB = cleanOptionText(mInline[2], 42);
    const rest = mInline[3].trim();
    const parts = splitTopLevelByDelims(rest, ";");
    const traitA = cleanOptionText(capitalizeFirst(parts[0] || rest), QUIZ_OPTION_MAX);
    const traitB = parts[1] ? cleanOptionText(capitalizeFirst(parts[1]), QUIZ_OPTION_MAX) : "";
    if (subjectA && subjectB && traitA.length >= 8 && !isOptionTooSimilar(subjectA, subjectB)) {
      return [{
        kind: "compare",
        front: subjectA,
        subjectA,
        subjectB,
        criterion: "",
        traitA,
        traitB,
        shortBack: traitA,
        back: cleanBody
      }];
    }
  }

  const mWhereas = cleanBody.match(COMPARE_WHEREAS_RE);
  if (mWhereas) {
    const subjectA = cleanOptionText(mWhereas[1], 42);
    const traitA = cleanOptionText(capitalizeFirst(mWhereas[2]), QUIZ_OPTION_MAX);
    const subjectB = cleanOptionText(mWhereas[3], 42);
    const traitB = cleanOptionText(capitalizeFirst(mWhereas[4]), QUIZ_OPTION_MAX);
    if (
      subjectA.length >= 2 &&
      subjectB.length >= 2 &&
      traitA.length >= 8 &&
      traitB.length >= 8 &&
      !isOptionTooSimilar(subjectA, subjectB) &&
      !isOptionTooSimilar(traitA, traitB)
    ) {
      return [{
        kind: "compare",
        front: subjectA,
        subjectA,
        subjectB,
        criterion: "",
        traitA,
        traitB,
        shortBack: traitA,
        back: cleanBody
      }];
    }
  }
  return [];
}

function extractClassifyItems(mergedLines) {
  const groups = [];
  let headingLabel = "";
  let inCode = false;

  const pushGroup = (rawGroup, members) => {
    const group = cleanOptionText(rawGroup, 56);
    if (!group || members.length < 2 || isFluffTerm(group)) {
      return;
    }
    groups.push({ group, members });
  };

  for (let i = 0; i < mergedLines.length; i++) {
    const line = mergedLines[i];
    if (FENCE_RE.test(line)) {
      inCode = !inCode;
      continue;
    }
    if (inCode || !line.trim() || HR_RE.test(line) || TABLE_ROW_RE.test(line)) {
      continue;
    }
    const hm = line.match(HEADING_RE);
    if (hm) {
      headingLabel = plain(hm[2]);
      if (CLASSIFY_LABEL_RE.test(headingLabel) && !/\b(?:khái\s+niệm|định\s+nghĩa|tổng\s+quan|concepts?|overview)\b/iu.test(headingLabel)) {
        const subMembers = [];
        let j = i + 1;
        while (j < mergedLines.length) {
          const nl = mergedLines[j];
          if (!nl.trim() || HEADING_RE.test(nl) || FENCE_RE.test(nl) || TABLE_ROW_RE.test(nl)) {
            break;
          }
          if (UL_RE.test(nl) || OL_RE.test(nl)) {
            const subBody = stripListMarker(nl.trim());
            if (CLASSIFY_TRIGGER_RE.test(plain(subBody))) {
              j++;
              continue;
            }
            const cIdx = findTopLevelColon(subBody);
            const name = cleanOptionText(cIdx > 0 ? subBody.slice(0, cIdx) : subBody, QUIZ_OPTION_MAX);
            if (name.length >= 2 && !isFluffTerm(name)) {
              subMembers.push(name);
            }
          }
          j++;
        }
        if (subMembers.length >= 2) {
          pushGroup(headingLabel, subMembers);
        }
      }
      continue;
    }

    const isIndented = /^(?:\s{2,}|\t)\S/.test(line);
    const body = stripListMarker(line.trim()).replace(/^>\s?/, "").trim();
    const cleanBody = plain(body);
    const trigger = cleanBody.match(CLASSIFY_TRIGGER_RE);

    if (trigger) {
      const lhsRaw = cleanBody.slice(0, trigger.index).replace(/[:：-]+$/, "").trim();
      const groupName = lhsRaw.length >= 2 && !GENERIC_LABEL_RE.test(lhsRaw) ? lhsRaw : headingLabel;
      const rhs = (trigger[1] || "").trim();
      if (rhs.length >= 4) {
        const members = splitListMembers(rhs);
        if (members.length >= 2) {
          pushGroup(groupName, members);
          continue;
        }
      }
    }

    if (!isIndented && /[:：]\s*$/.test(cleanBody)) {
      const rawParent = cleanBody.replace(/[:：]\s*$/, "").trim();
      const parentGroup = trigger
        ? cleanBody.slice(0, trigger.index).replace(/[:：-]+$/, "").trim() || headingLabel
        : rawParent;
      const subMembers = [];
      let j = i + 1;
      while (j < mergedLines.length && /^(?:\s{2,}|\t)\S/.test(mergedLines[j])) {
        const subLine = mergedLines[j].trim();
        if (UL_RE.test(subLine) || OL_RE.test(subLine)) {
          const subBody = stripListMarker(subLine);
          const cIdx = findTopLevelColon(subBody);
          const name = cleanOptionText(cIdx > 0 ? subBody.slice(0, cIdx) : subBody, QUIZ_OPTION_MAX);
          if (name.length >= 2 && !isFluffTerm(name)) {
            subMembers.push(name);
          }
        }
        j++;
      }
      if (subMembers.length >= 2) {
        pushGroup(parentGroup, subMembers);
      }
    }
  }

  const items = [];
  for (const g of groups) {
    const picked = g.members.slice(0, 3);
    for (const member of picked) {
      items.push({
        kind: "classify",
        front: member,
        group: g.group,
        groupMembers: g.members,
        shortBack: g.group,
        back: `${g.group}: ${g.members.join(", ")}`
      });
    }
  }
  return items;
}

function extractStandaloneFunctionItems(mergedLines) {
  const items = [];
  let inCode = false;
  for (const line of mergedLines) {
    if (FENCE_RE.test(line)) {
      inCode = !inCode;
      continue;
    }
    if (inCode || !line.trim() || HEADING_RE.test(line) || HR_RE.test(line) || TABLE_ROW_RE.test(line)) {
      continue;
    }
    const body = stripListMarker(line.trim()).replace(/^>\s?/, "").trim();
    if (findTopLevelColon(body) > 0) {
      continue;
    }
    const cleanBody = plain(body);
    if (cleanBody.length < 20 || isFluffSentence(cleanBody)) {
      continue;
    }
    const m = cleanBody.match(FUNCTION_RE);
    if (!m || m.index < 2 || m.index > 46) {
      continue;
    }
    const subject = cleanOptionText(cleanBody.slice(0, m.index).replace(/\b(?:có|is|are)\s*$/iu, ""), 46);
    const action = cleanOptionText(capitalizeFirst(cleanBody.slice(m.index)), QUIZ_OPTION_MAX);
    if (subject.length >= 2 && action.length >= 10 && !isFluffTerm(subject)) {
      items.push({
        kind: "function",
        front: subject,
        back: cleanBody,
        shortBack: action
      });
    }
  }
  return items;
}

function isFormulaOrRule(item) {
  return (
    item.kind === "formula" ||
    FORMULA_RE.test(item.back || "") ||
    FORMULA_RE.test(item.front || "") ||
    UNIT_RULE_RE.test(item.back || "") ||
    UNIT_RULE_RE.test(item.front || "")
  );
}

function extractQuizItemsFromLines(lines, baseCards) {
  const items = [];
  const merged = mergeDisplayMathLines(lines);

  let tbl = [];
  let inCode = false;
  let tableCompareCount = 0;
  const flushTable = () => {
    if (tbl.length) {
      const cmp = extractTableCompareItems(tbl);
      tableCompareCount += cmp.length;
      items.push(...cmp);
      tbl = [];
    }
  };
  for (const line of merged) {
    if (FENCE_RE.test(line)) {
      flushTable();
      inCode = !inCode;
      continue;
    }
    if (inCode) {
      continue;
    }
    if (TABLE_ROW_RE.test(line)) {
      tbl.push(line);
      continue;
    }
    flushTable();
    if (!line.trim() || HEADING_RE.test(line) || HR_RE.test(line)) {
      continue;
    }
    const body = stripListMarker(line.trim()).replace(/^>\s?/, "").trim();
    items.push(...extractInlineCompareItems(body));
  }
  flushTable();

  const classifyItems = extractClassifyItems(merged);
  items.push(...classifyItems);
  const classifiedGroups = new Set(classifyItems.map((it) => normalizeAnswer(it.group)));

  items.push(...extractStandaloneFunctionItems(merged));

  for (const c of baseCards) {
    if (c.kind === "heading") {
      continue;
    }
    if (c.kind === "table" && tableCompareCount > 0) {
      continue;
    }
    const front = cleanOptionText(c.front, 64);
    const rawBack = c.kind === "term" ? c.ownBack : c.back;
    const back = c.kind === "table" ? plain(String(rawBack ?? "").replace(/\s*\n+\s*/g, "; ")) : plain(rawBack);
    if (!front || !back || back.includes("\n") || back.includes("•")) {
      continue;
    }
    if (c.kind !== "formula" && (isFluffTerm(front) || isFluffSentence(back))) {
      continue;
    }
    if (CLASSIFY_TRIGGER_RE.test(front) || (classifiedGroups.has(normalizeAnswer(front)) && CLASSIFY_TRIGGER_RE.test(back))) {
      continue;
    }
    if (/\b(?:vs\.?|versus|so\s+với|khác\s+với)\b/iu.test(front)) {
      continue;
    }

    const formulaFlag = isFormulaOrRule({ kind: c.kind, front, back });
    const shortBack = formulaFlag ? cleanOptionText(back, QUIZ_OPTION_MAX) : cleanOptionText(back, QUIZ_OPTION_MAX);
    const stemBack = extractFirstDefinition(back, 110);
    if (!shortBack && front.length > QUIZ_OPTION_MAX) {
      continue;
    }
    if (c.kind === "term" && (shortBack || stemBack).length < 6 && !formulaFlag) {
      continue;
    }

    let kind = "definition";
    if (formulaFlag) {
      kind = "formula";
    } else if (FUNCTION_RE.test(back) || FUNCTION_LABEL_RE.test(front)) {
      kind = "function";
    } else if (c.kind === "qa") {
      kind = "definition";
    }

    const priority =
      (c.isBold ? 3 : 0) +
      (c.isTopLevel ? 2 : 0) +
      (front.length >= 3 && front.length <= 36 ? 1 : 0);

    items.push({
      front,
      back,
      shortBack: shortBack || "",
      stemBack: stemBack || back,
      kind,
      rawKind: c.kind,
      priority
    });
  }

  inCode = false;
  for (const line of merged) {
    if (FENCE_RE.test(line)) {
      inCode = !inCode;
      continue;
    }
    if (inCode || !line.trim() || HEADING_RE.test(line) || HR_RE.test(line) || TABLE_ROW_RE.test(line)) {
      continue;
    }
    const body = stripListMarker(line.trim()).replace(/^>\s?/, "").trim();
    if (!body.includes("**")) {
      continue;
    }
    const hasLeadingBoldTerm = Boolean(body.match(BOLD_TERM_RE) || body.match(BOLD_TERM_IN_RE));
    items.push(...extractInlineClozeQuizItems(body, hasLeadingBoldTerm));
  }

  return items;
}

function headingBlocks(lines) {
  const cards = [];
  let sec = null;
  let inCode = false;

  const commit = () => {
    if (sec) {
      cards.push({ front: sec.front, back: sec.lines.join("\n"), kind: "heading" });
    }
  };

  for (const line of lines) {
    if (FENCE_RE.test(line)) {
      inCode = !inCode;
      continue;
    }
    const h = inCode ? null : line.match(HEADING_RE);
    if (h) {
      commit();
      sec = { front: h[2], lines: [] };
      continue;
    }
    if (!sec || !line.trim() || TABLE_ROW_RE.test(line) || (!inCode && HR_RE.test(line))) {
      continue;
    }
    const isItem = !inCode && (UL_RE.test(line) || OL_RE.test(line));
    sec.lines.push(isItem ? `• ${stripListMarker(line).trim()}` : line.trim());
  }
  commit();
  return cards;
}

function hasNonHeadingContent(lines) {
  return lines.some((l) => {
    const t = l.trim();
    return Boolean(t && !HEADING_RE.test(t) && !HR_RE.test(t));
  });
}

function chunkFlatLines(lines, baseTitle) {
  const contentIndices = [];
  let inCode = false;
  lines.forEach((l, idx) => {
    if (FENCE_RE.test(l)) {
      inCode = !inCode;
      return;
    }
    if (!inCode && l.trim() && !HEADING_RE.test(l) && !HR_RE.test(l) && !/^\s{2,}/.test(l)) {
      contentIndices.push(idx);
    }
  });

  if (contentIndices.length < AUTO_CHUNK_SIZE * 1.5) {
    return [{ title: baseTitle, lines }];
  }

  const segs = [];
  const totalChunks = Math.ceil(contentIndices.length / AUTO_CHUNK_SIZE);
  for (let c = 0; c < totalChunks; c++) {
    const startIdx = c === 0 ? 0 : contentIndices[c * AUTO_CHUNK_SIZE];
    const nextItemIdx = (c + 1) * AUTO_CHUNK_SIZE;
    const endIdx = nextItemIdx < contentIndices.length ? contentIndices[nextItemIdx] : lines.length;
    segs.push({ title: `Chủ đề ${c + 1}`, lines: lines.slice(startIdx, endIdx) });
  }
  return segs;
}

function splitChapters(lines) {
  const heads = [];
  let inCode = false;
  lines.forEach((line, i) => {
    if (FENCE_RE.test(line)) {
      inCode = !inCode;
      return;
    }
    const h = inCode ? null : line.match(HEADING_RE);
    if (h) {
      heads.push({ i, level: h[1].length, text: plain(h[2]) });
    }
  });

  let marks = heads.filter((h) => CHAPTER_RE.test(h.text));
  let isSubTopics = false;

  if (marks.length < 2) {
    marks = [];
    for (const lv of [1, 2]) {
      const candidate = heads.filter((h) => h.level === lv);
      if (candidate.length >= 2) {
        marks = candidate;
        break;
      }
    }
  }

  if (marks.length < 2) {
    isSubTopics = true;
    for (const lv of [3, 4, 5, 6]) {
      const candidate = heads.filter((h) => h.level === lv);
      if (candidate.length >= 2) {
        marks = candidate;
        break;
      }
    }
  }

  if (marks.length < 2) {
    const fallbackTitle = heads[0]?.text || "Toàn bộ tài liệu";
    const chunked = chunkFlatLines(lines, fallbackTitle);
    return { segs: chunked, isSubTopics: chunked.length > 1 };
  }

  const segs = [];
  const introLines = lines.slice(0, marks[0].i);
  if (hasNonHeadingContent(introLines)) {
    const topHead = heads.find((h) => h.i < marks[0].i);
    segs.push({ title: topHead ? `${topHead.text} — Tổng quan` : "Tổng quan", lines: introLines });
  }
  marks.forEach((m, k) => {
    const end = k + 1 < marks.length ? marks[k + 1].i : lines.length;
    segs.push({ title: m.text, lines: lines.slice(m.i, end) });
  });
  return { segs, isSubTopics };
}

function buildKnowledge(rawText) {
  const lang = detectDocumentLanguage(rawText);
  const lines = toLines(rawText);
  const { segs, isSubTopics } = splitChapters(lines);
  const rawExtracted = segs.map((s) => extractCards(s.lines));
  const useFallback = !rawExtracted.some((list) => list.some((c) => plain(c.front) && plain(c.back)));
  const flashSource = useFallback ? segs.map((s) => headingBlocks(s.lines)) : rawExtracted;

  const cards = [];
  const chapters = [];
  const quizCandidates = [];

  segs.forEach((seg, i) => {
    const id = `chapter-${i}`;
    const list = [];
    flashSource[i].forEach((c) => {
      const front = plain(c.front);
      const back = plain(c.back);
      if (front && back) {
        const ownBack = c.ownBack !== undefined ? plain(c.ownBack) : back;
        const card = { id: `card-${cards.length}`, front, back, ownBack, chapterId: id, kind: c.kind };
        cards.push(card);
        list.push(card);
      }
    });

    const rawQuiz = extractQuizItemsFromLines(seg.lines, rawExtracted[i]);
    rawQuiz.forEach((q) => {
      quizCandidates.push({ ...q, chapterId: id });
    });

    if (list.length || rawQuiz.length) {
      chapters.push({ id, title: seg.title, cards: list });
    }
  });
  return { cards, chapters, quizCandidates, isSubTopics, lang };
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function maskTermLeak(text, term, lang = "vi") {
  const cleanTerm = String(term ?? "").trim();
  if (cleanTerm.length < 4 || cleanTerm.includes("$")) {
    return text;
  }
  const escaped = cleanTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const leadingRe = new RegExp(`^${escaped}\\s+(?:là|được|giúp|có|chính\\s+là|is|are|refers\\s+to|means|helps)\\s+`, "iu");
  if (leadingRe.test(text)) {
    const rest = text.replace(leadingRe, "").trim();
    return rest ? capitalizeFirst(rest) : text;
  }
  const placeholder = lang === "en" ? "this concept" : "khái niệm này";
  return String(text ?? "").replace(new RegExp(escaped, "giu"), placeholder);
}

function pickDistractors(
  correctText,
  candidates,
  { chapterId, kind, stemNorm = "", forbiddenNorms = null, preferredTexts = [] }
) {
  const targetNorm = normalizeAnswer(correctText);
  const targetLen = correctText.length;
  const blocked = forbiddenNorms || new Set();
  const chosen = [];

  const canUse = (text, norm) => {
    if (!text || text.length > QUIZ_OPTION_MAX || /(?:\.{2,}|…)\s*$/.test(text)) {
      return false;
    }
    if (!norm || norm === targetNorm || blocked.has(norm)) {
      return false;
    }
    if (stemNorm && norm.length >= 3 && stemNorm.includes(norm)) {
      return false;
    }
    if (isOptionTooSimilar(correctText, text)) {
      return false;
    }
    for (const picked of chosen) {
      if (isOptionTooSimilar(picked, text)) {
        return false;
      }
    }
    return true;
  };

  for (const pref of preferredTexts) {
    const clean = cleanOptionText(pref, QUIZ_OPTION_MAX);
    const norm = normalizeAnswer(clean);
    if (canUse(clean, norm)) {
      chosen.push(clean);
      if (chosen.length === 3) {
        return chosen;
      }
    }
  }

  const valid = [];
  const seen = new Set([targetNorm, ...blocked]);
  for (const c of shuffle(candidates)) {
    if (seen.has(c.norm)) {
      continue;
    }
    if (!canUse(c.text, c.norm)) {
      continue;
    }
    seen.add(c.norm);
    valid.push(c);
  }

  const rankGroup = (group) =>
    shuffle(group).sort((a, b) => {
      const kindDiffA = a.kind === kind ? 0 : 1;
      const kindDiffB = b.kind === kind ? 0 : 1;
      if (kindDiffA !== kindDiffB) {
        return kindDiffA - kindDiffB;
      }
      return Math.abs(a.text.length - targetLen) - Math.abs(b.text.length - targetLen);
    });

  const pickFrom = (group) => {
    const ranked = rankGroup(group);
    const sliced = shuffle(ranked.slice(0, Math.min(ranked.length, 10))).concat(ranked.slice(10));
    for (const cand of sliced) {
      if (canUse(cand.text, cand.norm)) {
        chosen.push(cand.text);
        if (chosen.length === 3) {
          return true;
        }
      }
    }
    return false;
  };

  const sameChapter = valid.filter((c) => c.chapterId === chapterId);
  const otherChapter = valid.filter((c) => c.chapterId !== chapterId);
  const sameChSameKind = sameChapter.filter((c) => c.kind === kind);
  const sameChOtherKind = sameChapter.filter((c) => c.kind !== kind);

  if (pickFrom(sameChSameKind) || pickFrom(sameChOtherKind) || pickFrom(otherChapter)) {
    return chosen;
  }
  return null;
}

function buildCompareQuestion(item, lang) {
  const a = item.subjectA;
  const b = item.subjectB;
  const crit = item.criterion;
  const alt = (a.length + b.length) % 2 === 1;
  if (lang === "en") {
    if (crit) {
      return `Regarding ${crit}, how does "${a}" differ from "${b}"?`;
    }
    return alt
      ? `Which characteristic belongs to "${a}" rather than "${b}"?`
      : `How does "${a}" differ from "${b}"?`;
  }
  if (crit) {
    return `Xét về ${crit}, điểm khác biệt cốt lõi của "${a}" so với "${b}" là gì?`;
  }
  return alt
    ? `Đặc điểm nào sau đây thuộc về "${a}" thay vì "${b}"?`
    : `Điểm khác biệt cốt lõi của "${a}" so với "${b}" là gì?`;
}

function buildClassifyQuestion(item, lang) {
  if (lang === "en") {
    return `Which component or type belongs to "${item.group}"?`;
  }
  return `Thành phần / Loại nào sau đây thuộc nhóm "${item.group}"?`;
}

function buildFunctionQuestion(item, dir, lang) {
  if (dir === "reverse") {
    const desc = truncateClean(maskTermLeak(item.stemBack || item.back, item.front, lang), QUIZ_QUESTION_MAX - 48);
    return lang === "en"
      ? `Which component is responsible for: "${desc}"?`
      : `Thành phần nào đảm nhiệm chức năng: "${desc}"?`;
  }
  const t = truncateClean(item.front, QUIZ_QUESTION_MAX - 56);
  return lang === "en"
    ? `What is the primary function of "${t}"?`
    : `Vai trò / Chức năng chính của "${t}" trong hệ thống là gì?`;
}

function buildFormulaQuestion(item, dir, lang) {
  if (dir === "reverse") {
    const expr = truncateClean(item.shortBack || item.back, QUIZ_QUESTION_MAX - 54);
    return lang === "en"
      ? `Which quantity is determined by the formula "${expr}"?`
      : `Công thức / quy tắc "${expr}" dùng để xác định đại lượng nào?`;
  }
  const t = truncateClean(item.front, QUIZ_QUESTION_MAX - 62);
  return lang === "en"
    ? `Which formula or rule is used to determine "${t}"?`
    : `Công thức hoặc quy tắc nào sau đây dùng để xác định "${t}"?`;
}

function buildDefinitionQuestion(item, dir, lang) {
  if (item.rawKind === "qa") {
    return truncateClean(item.front, QUIZ_QUESTION_MAX);
  }
  if (dir === "reverse") {
    const desc = truncateClean(maskTermLeak(item.stemBack || item.back, item.front, lang), QUIZ_QUESTION_MAX - 48);
    return lang === "en"
      ? `Which term matches the description: "${desc}"?`
      : `Thuật ngữ nào tương ứng với mô tả: "${desc}"?`;
  }
  const t = truncateClean(item.front, QUIZ_QUESTION_MAX - 44);
  return lang === "en"
    ? `What best defines "${t}"?`
    : `Khái niệm "${t}" được hiểu đúng nhất là gì?`;
}

function makeQuestion(item, quiz) {
  const lang = quiz.lang || "vi";
  const { termPool, shortBackPool, classifyPool, formulaPool } = quiz;
  const typeMap = QUIZ_TYPE_LABELS[lang] || QUIZ_TYPE_LABELS.vi;
  let question = "";
  let correct = "";
  let distractors = null;
  let explanation = "";
  let canonicalKind = item.kind === "cloze" ? "definition" : item.kind;

  if (item.kind === "compare") {
    correct = cleanOptionText(item.traitA || item.shortBack, QUIZ_OPTION_MAX);
    if (!correct) {
      return null;
    }
    question = buildCompareQuestion(item, lang);
    const sameSubject = new Set(
      quiz.items
        .filter((o) => normalizeAnswer(o.front) === normalizeAnswer(item.subjectA))
        .map((o) => normalizeAnswer(o.shortBack || o.back))
    );
    sameSubject.delete(normalizeAnswer(correct));
    distractors = pickDistractors(correct, shortBackPool, {
      chapterId: item.chapterId,
      kind: "compare",
      forbiddenNorms: sameSubject,
      preferredTexts: [item.traitB, ...shuffle(item.tableTraits || [])].filter(Boolean)
    });
    explanation = item.back;
  } else if (item.kind === "classify") {
    correct = cleanOptionText(item.front, QUIZ_OPTION_MAX);
    if (!correct) {
      return null;
    }
    question = buildClassifyQuestion(item, lang);
    const forbidden = new Set((item.groupMembers || []).map((m) => normalizeAnswer(m)));
    forbidden.add(normalizeAnswer(item.group));
    const pool = classifyPool.length >= 4 ? [...classifyPool, ...termPool] : termPool;
    distractors = pickDistractors(correct, pool, {
      chapterId: item.chapterId,
      kind: "classify",
      stemNorm: normalizeAnswer(question),
      forbiddenNorms: forbidden
    });
    explanation = item.back;
  } else if (item.kind === "cloze") {
    const stem = truncateClean(item.stem, QUIZ_QUESTION_MAX - 24);
    correct = cleanOptionText(item.front, QUIZ_OPTION_MAX);
    if (!correct || stem.split(BLANK_TOKEN).length !== 2) {
      return null;
    }
    question = lang === "en" ? `Fill in the blank: "${stem}"` : `Điền từ thích hợp: "${stem}"`;
    distractors = pickDistractors(correct, termPool, {
      chapterId: item.chapterId,
      kind: "definition",
      stemNorm: normalizeAnswer(stem)
    });
    explanation = lang === "en" ? `Correct term: ${item.front} — ${item.back}` : `Từ khóa đúng: ${item.front} — ${item.back}`;
  } else {
    const cleanFront = cleanOptionText(item.front, QUIZ_OPTION_MAX);
    const cleanBack = cleanOptionText(item.shortBack, QUIZ_OPTION_MAX);
    const canForward = Boolean(cleanBack);
    const canReverse = Boolean(cleanFront) && !/\?\s*$/.test(cleanFront);
    const dir = canForward ? "forward" : canReverse ? "reverse" : null;
    if (!dir) {
      return null;
    }

    const buildStem = (d) => {
      if (item.kind === "function") {
        return buildFunctionQuestion(item, d, lang);
      }
      if (item.kind === "formula") {
        return buildFormulaQuestion(item, d, lang);
      }
      return buildDefinitionQuestion(item, d, lang);
    };

    if (dir === "forward") {
      question = buildStem("forward");
      correct = cleanBack;
      const sameFrontBacks = new Set(
        quiz.items
          .filter((o) => normalizeAnswer(o.front) === normalizeAnswer(item.front))
          .map((o) => normalizeAnswer(o.shortBack || o.back))
      );
      sameFrontBacks.delete(normalizeAnswer(correct));
      const pool = item.kind === "formula" && formulaPool.length >= 4 ? [...formulaPool, ...shortBackPool] : shortBackPool;
      distractors = pickDistractors(correct, pool, {
        chapterId: item.chapterId,
        kind: item.kind,
        forbiddenNorms: sameFrontBacks
      });
      if (!distractors && canReverse) {
        question = buildStem("reverse");
        correct = cleanFront;
        distractors = pickDistractors(correct, termPool, {
          chapterId: item.chapterId,
          kind: item.kind,
          stemNorm: normalizeAnswer(question)
        });
      }
    } else {
      question = buildStem("reverse");
      correct = cleanFront;
      const sameBackTerms = new Set(
        quiz.items
          .filter((o) => normalizeAnswer(o.shortBack || o.back) === normalizeAnswer(item.shortBack || item.back))
          .map((o) => normalizeAnswer(o.front))
      );
      sameBackTerms.delete(normalizeAnswer(correct));
      distractors = pickDistractors(correct, termPool, {
        chapterId: item.chapterId,
        kind: item.kind,
        stemNorm: normalizeAnswer(question),
        forbiddenNorms: sameBackTerms
      });
    }
    explanation = `${item.front}: ${item.back}`;
  }

  if (!distractors || distractors.length < 3 || !correct || correct.length > QUIZ_OPTION_MAX || question.length > QUIZ_QUESTION_MAX) {
    return null;
  }

  const options = shuffle([correct, ...distractors]);
  if (options.some((o) => !o || o.length > QUIZ_OPTION_MAX || /(?:\.{2,}|…)\s*$/.test(o))) {
    return null;
  }

  return {
    id: `quiz-${item.id}`,
    itemId: item.id,
    chapterId: item.chapterId,
    kind: canonicalKind,
    typeLabel: typeMap[canonicalKind] || typeMap.definition,
    lang,
    question,
    options,
    answerIndex: options.indexOf(correct),
    explanation
  };
}

function examFocusScore(item) {
  const text = `${item.front || ""} ${item.shortBack || ""} ${item.back || ""}`;
  let score = item.priority || 0;
  if (EXAM_PRO_CON_RE.test(text)) {
    score += 4;
  }
  if (EXAM_PROCESS_RE.test(text)) {
    score += 4;
  }
  if (item.kind === "compare" || EXAM_COMPARE_RE.test(text)) {
    score += 4;
  }
  if (item.kind === "formula" || FORMULA_RE.test(text) || UNIT_RULE_RE.test(text) || EXAM_FORMULA_RE.test(text)) {
    score += 4;
  }
  return score;
}

function roundRobinTypes(nonDefItems) {
  const rankBucket = (list) =>
    list
      .map((item) => ({ item, score: examFocusScore(item) + Math.random() * 0.75 }))
      .sort((a, b) => a.score - b.score)
      .map((x) => x.item);

  const buckets = {
    compare: rankBucket(nonDefItems.filter((i) => i.kind === "compare")),
    classify: rankBucket(nonDefItems.filter((i) => i.kind === "classify")),
    function: rankBucket(nonDefItems.filter((i) => i.kind === "function")),
    formula: rankBucket(nonDefItems.filter((i) => i.kind === "formula"))
  };
  const keys = shuffle(["compare", "classify", "function", "formula"]);
  const out = [];
  let added = true;
  while (added) {
    added = false;
    for (const k of keys) {
      if (buckets[k].length) {
        out.push(buckets[k].pop());
        added = true;
      }
    }
  }
  return out;
}

function balanceQuizItems(items, limit = null) {
  const nonDef = roundRobinTypes(items.filter((i) => i.kind !== "definition" && i.kind !== "cloze"));
  const defs = items
    .filter((i) => i.kind === "definition" || i.kind === "cloze")
    .map((i) => ({ item: i, score: (i.kind === "definition" ? 10 : 0) + examFocusScore(i) + Math.random() * 0.5 }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.item);

  if (!nonDef.length) {
    const picked = typeof limit === "number" && limit > 0 ? defs.slice(0, limit) : defs;
    return shuffle(picked);
  }

  if (typeof limit === "number" && limit > 0) {
    const maxDefByLimit = Math.floor(limit * QUIZ_MAX_DEF_RATIO);
    const nonDefTake = Math.min(nonDef.length, limit - Math.min(defs.length, maxDefByLimit));
    const ratioCap = Math.floor((nonDefTake * QUIZ_MAX_DEF_RATIO) / (1 - QUIZ_MAX_DEF_RATIO));
    const defTake = Math.min(defs.length, maxDefByLimit, ratioCap, limit - nonDefTake);
    return shuffle([...nonDef.slice(0, nonDefTake), ...defs.slice(0, defTake)]);
  }

  const ratioCap = Math.floor((nonDef.length * QUIZ_MAX_DEF_RATIO) / (1 - QUIZ_MAX_DEF_RATIO));
  return shuffle([...nonDef, ...defs.slice(0, ratioCap)]);
}

function buildQuizData(k) {
  const seen = new Set();
  const rawItems = [];

  for (const c of k.quizCandidates) {
    let sig = "";
    if (c.kind === "cloze") {
      sig = `cloze|${normalizeAnswer(c.front)}|${normalizeAnswer(c.stem)}`;
    } else if (c.kind === "compare") {
      sig = `compare|${normalizeAnswer(c.subjectA)}|${normalizeAnswer(c.subjectB)}|${normalizeAnswer(c.traitA)}`;
    } else if (c.kind === "classify") {
      sig = `classify|${normalizeAnswer(c.group)}|${normalizeAnswer(c.front)}`;
    } else {
      sig = `${c.kind}|${normalizeAnswer(c.front)}|${normalizeAnswer(c.shortBack || c.back)}`;
    }
    if (seen.has(sig)) {
      continue;
    }
    seen.add(sig);
    rawItems.push({
      id: `qitem-${rawItems.length}`,
      chapterId: c.chapterId,
      front: c.front,
      back: c.back,
      shortBack: c.shortBack || "",
      stemBack: c.stemBack || c.back,
      stem: c.stem || "",
      kind: c.kind,
      rawKind: c.rawKind || c.kind,
      priority: c.priority || 0,
      subjectA: c.subjectA || "",
      subjectB: c.subjectB || "",
      criterion: c.criterion || "",
      traitA: c.traitA || "",
      traitB: c.traitB || "",
      tableTraits: c.tableTraits || [],
      group: c.group || "",
      groupMembers: c.groupMembers || []
    });
  }

  const makePool = () => {
    const list = [];
    const used = new Set();
    const add = (text, chapterId, kind, allowShort = false) => {
      const clean = cleanOptionText(text, QUIZ_OPTION_MAX);
      if (!clean || clean.length < (allowShort ? 1 : 2) || /\?\s*$/.test(clean) || (!allowShort && isFluffTerm(clean))) {
        return;
      }
      const norm = normalizeAnswer(clean);
      if (!norm || used.has(norm)) {
        return;
      }
      used.add(norm);
      list.push({ text: clean, norm, chapterId, kind });
    };
    return { list, add };
  };

  const terms = makePool();
  const backs = makePool();
  const classifies = makePool();
  const formulas = makePool();

  for (const it of rawItems) {
    if (it.kind === "classify") {
      for (const m of it.groupMembers) {
        classifies.add(m, it.chapterId, "classify");
        terms.add(m, it.chapterId, "classify");
      }
    } else if (it.kind === "compare") {
      terms.add(it.subjectA, it.chapterId, "compare");
      terms.add(it.subjectB, it.chapterId, "compare");
      backs.add(it.traitA, it.chapterId, "compare", true);
      if (it.traitB) {
        backs.add(it.traitB, it.chapterId, "compare", true);
      }
    } else if (it.kind === "formula") {
      terms.add(it.front, it.chapterId, "formula");
      formulas.add(it.shortBack, it.chapterId, "formula", true);
      backs.add(it.shortBack, it.chapterId, "formula", true);
    } else {
      terms.add(it.front, it.chapterId, it.kind);
      if (it.kind !== "cloze" && it.shortBack) {
        backs.add(it.shortBack, it.chapterId, it.kind, true);
      }
    }
  }
  for (const card of k.cards) {
    if (card.kind !== "heading") {
      terms.add(card.front, card.chapterId, card.kind);
    }
  }

  const draftQuiz = {
    lang: k.lang,
    items: rawItems,
    termPool: terms.list,
    shortBackPool: backs.list,
    classifyPool: classifies.list,
    formulaPool: formulas.list
  };
  const validAll = rawItems.filter((it) => Boolean(makeQuestion(it, draftQuiz)));

  const byChapter = new Map();
  for (const it of validAll) {
    if (!byChapter.has(it.chapterId)) {
      byChapter.set(it.chapterId, []);
    }
    byChapter.get(it.chapterId).push(it);
  }
  const balancedItems = [];
  for (const list of byChapter.values()) {
    balancedItems.push(...balanceQuizItems(list));
  }

  return {
    lang: k.lang,
    items: balancedItems,
    termPool: terms.list,
    shortBackPool: backs.list,
    classifyPool: classifies.list,
    formulaPool: formulas.list
  };
}

export function buildQuiz(quiz, { chapterId = null, limit = null } = {}) {
  const pool = quiz?.items || [];
  const scoped = chapterId && chapterId !== "all" ? pool.filter((i) => i.chapterId === chapterId) : pool;
  const picked = balanceQuizItems(scoped, limit);
  return picked.map((i) => makeQuestion(i, quiz)).filter(Boolean);
}

export function parseFlashcards(rawText) {
  return buildKnowledge(rawText).cards.map(({ id, front, back, chapterId }) => ({ id, front, back, chapterId }));
}

export function parseCloze(rawText) {
  const items = [];
  let { html } = renderBlocks(rawText, createClozeInline(items), false);
  if (!items.length) {
    html = renderBlocks(rawText, createAutoClozeInline(items), false).html;
  }
  return { items, html };
}

export function parseDocument(rawText) {
  const normalized = normalizeDocumentText(rawText);
  const k = buildKnowledge(normalized);
  const quiz = buildQuizData(k);
  const chapters = k.chapters.map((ch) => ({
    id: ch.id,
    title: ch.title,
    cardCount: ch.cards.length,
    quizCount: quiz.items.filter((i) => i.chapterId === ch.id).length
  }));
  return {
    outline: parseOutline(normalized),
    flashcards: k.cards.map(({ id, front, back, chapterId }) => ({ id, front, back, chapterId })),
    cloze: parseCloze(normalized),
    chapters,
    isSubTopics: k.isSubTopics,
    lang: k.lang,
    quiz
  };
}

export function filterOutlineHtml(outlineHtml, keyword) {
  const source = String(outlineHtml ?? "");
  const kw = String(keyword ?? "").trim();
  if (!kw) {
    return { html: source, matchCount: 0 };
  }
  const pattern = new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu");
  let matchCount = 0;
  const html = source
    .split(/(<[^>]*>)/)
    .map((part) => {
      if (!part || part.startsWith("<")) {
        return part;
      }
      const raw = unescapeHtml(part);
      let out = "";
      let last = 0;
      for (const m of raw.matchAll(pattern)) {
        if (!m[0]) {
          continue;
        }
        out += escapeHtml(raw.slice(last, m.index));
        out += `<mark class="search-highlight">${escapeHtml(m[0])}</mark>`;
        last = m.index + m[0].length;
        matchCount++;
      }
      return last ? out + escapeHtml(raw.slice(last)) : part;
    })
    .join("");
  return { html, matchCount };
}
