# CONTEXT.md — Quy ước kỹ thuật dự án StudyHub

> Tài liệu nguồn sự thật duy nhất (Single Source of Truth) cho Web App ôn thi đa môn **StudyHub**. Mọi file code phải tuân thủ tuyệt đối tên file, ID, Class, cấu trúc Firestore và API công khai được định nghĩa dưới đây.

---

## 1. Tổng quan & Công nghệ

- **Kiến trúc**: Static Web App (HTML5, CSS3, ES6+ Modules thuần, không dùng framework/bundler).
- **Firebase CDN v10+** (cố định cùng một phiên bản `10.14.1`):
  - `https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js`
  - `https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js`
  - `https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js`
- **Lưu phiên đăng nhập**: Dùng `browserLocalPersistence` của Firebase Auth kết hợp `onAuthStateChanged`.
- **Quy chuẩn code**:
  - Code tối giản, mạch lạc, không chèn comment thừa.
  - Luôn dùng `{}` cho câu lệnh `if / else` và vòng lặp.
  - Chống XSS: luôn thoát ký tự HTML qua `escapeHtml()` trong `parser.js` khi sinh HTML động và ưu tiên `textContent` trong `app.js`.

---

## 2. Cấu trúc 5 file code & Luồng phụ thuộc

```text
StudyHubProject/
├── CONTEXT.md
├── index.html
├── style.css
├── firebase-config.js
├── parser.js
└── app.js
```

| File | Trách nhiệm chính | Giới hạn phạm vi |
| --- | --- | --- |
| `index.html` | Khung DOM đầy đủ: Auth view, App shell, Sidebar bộ đề, 3 tab học tập, Leaderboard Top 20, Modal tạo/sửa bộ đề, Loading/Toast. Nhúng `style.css` và `<script type="module" src="./app.js"></script>`. | Không chứa logic JS nội tuyến (`onclick=...`). |
| `style.css` | CSS variables, layout responsive, hiệu ứng lật thẻ 3D Flashcard, style ô che từ khóa, highlight tìm kiếm và state classes (`.is-*`). | Chỉ dùng ID/Class thống nhất ở Mục 3. |
| `firebase-config.js` | Khởi tạo Firebase App, Auth, Firestore; cung cấp toàn bộ hàm tương tác Auth, `users`, `subjects`, cộng XP và lắng nghe realtime (`onSnapshot`). | Không thao tác DOM, không import `parser.js`. |
| `parser.js` | Tập hợp pure functions bóc tách nội dung `.md`/`.txt` thành Đề cương (TOC + HTML), Flashcard, Che từ khóa, lọc tìm kiếm và chuẩn hóa đáp án. | Không thao tác DOM, không import Firebase. |
| `app.js` | Điều phối duy nhất giữa DOM, `firebase-config.js` và `parser.js`. Quản lý state phiên học (`currentUser`, `currentSubject`, `activeTab`, `activeScope`, `flashcardIndex`, `masteredCardIds`, `solvedClozeIds`). | Kiểm soát chống cộng lặp XP trong phiên. |

Luồng phụ thuộc: `index.html` → `style.css` + `app.js` → (`firebase-config.js`, `parser.js`).

---

## 3. Quy ước tuyệt đối ID, Class & `data-*` attributes

### 3.1. Global (Thông báo & Loading)

| ID / Class | Loại | Mô tả |
| --- | --- | --- |
| `#loading-overlay` | ID | Lớp phủ chờ xử lý bất đồng bộ (mặc định `.is-hidden`). |
| `#toast-container` | ID | Vùng chứa các thông báo nhanh (toast). |
| `.toast` | Class | Một thẻ thông báo nhanh. |
| `.toast--success` | Class | Biến thể toast thành công. |
| `.toast--error` | Class | Biến thể toast lỗi. |
| `.toast--info` | Class | Biến thể toast thông tin. |

### 3.2. Auth View (Đăng nhập / Đăng ký)

| ID | Mô tả |
| --- | --- |
| `#auth-view` | Khung xác thực (ẩn khi đã đăng nhập). |
| `#auth-tab-login` | Nút chuyển sang chế độ Đăng nhập. |
| `#auth-tab-register` | Nút chuyển sang chế độ Đăng ký. |
| `#auth-form` | Form gửi thông tin đăng nhập/đăng ký. |
| `#auth-name-group` | Nhóm input Tên hiển thị (chỉ hiện ở chế độ Đăng ký). |
| `#auth-display-name` | Input nhập Tên hiển thị. |
| `#auth-email` | Input nhập Email. |
| `#auth-password` | Input nhập Mật khẩu. |
| `#auth-submit-btn` | Nút submit form Auth. |
| `#auth-error` | Vùng hiển thị thông báo lỗi Auth. |

