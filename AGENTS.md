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
Giai đoạn hiện tại: hoàn thiện ứng dụng và pipeline ML gồm RF Baseline (E1, đã xong), RF Feature
Engineering (E2), RF Hyperparameter Tuning (E3) và so sánh với Logistic Regression/XGBoost. Làm lần lượt
từng bước, mỗi bước dừng để tôi duyệt. FastAPI /predict chỉ làm khi tôi giao riêng.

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
Agent vừa hoàn thành một giai đoạn được cập nhật HANDOFF.md ở bảng trạng thái (mục 1), rủi ro (mục 5) và nhật ký (mục 6); các mục khác chỉ chủ dự án sửa.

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
  Mức từ vựng 1–4 là đánh giá tương đối nội bộ (tần suất trong định nghĩa/ví dụ Oxford, độ dài,
  âm tiết ước lượng và cấu tạo từ), không phải CEFR chính thức. Ánh xạ theo wordId nằm riêng ở
  `mobile/data/vocabulary-levels.json`; giữ nguyên các file Oxford nguồn.
- **wordId phải cố định.** Giai đoạn 0 đã gán trường `id` cố định vào từng từ trong JSON bằng script:
  slug(từ)_slug(loại từ), trùng thì thêm hậu tố _2, _3 theo thứ tự xuất hiện. Chỉ gồm chữ thường, số,
  dấu gạch dưới (không có "/" vì dùng làm id Firestore). App dùng `id` trong JSON, không tạo theo chỉ số mảng.
- Đăng nhập: Firebase Auth ở mobile (JS SDK). Mobile gửi ID token qua header
  `Authorization: Bearer <token>`; server xác thực bằng Admin SDK.
- Mọi dữ liệu học tập đi qua server; mobile KHÔNG ghi Firestore trực tiếp (chỉ dùng Auth).

## Firestore (do server sở hữu)
- users/{uid}: displayName, role ("user"|"admin"), consentData (bool), consentAt, createdAt,
  onboarding {completed, purpose, purposeNote?, targetLevel, dailyMinutes?, placementStatus,
  currentLevel?, completedAt?}.
- users/{uid}/progress/{wordId}: ease, intervalDays, repetitions, dueAt, lastReviewedAt,
  seenCount, correctCount, bookmarked, status
- users/{uid}/attempts/{autoId} (nguồn dữ liệu cho ML):
  - Client gửi: skill, gameType, itemId, itemType ("word"|"question"), quality hoặc correct,
    responseTimeMs, tzOffsetMinutes, topic và level (tùy chọn).
  - **Server tự tính và ghi** (client KHÔNG được gửi các trường "trước lượt"):
    skill, gameType, itemId, itemType ("word"|"question"), topic, level, correct (bool), score,
    quality, responseTimeMs, hourOfDay và dayOfWeek (theo giờ địa phương của người dùng, từ
    tzOffsetMinutes), at,
    isFirstSeen (bool), deltaSeconds (giây từ lần trước gặp CHÍNH mục này; null nếu lần đầu),
    itemSeenBefore, itemCorrectBefore (theo từng mục học, trước lượt này),
    userAttemptsBefore, userAccuracyBefore (của cả user, trước lượt này),
    srsEaseBefore, srsIntervalBefore, overdueSeconds (trễ so với lịch SRS, null nếu chưa có lịch),
    itemSource (tùy chọn, "curated"|"ai", server tự suy ra khi itemType = "question").
- users/{uid}/predictions/{autoId}: itemId, probability, modelVersion, at (khi làm /recommend thật)
- users/{uid}/sessions/{sessionId}: source (vocab|grammar|ai), mode, gameTypes, topic/lessonId,
  level (tùy chọn), title, createdAt, completedAt, updatedAt, attemptCount, correctCount, total,
  questions (snapshot tối đa 20 câu gồm item ID ổn định, đề, lựa chọn, đáp án, giải thích,
  câu trả lời người học và đúng/sai). Flashcard không tạo session; attempts vẫn được giữ khi xóa session.
- users/{uid}/placements/{placementId}: status, câu hỏi placement và đáp án chuẩn do server giữ,
  kết quả theo cấp và currentLevel, purpose/targetLevel và source; bài test không tạo attempts hoặc cập nhật progress/SRS.
