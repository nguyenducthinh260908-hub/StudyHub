# Hướng dẫn cấu hình Firebase cho StudyHub

Chỉ cần làm theo 4 bước sau (gói miễn phí Spark):

## Bước 1: Tạo Project trên Firebase Console
1. Truy cập [Firebase Console](https://console.firebase.google.com/) và đăng nhập bằng tài khoản Google.
2. Bấm **Create a project** (hoặc **Add project**), đặt tên (VD: `studyhub-app`).
3. Có thể tắt **Google Analytics** cho gọn, rồi bấm **Create project** → **Continue**.

## Bước 2: Bật Authentication (Email/Password)
1. Ở menu trái, chọn **Build** → **Authentication** → **Get started**.
2. Trong tab **Sign-in method**, chọn **Email/Password**.
3. Bật công tắc **Enable** ở dòng **Email/Password** (không cần bật Email link) → bấm **Save**.

## Bước 3: Mở Firestore Database (Test mode)
1. Ở menu trái, chọn **Build** → **Firestore Database** → **Create database**.
2. Chọn vị trí gần nhất (VD: `asia-southeast1` - Singapore) → **Next**.
3. Chọn **Start in test mode** → bấm **Create**.

> **Lưu ý:** Chế độ Test mode chỉ mở tạm 30 ngày. Sau khi chạy thử ổn, có thể dán mẫu Security Rules trong `CONTEXT.md` (Mục 4.4) vào tab **Rules** để bảo mật dữ liệu.

## Bước 4: Lấy và dán `firebaseConfig` vào `firebase-config.js`
1. Ở trang tổng quan dự án, bấm biểu tượng Web **`</>`** (Add app).
2. Đặt nickname cho app (VD: `studyhub-web`), không cần tích Firebase Hosting → bấm **Register app**.
3. Sao chép object `firebaseConfig` hiển thị trên màn hình:
   ```javascript
   const firebaseConfig = {
     apiKey: "...",
     authDomain: "...",
     projectId: "...",
     storageBucket: "...",
     messagingSenderId: "...",
     appId: "..."
   };
   ```
4. Mở file `firebase-config.js`, thay thế toàn bộ object `firebaseConfig` cũ (khoảng dòng 30–37) bằng đoạn vừa sao chép và lưu lại.
5. Chạy ứng dụng qua Live Server (VS Code) hoặc local server (ES6 Modules không chạy khi mở trực tiếp `file://`).
