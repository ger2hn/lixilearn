# Báo cáo dự án LixiLearn

**Cập nhật:** 08/12/2026  
**Cơ sở:** code và artifacts đang có trên nhánh `feat/integration` tại commit `f911fcb`; đối chiếu `AGENTS.md`, `HANDOFF.md`, ba `PROGRESS.md`, README và `docs/AUDIT.md`.  
**Giới hạn:** chỉ đọc và viết tài liệu; không chạy test/huấn luyện, không ghi Firebase, không commit. Đề cương `De_cuong_DACN2*.docx` không có trong repository nên mức đáp ứng đề cương ghi **chưa kiểm chứng**.

> Số liệu ML trong bảng được chép từ `ml-service/results/comparison.md` và `comparison.csv`; các số phần trăm/metric hiển thị bốn chữ số thập phân theo bảng nguồn. `ml-service/results/` và `ml-service/models/` hiện có trong workspace nhưng được `.gitignore` loại khỏi Git. Dataset HLR gốc không có trong `ml-service/data/raw` hiện tại; thông tin run được giữ trong artifacts cục bộ.

## 1. Tổng quan

LixiLearn là ứng dụng học tiếng Anh cá nhân hóa theo phiên ngắn, ôn lặp lại có giãn cách (SRS), luyện tập bằng nhiều dạng câu hỏi và xếp hạng từ cần ôn bằng Random Forest. Người học mục tiêu là cá nhân học tiếng Anh; các trường mục tiêu, trình độ, thời gian học và mục đích được lưu qua onboarding. Phạm vi không bao gồm XP/bảng xếp hạng và chấm phát âm (`AGENTS.md`, mục Dự án; `HANDOFF.md:33-40`).

### Kiến trúc bốn khối

```mermaid
flowchart LR
  M[Mobile Expo / React Native] -->|Firebase ID token, HTTPS JSON| S[Server Express / TypeScript]
  S -->|Firebase Admin SDK| F[(Firebase Auth + Firestore)]
  S -->|POST /predict| ML[FastAPI / Random Forest rf_tuned_app]
  M -. Auth SDK .-> F
  S -->|Gemini API, khi có cấu hình| G[Gemini]
```

Mobile có Expo Router, Auth SDK, màn hình học và API client; Firebase Auth chỉ xử lý đăng nhập, còn mọi dữ liệu học tập đi qua server. Server xác minh ID token bằng Firebase Admin, áp dụng nghiệp vụ SRS, attempt, nội dung, lịch sử, placement và roadmap rồi đọc/ghi Firestore. ML service nạp model `rf_tuned_app` lúc khởi động và trả điểm xếp hạng; Gemini được server gọi cho chat, tạo bài luyện tập và draft lộ trình. Placement hiện dùng ngân hàng tĩnh. Dẫn chứng: `README.md:6-18`; `mobile/services/firebase.ts:67-99`; `mobile/services/api.ts:943`; `server/src/app.ts:24-45`; `server/src/middleware/auth.middleware.ts:4`; `ml-service/app/main.py:18-54`; `server/src/services/gemini.service.ts:40-62`.

### Luồng dữ liệu chính

1. Người học đăng ký/đăng nhập bằng Firebase Auth ở mobile; sau đó mobile gửi ID token trong `Authorization: Bearer ...` khi gọi API (`mobile/app/(auth)/login.tsx:13-44`, `register.tsx:14-78`, `mobile/services/firebase.ts:67-99`, `mobile/services/auth-request.ts:41`, `server/src/middleware/auth.middleware.ts:4`).
2. Mobile tải/cập nhật hồ sơ và mục tiêu qua `/api/me`; onboarding được lưu trong `users/{uid}`. Bài placement nhận bộ 20 câu từ `/api/placement/start`; server giữ đáp án, chấm ở `/submit` và lưu kết quả vào `placements` cùng `onboarding.currentLevel` (`server/src/routes/me.routes.ts:8-57`, `server/src/services/placement.service.ts:35-86`, `:91`, `mobile/app/onboarding.tsx:108-138`).
3. Người học làm flashcard hoặc game. Flashcard gửi duy nhất `/api/review/submit`; game gửi `/api/attempts`. Server tự tính các trường lịch sử trước lượt, cập nhật SRS nếu là từ vựng, và lưu attempt (`server/src/routes/review.routes.ts:7`, `server/src/routes/attempts.routes.ts:15`, `server/src/services/attempt-features.ts:36`, `server/src/services/attempts.service.ts:155`).
4. `/api/recommend` lấy tối đa 20 từ đến hạn, chuyển `deltaSeconds`, `itemSeenBefore`, `itemCorrectBefore` tới ML; nếu có model, sắp xếp theo xác suất tăng dần và lưu `predictions`. Khi ML lỗi/không cấu hình, trả danh sách theo SRS với `probability: null` (`server/src/routes/recommend.routes.ts:58-141`, `server/src/services/ml.service.ts:3-99`).

## 2. Module chức năng

Trạng thái dưới đây phản ánh code hiện tại, không phải xác nhận đã chạy trên thiết bị/Firebase production. “Hoàn thiện” nghĩa là có luồng mã và kiểm tra tự động; phần xác minh runtime được ghi riêng.

