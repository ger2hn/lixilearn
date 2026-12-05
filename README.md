# LixiLearn

Ứng dụng học tiếng Anh cá nhân hóa: mobile Expo, API Node.js/Express và dịch vụ xếp hạng Random Forest.
Ứng dụng được chạy local để thử nghiệm; hướng dẫn dưới đây không triển khai server lên dịch vụ hosting.

## Cấu trúc

- `mobile/` — Expo SDK 54, Expo Router, React Native, TypeScript.
- `server/` — Node.js, Express, TypeScript, Firebase Admin SDK.
- `ml-service/` — huấn luyện Random Forest và API FastAPI `/predict`.
- `design/` — ảnh tham chiếu giao diện.

## Chức năng chính

- Từ vựng và bookmark; flashcard SRS và bài game từ vựng.
- Bài học, câu hỏi ngữ pháp và game dùng chung.
- Nhắc lịch học/streak lưu cục bộ và tab Lixi AI gọi API server.
- Gợi ý ôn tập dùng ML để xếp hạng; nếu ML tắt thì server dùng SRS fallback.

## Chạy với Firebase thật

1. Tạo Firebase project gói Spark, bật Email/Password trong Authentication, tạo Firestore database và đăng ký ứng dụng Web để lấy cấu hình Firebase.
2. Tạo service account cho server. Lưu JSON bên ngoài repository, ví dụ `D:\secrets\lixilearn-service-account.json`; không đưa file này vào Git.
3. Tạo `server/.env` từ `.env.example`, đặt `FIREBASE_PROJECT_ID`, `GOOGLE_APPLICATION_CREDENTIALS` trỏ đến service account và giữ `FIREBASE_AUTH_EMULATOR_HOST`/`FIRESTORE_EMULATOR_HOST` không được đặt. `GEMINI_API_KEY` có thể để trống; chat sẽ trả thông báo thân thiện.
4. Tạo `mobile/.env` từ `mobile/.env.example`, điền bốn giá trị Firebase Web, đặt `EXPO_PUBLIC_USE_MOCK=false` và `EXPO_PUBLIC_API_URL=http://<IP-LAN-LAPTOP>:3000/api`. Để `EXPO_PUBLIC_FIREBASE_AUTH_EMULATOR_URL` trống.
5. Từ `server/`, chọn project Firebase nếu cần, sau đó triển khai Firestore Security Rules và nạp nội dung ngữ pháp:

   ```powershell
   firebase use <FIREBASE_PROJECT_ID>
   firebase deploy --only firestore:rules
   npm run seed -- --real
   ```

   `--real` là bắt buộc để seed vào Firestore thật. Lệnh seed dừng nếu biến Emulator đang được đặt; chạy lại sẽ cập nhật cùng document IDs, không nhân đôi nội dung.
6. Chạy API từ `server/`:

   ```powershell
   npm install
   npm run dev
   ```

   API lắng nghe `0.0.0.0:3000`. Endpoint kiểm tra sức khỏe là `/health`.
7. (Tùy chọn) Chạy model API ở terminal riêng từ `ml-service/` theo [README của ML service](./ml-service/README.md). Nếu không chạy, `/recommend` dùng SRS fallback.
8. Chạy mobile từ `mobile/`:

   ```powershell
   yarn install
   npx expo start -c
   ```

### Firewall và kiểm tra trên điện thoại

Nếu Windows Firewall chặn kết nối, mở PowerShell **Run as Administrator** và chạy các lệnh sau. Đây chỉ là hướng dẫn; không tự chạy từ script ứng dụng:

```powershell
New-NetFirewallRule -DisplayName "LixiLearn API 3000" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
New-NetFirewallRule -DisplayName "LixiLearn Expo 8081" -Direction Inbound -Protocol TCP -LocalPort 8081 -Action Allow
```

Điện thoại và laptop phải cùng Wi-Fi. Mở trình duyệt trên điện thoại tới `http://<IP-LAN-LAPTOP>:3000/health`; thay IP bằng IPv4 của laptop. Nếu health check không mở được, kiểm tra IP, Wi-Fi, firewall và `PORT` trước khi chạy app.

## Chạy với Firebase Emulator

1. Cài Java 17+ và Firebase CLI. Từ `server/`, tạo `server/.env` rồi đặt:

   ```dotenv
   FIREBASE_PROJECT_ID=demo-lixilearn
   FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
   ```

2. Khởi chạy Auth và Firestore Emulator:

   ```powershell
   npm run emulator
   ```

3. Có thể nạp dữ liệu vào Emulator bằng `npm run seed`. Đây là chế độ seed mặc định; chỉ `npm run seed -- --real` mới ghi vào Firebase thật.
4. Với điện thoại thật, đặt `EXPO_PUBLIC_FIREBASE_AUTH_EMULATOR_URL=http://<IP-LAN-LAPTOP>:9099` và `EXPO_PUBLIC_API_URL=http://<IP-LAN-LAPTOP>:3000/api`. Dùng `EXPO_PUBLIC_USE_MOCK=false` để thử Auth Emulator và API thực; mock UI chỉ bật chủ động bằng `EXPO_PUBLIC_USE_MOCK=true`.
5. Chạy test tích hợp API/rules khi hai Emulator đang chạy:

   ```powershell
   $env:RUN_FIRESTORE_INTEGRATION = "true"
   $env:FIREBASE_PROJECT_ID = "demo-lixilearn"
   $env:FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099"
   $env:FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080"
   npm test
   ```

