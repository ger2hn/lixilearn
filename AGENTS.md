# LixiLearn - Luật chung cho mọi agent

## Dự án
Ứng dụng học tiếng Anh cá nhân hóa (đồ án). Micro-learning + SRS + Game Engine + mô hình
Random Forest dự đoán khả năng làm đúng bài để đề xuất nội dung.
Phạm vi: FE, BE, DB, ML.
KHÔNG làm: báo cáo, sơ đồ, Gamification (XP, bảng xếp hạng), chấm phát âm.
Ưu tiên:
- P0: Auth, Từ vựng + SRS + Flashcard, Game Engine + ghi log, AI cá nhân hóa (RF).
- P1: Ngữ pháp, AI Mentor, Assessment/thống kê.
- P2: Placement test, Roadmap, Listening, Reading, Admin.
Chỉ làm P1/P2 khi tôi yêu cầu.
Giai đoạn hiện tại: hoàn thiện ứng dụng đến RF Baseline (E1). KHÔNG làm RF Feature Engineering (E2),
Hyperparameter Tuning (E3), so sánh Logistic Regression/XGBoost trừ khi tôi giao rõ.

## Cấu trúc monorepo
- /mobile      Expo 53 + Expo Router + TypeScript (code app hiện có)
- /server      Node.js + Express + TypeScript + Firebase Admin SDK
- /ml-service  Python (huấn luyện RF; FastAPI làm sau)
- /design      Ảnh tham chiếu giao diện nếu có (chỉ đọc)
Mỗi agent CHỈ sửa trong thư mục được giao. Được ĐỌC thư mục khác để lấy thông tin,
nhưng cần sửa chỗ khác thì dừng và hỏi tôi.
Ngoại lệ: khi tôi giao rõ "Giai đoạn 0" hoặc "Tích hợp" thì được sửa toàn repo.
File này do tôi sở hữu, agent không tự sửa.
Agent tự ghi PROGRESS.md trong thư mục của mình (theo mẫu PROGRESS.template.md): đã làm, đang làm,
vướng mắc, bước tiếp theo. Cập nhật PROGRESS.md sau mỗi bước lớn và trước khi kết thúc phiên làm việc.
ĐẦU MỖI PHIÊN: đọc HANDOFF.md (gốc repo, toàn cảnh và quyết định đã chốt) và PROGRESS.md của thư mục
mình, rồi đối chiếu với `git log`. Nếu ghi chép khác code thực tế thì tin code và báo chỗ lệch.
HANDOFF.md chỉ chủ dự án hoặc agent Tích hợp được sửa.

## Quy ước chung
- yarn (mobile), npm (server), pip + requirements.txt (ml-service).
- TypeScript strict, hạn chế `any`. Comment ngắn bằng tiếng Việt.
- Không hard-code key/secret. Dùng .env (đã gitignore), cung cấp .env.example.
- Commit nhỏ: `feat(server): ...`, `fix(mobile): ...`. Mỗi agent một nhánh git riêng.
- Có thể bị ngắt đột ngột (hết hạn mức) và người khác tiếp quản: commit sau MỖI bước nhỏ (dở dang thì
  commit với tiền tố `wip:`), cập nhật PROGRESS.md thường xuyên, không để thay đổi chưa commit kéo dài.
  Tại mỗi thời điểm chỉ MỘT agent làm trong một thư mục/nhánh.
- Không xóa/đổi tên file ngoài phạm vi nhiệm vụ. Không tự mở rộng phạm vi.
- Giữ tối đa code và chức năng hiện có nếu còn phù hợp; không viết lại phần đang chạy ổn;
  không tự đổi công nghệ; không tạo file/tài liệu dư thừa.