### 3.3. App Shell & Header

| ID | Mô tả |
| --- | --- |
| `#app-view` | Khung ứng dụng chính (ẩn khi chưa đăng nhập). |
| `#app-header` | Thanh tiêu đề cố định phía trên. |
| `#header-user-name` | Hiển thị Tên người dùng hiện tại. |
| `#header-user-xp` | Hiển thị tổng XP realtime của người dùng hiện tại. |
| `#btn-toggle-leaderboard` | Nút bật/tắt Leaderboard (hữu ích trên màn hình nhỏ). |
| `#btn-logout` | Nút đăng xuất. |

### 3.4. Sidebar Bộ đề (Cột trái)

| ID / Class | Loại | Mô tả |
| --- | --- | --- |
| `#subject-sidebar` | ID | Cột danh sách bộ đề bên trái. |
| `#btn-new-subject` | ID | Nút mở modal tạo bộ đề mới. |
| `#scope-tab-mine` | ID | Tab lọc "Bộ đề của tôi" (`data-scope="mine"`). |
| `#scope-tab-public` | ID | Tab lọc "Cộng đồng công khai" (`data-scope="public"`). |
| `#subject-search-input` | ID | Ô lọc nhanh tên bộ đề trong sidebar. |
| `#subject-list` | ID | Danh sách thẻ bộ đề. |
| `#subject-empty-hint` | ID | Thông báo khi danh sách bộ đề trống. |
| `.subject-item` | Class | Một mục bộ đề trong `#subject-list` (kèm `data-subject-id`). |
| `.subject-item-title` | Class | Tên bộ đề trong mục danh sách. |
| `.subject-item-meta` | Class | Dòng thông tin phụ (tác giả / ngày cập nhật / badge). |
| `.badge-public` | Class | Nhãn trạng thái công khai. |
| `.badge-private` | Class | Nhãn trạng thái riêng tư. |

### 3.5. Main Workspace (Khu vực học tập chính)

#### Khung chung & Header bộ đề

| ID | Mô tả |
| --- | --- |
| `#workspace-empty` | Trạng thái trống khi chưa chọn bộ đề nào. |
| `#workspace-content` | Khung nội dung khi đang mở một bộ đề. |
| `#subject-title` | Tiêu đề bộ đề đang mở. |
| `#subject-author` | Tên tác giả bộ đề. |
| `#subject-visibility-badge` | Nhãn công khai / riêng tư của bộ đề đang mở. |
| `#subject-owner-actions` | Khối nút thao tác (chỉ hiện nếu user là chủ sở hữu). |
| `#toggle-public-checkbox` | Checkbox bật/tắt "Công khai bộ đề" ngay tại workspace. |
| `#btn-edit-subject` | Nút mở modal sửa bộ đề. |
| `#btn-delete-subject` | Nút xóa bộ đề. |

#### Thanh 3 Tab học tập

| ID / Class | Loại | Mô tả |
| --- | --- | --- |
| `#study-tabs` | ID | Vùng chứa 3 nút tab học tập. |
| `#tab-btn-outline` | ID | Nút tab Đề cương (`data-tab="outline"`). |
| `#tab-btn-flashcard` | ID | Nút tab Flashcard (`data-tab="flashcard"`). |
| `#tab-btn-cloze` | ID | Nút tab Che từ khóa (`data-tab="cloze"`). |
| `.study-tab-btn` | Class | Class chung cho 3 nút tab. |
| `.study-tab-panel` | Class | Class chung cho 3 panel nội dung. |

#### Panel 1 — Đề cương (`#panel-outline`)

| ID / Class | Loại | Mô tả |
| --- | --- | --- |
| `#panel-outline` | ID | Panel hiển thị Đề cương. |
| `#outline-search-input` | ID | Ô tìm kiếm nhanh trong nội dung đề cương. |
| `#outline-search-count` | ID | Hiển thị số kết quả khớp tìm kiếm. |
| `#outline-toc` | ID | Vùng mục lục tự động sinh từ `#`, `##`, `###`. |
| `#outline-content` | ID | Vùng nội dung đề cương đã render HTML. |
| `.toc-item` | Class | Một liên kết mục lục (kèm `data-heading-id`). |
| `.toc-level-1` | Class | Mục lục cấp `#`. |
| `.toc-level-2` | Class | Mục lục cấp `##`. |
| `.toc-level-3` | Class | Mục lục cấp `###`. |
| `.outline-heading` | Class | Thẻ tiêu đề trong nội dung đề cương. |
| `.search-highlight` | Class | Thẻ `<mark>` tô sáng từ khóa tìm kiếm. |