## Hướng dẫn thử tay trên điện thoại

Trước tiên làm theo phần Chạy với Firebase thật ở trên để thử bằng project dùng cho đồ án; đặt `EXPO_PUBLIC_USE_MOCK=false`. Nếu đổi `.env`, khởi động lại Expo bằng `npx expo start -c`. Dùng một tài khoản thử riêng và ghi lại UID trong Firebase Console → Authentication → Users. Khi chủ động chạy Emulator, mở Emulator UI trên laptop tại `http://127.0.0.1:4000` thay cho Firebase Console.

Sau mỗi thao tác, mở Firestore → Data (hoặc Emulator UI → Firestore) và kiểm tra:

1. **Đăng ký:** tạo tài khoản bằng email thử, tên hiển thị và đồng ý thu thập dữ liệu. Kiểm tra Authentication → Users có email/UID; trong Firestore kiểm tra `users/{uid}` có `displayName`, `role: "user"`, `consentData: true`, `consentAt` và `createdAt`.
2. **Xem từ và lưu từ:** mở tab Từ vựng, chọn biểu tượng ngôi sao trên một từ. Chỉ mở/xem từ không ghi nội dung Oxford lên server; khi lưu từ, kiểm tra `users/{uid}/progress/{wordId}` có `bookmarked: true` (bỏ lưu thì thành `false`). `wordId` là ID ổn định của từ, không phải số thứ tự. **Lưu ý:** biểu tượng bookmark trên trang chi tiết từ hiện chưa có hành động; dùng ngôi sao ở danh sách từ để thử chức năng lưu.
3. **Game từ vựng:** chọn Luyện tập → Từ vựng, trả lời một câu. Kiểm tra `users/{uid}/attempts` có đúng một document mới cho câu đó với `itemType: "word"`, `itemId` là `wordId`, `correct` và `quality` khớp câu trả lời; `users/{uid}/progress/{wordId}` cũng được cập nhật (`seenCount`, `lastReviewedAt`, `dueAt`). Mỗi câu chỉ tạo một attempt.
4. **Flashcard:** vào Ôn tập và chấm một thẻ bằng Again/Hard/Good/Easy. Kiểm tra tiến độ từ được cập nhật và có đúng một attempt mới với `gameType: "flashcard"`, `itemType: "word"`, `quality` tương ứng và `correct` (true khi quality ≥ 3). Flashcard không gửi thêm `/attempts`. Tài khoản mới có thể chưa có thẻ đến hạn; nếu muốn thử ngay, dùng tài khoản thử riêng và trong Firestore đặt `dueAt` của progress test thành thời điểm đã qua, hoặc chờ đến lịch SRS. Không sửa dữ liệu của tài khoản người dùng khác.
5. **Game ngữ pháp:** chọn Luyện tập → Ngữ pháp, mở một bài đã seed và trả lời một câu. Kiểm tra `users/{uid}/attempts` có đúng một document với `itemType: "question"`, `itemId` là ID câu hỏi, `skill: "grammar"` và kết quả đúng/sai. Câu hỏi nằm trong collection `questions`; lượt này không tạo hay cập nhật progress từ vựng.
6. **Lixi AI:** gửi một câu hỏi ngắn. Có `GEMINI_API_KEY` thì xem phản hồi; nếu để trống, app phải hiện thông báo thân thiện. Chat không tạo attempt hay document học tập trong Firestore.
7. **Hẹn giờ:** cấp quyền thông báo, tạo lịch vào ngày hiện tại với giờ gần nhất có thể rồi đợi thông báo cục bộ. Sau khi xác nhận thông báo, tắt hoặc xóa lịch; lịch không được gửi lại ở lần lặp tiếp theo. Trên Android, channel “Nhắc nhở học tập” nằm trong cài đặt thông báo của Expo Go. Lịch được lưu cục bộ trên điện thoại; thao tác này không ghi Firestore.

## Trạng thái xác minh tích hợp

- Server: test Emulator 50/50 pass, 0 skipped; `npm run typecheck` pass. Script `integration:check` xác minh attempt, progress, `/recommend` và chat thiếu key trên Emulator.
- Mobile: `npx tsc --noEmit` pass; test ánh xạ weekday thông báo 2/2 pass.
- Firebase thật và thao tác trực tiếp trên điện thoại chưa được xác minh trong phiên này.
- Step 5: exporter đã kết nối Firestore Emulator nhưng không có `attempts`, nên không tạo snapshot. `train_baseline.py --source app` chạy smoke test trong thư mục tạm bằng dữ liệu `mock=true`; không dùng kết quả làm thực nghiệm, không giữ model/artifacts.
- Để xác minh export/train bằng dữ liệu app, cần có attempts thật trong Emulator và cấu hình ADC cho Firebase Admin SDK. Không có thay đổi nào trong `/ml-service`.

## Tài liệu từng phần

- [Server](./server/README.md)
- [ML service](./ml-service/README.md)
- [Mobile progress](./mobile/PROGRESS.md)