- placementBank/{questionId}: ngân hàng JSON tĩnh theo cấp A1–C1, chỉ server đọc/ghi; Firestore Rules chặn client.
- users/{uid}/roadmaps/{roadmapId}: title, goal, currentLevel, source, status, createdAt, updatedAt,
  steps (tối đa 40; tick/untick do server cập nhật). Client chỉ đọc dữ liệu của chính mình, mọi ghi đi qua API.
- topics, lessons, questions: nội dung ngữ pháp, server quản lý, nạp bằng script seed.
  question: id, skill, gameType (multiple_choice | fill_blank | arrange_sentence),
  topic, level, prompt, options, answer, explanation, reviewed (bool),
  `promptVi` (tùy chọn, đề bài tiếng Việt), `explanationVi` (tùy chọn, giải thích tiếng Việt),
  `sentenceVi` (tùy chọn, nghĩa tiếng Việt của câu tiếng Anh đang được hỏi).
  id câu hỏi tất định (hash từ nội dung) để seed chạy lại không nhân đôi.
  Câu hỏi từ vựng KHÔNG nằm trong Firestore (do mobile tự sinh, xem "Nguồn nội dung học").
- generatedQuestions/{id}, generatedPassages/{id} (Phần 3D/D): câu ngữ pháp/đọc hiểu do AI tạo đã qua kiểm tra
  tự động (`id` là hash ổn định của đề + đáp án chuẩn hóa, `source: "ai"`, `lessonId`, `passageId`, `level` tùy chọn,
  không dùng cờ `reviewed`). Đoạn đọc hiểu dài 80–150 từ. Client bị chặn đọc/ghi trực tiếp qua Rules.
Nhãn ML = `correct`. Chỉ dùng đặc trưng biết TRƯỚC khi trả lời.

## API (server cung cấp, mobile gọi), tiền tố /api, JSON
- GET  /health                          (không cần token)
- GET  /me    PUT /me {displayName, consentData}    PUT /me/onboarding {...}
- GET  /review/due?limit=20
- POST /review/submit {wordId, quality, responseTimeMs, tzOffsetMinutes}
      -> cập nhật progress (SRS) + ghi attempt. Dùng cho FLASHCARD (gameType "flashcard").
- POST /attempts {skill, gameType, itemId, itemType, correct, responseTimeMs, tzOffsetMinutes, topic?, level?}
      -> ghi attempt cho các game khác.
         itemType "word": itemId = wordId (chỉ kiểm tra định dạng [a-z0-9_]+); server cập nhật progress SM-2
         trong cùng transaction (đúng = quality 4, sai = quality 1).
         itemType "question": itemId = id câu hỏi ngữ pháp (tra cả `questions` và `generatedQuestions`, không có thì 404;
         server tự suy ra `itemSource`: "curated"|"ai"); chỉ ghi attempt, không đụng progress từ vựng.
         KHÔNG ghi attempt hai lần cho một lượt.
- GET  /words/progress
- PUT  /words/:wordId/bookmark {bookmarked}
- GET  /lessons?skill=&topic=&level=   GET /questions?lessonId=   (chỉ ngữ pháp; question có thể trả thêm `promptVi`, `explanationVi`, `sentenceVi`, đều tùy chọn)
- GET  /practice/progress              -> cấp đã hoàn thành (80% trở lên), điểm tốt nhất mỗi cấp và cấp tiếp theo
                                           theo topic/session của uid.
- POST /practice/generate {source, savedItems?, lessonId?, level?, count, gameTypes}
      -> sinh bộ câu ngữ pháp/đọc hiểu bằng Gemini có kiểm tra tự động, lưu `generatedQuestions`/`generatedPassages`;
         level 1 dùng nội dung có sẵn; level 2–4 tăng độ khó và loại câu trùng cấp thấp hơn. Nếu cấp cao lỗi/thiếu key/
         không đạt thì trả fallback rỗng để mobile báo cấp đang cập nhật, không dùng câu cấp thấp.
- POST /sessions {source, mode, gameTypes, topic?, lessonId?, level?, title, questions}
      -> lưu snapshot một bộ câu khi hoàn tất; tối đa 20 câu, metadata và kết quả do server xác thực.