#### Panel 2 — Flashcard (`#panel-flashcard`)

| ID / Class | Loại | Mô tả |
| --- | --- | --- |
| `#panel-flashcard` | ID | Panel học Flashcard. |
| `#flashcard-progress` | ID | Hiển thị tiến độ (VD: `1 / 12 · Đã thuộc: 3`). |
| `#flashcard-empty` | ID | Thông báo khi tài liệu không tách được flashcard nào. |
| `#flashcard-stage` | ID | Khu vực chứa thẻ lật và thanh nút điều khiển. |
| `#flashcard-card` | ID | Phần tử thẻ lật chính (mang class `.flashcard`, thêm `.is-flipped` khi lật). |
| `#flashcard-front` | ID | Nội dung mặt trước (Câu hỏi / Thuật ngữ). |
| `#flashcard-back` | ID | Nội dung mặt sau (Đáp án / Giải thích). |
| `#btn-card-prev` | ID | Nút quay về thẻ trước. |
| `#btn-card-flip` | ID | Nút lật thẻ. |
| `#btn-card-next` | ID | Nút sang thẻ tiếp theo. |
| `#btn-card-shuffle` | ID | Nút xáo trộn thứ tự thẻ. |
| `#btn-card-mastered` | ID | Nút "Đã thuộc" (+10 XP, tối đa 1 lần/thẻ/phiên). |
| `.flashcard` | Class | Khung ngoài tạo perspective 3D. |
| `.flashcard-inner` | Class | Khối xoay 3D (`transform-style: preserve-3d`). |
| `.flashcard-face` | Class | Class chung cho hai mặt thẻ. |
| `.flashcard-front` | Class | Mặt trước thẻ. |
| `.flashcard-back` | Class | Mặt sau thẻ. |

#### Panel 3 — Che từ khóa (`#panel-cloze`)

| ID / Class | Loại | Mô tả |
| --- | --- | --- |
| `#panel-cloze` | ID | Panel tự kiểm tra Che từ khóa. |
| `#cloze-stats` | ID | Hiển thị thống kê (VD: `Đúng: 4 / 10`). |
| `#btn-cloze-reveal-all` | ID | Nút mở toàn bộ từ khóa (không cộng XP). |
| `#btn-cloze-reset` | ID | Nút che lại toàn bộ từ khóa để làm lại. |
| `#cloze-empty` | ID | Thông báo khi tài liệu không có từ khóa `**...**`. |
| `#cloze-content` | ID | Vùng văn bản chứa các ô từ khóa bị che. |
| `.cloze-item` | Class | Vỏ bọc một ô che từ khóa (`data-cloze-id`, `data-answer`). |
| `.cloze-blank` | Class | Nút ô trống che từ khóa (bấm để mở input kiểm tra). |
| `.cloze-input-wrap` | Class | Khối input inline khi `.cloze-item` ở trạng thái `.is-editing`. |
| `.cloze-input` | Class | Ô nhập câu trả lời của người học. |
| `.cloze-check-btn` | Class | Nút kiểm tra đáp án (hoặc nhấn `Enter`). |
| `.cloze-reveal-btn` | Class | Nút xem đáp án trực tiếp (không cộng XP). |

### 3.6. Leaderboard Panel (Cột phải)

| ID / Class | Loại | Mô tả |
| --- | --- | --- |
| `#leaderboard-panel` | ID | Bảng xếp hạng Top 20 điểm XP cao nhất. |
| `#leaderboard-list` | ID | Danh sách `<ol>` hoặc `<ul>` các hạng 1–20. |
| `#leaderboard-empty` | ID | Thông báo khi chưa có dữ liệu xếp hạng. |
| `.leaderboard-item` | Class | Một dòng người dùng trên bảng xếp hạng. |
| `.leaderboard-rank` | Class | Số thứ tự hạng. |
| `.leaderboard-name` | Class | Tên hiển thị người dùng. |
| `.leaderboard-xp` | Class | Điểm XP hiển thị. |