| Module | Mô tả và màn hình/route mobile | API liên quan | Firestore / lưu trữ | File chính | Trạng thái |
|---|---|---|---|---|---|
| Xác thực, hồ sơ | Đăng nhập/đăng ký, consent bắt buộc, sửa hồ sơ, đổi mật khẩu, đăng xuất; `/login`, `/register`, `/profile` | Firebase Auth; `GET/PUT /api/me` | Auth; `users/{uid}` | `mobile/app/(auth)/login.tsx:23-44`, `register.tsx:27-78`, `mobile/app/(tabs)/profile.tsx:26-64`; `server/src/services/me.service.ts:10-97` | Hoàn thiện theo mã; thiết bị và Firebase thật chưa kiểm chứng |
| Onboarding | Mục tiêu, trình độ mục tiêu, thời gian học tùy chọn; route `/onboarding` | `PUT /api/me/onboarding` | `users/{uid}.onboarding` | `mobile/app/onboarding.tsx:22-138`; `server/src/services/me-schema.ts`, `me.service.ts:71-97` | Hoàn thiện theo mã; thiết bị chưa kiểm chứng |
| Placement test | 20 câu, 4 câu/cấp A1–C1; đáp án không gửi trước khi nộp; xem lại lịch sử tại `/sessions` | `POST /api/placement/start`, `POST /api/placement/:id/submit`, `GET /api/placement`, `GET /api/placement/:id` | `placementBank/{id}`; `users/{uid}/placements/{id}`; cập nhật onboarding | `server/content/placement/*.json`, `server/src/services/placement.service.ts:35-86`, `mobile/app/sessions/placement/[placementId].tsx`; tiến độ `server/PROGRESS.md:126-145` | Luồng code/Emulator đã xác minh; bank 160 câu/40 passage chưa duyệt tay; Firebase thật/thiết bị chưa kiểm chứng |
| Từ vựng Oxford | Tra từ theo chữ cái, lọc, chi tiết, bookmark; câu hỏi vocab sinh cục bộ có seed cố định | `GET /api/words/progress`, `PUT /api/words/:wordId/bookmark`; game dùng `/api/attempts` | `users/{uid}/progress/{wordId}`; nội dung Oxford nằm cục bộ | `mobile/components/home/VocabularyScreen.tsx:16`, `mobile/data/vocabularyQuestions.ts:164`, `mobile/hooks/useVocabularyProgress.ts:37-100`, `mobile/assets/json/oxford_words/` | Hoàn thiện chức năng chính; Oxford tiếng Anh, giấy phép tái phân phối chưa xác minh |
| Flashcard SRS | Tab Ôn tập, Again/Hard/Good/Easy | `GET /api/review/due`, `POST /api/review/submit` | `progress/{wordId}` và một attempt; không tạo session | `mobile/app/(tabs)/review.tsx:30-72`, `server/src/services/srs.ts:14-48`, `attempts.service.ts:155-229` | Hoàn thiện theo mã/test; cần có mục đến hạn để thử tay |
| Ngữ pháp | 13 thì và 8 loại câu; bài học và bookmark; 13 gói bài tập, trường tiếng Việt tùy chọn | `GET /api/lessons`, `GET /api/questions`, bookmark grammar | `topics`, `lessons`, `questions`; `users/{uid}/grammarBookmarks`; settings grammar practice | `mobile/data/tenses.ts:2`, `mobile/data/sentences.ts:2`, `server/content/grammar/*.json`, `server/src/routes/content.routes.ts:21-52`; `server/PROGRESS.md:38-50` | Một phần: nội dung/luồng có; câu nguồn cần duyệt thủ công (`server/content/review-vi.md`) |
| Game/luyện tập | Multiple choice, fill blank (gợi ý ký tự), arrange sentence; vocab tạo cục bộ, grammar lấy từ API | `POST /api/attempts`; hoàn tất lưu `/api/sessions` | `attempts`, `progress` nếu word; `sessions` cho bộ câu | `mobile/components/game/GameEngine.tsx:30-71`, `mobile/app/game.tsx:31`, `server/src/services/attempts.service.ts:231-354` | Hoàn thiện theo code; thiết bị thật chưa kiểm chứng |
| AI tạo đề/đọc hiểu | Ôn tập từ nguồn đã lưu, yếu, kết hợp hoặc theo bài; câu sinh được kiểm tra cấu trúc và câu trả lời | `POST /api/practice/generate`, `GET /api/practice/sets/:setId` | `generatedQuestions`, `generatedPassages`; `users/{uid}/practiceSets`; attempts/session khi làm | `server/src/services/practice-context.ts:60`, `question-check.ts`, `practice.service.ts:589`, `mobile/hooks/useAiPracticeGeneration.ts`; `server/PROGRESS.md:52-65` | Một phần: code và mock/Emulator có; Gemini key thật/thiết bị chưa kiểm chứng |
| Lixi AI chat | Chat tiếng Anh; có thể yêu cầu draft roadmap; lưu lịch sử đồng bộ | `POST /api/chat`, `/api/chat/history` và import/delete | `users/{uid}/chats/default/messages` | `mobile/app/(tabs)/chat.tsx:32-105`, `server/src/services/gemini.service.ts:40`, `server/src/routes/chat.routes.ts:15-64`; `server/PROGRESS.md:26-29` | Một phần: cần Gemini key thật; code giới hạn request và có chỉ dẫn phạm vi |
| Lộ trình | Tạo draft AI/template, xem, kích hoạt, tick bước, lưu trữ/xóa; route `/roadmaps` | `POST /api/roadmap/generate`, CRUD `/api/roadmaps` | `users/{uid}/roadmaps/{id}` | `mobile/components/roadmaps/RoadmapsScreen.tsx:18-102`, `server/src/services/roadmaps.service.ts:157` | Một phần: template dùng khi Gemini lỗi; thiết bị/Gemini thật chưa kiểm chứng |
| Lịch sử | Tab Bộ câu hỏi và Bài test năng lực; xem snapshot, làm lại, xóa; `/sessions` | `/api/sessions`, `/api/placement`; `/api/history` attempts cũ, deprecated | `users/{uid}/sessions`, `placements`, `attempts` | `mobile/components/sessions/SessionsListScreen.tsx:39`, `mobile/app/sessions/placement/[placementId].tsx:1`, `server/src/services/sessions.service.ts:87`, `history.service.ts:116`; `mobile/PROGRESS.md:262-267` | Hoàn thiện theo code/Emulator; UI thiết bị chưa kiểm chứng |
| Nhắc nhở/streak | Lịch nhắc notification trên thiết bị; streak/biểu đồ timer giữ cục bộ; cấu hình nhắc có đồng bộ | `GET/PUT /api/settings/reminders` (metadata); lịch thông báo theo thiết bị | `users/{uid}/settings/reminders`; AsyncStorage cho lịch/tiến độ timer | `mobile/components/screens/TimerScreen.tsx:26`, `mobile/services/reminder-notifications.ts:60-94`, `mobile/services/api.ts:927-928`; `mobile/PROGRESS.md:258-260` | Một phần: code/test có; thông báo thực trên Android/iOS chưa kiểm chứng; web không lên lịch notification |
| Gợi ý và log ML | Gợi ý từ cần ôn; ghi `attempts` với đặc trưng trước lượt | `GET /api/recommend`, `/api/review/submit`, `/api/attempts` | `progress`, `attempts`, `predictions` | `server/src/services/attempt-features.ts:36`, `server/src/routes/recommend.routes.ts:58-141`, `ml-service/app/main.py:26-54`; `server/PROGRESS.md:71-79` | Hoàn thiện luồng theo Emulator; dữ liệu người dùng thật chưa kiểm chứng |

Ngoài phạm vi được chốt: Gamification (XP/bảng xếp hạng) và chấm phát âm; streak/nhắc giờ hiện có chỉ là chức năng cục bộ, không phải hệ XP (`AGENTS.md`, mục Dự án và `/mobile`).

## 3. Công nghệ sử dụng

Phiên bản dưới đây là khai báo từ manifest/requirements, không khẳng định phiên bản runtime của mọi máy. Lý do chọn chỉ nêu nếu README/ghi chú dự án ghi rõ.

| Lớp | Công nghệ và phiên bản khai báo | Vai trò / ghi chú |
|---|---|---|
| Mobile | Expo `^54.0.0`; Expo Router `~6.0.24`; React `19.1.0`; React Native `0.81.5`; TypeScript `~5.9.2`; React Navigation `^7.4.0` | App đa nền tảng, điều hướng theo file và kiểm tra kiểu (`mobile/package.json:25,37,45-48,73`) |
| Mobile Auth/data/UI | Firebase JS SDK `^11.10.0`; AsyncStorage `2.2.0`; Expo Notifications `~0.32.17`; React Native Markdown Display `^7.0.2` | Auth/session persistence, notification local và hiển thị nội dung markdown (`mobile/package.json:18,36,43,49`; `mobile/PROGRESS.md:119-123`) |
| Server | Node.js 20+ (README); Express `^5.3.0`; TypeScript `^7.0.2`; Zod `^3.25.76`; dotenv `^18.0.10`; cors `^2.8.6`; express-rate-limit `^8.7.5` | API JSON, cấu hình môi trường, validate và giới hạn request (`server/README.md`, `server/package.json:19-24,33-34`) |
| Firebase/DB | Firebase Admin SDK `^14.5.1`; Firebase Auth + Cloud Firestore Emulator | Xác minh token, lưu dữ liệu; Firestore là nguồn dữ liệu nghiệp vụ server (`server/package.json:23`, `server/firebase.json`) |
| ML/API | Python: FastAPI `>=0.110,<1`; Firebase Admin `>=6.5,<8`; httpx `>=0.27,<1`; joblib `>=1.4,<2`; matplotlib `>=3.9,<4`; NumPy `>=1.26,<3`; pandas `>=2.2,<3`; pyarrow `>=17,<24`; scikit-learn `>=1.5,<2`; XGBoost `>=2.1,<4`; Uvicorn `>=0.27,<1` | API predict, đọc parquet, tiền xử lý/huấn luyện, đánh giá, biểu đồ, lưu/nạp model (`ml-service/requirements.txt:1-12`) |
| AI sinh | Gemini qua HTTP API trong server | Chat, câu luyện tập và draft lộ trình; không thay thế mô hình Random Forest (`server/src/services/gemini.service.ts`) |
| Kiểm thử | Jest `~29.7.0`, jest-expo `~54.0.18`; Vitest `^5.1.2`, Supertest `^7.3.2`; pytest `>=8,<9` | Unit, API và Emulator tests (`mobile/package.json`, `server/package.json`, `ml-service/requirements.txt`) |
| Công cụ | Yarn (mobile), npm (server), pip (ML); Firebase CLI, Java 17+ cho Emulator | Cách cài/chạy được ghi trong README tương ứng (`README.md`, `server/README.md`) |