- Trước khi làm, đọc code hiện có trong thư mục của bạn và tái sử dụng thay vì viết lại.
- Quy trình: tóm tắt các bước định làm trước khi code (nếu sẽ đổi hơn 3 file thì chờ tôi duyệt);
  logic quan trọng (SRS, xử lý dữ liệu ML) viết test trước; trước khi báo xong tự đọc lại diff,
  chạy test/tsc và nêu rủi ro còn lại.
- Không commit: .env, service account JSON, *.joblib, dữ liệu thô lớn.
- KHÔNG giả lập hoặc bịa kết quả huấn luyện/đánh giá. Gemini không thay thế Random Forest.
- Firebase project và GEMINI_API_KEY CHƯA có. Không được chặn công việc vì thiếu chúng:
  dùng Firebase Emulator (project id `demo-lixilearn`), chế độ mock ở mobile, và để /chat
  trả thông báo thân thiện khi thiếu key. Tạo đủ folder, file, .env.example (giá trị mẫu).
  Không tự bịa key hay config thật.

## Môi trường chạy
- Firebase Emulator cần Java và firebase-tools. Biến: FIRESTORE_EMULATOR_HOST,
  FIREBASE_AUTH_EMULATOR_HOST (server và mobile đều trỏ vào emulator khi dev).
- Điện thoại thật không truy cập được `localhost`: EXPO_PUBLIC_API_URL phải là IP mạng LAN
  của máy chạy server (hoặc tunnel). Ghi cách làm vào README của thư mục.
- Chế độ mock (EXPO_PUBLIC_USE_MOCK) chỉ dùng khi dev; KHÔNG bật trong bản cho người dùng thử.
- Biến môi trường mobile: EXPO_PUBLIC_FIREBASE_API_KEY, EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  EXPO_PUBLIC_FIREBASE_PROJECT_ID, EXPO_PUBLIC_FIREBASE_APP_ID, EXPO_PUBLIC_API_URL,
  EXPO_PUBLIC_USE_MOCK
- Biến môi trường server: GOOGLE_APPLICATION_CREDENTIALS, GEMINI_API_KEY, ML_SERVICE_URL, PORT

## Kiến trúc dữ liệu
- Từ vựng Oxford nằm trong mobile/assets/json/oxford_words (theo chữ cái); server chỉ lưu `wordId`.
- **wordId phải cố định.** Hiện id tạo bằng `chữ_từ_chỉ số mảng` nên đổi thứ tự JSON là hỏng
  dữ liệu, và có khoảng 39 cặp (từ, loại từ) trùng nhau. Giai đoạn 0 gán trường `id` cố định
  vào từng từ trong JSON bằng script: slug(từ)_slug(loại từ), trùng thì thêm hậu tố _2, _3 theo
  thứ tự xuất hiện. Chỉ gồm chữ thường, số, dấu gạch dưới (không có "/" vì dùng làm id Firestore).
  Script phải kiểm tra không trùng id. Sau đó app dùng `id` trong JSON, không tạo theo chỉ số mảng.
- Đăng nhập: Firebase Auth ở mobile (JS SDK). Mobile gửi ID token qua header
  `Authorization: Bearer <token>`; server xác thực bằng Admin SDK.
- Mọi dữ liệu học tập đi qua server; mobile KHÔNG ghi Firestore trực tiếp (chỉ dùng Auth).

## Firestore (do server sở hữu)
- users/{uid}: displayName, role ("user"|"admin"), consentData (bool), consentAt, createdAt
- users/{uid}/progress/{wordId}: ease, intervalDays, repetitions, dueAt, lastReviewedAt,
  seenCount, correctCount, bookmarked, status