### 3.7. Modal Tạo / Sửa Bộ đề

| ID | Mô tả |
| --- | --- |
| `#subject-modal` | Overlay hộp thoại tạo/sửa bộ đề. |
| `#modal-title` | Tiêu đề modal ("Tạo bộ đề mới" / "Chỉnh sửa bộ đề"). |
| `#btn-close-modal` | Nút đóng (`×`). |
| `#subject-form` | Form tạo/sửa bộ đề. |
| `#input-subject-title` | Input tên bộ đề. |
| `#input-subject-file` | Input chọn file `.md` hoặc `.txt` (`accept=".md,.txt"`). |
| `#input-subject-content` | Textarea dán hoặc chỉnh sửa trực tiếp nội dung tài liệu. |
| `#input-subject-public` | Checkbox "Công khai bộ đề để bạn bè cùng học". |
| `#btn-cancel-modal` | Nút hủy đóng modal. |
| `#btn-save-subject` | Nút lưu bộ đề lên Firestore. |
| `#modal-error` | Vùng hiển thị lỗi kiểm tra dữ liệu trong modal. |

### 3.8. State Classes & `data-*` Attributes

**State Classes thống nhất:**

- `.is-hidden`: Ẩn phần tử (`display: none`).
- `.is-active`: Đánh dấu tab, bộ đề hoặc mục TOC đang được chọn.
- `.is-flipped`: Lật thẻ Flashcard sang mặt sau.
- `.is-mastered`: Đánh dấu thẻ Flashcard đã thuộc.
- `.is-editing`: Ô `.cloze-item` đang mở input nhập từ khóa.
- `.is-revealed`: Ô `.cloze-item` đã hiển thị đáp án (kể cả bấm xem).
- `.is-correct`: Ô `.cloze-item` trả lời đúng (+10 XP).
- `.is-wrong`: Ô `.cloze-item` trả lời sai.
- `.is-current-user`: Đánh dấu dòng của chính người dùng trong Leaderboard.
- `.is-open`: Mở drawer/panel (dùng cho `#leaderboard-panel` trên mobile và `#subject-modal`).

**`data-*` Attributes chuẩn:**

- `data-tab`: `"outline"` | `"flashcard"` | `"cloze"`
- `data-scope`: `"mine"` | `"public"`
- `data-subject-id`: ID document `subjects`
- `data-heading-id`: ID tiêu đề mục lục (VD: `"heading-0"`)
- `data-card-id`: ID thẻ flashcard (VD: `"card-0"`)
- `data-cloze-id`: ID ô từ khóa (VD: `"cloze-0"`)
- `data-answer`: Từ khóa gốc đã escape attribute của `.cloze-item`

---

## 4. Cấu trúc Firestore Collections & Security Rules

### 4.1. Collection `users` (Document ID = `uid`)

| Field | Kiểu | Mô tả |
| --- | --- | --- |
| `uid` | `string` | Firebase Auth UID, trùng với Document ID. |
| `displayName` | `string` | Tên hiển thị người dùng. |
| `email` | `string` | Email đăng ký. |
| `xp` | `number` | Tổng điểm kinh nghiệm, khởi tạo `0`. |
| `createdAt` | `Timestamp` | Thời điểm tạo tài khoản (`serverTimestamp()`). |
| `updatedAt` | `Timestamp` | Thời điểm cập nhật gần nhất (`serverTimestamp()`). |

### 4.2. Collection `subjects` (Document ID = auto ID)

| Field | Kiểu | Mô tả |
| --- | --- | --- |
| `title` | `string` | Tên bộ đề / môn học. |
| `content` | `string` | Nội dung gốc `.md`/`.txt`. |
| `ownerId` | `string` | UID của người tạo bộ đề. |
| `ownerName` | `string` | Tên hiển thị của người tạo (hiển thị nhanh ở mục công khai). |
| `isPublic` | `boolean` | `false` = riêng tư, `true` = công khai cho mọi người học. |
| `createdAt` | `Timestamp` | Thời điểm tạo (`serverTimestamp()`). |
| `updatedAt` | `Timestamp` | Thời điểm sửa gần nhất (`serverTimestamp()`). |

### 4.3. Quy ước truy vấn (tránh lỗi Composite Index)

- `subscribeUserSubjects`: chỉ lọc `where('ownerId', '==', uid)`, sắp xếp `updatedAt` giảm dần ở phía client.
- `subscribePublicSubjects`: chỉ lọc `where('isPublic', '==', true)`, sắp xếp `updatedAt` giảm dần ở phía client.
- `subscribeLeaderboard`: dùng `orderBy('xp', 'desc'), limit(20)` (chỉ 1 field, không cần composite index).