- GET  /sessions?limit=&cursor=       -> tóm tắt session của uid, mới nhất trước, limit tối đa 30.
- GET  /sessions/:id                  -> chi tiết session kèm snapshot.
- PUT  /sessions/:id/result {answers} -> ghi đè câu trả lời/kết quả mới nhất khi làm lại đúng bộ cũ.
- DELETE /sessions/:id                -> xóa session; không xóa attempts dùng cho ML/SRS.
- POST /placement/start               -> chọn 20 câu từ placementBank (4/cấp, reading lấy theo cặp passage), không trả đáp án; ưu tiên tag purpose và tránh câu đã gặp nếu còn đủ câu mới; giới hạn 3 lượt/giờ/uid.
- POST /placement/:id/submit {answers} -> server chấm theo cấp, lưu currentLevel vào onboarding,
                                           trả điểm từng cấp và lời giải; không ghi attempts/SRS.
- GET  /placement?limit=&cursor=      -> danh sách placement của uid; GET /placement/:id trả snapshot và kết quả đã chấm.
- POST /roadmap/generate {source, currentLevel?, targetLevel, purpose, vocabTopics, userNote?}
                                         -> trả draft AI hoặc template; chỉ dùng ref topic mobile gửi lên
                                            hoặc lesson grammar có thật, không lưu draft.
- POST /roadmaps {draft}               -> lưu và kích hoạt roadmap; roadmap active trước đó được archive.
- GET  /roadmaps                       -> danh sách của uid; GET /roadmaps/:id -> chi tiết.
- PUT  /roadmaps/:id/steps/:stepId {done} -> tick/untick; PUT /roadmaps/:id {title?, status?};
                                             DELETE /roadmaps/:id.
- Dữ liệu đồng bộ K (đều dưới UID; client chỉ đọc qua API, server ghi):
  - `users/{uid}/grammarBookmarks/{kind_id}`: GET `/bookmarks/grammar`, PUT `/bookmarks/grammar/:kind/:id {saved}`.
  - `users/{uid}/reports/{questionId}`: POST `/reports/question {questionId, source, reason?}`, GET `/reports/questions`.
  - `users/{uid}/chats/{chatId}/messages/{messageId}`: GET `/chat/history?limit<=50&cursor=`, POST `/chat` lưu cả user và assistant, POST `/chat/history/import` merge idempotent theo message ID, DELETE `/chat/history`.
  - `users/{uid}/settings/reminders`: GET/PUT `/settings/reminders`; chỉ đồng bộ giờ/ngày/trạng thái, notification ID vẫn theo thiết bị.
  - `users/{uid}/settings/studyStreak`: `{completedDates: string[], longestStreak, updatedAt}`; completedDates là ngày địa phương `YYYY-MM-DD`, không trùng và tối đa 60 ngày gần nhất. GET `/study-streak?tzOffsetMinutes=` trả ngày hôm nay, trạng thái hoàn thành, chuỗi hiện tại/dài nhất và 7 ngày trong tuần từ Chủ nhật; POST `/study-streak/complete` nhận `{localDate, tzOffsetMinutes}`, chỉ hoàn thành ngày hiện tại theo múi giờ và idempotent. Server ghi theo UID trong transaction; client không ghi Firestore trực tiếp.
  - `users/{uid}/settings/grammarPractice`: GET/PUT `/practice/progress/questions` với `completedIds`.
  - `users/{uid}/practiceSets/{setId}`: POST `/practice/generate` tạo snapshot và trả `practiceSetId`; GET `/practice/sets/:setId` kiểm tra UID.
  - Request mới validate bằng Zod; Firestore Rules chặn client ghi trực tiếp. `WEB_ORIGINS` là origin phân tách bằng dấu phẩy; localhost:8081 được cho phép trong development.
- GET  /history?limit=&cursor=        -> API attempts cũ, deprecated tạm thời khi mobile chuyển sang `/sessions`.
         Vẫn trả lịch sử attempts của uid gồm flashcard, từ vựng, ngữ pháp và AI.
- GET  /recommend                       -> gợi ý nội dung (gọi ml-service /predict; ban đầu trả danh sách
                                           theo lịch SRS, probability null; nếu ml-service lỗi thì dùng lại cách này)
- POST /chat {message, intent?: "roadmap", ...} -> chat học tiếng Anh; intent roadmap trả thêm roadmapDraft.
                                                   Không intent giữ response chat hiện tại; key chỉ ở server.
- GET  /stats                           (P1) thống kê từ attempts
Thay đổi hợp đồng API/schema phải hỏi tôi trước.