- users/{uid}/attempts/{autoId} (nguồn dữ liệu cho ML):
  - Client gửi: skill, gameType, itemId, quality hoặc correct, responseTimeMs, tzOffsetMinutes.
  - **Server tự tính và ghi** (client KHÔNG được gửi các trường "trước lượt"):
    skill, gameType, itemId, itemType ("word"|"question"), topic, level, correct (bool), score,
    quality, responseTimeMs, hourOfDay và dayOfWeek (theo giờ địa phương của người dùng, từ
    tzOffsetMinutes), at,
    isFirstSeen (bool), deltaSeconds (giây từ lần trước gặp CHÍNH mục này; null nếu lần đầu),
    itemSeenBefore, itemCorrectBefore (theo từng mục học, trước lượt này),
    userAttemptsBefore, userAccuracyBefore (của cả user, trước lượt này),
    srsEaseBefore, srsIntervalBefore, overdueSeconds (trễ so với lịch SRS, null nếu chưa có lịch).
- users/{uid}/predictions/{autoId}: itemId, probability, modelVersion, at (khi làm /recommend thật)
- topics, lessons, questions: nội dung học, server quản lý, nạp bằng script seed.
  question: id, skill, gameType (multiple_choice | fill_blank | flashcard | arrange_sentence),
  topic, level, prompt, options, answer, explanation, wordId (nếu là câu từ vựng), reviewed (bool).
  id câu hỏi tất định (hash từ nội dung) để seed chạy lại không nhân đôi.
Nhãn ML = `correct`. Chỉ dùng đặc trưng biết TRƯỚC khi trả lời.

## API (server cung cấp, mobile gọi), tiền tố /api, JSON
- GET  /health                          (không cần token)
- GET  /me    PUT /me {displayName, consentData}
- GET  /review/due?limit=20
- POST /review/submit {wordId, quality, responseTimeMs, tzOffsetMinutes}
      -> cập nhật progress (SRS) + ghi attempt. Dùng cho FLASHCARD (gameType "flashcard").
- POST /attempts {skill, gameType, itemId, correct, responseTimeMs, tzOffsetMinutes}
      -> ghi attempt cho các game khác. Nếu câu hỏi có wordId thì server cập nhật progress (SRS)
         trong cùng transaction. KHÔNG ghi attempt hai lần cho một lượt.
- GET  /words/progress
- PUT  /words/:wordId/bookmark {bookmarked}
- GET  /lessons?skill=&topic=&level=   GET /questions?lessonId=
- GET  /recommend                       -> gợi ý nội dung (gọi ml-service /predict; ban đầu trả danh sách
                                           theo lịch SRS, probability null; nếu ml-service lỗi thì dùng lại cách này)
- POST /chat {message}                  -> proxy Gemini (key chỉ ở server)
- GET  /stats                           (P1) thống kê từ attempts
Thay đổi hợp đồng API/schema phải hỏi tôi trước.

## SRS và quy đổi quality
SM-2: quality<3 thì repetitions=0, interval=1; ngược lại tăng theo ease. Ease tối thiểu 1.3.
Là hàm thuần (server/src/services/srs.ts), có unit test.
- Flashcard: Again/Hard/Good/Easy = quality 1/3/4/5. `correct = quality >= 3`.
- Game (trắc nghiệm, điền từ) trên từ vựng: đúng = quality 4, sai = quality 1, dùng chung SM-2.

## Nguồn nội dung học
- Từ vựng: lấy từ kho Oxford trong mobile/assets (server chỉ ĐỌC để sinh câu hỏi, không copy
  nguyên kho sang Firestore).
- Câu hỏi game từ vựng: sinh tự động bằng server/scripts/generate-questions.ts, KHÔNG gọi AI hay
  internet: multiple_choice (hỏi nghĩa, 3 đáp án nhiễu cùng loại từ, không trùng), fill_blank
  (che từ đích trong câu ví dụ; bỏ câu mà từ đích không xuất hiện nguyên dạng, khớp theo ranh giới
  từ, không phân biệt hoa thường, ví dụ ví dụ chứa "went" mà từ đích là "go" thì bỏ), flashcard
  (dùng dữ liệu từ). Cố định seed ngẫu nhiên để chạy lại ra cùng kết quả.