### 4.4. Mẫu Firestore Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read: if true;
      allow create: if request.auth != null && request.auth.uid == userId
        && request.resource.data.uid == userId
        && request.resource.data.xp == 0;
      allow update: if request.auth != null && request.auth.uid == userId
        && request.resource.data.uid == userId;
      allow delete: if false;
    }

    match /subjects/{subjectId} {
      allow read: if resource.data.isPublic == true
        || (request.auth != null && resource.data.ownerId == request.auth.uid);
      allow create: if request.auth != null
        && request.resource.data.ownerId == request.auth.uid;
      allow update, delete: if request.auth != null
        && resource.data.ownerId == request.auth.uid;
    }
  }
}
```

---

## 5. API công khai (`export`) của `firebase-config.js`

### Constants & Instances

- `export const XP_PER_ACTION = 10;`
- `export const auth;` — instance từ `getAuth(app)` (đã cấu hình `browserLocalPersistence`).
- `export const db;` — instance từ `getFirestore(app)`.

### Danh sách hàm `export`

| Chữ ký hàm | Kiểu trả về | Hành vi |
| --- | --- | --- |
| `registerUser(email, password, displayName)` | `Promise<UserProfile>` | Tạo tài khoản Auth, gọi `updateProfile`, tạo doc `users/{uid}` với `xp: 0`. |
| `loginUser(email, password)` | `Promise<UserProfile>` | Đăng nhập Email/Mật khẩu, trả về hồ sơ từ `users/{uid}`. |
| `logoutUser()` | `Promise<void>` | Gọi `signOut(auth)`. |
| `subscribeAuthState(callback)` | `Unsubscribe` | Lắng nghe `onAuthStateChanged`, gọi `callback(userProfile \| null)`. |
| `getUserProfile(uid)` | `Promise<UserProfile \| null>` | Đọc một lần document `users/{uid}`. |
| `subscribeUserProfile(uid, callback)` | `Unsubscribe` | Lắng nghe realtime `users/{uid}` để cập nhật XP trên header. |
| `addUserXP(uid, amount = XP_PER_ACTION)` | `Promise<void>` | Cộng điểm nguyên tử bằng `increment(amount)` và cập nhật `updatedAt`. |
| `subscribeLeaderboard(callback, topLimit = 20)` | `Unsubscribe` | Lắng nghe realtime Top `topLimit` user theo `xp` giảm dần (`callback(UserProfile[])`). |
| `createSubject(ownerId, ownerName, { title, content, isPublic })` | `Promise<string>` | Tạo document mới trong `subjects`, trả về `subjectId`. |
| `updateSubject(subjectId, { title, content, isPublic })` | `Promise<void>` | Cập nhật nội dung/trạng thái bộ đề và `updatedAt`. |
| `toggleSubjectPublic(subjectId, isPublic)` | `Promise<void>` | Chỉ bật/tắt `isPublic` và cập nhật `updatedAt`. |
| `deleteSubject(subjectId)` | `Promise<void>` | Xóa document `subjects/{subjectId}`. |
| `subscribeUserSubjects(uid, callback)` | `Unsubscribe` | Lắng nghe realtime bộ đề của `uid`, sắp xếp mới nhất ở client. |
| `subscribePublicSubjects(callback)` | `Unsubscribe` | Lắng nghe realtime bộ đề có `isPublic === true`, sắp xếp mới nhất ở client. |

---

## 6. API công khai (`export`) của `parser.js` & Quy ước bóc tách

### Kiểu dữ liệu trả về

- `TocItem`: `{ id: string, level: 1 | 2 | 3, text: string }`
- `FlashcardItem`: `{ id: string, front: string, back: string }`
- `ClozeItem`: `{ id: string, answer: string }`

### Danh sách hàm `export`

| Chữ ký hàm | Kiểu trả về | Hành vi |
| --- | --- | --- |
| `escapeHtml(text)` | `string` | Thoát `&`, `<`, `>`, `"`, `'` để chống XSS. |
| `normalizeAnswer(text)` | `string` | `trim()`, gộp khoảng trắng thừa, `toLowerCase()` và chuẩn hóa Unicode NFC khi so sánh đáp án Cloze. |
| `parseOutline(rawText)` | `{ toc: TocItem[], html: string }` | Tách tiêu đề `#`, `##`, `###`, gắn `id="heading-<index>"` và class `.outline-heading`; render đoạn văn, danh sách (`- `, `* `) và chữ in đậm `**...**` đã escape HTML. |
| `parseFlashcards(rawText)` | `FlashcardItem[]` | Ưu tiên bóc tách cặp `Q:`/`A:`, `Hỏi:`/`Đáp:`, hoặc `Thuật ngữ :: Định nghĩa`. Nếu không tìm thấy cặp nào thì gom theo từng khối tiêu đề `#`/`##`/`###` (`front` = tiêu đề, `back` = nội dung ngay bên dưới). Bỏ qua thẻ thiếu mặt trước hoặc mặt sau. |
| `parseCloze(rawText)` | `{ items: ClozeItem[], html: string }` | Tìm mọi `**từ khóa**` và thay bằng `<span class="cloze-item" data-cloze-id="cloze-<index>" data-answer="..."><button type="button" class="cloze-blank">...</button></span>`. |
| `parseDocument(rawText)` | `{ outline, flashcards, cloze }` | Chạy gộp `parseOutline`, `parseFlashcards`, `parseCloze` và trả về một object duy nhất. |
| `filterOutlineHtml(outlineHtml, keyword)` | `{ html: string, matchCount: number }` | Tìm kiếm không phân biệt hoa thường, chỉ tô sáng phần văn bản ngoài thẻ HTML bằng `<mark class="search-highlight">`. |