## 4. Cơ sở dữ liệu

### Collection Firestore và luồng ghi

| Đường dẫn | Trường chính/ý nghĩa | Được ghi bởi |
|---|---|---|
| `users/{uid}` | displayName, role, consent, timestamps, onboarding/purpose/target/current level | `/api/me`, `/api/me/onboarding`, placement submit (`me.service.ts`, `placement.service.ts`) |
| `users/{uid}/progress/{wordId}` | ease, intervalDays, repetitions, dueAt, lastReviewedAt, seenCount, correctCount, bookmarked, status | review/attempt cho word và bookmark (`attempts.service.ts`) |
| `users/{uid}/attempts/{autoId}` | item/skill/game, correct/quality/response time, local hour/day, history trước lượt, SRS metadata | review/attempt server (`attempts.service.ts`, `attempt-features.ts`) |
| `users/{uid}/predictions/{autoId}` | itemId, probability, modelVersion, at | `/recommend` khi ML trả điểm hợp lệ (`recommend.routes.ts:58-78`) |
| `users/{uid}/sessions/{sessionId}` | metadata và snapshot tối đa 20 câu, đáp án/kết quả cuối | API sessions sau bộ câu được hoàn tất (`sessions.service.ts`) |
| `users/{uid}/placements/{placementId}` | câu snapshot, trạng thái, đáp án ẩn khi làm, scores/currentLevel/review sau chấm | placement start/submit (`placement.service.ts`) |
| `users/{uid}/roadmaps/{roadmapId}` | title, goal, level, source/status, steps và timestamps | API roadmap (`roadmaps.service.ts`) |
| `users/{uid}/grammarBookmarks/{kind_id}`, `reports/{questionId}` | mục grammar đã lưu; câu sai được báo | `/api/bookmarks/grammar`, `/api/reports/question` (`user-data.routes.ts`) |
| `users/{uid}/chats/default/messages/{id}` | role, text, timestamps, roadmapDraft tùy chọn | `/api/chat` và lịch sử chat (`chat.routes.ts`, `user-data.routes.ts`) |
| `users/{uid}/settings/{reminders\|grammarPractice}` | lịch nhắc đồng bộ; completedIds grammar | API user data (`user-data.routes.ts`) |
| `users/{uid}/practiceSets/{setId}` | snapshot bộ sinh và metadata | `/api/practice/generate` (`practice.routes.ts`) |
| `topics`, `lessons`, `questions` | nội dung grammar, lesson, câu hỏi curated, `reviewed` và bản dịch tùy chọn | `server/scripts/seed.ts`, `seed.service.ts`; đọc bởi content API |
| `placementBank/{questionId}` | câu placement tĩnh, level/skill/tags/options/answer/explanation/passage | Seed placement; placement service đọc server-side |
| `generatedQuestions/{id}`, `generatedPassages/{id}` | nội dung AI đã qua kiểm tra cấu trúc, mức độ và ID ổn định | `/api/practice/generate` (`practice.service.ts`) |

Nguồn khai báo schema và hợp đồng là `AGENTS.md` phần Firestore/API; phần ghi thực tế được kiểm tra tại các service/routes nêu trong bảng. Oxford không được lưu lên Firestore: chỉ có wordId/progress; JSON Oxford nằm trong mobile (`AGENTS.md`, Nguồn nội dung học; `mobile/assets/json/oxford_words/`).

### Quyền truy cập, chỉ mục và seed

`server/firestore.rules:1-21` cho user đã xác thực **đọc** document trong `users/{uid}` và subcollection cùng UID; client không được ghi. `placementBank` và mọi collection ngoài users bị deny trực tiếp. Server dùng Admin SDK nên thực hiện các thao tác nghiệp vụ/seed. Kiểm tra Emulator đã xác nhận own UID/deny other UID, chặn client write và chặn đọc collection nội dung (`docs/AUDIT.md`, mục C). Không có `server/firestore.indexes.json`; audit không tìm thấy truy vấn hiện hành cần composite index (`docs/AUDIT.md`, mục C); trạng thái index production **chưa kiểm chứng**.

`server/scripts/seed.ts` nạp JSON grammar/placement theo document ID ổn định; grammar validator kiểm schema, đáp án, explanation và trùng lặp; placement validator kiểm ngân hàng. PROGRESS server ghi xác nhận seed Emulator chạy được: 13 lessons, 104 câu grammar và 160 câu placement; không gọi AI. Seed bảo toàn cờ `reviewed: true` đã có trong Firestore (`server/src/services/seed.service.ts:36-76`, `server/PROGRESS.md:134-145`). Seed Firebase thật chưa chạy trong lần kiểm tra hiện tại.

**Tiến độ ghi nhận:** mục 1–4 [XONG]. Căn cứ và điểm chưa kiểm chứng đã được lưu trong báo cáo để các phần tiếp theo có thể tiếp tục.

## 5. Mô hình AI/ML

### 5.1 Bài toán, nhãn và vai trò

Mô hình xếp hạng khả năng người học nhớ/trả lời đúng một mục học. Với dữ liệu Duolingo, nhãn được tạo bằng `recalled = 1` khi `p_recall >= 0.8`; ngưỡng ở `ml-service/config.py:6`, tạo nhãn ở `ml-service/data.py:168-184`. Với app, code lấy `correct` làm nhãn. `p_recall` là dự báo của mô hình HLR chứ không phải quan sát đúng/sai trực tiếp, nên nhãn Duolingo là nhãn proxy. Trong ứng dụng, xác suất chỉ dùng xếp hạng thứ tự ôn (điểm thấp hơn đứng trước), không được diễn giải là xác suất tuyệt đối đã hiệu chỉnh (`ml-service/README.md`, phần FastAPI; `server/src/routes/recommend.routes.ts:83-141`).

### 5.2 Dữ liệu, split và đặc trưng