## SRS và quy đổi quality
SM-2: quality<3 thì repetitions=0, interval=1; ngược lại tăng theo ease. Ease tối thiểu 1.3.
Là hàm thuần (server/src/services/srs.ts), có unit test.
- Flashcard: Again/Hard/Good/Easy = quality 1/3/4/5. `correct = quality >= 3`.
- Game (trắc nghiệm, điền từ) trên từ vựng: đúng = quality 4, sai = quality 1, dùng chung SM-2.

## Nguồn nội dung học
- Từ vựng Oxford: nằm ở mobile/assets, kế thừa từ project gốc, giấy phép tái phân phối CHƯA xác minh,
  repo giữ private. Server KHÔNG đọc, sinh, lưu hay commit nội dung Oxford. Câu hỏi từ vựng
  (multiple_choice, fill_blank) do MOBILE tự sinh trên máy từ dữ liệu có sẵn trong app, tất định theo
  wordId + gameType (seed cố định). fill_blank bỏ câu mà từ đích không xuất hiện nguyên dạng (khớp theo
  ranh giới từ, không phân biệt hoa thường). Server chỉ nhận attempt itemType "word" (xem API).
- Ngữ pháp: nội dung 13 thì (12 thì chuẩn + near_future) nằm trong mobile/data/tenses.ts (danh sách
  `tenses` và hàm `getTense` trả markdown cho từng thì). Thư mục mobile/assets/md/grammar chỉ có
  vài file markdown cũ, không coi là nguồn chính. Chỉ làm các thì đã có, KHÔNG tự thêm thì mới.
  Nội dung past_continuous đã được viết lại ở Giai đoạn 0, đang chờ tôi duyệt; thì nào khác có nội dung
  lỗi thì báo tôi, không tự bịa lại.
  Bài tập (multiple_choice, fill_blank, arrange_sentence, 8-10 câu/thì, có explanation) do agent TỰ VIẾT
  bằng kiến thức ngữ pháp chuẩn, lưu ở server/content/grammar/*.json và được commit, mỗi câu có
  `reviewed: false` để tôi duyệt tay. Không sao chép nguyên văn từ nguồn có bản quyền.
- server/scripts/seed.ts đọc file JSON ngữ pháp nạp vào topics/lessons/questions, idempotent (chạy lại
  không nhân đôi), không gọi AI. server/scripts/validate-content.ts kiểm tra schema, mỗi câu có đúng
  1 đáp án đúng, không trùng đáp án, không thiếu explanation, không câu trùng lặp.
- Placement bank được agent tự viết theo yêu cầu đã duyệt, lưu tại `server/content/placement/{a1,a2,b1,b2,c1}.json`;
  mỗi cấp có tối thiểu 30 câu và 8 đoạn đọc, ID `pb_<level>_<sequence>` ổn định. Duyệt bằng
  `server/content/review-placement.md`; không tự đánh dấu đã duyệt. `npm run validate:placement`
  kiểm tra nội dung, `npm run seed` nạp idempotent vào `placementBank`; client không đọc/ghi collection này.
- Số lượng nạp vào Firestore giữ ở mức vài trăm đến khoảng 1000 câu (giới hạn ghi của gói miễn phí).
- KHÔNG scrape website, KHÔNG tự bịa nội dung ngoài các nguồn trên. Nguồn ngoài (nếu dùng) phải
  kiểm tra giấy phép và ghi nguồn trong server/content/SOURCES.md.

## /mobile
- Agent tự thiết kế giao diện màn hình mới (không có Figma). Màn hình ĐÃ CÓ (từ vựng, ngữ pháp,
  hẹn giờ, chat) giữ nguyên giao diện, chỉ sửa logic. Nếu /design có ảnh thì làm theo ảnh.
- Streak/nhắc giờ ở tab Hẹn giờ giữ nguyên (lưu cục bộ), không nâng cấp thành Gamification.
- Mọi màu, cỡ chữ, bo góc, khoảng cách lấy từ mobile/constants/theme.ts. Không viết giá trị cứng
  trong component.
- Tái sử dụng component có sẵn trước khi tạo mới; component dùng chung đặt trong components/ui.
- Mỗi màn hình có đủ trạng thái: đang tải, rỗng, lỗi, thành công. Dễ dùng một tay, nút đủ lớn,
  chữ dễ đọc, hỗ trợ màn hình nhỏ.
- Trước khi code màn hình mới, mô tả ngắn bố cục để tôi duyệt. Hỏi tôi nếu muốn đổi tab điều hướng.
- File component không quá ~250 dòng; tách nhỏ khi đụng tới các file dài.
  Chạy `npx tsc --noEmit` trước khi báo xong.
- Gọi server qua services/api.ts; có chế độ mock (EXPO_PUBLIC_USE_MOCK=true) bỏ qua đăng nhập
  và trả dữ liệu giả để app chạy độc lập.
- Game Engine: MỘT component chạy bài tập dùng chung (nhận danh sách câu hỏi, hiển thị theo
  gameType, chấm, phản hồi, gửi attempt). Câu từ vựng sinh cục bộ, câu ngữ pháp lấy từ GET /questions.
  Flashcard dùng /review/submit và không gửi thêm /attempts cho cùng một lượt.

## /server
- Mọi endpoint (trừ /health) yêu cầu xác thực token. Validate input.
- SRS ở services/srs.ts, có unit test đầy đủ. Cập nhật progress và ghi attempt trong transaction.
- Các trường "trước lượt" của attempt do server tính, không tin dữ liệu từ client.
- Có Firestore Security Rules: client chỉ đọc dữ liệu của chính mình, không ghi trực tiếp.
- Hỗ trợ Firebase Emulator để dev. Seed và nội dung theo mục "Nguồn nội dung học".
- /chat: giới hạn độ dài, rate limit cơ bản; thiếu GEMINI_API_KEY thì trả thông báo, không lỗi.
- Test: vitest (+ supertest cho endpoint). `tsc` không lỗi.

## /ml-service
Phạm vi: làm lần lượt, mỗi bước dừng để chủ dự án duyệt.
- E1 RF Baseline: ĐÃ XONG, không làm lại, không đổi split, nhãn hay results/baseline/.
  E1 gồm delta, history_seen, history_correct, isFirstSeen, learning_language, ui_language.
- E2 Feature Engineering: chỉ thêm đặc trưng dẫn xuất từ thông tin biết TRƯỚC lượt trả lời: log(delta),
  tỉ lệ đúng = history_correct/history_seen (xử lý history_seen = 0), số lần sai = history_seen - history_correct,
  tương tác delta x tỉ lệ đúng. KHÔNG thêm lại cột ngôn ngữ (E1 đã có). Giữ build_features cũ nguyên cho E1.
- E3 Hyperparameter Tuning: RandomizedSearchCV rồi GridSearchCV thu hẹp, GroupKFold theo user_id TRONG tập
  train. KHÔNG dùng tập test để chọn tham số. Ưu tiên max_depth, min_samples_leaf, max_features, class_weight.
- So sánh: Logistic Regression (có chuẩn hóa), XGBoost, cùng split, cùng metric.
- Báo thêm PR-AUC và F1 lớp âm bên cạnh ROC-AUC (lớp lệch, khoảng 85% dương).
- E3b (rf_tuned_app): bản E3 không dùng đặc trưng chỉ có ở Duolingo, dùng cho /predict.
- FastAPI /predict (ĐÃ ĐƯỢC GIAO): dùng mô hình rf_tuned_app (bản không có learning_language/ui_language),
  nạp từ models/rf_tuned_app, dùng CHUNG features.py với huấn luyện, không viết lại đặc trưng. Chỉ xuất xác
  suất để XẾP HẠNG nội dung, không huấn luyện lại trong API. Code API đặt trong ml-service/app/.
Cả các phiên bản dùng CÙNG snapshot/mẫu dữ liệu và CÙNG cách chia theo user_id. Mỗi phiên bản lưu riêng
models/<version>/ và results/<version>/, thêm dòng vào experiments.csv, không ghi đè. Kết quả không đẹp vẫn
giữ nguyên và giải thích.

Quy tắc chung của ML:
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
  (settles.acl16.learning_traces.13m.csv.gz đã có ở data/raw/, KHÔNG tải lại, không sửa file gốc;
  lấy mẫu ~500.000 dòng, cố định seed). Cột `source` = "app" | "duolingo"; báo cáo riêng cho "app".
- Dữ liệu giả (generate_mock_logs.py, đúng schema attempts) chỉ để chạy thử pipeline, ghi rõ trong
  code và trong config.json (mock=true), KHÔNG dùng báo cáo kết quả.
- Test (pytest): tạo nhãn, chia theo user không trùng user giữa train/test, không có đặc trưng bị cấm.