### Luồng cộng XP & Chống cộng lặp

- **Flashcard**: Khi bấm `#btn-card-mastered`, nếu `${subjectId}:${cardId}` chưa có trong `masteredCardIds` của phiên → thêm vào `Set`, gắn `.is-mastered`, gọi `addUserXP(currentUser.uid, 10)`.
- **Che từ khóa**: Khi nhập đáp án vào `.cloze-input` và `normalizeAnswer(input) === normalizeAnswer(data-answer)` → gắn `.is-correct .is-revealed`, nếu `${subjectId}:${clozeId}` chưa có trong `solvedClozeIds` → thêm vào `Set`, gọi `addUserXP(currentUser.uid, 10)`. Bấm `.cloze-reveal-btn` hoặc `#btn-cloze-reveal-all` chỉ mở đáp án, không cộng XP.
- **Realtime**: `subscribeUserProfile` và `subscribeLeaderboard` tự động cập nhật `#header-user-xp` và `#leaderboard-list` ngay sau khi `addUserXP` ghi lên Firestore.

---

## 7. Nâng cấp v2 (Chương, Bảng, Trắc nghiệm)

- `parser.js`: thẻ Flashcard từ `- **Thuật ngữ**: giải thích` và hàng bảng Markdown; `*text*` → `<em>`; Che từ khóa chỉ ẩn `**...**` sau dấu `:` đầu tiên (tiêu đề giữ nguyên). `parseDocument` trả thêm `chapters: { id, title, cardCount, quizCount }[]` và `quiz: { items }`; `FlashcardItem` có thêm `chapterId`. Chương = tiêu đề `Chương/Chapter...` (fallback `##`, `#`). Export thêm `buildQuiz(quiz, { chapterId, limit = 40 })` → `{ id, itemId, chapterId, question, options[4], answerIndex, explanation }[]` (tối đa 20 câu/chương, bỏ định nghĩa < 15 ký tự).
- Trắc nghiệm: đúng +15 XP (1 lần/câu/phiên, `solvedQuizIds`), sai hiện đáp án đúng.
- DOM mới: `#tab-btn-quiz` (`data-tab="quiz"`), `#panel-quiz`, `#flashcard-chapter-select`, `#quiz-filter`, `#quiz-chapter-select`, `#btn-quiz-start`, `#quiz-empty`, `#quiz-idle`, `#quiz-stage`, `#quiz-progress`, `#quiz-score`, `#quiz-progress-fill`, `#quiz-chapter-tag`, `#quiz-question`, `#quiz-options` (4 `.quiz-option[data-option]` gồm `.quiz-option-letter`, `.quiz-option-text`), `#quiz-feedback`, `#btn-quiz-next`, `#quiz-result`, `#quiz-result-emoji`, `#quiz-result-text`, `#btn-quiz-restart`. State class dùng thêm: `.is-correct`, `.is-wrong`, `.is-dim` trên `.quiz-option`/`.quiz-feedback`.