- Ngữ pháp: nội dung 12 thì nằm trong mobile/data/tenses.ts (danh sách `tenses` và hàm `getTense`
  trả markdown cho từng thì). Thư mục mobile/assets/md/grammar chỉ có 5 file markdown cũ (có vẻ không
  dùng); không coi đó là nguồn chính. Script server đọc nội dung bằng cách import trực tiếp từ
  mobile/data/tenses.ts (chạy bằng tsx), KHÔNG sao chép tay. Chỉ làm các thì đã có, KHÔNG tự thêm
  thì mới. Nếu một thì có nội dung lỗi (ví dụ dán nhầm, mục bị bỏ trống) thì báo tôi, không tự bịa lại.
  Bài tập (multiple_choice, fill_blank, arrange_sentence, 8-10 câu/bài, có explanation) lưu ở
  server/content/grammar/*.json, mỗi câu có `reviewed: false` để tôi duyệt tay. Chỉ dùng kiến thức
  ngữ pháp chuẩn, không sao chép nguyên văn từ nguồn có bản quyền.
- Nội dung sinh ra lưu thành file JSON trong server/content/ và được commit; script
  server/scripts/seed.ts đọc các file này nạp vào topics/lessons/questions, idempotent (chạy lại
  không nhân đôi), không gọi AI. server/scripts/validate-content.ts kiểm tra schema, mỗi câu có đúng
  1 đáp án đúng, không trùng đáp án, không thiếu explanation, không câu trùng lặp.
- Số lượng nạp vào Firestore giữ ở mức vài trăm đến khoảng 1000 câu (giới hạn ghi của gói miễn phí);
  phần còn lại giữ ở file JSON.
- KHÔNG scrape website, KHÔNG tự bịa nội dung ngoài các nguồn trên. Nguồn ngoài (nếu dùng) phải
  kiểm tra giấy phép và ghi nguồn trong server/content/SOURCES.md.

## /mobile
- Agent tự thiết kế giao diện màn hình mới (không có Figma). Màn hình ĐÃ CÓ (từ vựng, ngữ pháp,
  hẹn giờ, chat) giữ nguyên giao diện, chỉ sửa logic. Nếu /design có ảnh thì làm theo ảnh.
- Streak/nhắc giờ ở tab Hẹn giờ giữ nguyên (lưu cục bộ), không nâng cấp thành Gamification.
- Mọi màu, cỡ chữ, bo góc, khoảng cách lấy từ mobile/constants/theme.ts (gom từ Colors.ts và các
  màn hình hiện có). Không viết giá trị cứng trong component.
- Tái sử dụng component có sẵn trước khi tạo mới; component dùng chung đặt trong components/ui.
- Mỗi màn hình có đủ trạng thái: đang tải, rỗng, lỗi, thành công. Dễ dùng một tay, nút đủ lớn,
  chữ dễ đọc, hỗ trợ màn hình nhỏ.
- Trước khi code màn hình mới, mô tả ngắn bố cục để tôi duyệt. Hỏi tôi nếu muốn đổi tab điều hướng.
- File component không quá ~250 dòng; tách nhỏ khi đụng tới các file dài (index.tsx, TimerScreen.tsx).
  Chạy `npx tsc --noEmit` trước khi báo xong.
- Gọi server qua services/api.ts; có chế độ mock (EXPO_PUBLIC_USE_MOCK=true) bỏ qua đăng nhập
  và trả dữ liệu giả để app chạy độc lập.
- Game Engine: MỘT component chạy bài tập dùng chung (nhận danh sách câu hỏi, hiển thị theo
  gameType, chấm, phản hồi, gửi attempt). Không làm riêng từng module.

## /server
- Mọi endpoint (trừ /health) yêu cầu xác thực token. Validate input.
- SRS ở services/srs.ts, có unit test đầy đủ. Cập nhật progress và ghi attempt trong transaction.
- Các trường "trước lượt" của attempt do server tính, không tin dữ liệu từ client.
- Có Firestore Security Rules: client chỉ đọc dữ liệu của chính mình, không ghi trực tiếp.
- Hỗ trợ Firebase Emulator để dev. Seed và nội dung theo mục "Nguồn nội dung học".
- /chat: giới hạn độ dài, rate limit cơ bản; thiếu GEMINI_API_KEY thì trả thông báo, không lỗi.
- Test: vitest (+ supertest cho endpoint). `tsc` không lỗi.

## /ml-service
Giai đoạn này CHỈ làm: pipeline RF Baseline (E1), export_snapshot.py, generate_mock_logs.py,
tracking.py. KHÔNG làm E2, E3, FastAPI trừ khi được giao.
- 3 phiên bản RF (làm dần): baseline (tham số mặc định, chỉ đặt random_state=42, n_jobs=-1)
  -> +Feature Engineering -> +Hyperparameter Tuning. Cả ba dùng CÙNG snapshot dữ liệu và CÙNG cách
  chia theo user_id.
- Nhãn: Duolingo `recalled = 1` nếu p_recall >= RECALL_THRESHOLD (để trong config, mặc định 0.8;
  xem phân bố p_recall và đề xuất ngưỡng, ghi lý do). App: nhãn = `correct`.
- Đặc trưng baseline (thô, dùng chung được cho cả hai nguồn), ánh xạ:
  delta <-> deltaSeconds; history_seen <-> itemSeenBefore; history_correct <-> itemCorrectBefore.
  Giá trị thiếu (ví dụ deltaSeconds null ở lần đầu): điền giá trị cố định và thêm cột isFirstSeen,
  ghi trong features.json. learning_language, ui_language (Duolingo) chỉ dùng khi chạy riêng Duolingo.
- CẤM dùng làm đặc trưng (rò rỉ nhãn): p_recall, session_seen, session_correct (Duolingo);
  correct, quality, responseTimeMs của chính lượt đang dự đoán (app). Ghi lý do trong code.
- Đặc trưng viết trong một module dùng chung (features.py) để sau này API /predict import lại,
  không viết hai bản.
- Chia theo user_id (GroupShuffleSplit 80/20), lưu danh sách user vào splits/; các lần chạy sau PHẢI
  đọc lại file này, báo lỗi nếu không khớp. Dữ liệu app ít user thì đánh giá thêm bằng GroupKFold.
- Chỉ số: Accuracy, Precision, Recall, F1, ROC-AUC (train và test), confusion matrix, ROC curve,
  Feature Importance, thời gian huấn luyện. Ghi nhận xét về mất cân bằng lớp và overfit.
- Mỗi lần chạy lưu vào results/<version>/ (metrics.json, config.json, features.json,
  feature_importance.csv, predictions_test.csv gồm user_id, source, y_true, y_proba, y_pred,
  figures/) và thêm 1 dòng vào results/experiments.csv, không ghi đè. Model lưu models/<version>/.
  config.json ghi tham số, seed, ngưỡng nhãn, snapshot, số dòng, số user, phiên bản thư viện, git commit.
- Nguồn dữ liệu: snapshot attempts (data/snapshots/<ngày>/reviews.parquet + manifest.json gồm ngày,
  số dòng, số user, hash; ẩn danh userId bằng hash) + Duolingo HLR
  (settles.acl16.learning_traces.13m.csv.gz, lấy mẫu ~500.000 dòng, cố định seed). Nếu không tải được
  tự động thì dừng và hướng dẫn tôi đặt file vào data/raw/. Cột `source` = "app" | "duolingo";
  báo cáo riêng cho "app".
- Dữ liệu giả (generate_mock_logs.py, đúng schema attempts) chỉ để chạy thử pipeline, ghi rõ trong
  code và trong config.json (mock=true), KHÔNG dùng báo cáo kết quả.
- Test (pytest): tạo nhãn, chia theo user không trùng user giữa train/test, không có đặc trưng bị cấm.