Artifacts của run HLR ghi đường dẫn `data/raw/settles.acl16.learning_traces.13m.csv.gz`, đã quét **12,854,226** dòng và lấy mẫu cố định **500,000** dòng với seed 42; mẫu gồm **75,521** user. Split lưu tại `ml-service/splits/duolingo.json`: train **399,439** dòng/**60,416** user; test **100,561** dòng/**15,105** user. Tỉ lệ nhãn toàn mẫu theo `metrics.json` E1: lớp 1 **0.853664**, lớp 0 **0.146336**. Con số trên lấy từ `ml-service/results/baseline/runs/20261204T091502494822Z_duolingo/config.json` và `metrics.json`; file dữ liệu gốc hiện không có trong `data/raw`, nên dung lượng byte và khả năng chạy lại trên cùng file **chưa kiểm chứng**.

Ở dữ liệu app, hai dòng app trong `ml-service/results/experiments.csv` là run mock, mỗi run **2,000** dòng/ **40** user và `mock=true`. `README.md:104-110`, `HANDOFF.md:84-85` và `ml-service/PROGRESS.md` ghi rằng Emulator chưa có attempts để tạo snapshot; do đó **chưa có kết quả thực nghiệm source=app**. Không dùng số liệu mock làm bằng chứng hiệu năng.

Train/test chia theo `user_id` bằng `GroupShuffleSplit` 80/20, seed 42, và đọc lại split cố định; loader báo lỗi nếu tập user thay đổi (`ml-service/config.py:8-9`, `data.py:198-260`, `ml-service/splits/duolingo.json`). E3 dùng `GroupKFold(n_splits=3)` trên tập train; tuning dùng mẫu con 10,000 hàng train, không dùng test (`ml-service/results/rf_tuned/runs/20261204T102042527999Z_duolingo/config.json`; `ml-service/PROGRESS.md`, quyết định kỹ thuật).

Đặc trưng trước lượt:

| Nhóm | Tên | Ý nghĩa |
|---|---|---|
| E1 thô | `delta`, `history_seen`, `history_correct`, `isFirstSeen` | Chuẩn hóa `delta`/`deltaSeconds`, số lượt thấy và số đúng trước đây; null/thiếu được điền 0 và đánh dấu lần đầu |
| Duolingo riêng | `learning_language`, `ui_language` | Hai biến phân loại được giữ ở E1/E2/E3 Duolingo; không có trong luồng input app |
| E2 dẫn xuất | `log_delta`, `historical_accuracy`, `history_wrong`, `delta_x_historical_accuracy` | log1p(delta); tỉ lệ đúng trước lượt (0 khi chưa thấy); số sai trước lượt; tương tác delta × tỉ lệ đúng |
| E3b serving | Tám biến số E1+E2, không có language | Bộ biến mà app có thể tạo và FastAPI dùng chung với huấn luyện |

Đặc trưng được tạo trong một module dùng chung (`ml-service/features.py:8-95`); API gọi `build_features_v2` trong predictor. Các cột bị cấm là `p_recall`, `session_seen`, `session_correct`, `correct`, `quality`, `responseTimeMs`: chúng chứa nhãn, kết quả/số liệu phiên, hoặc thông tin chỉ biết sau khi người học trả lời; đưa vào input gây rò rỉ nhãn (`features.py:7-18`; kiểm tra hợp đồng trong `ml-service/tests/test_pipeline_contract.py:79-104`). Train/serve từ cùng hàm giúp đồng bộ biến đổi.

### 5.3 Các phiên bản mô hình

| Phiên bản | Mục tiêu / mã huấn luyện | Cấu hình đáng chú ý | Kết quả và model | Commit lưu trong config |
|---|---|---|---|---|
| RF E1 `baseline` | Mốc ban đầu; `train_baseline.py` | seed 42; Random Forest, xử lý số thiếu=0; gồm language cho Duolingo | `ml-service/results/baseline/`; `ml-service/models/rf_baseline/model.joblib`; run `20261204T091502494822Z_duolingo` | `ac876a6` |
| RF E2 `rf_feature_engineering` | Thêm biến lịch sử dẫn xuất; `train_feature_engineering.py` | Cùng mẫu/split E1, seed 42; fit một worker vì RAM | `ml-service/results/rf_feature_engineering/`; `ml-service/models/rf_feature_engineering/model.joblib`; run `20261204T100207559876Z_duolingo` | `a672693` |
| RF E3 `rf_tuned` | RandomizedSearchCV rồi GridSearchCV; `ml-service/train_tuned.py` | GroupKFold 3; search 8 lượt rồi 5 cấu hình thu hẹp; chọn E2 theo AP trên 10,000 dòng train; `max_depth=10`, `min_samples_leaf=4`, `max_features=log2`, `class_weight=None`, 100 cây, seed 42 | `ml-service/results/rf_tuned/`; `ml-service/models/rf_tuned/model.joblib`; run `20261204T102042527999Z_duolingo` | `45c4762` |
| RF E3b `rf_tuned_app` | Bản không phụ thuộc language, `ml-service/train_tuned_app.py` | Dùng E2 số, bỏ `learning_language`/`ui_language`; giữ tham số E3; seed 42; một worker; ngưỡng dự đoán 0.5 | `ml-service/results/rf_tuned_app/`; `ml-service/models/rf_tuned_app/model.joblib`; run `20261204T131720169021Z_duolingo` | `3c46d23` |
| Logistic Regression | Baseline tuyến tính có chuẩn hóa; `ml-service/train_classical_models.py` | `StandardScaler`, C=1, lbfgs, max_iter=1000; không tuning | `ml-service/results/logistic_regression/`; model ở `ml-service/models/logistic_regression/model.joblib`; run `20261204T104951410581Z_duolingo` | `0e3f92e` |
| XGBoost | Mô hình cây boosting đối chiếu; `ml-service/train_classical_models.py` | 100 cây, depth 6, learning_rate 0.1, subsample/colsample 0.8, hist, một worker; không tuning | `ml-service/results/xgboost/`; `ml-service/models/xgboost/model.joblib`; run `20261204T105003957018Z_duolingo` | `0e3f92e` |

E1/E2 dùng cùng split; E3 chọn/tuning trên train, rồi test một lần. Logistic Regression và XGBoost dùng cùng mẫu/split/đặc trưng E2 với tham số cố định. Cấu hình chi tiết và thư viện thực tế của từng run nằm trong `ml-service/results/<version>/runs/<run_id>/config.json`; kết quả được ghi riêng, không ghi đè.

### 5.4 So sánh định lượng

Bảng sau dùng ngưỡng dự đoán **0.5**, quy tắc `y_proba >= 0.5`; ROC-AUC và PR-AUC (Average Precision) không phụ thuộc ngưỡng. Các metric được lấy từ `ml-service/results/comparison.md`/`comparison.csv`; accuracy và F1 train/test gap là train trừ test ở cùng ngưỡng.

| Mô hình | ROC-AUC | PR-AUC | F1 dương | F1 âm | Balanced accuracy | Accuracy test | Accuracy train | Δ Accuracy train-test | Δ F1 dương train-test | Fit (giây) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| RF E1 | 0.5274 | 0.8638 | 0.8731 | 0.1444 | 0.5090 | 0.7790 | 0.9871 | +0.2081 | +0.1194 | 13.608 |
| RF E2 | 0.5322 | 0.8648 | 0.8804 | 0.1407 | 0.5113 | 0.7901 | 0.9872 | +0.1971 | +0.1121 | 92.010 |
| RF E3 | 0.6082 | 0.8945 | 0.9220 | 0.0244 | 0.5055 | 0.8555 | 0.8549 | −0.0007 | −0.0004 | 52.509 |
| Logistic Regression | 0.5989 | 0.8902 | 0.9219 | 0.0083 | 0.5019 | 0.8552 | 0.8537 | −0.0015 | −0.0009 | 1.152 |
| XGBoost | 0.6076 | 0.8945 | 0.9220 | 0.0301 | 0.5068 | 0.8557 | 0.8548 | −0.0009 | −0.0005 | 7.781 |
| Luôn đoán dương | 0.5000 | 0.8550 | 0.9218 | 0.0000 | 0.5000 | 0.8550 | — | — | — | — |

E3b `rf_tuned_app` (tương thích app) có test ROC-AUC **0.6053110941194896**, PR-AUC **0.8931809438533238**, F1 dương **0.921940474911357**, F1 âm **0.030169536777466293**, accuracy **0.8555105856147015**, fit **67.99060590006411 giây** (`ml-service/results/rf_tuned_app/metrics.json`). Số trong bảng tổng hợp E3b khác vì được trình bày bốn chữ số thập phân.

Khoảng tin cậy 95% theo user cho metric từng run (bootstrap 200 lần, seed 42; trích từ `ml-service/results/comparison.md`):

| Mô hình | ROC-AUC 95% CI | PR-AUC 95% CI |
|---|---:|---:|
| RF E1 | 0.5184–0.5380 | 0.8607–0.8671 |
| RF E2 | 0.5235–0.5444 | 0.8615–0.8679 |
| RF E3 | 0.5997–0.6191 | 0.8916–0.8978 |
| Logistic Regression | 0.5902–0.6107 | 0.8870–0.8937 |
| XGBoost | 0.5988–0.6186 | 0.8916–0.8976 |
| RF E3b (`rf_tuned_app`) | Chưa có CI riêng trong `comparison.csv`; có paired CI E3−E3b bên dưới | Chưa có CI riêng trong `comparison.csv`; có paired CI E3−E3b bên dưới |

Paired CI 95% theo user cũng dùng 200 lần, seed 42. Cặp E3−E2: Δ ROC-AUC **+0.0760** (CI **+0.0701 đến +0.0817**), Δ PR-AUC **+0.0296** (CI **+0.0265 đến +0.0322**). E3−XGBoost: Δ ROC-AUC **+0.0007** (CI **−0.0005 đến +0.0022**), Δ PR-AUC **+0.00003** (CI **−0.00063 đến +0.00079**); hai CI đều chứa 0 nên chưa phân biệt được. E2−E1 có ROC-AUC tăng nhỏ, Δ **+0.0049** (CI **+0.0022 đến +0.0074**), nhưng Δ PR-AUC **+0.0011** (CI **−0.0001 đến +0.0020**) chưa phân biệt được. Kết quả E3−E3b cũng ổn định nhưng nhỏ: Δ ROC-AUC **+0.0029** (CI **+0.0019 đến +0.0040**) và Δ PR-AUC **+0.0013** (CI **+0.0008 đến +0.0020**). Nguồn: `ml-service/results/comparison.md`, `ml-service/results/comparison_pairs.csv`.

Ở ngưỡng bằng tỉ lệ dương train **0.8533343**, RF E3 có F1 âm **0.2796**, balanced accuracy **0.5736**, accuracy **0.6175**, F1 dương **0.7397**; XGBoost có F1 âm **0.2799**, balanced accuracy **0.5739**. Đây là trade-off của threshold, không phải cải thiện ROC/PR (`ml-service/results/comparison.md`, bảng hai ngưỡng). Hình kết quả: `ml-service/results/comparison_roc.png`, `ml-service/results/comparison_pr.png`, `ml-service/results/comparison_auc.png`; trong mỗi `ml-service/results/<version>/figures/` có ROC test, confusion matrix train/test và feature importance (ví dụ `ml-service/results/rf_tuned_app/figures/`).

### 5.5 Diễn giải và lựa chọn model

E1 overfit rõ ở Accuracy: train **0.9871**, test **0.7790**, gap **+0.2081**; E2 vẫn có gap **+0.1971** dù chỉ tăng ROC-AUC/PR-AUC rất ít so với E1. E3 giảm gap Accuracy về **−0.0007** và tăng ROC-AUC/PR-AUC đáng kể so với E2 theo paired CI. Tuy nhiên tại 0.5, F1 lớp âm của E3 chỉ **0.0244**. F1 dương **0.9220** và accuracy **0.8555** gần như mô hình luôn đoán dương (accuracy **0.8550**, F1 dương **0.9218**); vì vậy hai số này riêng lẻ dễ gây ấn tượng quá mức trong tập có khoảng 85% nhãn dương. Cần xem ROC-AUC, PR-AUC, F1 âm, balanced accuracy và ngưỡng cùng nhau (`comparison.md`; metrics gốc trong từng run).

App đang nạp **`rf_tuned_app`** (`ml-service/app/predictor.py`, `ml-service/app/main.py`), vì model bỏ hai cột ngôn ngữ mà API mobile không gửi và dùng chung `ml-service/features.py` với pipeline. Trên dữ liệu Duolingo test, E3b thấp hơn E3 một lượng nhỏ; E3 và XGBoost không có khác biệt ổn định theo paired CI. Chọn E3b là quyết định tương thích sản phẩm/đề tài, không phải bằng chứng nó tốt hơn XGBoost hoặc đã được xác nhận cho người dùng LixiLearn. Còn bất định do nhãn proxy, lệch domain, một seed và chưa có source=app thật.

### 5.6 Triển khai và khớp train/serve

FastAPI nạp model một lần lúc startup; `GET /health` báo model version/trạng thái; `POST /predict` nhận `items` với `itemId`, `deltaSeconds` (nullable cho lần đầu), `itemSeenBefore`, `itemCorrectBefore`, trả xác suất theo thứ tự đầu vào và `modelVersion`. Giới hạn hiện tại là 200 item, count không âm và correct không vượt seen; thiếu model trả HTTP 503 (`ml-service/app/main.py:18-54`, `ml-service/app/schemas.py:8-51`, `ml-service/app/predictor.py:19-50`). Schema hiện không đặt max length cho `itemId`, không cấm danh sách rỗng và code không thấy giới hạn body tại app; đó là giới hạn hardening cần xem xét nếu service được đưa ra mạng tin cậy thấp (`docs/AUDIT.md`, mục D).

Server `ml.service.ts` gọi `/predict` theo lô tối đa 200 và timeout 3 giây. Nếu URL/model/response lỗi, `/recommend` quay về thứ tự SRS, probability null. Nếu thành công, nội dung được xếp xác suất thấp trước, prediction được ghi bất đồng bộ; lỗi lưu prediction không làm hỏng phản hồi (`server/src/services/ml.service.ts:3-99`, `server/src/routes/recommend.routes.ts:58-141`). Kiểm tra tích hợp ghi trong `server/PROGRESS.md:75-79` xác nhận xác suất từ `/recommend` khớp endpoint trực tiếp `<1e-9`, có kiểm tra mục lần đầu và SRS fallback khi dừng ML; đó là kiểm tra Emulator, không phải production.

Có điểm lệch ghi chép cần phân biệt: `ml-service/results/comparison.md` kết thúc bằng câu “Chưa xây API `/predict`”, và `ml-service/PROGRESS.md` mục Bước tiếp theo vẫn nói chờ tích hợp. Code FastAPI hiện có, `HANDOFF.md:15-17`, `server/PROGRESS.md` phần tích hợp, `server/src/app.ts:38` và `server/src/routes/recommend.routes.ts` xác nhận `/predict` đã được tích hợp; báo cáo này theo code hiện tại.

### 5.7 AI khác và giới hạn

Gemini được gọi từ server cho chat, câu hỏi grammar/reading và draft roadmap; có schema/kiểm tra đáp án tự động, loại nội dung không hợp lệ, timeout/rate limit ở một số luồng, và fallback template/rỗng tùy endpoint (`server/src/services/gemini.service.ts`, `practice.service.ts`, `question-check.ts`, `roadmaps.service.ts`). Chat có system instruction về phạm vi học tiếng Anh; kiểm tra trong `gemini.service.test.ts`. Placement không gọi Gemini khi chạy: server đọc ngân hàng JSON tĩnh; lựa chọn được chấm bằng đáp án server giữ (`placement.service.ts:35`; `server/content/placement/*.json`). Gemini thật và UX trên thiết bị chưa kiểm chứng.

Các hạn chế đã kiểm chứng: (1) nhãn HLR là proxy và dương chiếm 85.3664% mẫu; (2) chỉ có ba đại lượng thô với các biến dẫn xuất; (3) E3/Logistic/XGBoost yếu ở lớp âm tại 0.5; (4) kết quả cùng một seed/split, bootstrap không thay thế snapshot độc lập; (5) model train từ Duolingo chưa đánh giá trên attempts người dùng app; (6) artifacts gắn `delta` HLR và `deltaSeconds` app thành một trường nhưng đơn vị thời gian nguồn Duolingo chưa được xác nhận trong tài liệu repo (`docs/AUDIT.md`, mục D); (7) pseudonym userId trong exporter là SHA-256 ổn định, không salt nên phải xem snapshot là dữ liệu cá nhân giả danh, không phải ẩn danh tuyệt đối (`ml-service/export_snapshot.py`; `docs/AUDIT.md`, mục D). Mock được đánh dấu và không dùng làm kết quả model thật.

**Tiến độ ghi nhận:** mục 5 [XONG]. Số liệu được lấy từ artifacts đang có; không huấn luyện hoặc tính lại metric.

## 6. Thuật toán và logic quan trọng

### SM-2

Hàm thuần `calculateNextSrs` nằm trong `server/src/services/srs.ts:14`. `quality` là số nguyên 0–5; ease tối thiểu 1.3. Ease cập nhật theo SM-2: `EF' = max(1.3, EF + (0.1 − (5−q) × (0.08 + (5−q) × 0.02))`. Với `q < 3`, repetitions về 0 và interval về 1 ngày; nếu thành công, các khoảng đầu là 1 rồi 6 ngày, sau đó làm tròn `intervalDays × ease`. Flashcard dùng Again/Hard/Good/Easy = 1/3/4/5; game vocab đúng/sai lần lượt quality 4/1 (`server/src/services/srs.ts:21-48`, `server/src/services/attempts.service.ts:155`, `AGENTS.md`, SRS).

### Attempt history trước lượt

`buildAttemptHistoryFields` lọc lượt trước theo cùng `itemId`: lần đầu khi chưa có attempt; `deltaSeconds` là số giây từ lần gần nhất (null nếu chưa có); `itemSeenBefore` và `itemCorrectBefore` đếm trước lượt hiện tại. Đồng thời server tính số lượt/độ chính xác toàn user, ease/interval/due trước lượt, overdue, giờ và thứ địa phương từ timezone offset (`server/src/services/attempt-features.ts:36`). Client không được gửi các trường lịch sử này; xử lý ghi attempt và SRS nằm trong transaction (`server/src/services/attempts.service.ts:155`).

### Chọn nội dung AI, placement và mở level

- Với bài luyện tập, `selectPracticeContexts` ánh xạ lesson/topic/question/saved IDs đã biết; mode yếu dựa trên accuracy, số câu sai và lần gần nhất; dedupe, giới hạn tối đa 3 ngữ cảnh. Request chỉ tham chiếu lesson grammar có thật hoặc mục mobile gửi lên; nội dung AI sinh được kiểm tra và có fallback theo quy tắc API (`server/src/services/practice-context.ts:60`, `question-check.ts`, `server/README.md`, mục API và ML).
- Placement chọn từ `placementBank`; purpose onboarding đổi thành tag chọn câu, ưu tiên câu mục tiêu và tránh ID đã gặp khi còn đủ câu mới. Mỗi cấp có 4 câu. Đạt cấp ở mức ít nhất 3/4 (75%); `inferPlacementLevel` dừng ở cấp đầu tiên không đạt và chỉ ghi mức liên tục cao nhất (`server/src/services/placement.service.ts:13`, `placement-bank.ts`). Placement không ghi attempts/SRS.
- Luyện tập theo topic lưu session; cấp được đánh dấu hoàn thành nếu score ≥ **0.8**. `nextLevelAvailable` là level chưa hoàn thành đầu tiên, trong dải 1–4 (`server/src/services/practice-progress.ts:3-67`). Ngưỡng 80% này khác ngưỡng placement 3/4.

## 7. Kiểm thử, chất lượng và bảo mật

| Khối | Lần xác minh gần nhất được ghi trong PROGRESS | Giới hạn |
|---|---|---|
| Mobile | `npx tsc --noEmit` pass; Jest **19 suites, 66 tests, 0 skipped**; Expo Web bundle thành công (`mobile/PROGRESS.md`, Part Q, 08/12) | Không thử trên điện thoại thật; bundle web không thay cho kiểm tra notification/native |
| Server | Typecheck pass; Firebase Auth/Firestore Emulator **28 suites, 115 tests, 0 skipped**; validate grammar **13 gói/104 câu**, placement **160 câu/40 passage**; seed Emulator **13 lessons, 104 câu, 160 placement** (`server/PROGRESS.md`, mục cuối 08/12) | Không chạy Firebase thật; bộ placement chưa duyệt tay |
| ML | pytest **33 passed** và compileall thành công (`ml-service/PROGRESS.md`, trạng thái đầu file) | Ghi nhận 04/12; phiên này không chạy lại; HLR raw và snapshot app thật hiện thiếu |

Audit `docs/AUDIT.md` cập nhật 06/12. Nhiều phát hiện UI/logic lúc đó đã được sửa theo các mục sau trong `mobile/PROGRESS.md`: lỗi gọi component có hooks như hàm, placeholder tìm kiếm, nút vô hiệu, bookmark migration không gắn UID, timeout/401, race/unmount; các bước 3C–3D bổ sung arrange sentence, gợi ý fill blank, đọc hiểu và lịch sử. Server đã thêm system instruction tiếng Anh và có test; `/predict`/`/recommend` đã tích hợp; seed mới giữ `reviewed:true`. Báo cáo này dùng code và progress mới hơn, không mặc định rằng mọi dòng trong audit cũ còn là lỗi hiện hành.

Các rủi ro còn có bằng chứng hiện tại:

- ML loader app chấp nhận snapshot khi manifest thiếu và không kiểm tra hash/số user/số dòng đầy đủ; dữ liệu thiếu trường có thể bị điền 0. Audit D nêu đây là lỗi xác thực đầu vào huấn luyện (`ml-service/data.py:88`; `docs/AUDIT.md`, mục D). Cần sửa trước khi dùng snapshot app thật.
- Ghi attempt đọc toàn collection attempts trong transaction để tính lịch sử, nên chi phí tăng theo số lượt; `/attempts` dùng auto-ID nên retry sau commit có thể tạo attempt trùng. Đây là phát hiện audit B chưa có bằng chứng đã được sửa (`server/src/services/attempts.service.ts:155`, `:231`; `docs/AUDIT.md`, mục B).
- Không có retention/TTL được thấy cho attempts/predictions; `/words/progress` đọc toàn collection và `/recommend` ghi prediction mới; audit C ghi rủi ro tăng dữ liệu/chi phí (`attempts.service.ts:355`, `recommend.routes.ts:58`).
- API `/stats` còn trong hợp đồng hướng dẫn nhưng không được mount trong `server/src/app.ts:24-45` và audit không tìm thấy route; đang thiếu nếu vẫn yêu cầu.
- `ml-service/app/schemas.py` không giới hạn độ dài ID, chấp nhận list rỗng; endpoint ML trong code không có lớp auth/rate limit. Hiện README mô tả Uvicorn chạy local. Cần harden trước khi public.
- `docs/AUDIT.md` nêu test tích hợp `/recommend` từng phụ thuộc `ML_SERVICE_URL` từ môi trường; test cần cấu hình cô lập. Báo cáo không chạy lại test.

Về bảo mật: API nghiệp vụ đặt `requireAuth`; body mới được validate bằng Zod; chat rate limit và giới hạn message 4.000 ký tự; practice có rate limit; placement giới hạn 3 lần/giờ/UID. Firestore Rules chặn client write. `.env` bị ignore và không đưa key vào báo cáo. HANDOFF còn việc chủ dự án kiểm tra/revoke key Gemini cũ từng có trong lịch sử; audit ghi nhận chuỗi key-shaped trong lịch sử Git nhưng chưa xác minh hiệu lực, vì vậy không in bất cứ giá trị nào. Quyền xóa account/dữ liệu toàn UID và chính sách retention/consent đầy đủ chưa thấy API; cần xác minh yêu cầu quyền riêng tư trước phát hành (`server/src/middleware/auth.middleware.ts`, `chat.routes.ts:23`, `placement-rate-limit.ts`, `firestore.rules`, `HANDOFF.md`, mục 3).

## 8. Quy trình phát triển và trạng thái nhánh

Repo làm theo các phần nhỏ, mỗi mảng có `PROGRESS.md`; handoff ghi quyết định, trạng thái và rủi ro. Pipeline ML ghi nhận E1 baseline → E2 feature engineering → E3 tuning và so sánh LR/XGBoost → E3b model tương thích app → FastAPI `/predict`; tích hợp sau đó nối `/recommend`. Các nguyên tắc chia user/split cố định và không chọn tham số bằng test được ghi trong `AGENTS.md` và `ml-service/PROGRESS.md`.

Tại thời điểm lập báo cáo, nhánh là `feat/integration`, HEAD `f911fcb`; `main` dừng tại `290454f`, có **95 commit** từ `main..HEAD` chưa merge. `HANDOFF.md` mục 1 cũng ghi các thay đổi tích hợp chưa vào `main`. Đây là trạng thái nhánh, không phải khẳng định chất lượng merge. Không có lệnh chạy lại thí nghiệm trong báo cáo này; danh sách lệnh nằm ở phụ lục.

**Tiến độ ghi nhận:** mục 6–8 [XONG].

## 9. Danh sách còn thiếu / cần làm

Đề cương ký không có trong repo, vì vậy chưa thể xác nhận các mục nào bắt buộc theo từng chương. Bảng sau là phần còn thiếu/rủi ro đối chiếu với code, handoff và audit; mức ưu tiên/công sức là đề xuất cho kế hoạch tiếp theo, không phải ước lượng giờ.

| Nhóm | Việc còn thiếu / bằng chứng | Ưu tiên | Công sức |
|---|---|---|---|
| Đối chiếu đề cương | Tìm/đưa đề cương ký vào nguồn được phép rồi lập checklist nghiệm thu; repo không có `De_cuong_DACN2*.docx` | Cao | Nhỏ |
| Thiết bị/Firebase | Thử auth, onboarding skip/placement, sessions, notification, chat, game trên Android/iOS; xác nhận seed/runtime với Firebase thật. Các progress ghi chưa thử thiết bị/production | Cao | Vừa |
| Chức năng thống kê | Quyết định `/stats` còn bắt buộc hay không; route được ghi trong hợp đồng nhưng không có trong `app.ts` | Trung bình | Vừa |
| Dữ liệu ML app | Thu attempts có consent, export snapshot app thật có manifest, xác minh dữ liệu/split; hiện chỉ có Duolingo và mock app, không có source=app thật (`README.md:104-110`, `ml-service/PROGRESS.md`) | Cao | Lớn |
| ML đánh giá | Đánh giá trên người dùng LixiLearn, hiệu chỉnh xác suất/threshold phù hợp, nhiều seed hoặc snapshot độc lập, baseline đơn giản và kiểm tra drift; hiện chỉ một seed/split và nhãn proxy | Cao | Lớn |
| ML vận hành | Thêm giám sát chất lượng/phiên bản, lịch đánh giá và quy trình huấn luyện lại; chưa thấy online evaluation hoặc pipeline retraining | Trung bình | Lớn |
| ML snapshot integrity | Bắt buộc manifest, kiểm tra hash/schema/row/user counts và invariant train/serve trước huấn luyện; audit D xác nhận kiểm tra còn thiếu | Cao | Vừa |
| Nội dung grammar | Chủ dự án duyệt `server/content/review-vi.md` và 104 câu/đáp án; PROGRESS nêu bốn ngữ cảnh cần xem lại | Cao | Vừa |
| Placement bank | Chủ dự án duyệt mẫu `server/content/review-placement.md` và JSON; bank chưa gắn reviewed, chưa seed Firebase thật | Cao | Vừa |
| Oxford | Bổ sung nghĩa tiếng Việt nếu yêu cầu; xác minh giấy phép tái phân phối trước phát hành. Hiện 5.946 mục tiếng Anh; license chưa xác nhận (`HANDOFF.md:86`; `AGENTS.md`, nguồn nội dung) | Cao | Lớn |
| Hiệu năng attempts | Tránh đọc toàn bộ attempts mỗi transaction; thiết kế aggregate/counter cần được duyệt vì thay đổi schema | Trung bình | Lớn |
| Idempotency | Thêm request ID/dedupe cho attempts và review để retry không nhân đôi; session đã hỗ trợ ID retry nhưng attempt hiện tạo auto-ID | Trung bình | Vừa |
| Retention | Chốt thời gian lưu attempts/predictions/chat/placement và cơ chế xóa/TTL; hiện audit không thấy retention | Cao | Vừa |
| ML API hardening | Chốt max length ID, xử lý list rỗng/body size và kiểm soát truy cập/rate limit nếu service không chỉ bind local; thay validation cần ghi nhận hợp đồng | Trung bình | Nhỏ |
| Dependency/deprecation | Xác minh dependency mobile ít dùng và lệch phiên bản `react-test-renderer`/React được ghi trong audit; gỡ hoặc đồng bộ sau khi kiểm tra lockfile. `/api/history` còn để tương thích nhưng được đánh dấu deprecated (`docs/AUDIT.md:32`; `server/src/routes/history.routes.ts:41`) | Thấp | Nhỏ |
| Riêng tư/consent | Rà thông báo consent, mục đích/retention, thu hồi consent và xóa tài khoản cùng toàn bộ dữ liệu; hiện chưa thấy luồng xóa toàn UID | Cao | Lớn |
| Git secret history | Kiểm tra/thu hồi key cũ nếu còn hiệu lực; HANDOFF còn việc owner xử lý key Gemini cũ. Không đưa secret vào tài liệu hoặc commit | Cao | Nhỏ |
| Tài liệu và phát hành | Đồng bộ mô tả Expo/FastAPI ở `AGENTS.md`, bước tiếp theo ML PROGRESS và kết luận `comparison.md`; kiểm tra hướng dẫn, chuẩn bị deploy/demo/video. Chưa có bằng chứng deploy production | Trung bình | Vừa |
| Chất lượng/test | Cô lập ML service trong test fallback; bổ sung test cho loader snapshot và test UI/device; audit nêu một số module/end-to-end chưa được kiểm chứng runtime | Trung bình | Vừa |

### Câu hỏi hội đồng có thể đặt và bằng chứng hiện có

| Câu hỏi | Câu trả lời có thể chứng minh | Bằng chứng |
|---|---|---|
| Nhãn dự đoán là gì? Có phải kết quả đúng/sai thật không? | Duolingo dùng `p_recall >= 0.8`; đó là proxy HLR. App định nghĩa `correct`, nhưng chưa có dữ liệu app thật để đánh giá | `config.py`, `data.py`, `ml-service/results/baseline/runs/20261204T091502494822Z_duolingo/metrics.json`, `ml-service/PROGRESS.md` |
| Có rò rỉ dữ liệu giữa train/test không? | Split theo user ID, file split lưu cố định; E3 GroupKFold chỉ trên train; test không dùng để tuning | `data.py:198-260`, `ml-service/splits/duolingo.json`, `ml-service/train_tuned.py`, `test_pipeline_contract.py` |
| Tại sao không kết luận model tốt từ F1 dương/accuracy? | Nhãn dương ~85%; mốc luôn đoán dương cũng accuracy 0.8550, F1 dương 0.9218; F1 âm của E3 chỉ 0.0244 ở threshold 0.5 | `ml-service/results/comparison.md`, `comparison.csv` |
| Vì sao chọn RF E3b? | Không cần hai cột language mà app không có, chia sẻ features train/serve, E3b gần E3; không có paired evidence E3 vượt XGBoost | `ml-service/train_tuned_app.py`, `features.py`, `comparison.md`, `comparison_pairs.csv` |
| ML được dùng thế nào trong app? | Xếp hạng từ đến hạn, thấp hơn trước; lỗi model quay về SRS; không coi score là xác suất đã hiệu chỉnh | `recommend.routes.ts`, `ml.service.ts`, `ml-service/README.md` |
| Kết quả đã xác nhận trên người dùng app chưa? | Chưa; chỉ có Duolingo thật theo artifacts và app mock; chưa có snapshot app thật | `experiments.csv`, `README.md:104-110`, `ml-service/PROGRESS.md` |

## 10. Phụ lục

### Bằng chứng nhanh

| Nhận định | File/số liệu |
|---|---|
| Mobile dùng Expo SDK 54 | `README.md:6-10`, `mobile/PROGRESS.md` phần đầu |
| Server xác thực ID token và dữ liệu học qua API | `server/src/middleware/auth.middleware.ts`, `server/firestore.rules`, `mobile/services/auth-request.ts` |
| Có SRS và attempt history trước lượt | `server/src/services/srs.ts`, `attempt-features.ts`, `attempts.service.ts` |
| Placement bank đã seed/validate trên Emulator | `server/PROGRESS.md`, phần cuối: 160 câu/40 passage; 28 suites/115 tests |
| RF E3 tăng ROC/PR so E2 nhưng lớp âm yếu | `ml-service/results/comparison.md`, `comparison.csv`, `comparison_pairs.csv` |
| RF E3b đang được API nạp | `ml-service/app/predictor.py`, `app/main.py`, `server/src/services/ml.service.ts` |
| /recommend có SRS fallback và lưu predictions | `server/src/routes/recommend.routes.ts`, `server/src/services/ml.service.ts` |
| Chưa có dữ liệu app thật | app runs trong `ml-service/results/experiments.csv` là `mock=true`; `README.md:104-110` |
| Còn rủi ro audit | `docs/AUDIT.md` (cập nhật 06/12), đối chiếu các fix trong PROGRESS đến 08/12 |
| Branch hiện chưa merge vào main | `git log main..HEAD`; `HANDOFF.md:24` |

### Lệnh chạy lại thí nghiệm (chỉ liệt kê, không chạy)

Từ `ml-service/` (cần dữ liệu/model dependencies; các lệnh huấn luyện có thể tốn tài nguyên):

```powershell
python train_baseline.py --source duolingo
python train_feature_engineering.py
python train_tuned.py
python train_tuned_app.py
python train_classical_models.py
python compare.py
python -m pytest -q
python export_snapshot.py
```

`train_baseline.py --source app` chỉ phù hợp khi có snapshot app; lệnh `generate_mock_logs.py`/`--source app` tạo dữ liệu giả để smoke test, không dùng làm kết quả. Export cần Firestore Emulator và Firebase Admin ADC. API chạy từ `ml-service/` bằng `uvicorn app.main:app --port 8000` (`ml-service/README.md`).

Từ `server/`: `npm run typecheck`; `npm run validate:content`; `npm run validate:placement`; để chạy `npm test` cần bật Auth/Firestore Emulator như `server/README.md`. Từ `mobile/`: `npx tsc --noEmit`; `npx jest --runInBand`. Những lệnh này không được chạy trong phiên lập báo cáo.

### File trọng yếu

- Mobile: `mobile/app/`, `mobile/services/api.ts`, `mobile/services/firebase.ts`, `mobile/data/tenses.ts`, `mobile/data/vocabularyQuestions.ts`, `mobile/components/game/GameEngine.tsx`.
- Server: `server/src/app.ts`, `middleware/auth.middleware.ts`, `services/srs.ts`, `attempt-features.ts`, `attempts.service.ts`, `routes/recommend.routes.ts`, `firestore.rules`, `scripts/seed.ts`, `content/grammar/`, `content/placement/`.
- ML: `ml-service/data.py`, `features.py`, `train_*.py`, `compare.py`, `ml-service/splits/duolingo.json`, `ml-service/results/comparison.md`, `ml-service/results/comparison.csv`, `ml-service/results/comparison_pairs.csv`, `app/main.py`, `app/predictor.py`, `app/schemas.py`.
- Trạng thái dự án: `AGENTS.md`, `HANDOFF.md`, `mobile/PROGRESS.md`, `server/PROGRESS.md`, `ml-service/PROGRESS.md`, `docs/AUDIT.md`.

## Kết luận trạng thái

- Mục 1–10: **[XONG]** theo nội dung có thể kiểm chứng từ repository và artifacts hiện có.
- **Chưa kiểm chứng:** so sánh với đề cương đã ký (không có file trong repo); Firebase production/seed production; chạy trên điện thoại thật; Gemini key/runtime; dữ liệu thật `source=app`; kích thước file HLR gốc; đơn vị `delta` Duolingo; deploy và kiểm tra tải thực tế. Các mục này không được suy đoán hoặc thay bằng kết quả mock.
- **Đường dẫn báo cáo:** `docs/PROJECT_REPORT.md`.
