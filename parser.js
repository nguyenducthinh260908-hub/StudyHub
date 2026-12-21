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

const SHORT_OPTION_MAX = 75;
const QUIZ_OPTION_MAX = 59;
const QUIZ_QUESTION_MAX = 140;
const QUIZ_CLOZE_SOURCE_MAX = 100;
const QUIZ_MAX_CLOZE_RATIO = 0.18;
const QUIZ_MOCK_SIZE = 40;
const AUTO_CHUNK_SIZE = 14;
const BLANK_TOKEN = "_______";

const QUIZ_FLUFF_LABEL_RE = /^(?:ví\s*dụ|vd|minh\s*họa|lưu\s*ý|chú\s*ý|ghi\s*chú|nhận\s*xét|cảnh\s*báo|mẹo|gợi\s*ý|tham\s*khảo|tóm\s*lại|kết\s*luận|tổng\s*kết|mở\s*đầu|giới\s*thiệu|đặt\s*vấn\s*đề|mục\s*tiêu|bài\s*tập|câu\s*hỏi\s*ôn\s*tập)(?:\s*\d+)?$/iu;
const QUIZ_FLUFF_LINE_RE = /^(?:ví\s*dụ|vd|minh\s*họa|lưu\s*ý|chú\s*ý|ghi\s*chú|nhận\s*xét|cảnh\s*báo|mẹo|gợi\s*ý|tham\s*khảo)\b(?:\s*\d+)?\s*[:：.-]/iu;
const QUIZ_INTRO_RE = /^(?:trong\s+(?:chương|phần|bài|mục)\s+này|chương\s+này|phần\s+này|bài\s+này|dưới\s+đây\s+là|sau\s+đây\s+là|như\s+(?:đã|ta\s+đã)\s+biết|chúng\s+ta\s+(?:sẽ|cùng)|ta\s+(?:xét|có\s+thể\s+thấy)|xét\s+(?:bài\s+toán|ví\s+dụ|trường\s+hợp)|để\s+hiểu\s+rõ\s+hơn|có\s+thể\s+thấy\s+rằng|cụ\s+thể\s+như\s+sau|bao\s+gồm\s+các\s+(?:ý|mục|phần|bước)\s+sau|các\s+nội\s+dung\s+chính\s+gồm)\b/iu;
const QUIZ_WEAK_KEYWORD_RE = /^(?:ví\s*dụ|vd|minh\s*họa|lưu\s*ý|chú\s*ý|ghi\s*chú|như\s+sau|sau\s+đây|dưới\s+đây|trên\s+đây|hình|bảng|mục|phần|chương|bài|câu|bước|loại|dạng|nhóm|đặc\s+điểm|ưu\s+điểm|nhược\s+điểm|khái\s+niệm|định\s+nghĩa|công\s+thức|ứng\s+dụng|vai\s+trò|ý\s+nghĩa|kết\s+luận|tóm\s*lại)(?:\s*\d+)?$/iu;
const TRAILING_EXAMPLE_RE = /(?:\s*\((?:ví\s*dụ|vd|chẳng\s*hạn|minh\s*họa)[^)]*\)|\s*[,;–—-]\s*(?:ví\s*dụ|vd|chẳng\s*hạn|minh\s*họa)\b.*)$/iu;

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
      last = { front: term, back: bt[2], ownBack: bt[2], kind: "term" };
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
      cards.push({ front: term, back: tm[2], ownBack: tm[2], kind: "term" });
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
        last = { front: term, back: rawRhs, ownBack: rawRhs, kind: "term" };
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

