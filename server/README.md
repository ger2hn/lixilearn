# LixiLearn server

## Web development CORS

Trong development, `http://localhost:8081` được cho phép mặc định. Để thêm origin web khác, đặt `WEB_ORIGINS` thành danh sách phân tách bằng dấu phẩy, ví dụ `WEB_ORIGINS=https://web.example.test,http://192.168.1.20:8081`. Không đưa dấu `/` cuối origin.

## Dữ liệu người dùng đồng bộ

Bookmark ngữ pháp, báo câu sai, lịch sử chat, cấu hình nhắc nhở, tiến độ câu ngữ pháp, streak học và snapshot bộ luyện AI được lưu dưới `users/{uid}`. Client chỉ gọi API đã xác thực; Firestore Rules không cho client ghi trực tiếp. Khi migrate chat cũ, server chỉ nhận import nếu UID đó chưa có lịch sử. Cấu hình nhắc nhở đồng bộ giữa thiết bị; lịch notification ID được tạo riêng trên từng điện thoại.

`GET /api/study-streak?tzOffsetMinutes=-420` trả trạng thái hôm nay, chuỗi hiện tại/dài nhất, bảy ngày tuần (bắt đầu Chủ nhật) và tối đa 60 ngày hoàn thành gần nhất. `POST /api/study-streak/complete` nhận `{localDate, tzOffsetMinutes}`; ngày phải trùng ngày hiện tại theo múi giờ đã gửi, thao tác lặp trong ngày là idempotent. Server cập nhật `users/{uid}/settings/studyStreak` trong transaction. Offset cùng quy ước `Date.getTimezoneOffset()`; không có attempts hoặc tiến độ SRS nào được ghi.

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

`GET /api/practice/progress` (cần token) suy ra tiến độ từng chủ đề từ sessions, mở cấp tiếp theo sau một bộ đạt ít nhất 80%, và trả `levelsCompleted`, `bestScorePerLevel`, `nextLevelAvailable`. `POST /api/practice/generate` (cần token, rate limit theo `uid`, timeout Gemini 20s) sinh 1–10 câu ngữ pháp/đọc hiểu theo `source` (`saved` | `weak` | `mixed` | `topic`), `gameTypes` và `level` (1–4). Level 1 dùng câu curated ở mobile; level 2–4 yêu cầu Gemini tạo câu khó hơn và tránh đề/đáp án đã có ở các cấp thấp. Câu hợp lệ được lưu vào `generatedQuestions/{id}` (và đoạn văn 80–150 từ vào `generatedPassages/{id}`) với `source: "ai"`, `level`, không dùng cờ `reviewed`. Nếu sinh cấp cao lỗi/không đạt, API trả danh sách rỗng với `generatedBy: "fallback"`; không hạ cấp câu hỏi. `POST /api/attempts` tra cả `questions` và `generatedQuestions`, tự ghi `itemSource` (`curated` | `ai`).

`POST /api/sessions` lưu snapshot một bộ câu đã hoàn tất vào `users/{uid}/sessions/{sessionId}`. Body gồm `source` (`vocab` | `grammar` | `ai`), `mode`, `gameTypes`, `topic`/`lessonId`/`level` tùy chọn, `title`, `sessionId` tùy chọn để retry idempotent và `questions` (1–20 câu). Server tự đặt timestamps, `attemptCount`, `correctCount` và `total`. Flashcard không nằm trong sessions.

`GET /api/sessions?limit=&cursor=` trả danh sách tóm tắt mới nhất trước (`limit` mặc định 20, tối đa 30), không kèm snapshot. `GET /api/sessions/:id` trả chi tiết kèm câu hỏi và kết quả. `PUT /api/sessions/:id/result` nhận `{answers:[{itemId,userAnswer,correct}]}` theo thứ tự bộ gốc và ghi đè kết quả làm lại; mobile vẫn gửi từng lượt qua `/api/attempts`. `DELETE /api/sessions/:id` chỉ xóa session, không xóa attempts. Tất cả endpoint yêu cầu token và chỉ truy cập session dưới UID đã xác thực. Rules tiếp tục chặn client ghi Firestore trực tiếp.

