# LixiLearn server

## Yêu cầu

- Node.js 20+ và npm.
- Java 17+ và Firebase CLI khi chạy Emulator.

## Cài đặt

Từ thư mục `server/`:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Server đọc `PORT` (mặc định 3000) và lắng nghe `0.0.0.0` để điện thoại trong cùng mạng LAN truy cập được. `GET /health` không cần token.

## Firebase Emulator

Trong `server/.env`, đặt `FIREBASE_PROJECT_ID=demo-lixilearn` và cấu hình đồng thời:

```dotenv
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
```

Khởi chạy Auth và Firestore Emulator:

```powershell
npm run emulator
```

Với điện thoại thật, Auth Emulator URL của mobile phải trỏ đến IP LAN laptop, không dùng `localhost`. Để seed nội dung vào Emulator, chạy `npm run seed`; lệnh này mặc định dùng Auth/Firestore Emulator tại `127.0.0.1`.

Chạy toàn bộ test tích hợp và unit test, không bỏ qua nhóm Emulator:

```powershell
$env:RUN_FIRESTORE_INTEGRATION = "true"
$env:FIREBASE_PROJECT_ID = "demo-lixilearn"
$env:FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099"
$env:FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080"
npm test
npm run typecheck
```

## Firebase thật

Trong `server/.env`, đặt project ID và `GOOGLE_APPLICATION_CREDENTIALS` trỏ tới service account JSON được lưu ngoài repository. Không đặt các biến Emulator khi dùng Firebase thật. Khi thiếu project ID hoặc service account, server/seed sẽ dừng với thông báo cấu hình.

Sau khi chọn project trong Firebase CLI và triển khai rules, nạp nội dung bằng cờ xác nhận:

```powershell
firebase use <FIREBASE_PROJECT_ID>
firebase deploy --only firestore:rules
npm run seed -- --real
```

Seed dùng document IDs tất định và ghi dạng merge nên chạy lại không tạo thêm lesson/question trùng.

## API và ML

Các endpoint nghiệp vụ dùng tiền tố `/api` và yêu cầu Firebase ID token dạng `Authorization: Bearer <token>`; `/health` là public. `tzOffsetMinutes` dùng cùng dấu với `Date.getTimezoneOffset()` (UTC trừ giờ địa phương; UTC+7 là `-420`). Firestore Rules chỉ cho người dùng đọc tài liệu của chính họ; client không được ghi trực tiếp. `POST /api/chat` dùng `GEMINI_API_KEY` phía server và trả lời thân thiện nếu key chưa cấu hình.

`GET /api/recommend` dùng `ML_SERVICE_URL` để gọi ML API (mặc định gợi ý `http://localhost:8000`). Khi ML không sẵn sàng hoặc URL không đặt, endpoint trả danh sách theo SRS với `probability: null`. Điểm model chỉ dùng xếp hạng, không phải xác suất tuyệt đối đã hiệu chỉnh.

`POST /api/practice/generate` (cần token, rate limit theo `uid`, timeout Gemini 20s) sinh 1–10 câu ngữ pháp/đọc hiểu theo `source` (`saved` | `weak` | `mixed` | `topic`) và `gameTypes` (`multiple_choice`, `fill_blank`, `arrange_sentence`, `reading`). Câu hợp lệ được lưu vào `generatedQuestions/{id}` (và đoạn văn 80–150 từ vào `generatedPassages/{id}`) với `source: "ai"`, không dùng cờ `reviewed`; thiếu `GEMINI_API_KEY`, lỗi/timeout hoặc không câu nào đạt tự động fallback về câu curated (`generatedBy: "fallback"`). `POST /api/attempts` tra cả `questions` và `generatedQuestions`, tự ghi `itemSource` (`curated` | `ai`).

`GET /api/history?limit=&cursor=` (cần token, `limit` tối đa 50) trả các lượt làm bài gần nhất của chính `uid` từ `users/{uid}/attempts` kèm `prompt`/`promptVi` (tra `questions`/`generatedQuestions`) hoặc `wordId` (từ vựng/flashcard) và tóm tắt (`attemptCount`, `correctCount`, `correctRate`, `byDay`).

## Nội dung ngữ pháp

Từ thư mục `server/`, có thể sinh và kiểm tra nội dung rồi seed:

```powershell
npm run generate:questions
npm run validate:content
npm run seed
```

`npm run seed` dùng Emulator; thêm `-- --real` để seed Firebase thật. Generator ghi 13 bài học, mỗi bài tám câu `reviewed: false`; không sinh hoặc lưu dữ liệu Oxford ở server.

Mỗi câu grammar giữ các trường gốc `prompt`, `options`, `answer`, `explanation` và `reviewed`. Có thể bổ sung ba trường tùy chọn: `promptVi` (đề bài/hướng dẫn tiếng Việt), `explanationVi` (giải thích tiếng Việt) và `sentenceVi` (nghĩa tiếng Việt của câu tiếng Anh đang được hỏi). Nếu có, mỗi trường phải là chuỗi không rỗng; giới hạn lần lượt là 500, 2.000 và 500 ký tự. `GET /api/questions?lessonId=...` trả các trường này khi tồn tại; nội dung cũ không có trường Việt vẫn hợp lệ. Các trường dịch không thay đổi `options`, `answer` hoặc dữ liệu ghi attempts.