function extractQuizItemsFromLines(lines, baseCards) {
  const items = [];

  for (const c of baseCards) {
    if (c.kind === "heading") {
      continue;
    }
    const front = plain(c.front);
    const rawBack = c.kind === "term" ? c.ownBack : c.back;
    const back = c.kind === "table" ? plain(String(rawBack ?? "").replace(/\s*\n+\s*/g, "; ")) : plain(rawBack);
    if (!front || !back || back.includes("\n") || back.includes("•")) {
      continue;
    }
    if (c.kind !== "formula" && (isFluffTerm(front) || isFluffSentence(back))) {
      continue;
    }
    const shortBack = c.kind === "formula" ? back : extractFirstDefinition(back, 96);
    if (!shortBack || (c.kind === "term" && shortBack.length < 6 && !FORMULA_RE.test(shortBack))) {
      continue;
    }
    if (front.length > QUIZ_OPTION_MAX && shortBack.length > QUIZ_OPTION_MAX) {
      continue;
    }
    items.push({ front, back, shortBack, kind: c.kind });
  }

  let inCode = false;
  for (const line of mergeDisplayMathLines(lines)) {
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
  return { cards, chapters, quizCandidates, isSubTopics };
}

const isFormula = (c) => c.kind === "formula" || FORMULA_RE.test(c.back) || FORMULA_RE.test(c.front);

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function maskTermLeak(text, term) {
  const cleanTerm = String(term ?? "").trim();
  if (cleanTerm.length < 4 || cleanTerm.includes("$")) {
    return text;
  }
  const escaped = cleanTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const leadingRe = new RegExp(`^${escaped}\\s+(?:là|được|giúp|có|chính\\s+là)\\s+`, "iu");
  if (leadingRe.test(text)) {
    const rest = text.replace(leadingRe, "").trim();
    return rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : text;
  }
  return String(text ?? "").replace(new RegExp(escaped, "giu"), "khái niệm này");
}

function chooseDirection(item, termPool, shortBackPool) {
  if (item.kind === "cloze") {
    return "cloze";
  }
  const shortBack = item.shortBack || item.back;
  const canReverse = item.front.length <= QUIZ_OPTION_MAX && !/\?\s*$/.test(item.front) && termPool.length >= 4;
  const canForward = shortBack.length <= QUIZ_OPTION_MAX && shortBackPool.length >= 4;

  if (shortBack.length > QUIZ_OPTION_MAX) {
    return canReverse ? "reverse" : null;
  }
  if (canForward) {
    return "forward";
  }
  if (canReverse) {
    return "reverse";
  }
  return null;
}

function pickDistractors(correctText, candidates, { chapterId, kind, stemNorm = "", forbiddenNorms = null }) {
  const targetNorm = normalizeAnswer(correctText);
  const targetLen = correctText.length;
  const blocked = forbiddenNorms || new Set();

  const valid = [];
  const seen = new Set([targetNorm, ...blocked]);

  for (const c of shuffle(candidates)) {
    if (seen.has(c.norm)) {
      continue;
    }
    if (stemNorm && c.norm.length >= 3 && stemNorm.includes(c.norm)) {
      continue;
    }
    seen.add(c.norm);
    valid.push(c);
  }

  if (valid.length < 3) {
    return null;
  }

  const sameKind = valid.filter((c) => c.kind === kind);
  const working = sameKind.length >= 4 ? sameKind : valid;

  const sameChapter = working.filter((c) => c.chapterId === chapterId);
  const otherChapter = working.filter((c) => c.chapterId !== chapterId);

  const rankGroup = (group) =>
    shuffle(group).sort((a, b) => {
      const kindDiffA = a.kind === kind ? 0 : 1;
      const kindDiffB = b.kind === kind ? 0 : 1;
      if (kindDiffA !== kindDiffB) {
        return kindDiffA - kindDiffB;
      }
      return Math.abs(a.text.length - targetLen) - Math.abs(b.text.length - targetLen);
    });

  const poolSize = Math.max(8, Math.min(working.length, 16));
  const candidateSlice = [...rankGroup(sameChapter), ...rankGroup(otherChapter)].slice(0, poolSize);
  return shuffle(candidateSlice).slice(0, 3).map((c) => c.text);
}

function forwardQuestionText(item) {
  if (item.kind === "qa") {
    return truncateClean(item.front, QUIZ_QUESTION_MAX);
  }
  if (item.kind === "table") {
    const t = truncateClean(item.front, QUIZ_QUESTION_MAX - 32);
    return `Thông tin nào đúng về "${t}"?`;
  }
  if (isFormula(item)) {
    const t = truncateClean(item.front, QUIZ_QUESTION_MAX - 40);
    return `Công thức / giá trị của "${t}" là gì?`;
  }
  const t = truncateClean(item.front, QUIZ_QUESTION_MAX - 24);
  return `"${t}" là gì?`;
}

function reverseQuestionText(item) {
  const base = item.shortBack || extractFirstDefinition(item.back, 96);
  const masked = maskTermLeak(base, item.front);
  if (item.kind === "table") {
    const desc = truncateClean(masked, QUIZ_QUESTION_MAX - 34);
    return `"${desc}" là đặc điểm của mục nào?`;
  }
  if (isFormula(item)) {
    const desc = truncateClean(masked, QUIZ_QUESTION_MAX - 40);
    return `"${desc}" là công thức của khái niệm nào?`;
  }
  const desc = truncateClean(masked, QUIZ_QUESTION_MAX - 40);
  return `"${desc}" là định nghĩa của khái niệm nào?`;
}

function makeQuestion(item, quiz) {
  const { termPool, shortBackPool } = quiz;
  const dir = chooseDirection(item, termPool, shortBackPool);
  if (!dir) {
    return null;
  }

  let question = "";
  let correct = "";
  let distractors = null;
  let explanation = "";
  const shortBack = item.shortBack || item.back;

  if (dir === "cloze") {
    const stem = truncateClean(item.stem, QUIZ_QUESTION_MAX - 24);
    if (stem.split(BLANK_TOKEN).length !== 2) {
      return null;
    }
    question = `Điền từ thích hợp: "${stem}"`;
    correct = item.front;
    distractors = pickDistractors(correct, termPool, {
      chapterId: item.chapterId,
      kind: "cloze",
      stemNorm: normalizeAnswer(stem)
    });
    explanation = `Từ khóa đúng: ${item.front} — ${item.back}`;
  } else if (dir === "reverse") {
    question = reverseQuestionText(item);
    correct = item.front;
    const sameBackTerms = new Set(
      quiz.items
        .filter((o) => normalizeAnswer(o.shortBack || o.back) === normalizeAnswer(shortBack))
        .map((o) => normalizeAnswer(o.front))
    );
    sameBackTerms.delete(normalizeAnswer(correct));
    distractors = pickDistractors(correct, termPool, {
      chapterId: item.chapterId,
      kind: item.kind,
      stemNorm: normalizeAnswer(question),
      forbiddenNorms: sameBackTerms
    });
    explanation = `${item.front}: ${item.back}`;
  } else {
    question = forwardQuestionText(item);
    correct = shortBack;
    const sameFrontBacks = new Set(
      quiz.items
        .filter((o) => normalizeAnswer(o.front) === normalizeAnswer(item.front))
        .map((o) => normalizeAnswer(o.shortBack || o.back))
    );
    sameFrontBacks.delete(normalizeAnswer(correct));
    const formulaTag = isFormula(item) ? "formula" : item.kind;
    distractors = pickDistractors(correct, shortBackPool, {
      chapterId: item.chapterId,
      kind: formulaTag,
      forbiddenNorms: sameFrontBacks
    });
    if (!distractors && item.front.length <= QUIZ_OPTION_MAX && !/\?\s*$/.test(item.front)) {
      question = reverseQuestionText(item);
      correct = item.front;
      distractors = pickDistractors(correct, termPool, {
        chapterId: item.chapterId,
        kind: item.kind,
        stemNorm: normalizeAnswer(question)
      });
    }
    explanation = `${item.front}: ${item.back}`;
  }

  if (!distractors || distractors.length < 3 || correct.length > QUIZ_OPTION_MAX || question.length > QUIZ_QUESTION_MAX) {
    return null;
  }

  const options = shuffle([correct, ...distractors]);
  return {
    id: `quiz-${item.id}`,
    itemId: item.id,
    chapterId: item.chapterId,
    kind: item.kind,
    question,
    options,
    answerIndex: options.indexOf(correct),
    explanation
  };
}

function limitClozeItems(items, limit = null) {
  const core = shuffle(items.filter((i) => i.kind !== "cloze"));
  const cloze = shuffle(items.filter((i) => i.kind === "cloze"));
  if (!core.length) {
    return typeof limit === "number" && limit > 0 ? cloze.slice(0, limit) : cloze;
  }
  if (typeof limit === "number" && limit > 0) {
    const maxCloze = Math.min(cloze.length, Math.floor(limit * QUIZ_MAX_CLOZE_RATIO));
    const coreTake = Math.min(core.length, limit - maxCloze);
    const ratioCap = Math.floor((coreTake * QUIZ_MAX_CLOZE_RATIO) / (1 - QUIZ_MAX_CLOZE_RATIO));
    const finalCloze = Math.min(maxCloze, ratioCap, limit - coreTake);
    return shuffle([...core.slice(0, coreTake), ...cloze.slice(0, finalCloze)]);
  }
  const ratioCap = Math.floor((core.length * QUIZ_MAX_CLOZE_RATIO) / (1 - QUIZ_MAX_CLOZE_RATIO));
  return shuffle([...core, ...cloze.slice(0, ratioCap)]);
}

function buildQuizData(k) {
  const seen = new Set();
  const rawItems = [];

  for (const c of k.quizCandidates) {
    const sig =
      c.kind === "cloze"
        ? `cloze|${normalizeAnswer(c.front)}|${normalizeAnswer(c.stem)}`
        : `${normalizeAnswer(c.front)}|${normalizeAnswer(c.shortBack || c.back)}`;
    if (seen.has(sig)) {
      continue;
    }
    seen.add(sig);
    rawItems.push({
      id: `qitem-${rawItems.length}`,
      chapterId: c.chapterId,
      front: c.front,
      back: c.back,
      shortBack: c.shortBack || c.back,
      stem: c.stem || "",
      kind: c.kind
    });
  }

  const termPool = [];
  const seenTerms = new Set();
  const addTerm = (text, chapterId, kind) => {
    const clean = String(text ?? "").trim();
    if (clean.length < 2 || clean.length > QUIZ_OPTION_MAX || /\?\s*$/.test(clean) || isFluffTerm(clean)) {
      return;
    }
    const norm = normalizeAnswer(clean);
    if (!norm || seenTerms.has(norm)) {
      return;
    }
    seenTerms.add(norm);
    termPool.push({ text: clean, norm, chapterId, kind });
  };

  const shortBackPool = [];
  const seenBacks = new Set();
  const addBack = (text, chapterId, kind) => {
    const clean = String(text ?? "").trim();
    if (clean.length < 1 || clean.length > QUIZ_OPTION_MAX) {
      return;
    }
    const norm = normalizeAnswer(clean);
    if (!norm || seenBacks.has(norm)) {
      return;
    }
    seenBacks.add(norm);
    shortBackPool.push({ text: clean, norm, chapterId, kind });
  };

  for (const it of rawItems) {
    addTerm(it.front, it.chapterId, it.kind);
    if (it.kind !== "cloze") {
      const formulaTag = isFormula(it) ? "formula" : it.kind;
      addBack(it.shortBack || it.back, it.chapterId, formulaTag);
    }
  }
  for (const card of k.cards) {
    if (card.kind !== "heading") {
      addTerm(card.front, card.chapterId, card.kind);
    }
  }

  const draftQuiz = { items: rawItems, termPool, shortBackPool };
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
    balancedItems.push(...limitClozeItems(list));
  }

  return {
    items: balancedItems,
    termPool,
    shortBackPool
  };
}

export function buildQuiz(quiz, { chapterId = null, limit = null } = {}) {
  const pool = quiz?.items || [];
  const scoped = chapterId && chapterId !== "all" ? pool.filter((i) => i.chapterId === chapterId) : pool;
  const picked = limitClozeItems(scoped, limit);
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