`GET /api/history?limit=&cursor=` là API attempts cũ, đang được giữ tạm thời và đánh dấu deprecated. Nó vẫn trả các lượt gần nhất của chính `uid` từ `users/{uid}/attempts` kèm `prompt`/`promptVi` hoặc `wordId` và tóm tắt.

`PUT /api/me/onboarding` lưu hồ sơ mục tiêu đã validate; `GET /api/me` trả thêm `onboarding` nếu người dùng đã bắt đầu. Ngân hàng placement tĩnh ở `content/placement/{a1,a2,b1,b2,c1}.json` có 32 câu/cấp, được kiểm tra bằng `npm run validate:placement` và nạp idempotent vào `placementBank` bởi `npm run seed` (hoặc `npm run seed -- --real`). Firestore Rules chặn client đọc/ghi trực tiếp collection này. `POST /api/placement/start` đọc purpose/targetLevel của uid, chọn 20 câu (4/cấp, có grammar, vocab và cặp reading cùng passage), ưu tiên tag mục tiêu và tránh câu đã gặp nếu còn đủ câu chưa gặp; đáp án không được gửi về client. Ngân hàng thiếu/lỗi trả `503 PLACEMENT_BANK_UNAVAILABLE`; lỗi lưu trả `503 PLACEMENT_STORAGE_FAILED`. Giới hạn 3 lượt/giờ/uid vẫn áp dụng. `POST /api/placement/:id/submit` nhận đủ 20 câu trả lời, chấm theo cấp với ngưỡng 3/4 và cập nhật `users/{uid}.onboarding`; placement không tạo `attempts` hoặc sửa SRS. `GET /api/placement?limit=20&cursor=` liệt kê bài test của uid; `GET /api/placement/:id` trả snapshot và câu trả lời/đáp án/giải thích sau khi hoàn tất. Cả hai endpoint chỉ đọc dữ liệu dưới uid đã xác thực.

`POST /api/roadmap/generate` nhận mục tiêu cùng danh mục topic từ mobile và trả `{draft, generatedBy}` mà chưa lưu. AI chỉ được dùng ref vocabulary có trong payload hoặc grammar lesson tồn tại; ref không hợp lệ bị loại. Khi Gemini lỗi/thiếu key/đầu ra sai, endpoint trả roadmap mẫu. `POST /api/roadmaps` lưu draft và đặt active; roadmap active cũ được archive trong cùng transaction. `GET /api/roadmaps`, `GET /api/roadmaps/:id`, `PUT /api/roadmaps/:id/steps/:stepId`, `PUT /api/roadmaps/:id` và `DELETE /api/roadmaps/:id` chỉ thao tác dữ liệu của uid đã xác thực. Chỉ có tối đa một roadmap active cho mỗi uid. Firestore Rules tiếp tục chặn client write trực tiếp.

`POST /api/chat` vẫn nhận `{message}` như trước. Với `intent: "roadmap"`, request kèm mục tiêu và danh sách topic sẽ trả thêm `roadmapDraft`; draft chỉ lưu khi client gọi `POST /api/roadmaps`.

## Nội dung ngữ pháp

Từ thư mục `server/`, có thể sinh và kiểm tra nội dung rồi seed:

```powershell
npm run generate:questions
npm run validate:content
npm run seed
```

`npm run seed` dùng Emulator; thêm `-- --real` để seed Firebase thật. Generator ghi 13 bài học, mỗi bài tám câu `reviewed: false`; không sinh hoặc lưu dữ liệu Oxford ở server.

Mỗi câu grammar giữ các trường gốc `prompt`, `options`, `answer`, `explanation` và `reviewed`. Có thể bổ sung ba trường tùy chọn: `promptVi` (đề bài/hướng dẫn tiếng Việt), `explanationVi` (giải thích tiếng Việt) và `sentenceVi` (nghĩa tiếng Việt của câu tiếng Anh đang được hỏi). Nếu có, mỗi trường phải là chuỗi không rỗng; giới hạn lần lượt là 500, 2.000 và 500 ký tự. `GET /api/questions?lessonId=...` trả các trường này khi tồn tại; nội dung cũ không có trường Việt vẫn hợp lệ. Các trường dịch không thay đổi `options`, `answer` hoặc dữ liệu ghi attempts.
