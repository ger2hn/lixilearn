# PROGRESS - server

Cập nhật lần cuối: 2026-12-06 bởi Antigravity   Nhánh: feat/integration

## Trạng thái
`npm run typecheck` pass; xác minh Phần B trên Auth/Firestore Emulator: **18 files, 75/75 tests pass, 0 skipped** (`FIREBASE_PROJECT_ID=demo-lixilearn`, `RUN_FIRESTORE_INTEGRATION=true`).

## Đã xong
- [x] Bước 1: khởi tạo Express + TypeScript, env, cấu hình Firebase Emulator, `/health`, Vitest và README hướng dẫn chạy (commit của bước này).
- [x] Bước 2: Firebase Admin/Auth Emulator, Bearer token middleware và GET/PUT `/api/me` (commit `f7c86ac`).
- [x] Bước 3: SM-2 thuần, test trước khi viết service, quality 0–5, ease tối thiểu 1.3, reset và dueAt (commit `4a6bf48`).
- [x] Bước 4: review, attempts, progress và bookmark; `POST /api/attempts` phân biệt question/word, question phải tồn tại và không cập nhật progress, word cập nhật SM-2 cùng đúng một attempt trong transaction; trường lịch sử lấy từ trạng thái trước lượt.
- [x] Bước 5: sinh 13 lesson grammar nguyên bản, 104 câu (8/bài), validate, seed idempotent và GET `/api/lessons`, `/api/questions`; filter rỗng được hiểu là không lọc; Oxford content bỏ theo quyết định chủ dự án.
- [x] Bước 6: `/api/chat` proxy Gemini có rate limit, `/api/recommend` SRS fallback (commit `c7990a9`).
- [x] Bước 7: Firestore rules, Supertest và test tích hợp Auth/Firestore Emulator (commit `1cf629e`).
- [x] Bước 8: tích hợp ML `/predict` vào `/api/recommend`; xếp hạng xác suất thấp trước, lưu predictions không chặn phản hồi và fallback SRS khi ML unavailable (commit `6642de8`; live emulator check hoàn tất).
- [x] Tích hợp bước 1: cấu hình Firebase Admin theo env, CORS dev, host `0.0.0.0`, seed có cờ `--real`, cập nhật README (commit `2a18abf`).
- [x] Tích hợp bước 3: thêm `scripts/integration-check.ts` và `npm run integration:check`; mặc định Emulator, `--real` bắt buộc cho Firebase thật, test tạo tài khoản tạm và dọn dữ liệu sau chạy (commit `a71a806`).

## Đang làm (dở dang)
- Phần F hoàn thành code; chờ chủ dự án xem xét. Chưa kiểm tra Firebase thật hoặc Gemini key thật.

## Chưa làm
- Chưa có hạng mục server nào khác ngoài phần đã giao.

## Giai đoạn 1 (2026-12-06)
- [x] Seed đọc trạng thái câu hỏi hiện có và giữ `reviewed: true` khi nạp lại package; giá trị `reviewed: true` từ nguồn cũng được giữ.
- [x] Gemini request thêm `systemInstruction`: chỉ hỗ trợ học tiếng Anh, từ chối yêu cầu ngoài lề bằng tiếng Việt.
- [x] Xác minh: `npm run typecheck` pass; test Gemini pass (3/3). Đã thêm kiểm tra Emulator cho việc giữ reviewed, nhưng 2 test Firestore bị skip do chưa bật Emulator; không kết nối Firebase thật.

## Vướng mắc / cần chủ dự án quyết định
- Chưa chạy API trên Firebase thật trong phiên này; không có `server/.env` hoặc credentials thực trên máy làm việc.
- Node 22.22.0/`tsx` trên máy gặp `uv_os_get_passwd returned ENOMEM` khi chạy CLI `validate:content` và `seed`; hai lệnh đã chạy thành công với preload tạm chỉ thay `os.userInfo()` trong tiến trình. File preload đã xóa, không đưa vào repository.
- Kiểm tra export ML trên Emulator không có attempts nên không tạo snapshot (xem README gốc/HANDOFF).
- Chủ dự án đã chọn gồm Near Future (13 mục) và bỏ nội dung Oxford.
- Một số lỗi định dạng/mô tả trong `mobile/data/tenses.ts` được giữ nguyên theo yêu cầu không sửa ngoài `/server`; nội dung luyện tập mới được viết độc lập, 0 câu bị loại.

## Bổ sung Giai đoạn 2D (2026-12-06)
- [x] Thêm validator và kiểu tùy chọn `promptVi`, `explanationVi`, `sentenceVi`; endpoint content trả các trường dịch khi có, giữ tương thích câu cũ.
- [x] Dịch đủ 104/104 câu trong 13 gói; trường gốc, đáp án và lựa chọn được giữ nguyên.
- [x] Tạo 15 mẫu trong `content/review-vi.md`; giữ nguyên các câu nguồn có cách dùng chưa tự nhiên để chủ dự án duyệt.
- [x] `npm run validate:content`: 13 gói/104 câu hợp lệ; `npm run typecheck` pass; Emulator test: 13 suites, 53 passed, 0 skipped.
- [x] Seed Emulator hai lần; kiểm tra giữ `reviewed:true`, tổng vẫn 104 câu và 13 bài, không phát sinh document trùng.
- [ ] Chờ chủ dự án duyệt `content/review-vi.md`; chỉ chạy seed Firebase thật sau khi được duyệt.

### Câu nguồn cần chủ dự án duyệt
- `q_7274e8a10ee9df50e84a` (`present_perfect.json`): “My parents ___ English just.” — vị trí `just` ở cuối câu không tự nhiên trong Present Perfect chuẩn.
- `q_8b87d9c28f77aac5f610` (`present_continuous.json`): dùng “just now” với Present Continuous nghe không tự nhiên/không thống nhất với nghĩa đang diễn ra lúc nói.
- `q_022653b05b88106231d0` (`past_perfect_continuous.json`): “had been visiting ... since dawn before the bus came” gượng về nghĩa và kết hợp mốc thời gian.
- `q_343bd4f9523626ad199b` (`present_simple.json`): “The students ___ dinner before breakfast.” đúng cấu trúc nhưng bối cảnh ăn tối trước bữa sáng khác thường; cần duyệt ngữ cảnh, không sửa nguồn.

## Bổ sung Giai đoạn 3D: AI tạo đề và Lịch sử làm bài (2026-12-06)
- [x] Thêm Zod 3 (`^3.25.76`), `practice-schema.ts`, `practice-rate-limit.ts` và cập nhật `gemini.service.ts` (`PRACTICE_SYSTEM_INSTRUCTION`, timeout 20s, parse JSON) (`daa8770`).
- [x] Hoàn thiện `practice-context.ts`, `question-check.ts` (sửa `revealsAnswer` bắt ranh giới dấu câu), `practice.service.ts` (sinh bù 1 lần, lưu `generatedQuestions`/`generatedPassages`, fallback curated) và `POST /api/practice/generate` (`fcd16e8`).
- [x] Sửa lỗi TS `history.service.ts` (`HistoryItem[]` + phân trang `limit + 1`), thêm `GET /api/history` (chỉ đọc attempts của `uid`, `db.getAll` cho `questions`/`generatedQuestions`, tóm tắt 50 lượt gần nhất), hỗ trợ `generatedQuestions` và `itemSource` (`curated` | `ai`) trong `attempts.service.ts` (`eba1371`).
- [x] Thêm route tests (`/api/practice/generate`, `/api/history`), test Emulator `generatedQuestions` cho `attempts` và end-to-end Emulator (`practice-history.emulator.test.ts`: mock Gemini, retry, stable id, fallback khi thiếu key/lỗi/rỗng, rate limit, isolation & cursor `/history`, `firestore.rules` chặn đọc/ghi) (`d068e4d`).
- [x] Cập nhật `AGENTS.md` (ngoại lệ 3D) và `server/README.md` (`b800fc8`).
- [x] Xác minh cuối Bước 2: `npm run typecheck` pass (0 lỗi); `firebase emulators:exec --only auth,firestore --project demo-lixilearn "npm test"` -> **18 files, 72 passed, 0 skipped**.
- [x] Tại thời điểm hoàn tất 3D chưa kiểm chứng Gemini thật/chưa nối mobile; các mục này đã được tiếp tục ở phần sửa đổi sau khi thử bên dưới.

## Sửa đổi sau khi thử - Phần B (2026-12-07)
- [x] Điều tra Gemini thật từng dạng qua `practice.service` + Firestore Emulator. Cả ba dạng trả JSON hợp lệ nhưng root array; filter cũ chỉ chấp nhận `{ questions: [...] }`, làm `fill_blank`/`arrange_sentence` bị loại và fallback. Đã chuẩn hóa root array. Lượt live sau sửa: `multiple_choice` 3/3, `fill_blank` 3/3, `arrange_sentence` 2/3 ban đầu (1 câu `arrange_tokens_mismatch`), sinh bù 1/1; cuối cùng cả ba bộ đều 3/3 câu AI.
- [x] Validator cho phép từ lặp trong `arrange_sentence`, coi `promptVi`/`sentenceVi` là tùy chọn, chỉ bắt buộc `explanationVi`; tách mã đáp án không thuộc lựa chọn và loại JSON/shape, đồng thời log số lượng và lý do loại mà không ghi nội dung câu hoặc key.
- [x] Rate limit đổi thành 6 request/phút/uid; 429 trả mã `PRACTICE_RATE_LIMITED`, `Retry-After` và `retryAfterSeconds`. Retry sinh bù nội bộ không tính thành request mới.
- [x] Test mock từng gameType cho hợp lệ/không hợp lệ/fallback; route test 429 và Gemini JSON sai/`MAX_TOKENS`. `npm run typecheck` pass; Emulator 18 files/75 tests, 0 skipped.
- [ ] Chờ chủ dự án thử trên điện thoại; chưa chạy C/D.

## Quyết định kỹ thuật đã đưa ra
- Dùng Express, TypeScript strict, Vitest và Firebase Admin SDK; cấu hình Emulator theo project `demo-lixilearn`.
- Các thay đổi và lệnh npm chỉ đặt trong `/server`.
- ML client gọi `/predict` theo hợp đồng đã triển khai trong `ml-service`, tối đa 200 mục/lô và timeout 3 giây; lỗi hoặc URL không đặt thì giữ thứ tự SRS với `probability: null`.
- Khi ML khả dụng, `/api/recommend` dùng xác suất chỉ để xếp hạng, ghi prediction bất đồng bộ; không thay đổi cấu trúc phản hồi cho mobile.
- Tạo câu hỏi grammar nguyên bản, dùng `lessonId` trong question theo xác nhận của chủ dự án; mọi câu được tạo có `reviewed: false`.

## Kiểm tra tích hợp ML (04/12/2026)
- Tạo user và 3 tiến độ qua Emulator Auth + `POST /api/review/submit`; đặt `dueAt` cũ trên Firestore Emulator bằng Admin SDK để đưa chúng vào danh sách due.
- `GET /api/recommend` trả 3 mục; xác suất khớp gọi trực tiếp `POST /predict` trong sai số `< 1e-9`, gồm mục có `deltaSeconds: null`. Xác nhận 3 prediction được ghi.
- Dừng ML service rồi gọi lại `GET /api/recommend`: vẫn trả HTTP 200 và cả 3 `probability` là `null` (SRS fallback).
- `npm test` với Auth/Firestore Emulator: 49 passed, 0 skipped; `npm run typecheck`: pass.

## Cách chạy và kiểm tra nhanh
- `npm --prefix server run dev`
- `npm --prefix server run typecheck`
- `npm --prefix server test`
- `npm --prefix server run emulator` (cần cài Java và Firebase CLI)
- Với Emulator đang chạy: đặt `RUN_FIRESTORE_INTEGRATION=true`, `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`, `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`, rồi chạy `npm test`.

## Bước tiếp theo đề xuất
1. Thực hiện Bước 3 (mobile mục 10–12): nối Ôn tập với `POST /api/practice/generate` (kèm đọc hiểu và báo câu sai cục bộ) và Profile với `GET /api/history`.
2. Chủ dự án thử trên điện thoại và kiểm tra với Gemini key thật khi sẵn sàng.


## Phần C: API question sessions (2026-12-07)
- [x] Thêm users/{uid}/sessions/{sessionId}, schema xác thực, route CRUD cho danh sách/chi tiết/kết quả làm lại/xóa; session chỉ chứa tối đa 20 câu và xóa không đụng attempts.
- [x] Giữ /history tương thích và trả header Deprecation: true; cập nhật AGENTS.md và README theo hợp đồng đã duyệt.
- [x] Kiểm tra: npm.cmd run typecheck pass; test route/service thường quy pass; Firebase Emulator chạy toàn bộ 20 suites, 79 tests, 0 skipped, bao gồm kiểm tra Rules và cô lập UID.
- [ ] Chưa kiểm tra tích hợp với Firebase project thật (không cần cho giai đoạn này).

## Part D: topic progress and level-based generation (2026-12-07)
- [x] Added authenticated GET /api/practice/progress; computes best score/completed/next level from sessions with an 80% constant threshold.
- [x] POST /api/practice/generate accepts levels 1-4. Higher levels use Gemini, exclude lower-level prompt duplicates and do not fall back to curated questions on failure.
- [x] Added unit and Emulator coverage for unlocking, no duplicates from lower levels, saved AI level, and UID isolation.
- [x] Verified: npm run typecheck passes; unit mode 16 suites/69 tests pass (5 Emulator suites/16 tests skipped by design); full Firebase Emulator 21 suites/85 tests pass, 0 skipped.
- [ ] Mobile device flow and real Gemini key remain unverified.

## Phần F: onboarding, placement và roadmap (2026-12-07)
- [x] `PUT /api/me/onboarding` validate bằng Zod, lưu vào users/{uid}; `GET /api/me` trả onboarding khi có.
- [x] Placement 20 câu A1–C1, 4 câu/cấp, 9 grammar + 9 vocabulary + 2 reading; đáp án chỉ lưu server. Submit chấm theo ngưỡng 3/4, cập nhật onboarding và không ghi attempts/SRS; giới hạn 3 lượt/giờ/uid.
- [x] Roadmap draft AI/template; lọc ref theo danh mục vocabulary mobile gửi và lesson grammar có thật. CRUD theo UID, tick/untick, active mới archive active cũ; draft chỉ lưu sau POST /roadmaps.
- [x] `/api/chat` giữ luồng thường, intent roadmap trả thêm draft. Rules giữ nguyên vì đã chặn client write trên users subtree.
- [x] Xác minh: `npm run typecheck` pass; Firebase Emulator toàn bộ 27 suites/108 tests pass, 0 skipped.
- [ ] Chưa kiểm tra trên Firebase thật hoặc với Gemini key thật.

## Phần I: sửa lỗi khởi tạo placement (2026-12-07)
- [x] Điều tra `POST /placement/start`: trước đây một lần Gemini cần trả đủ 20 câu đúng schema trong 25 giây; mọi lỗi parse/timeout bị đổi cùng mã 503. Live Gemini thử theo cấp: A1/A2/B2/C1 tạo đủ; cả hai lượt B1 trả HTTP 503; gọi kiểm tra B1 riêng sau đó tạo được 4 câu. Log không chứa key hoặc nội dung câu hỏi.
- [x] Tách generation theo cấp, song song 5 cấp, timeout mỗi lời gọi 20 giây, tối đa 4.096 output tokens/cấp, retry bù một lần khi thiếu hoặc upstream rate-limit/unavailable. Chấp nhận 3–4 câu/cấp; chấm theo tỷ lệ 75%; lỗi AI không đủ câu và lỗi Firestore có mã riêng.
- [x] Mobile phân biệt lỗi tạo bởi AI, hết lượt placement và lỗi lưu; lỗi mạng/timeout dùng thông báo kết nối tương ứng.
- [x] Xác minh: server typecheck pass; Emulator toàn bộ 27 suites/112 tests pass, 0 skipped; mobile `npx tsc --noEmit` pass, Jest 15 suites/41 tests pass.
- [ ] Chưa xác minh trên điện thoại; live Gemini cho thấy HTTP 503 nhất thời ở B1 khi chạy đồng thời, nhưng gọi B1 riêng thành công.

## Part K: shared user-owned data
- [x] Added UID-scoped APIs and Firestore storage for grammar bookmarks, question reports, chat turns/history import/pagination/delete, reminders, grammar completion flags and AI practice set snapshots. Added Zod validation, configurable development CORS via WEB_ORIGINS, schema docs, README and scrubbed example API key values.
- [x] Added Emulator coverage for create/read/delete, validation, UID isolation, chat persistence/pagination and practice set ownership. Verified typecheck and full Emulator suite: 27 suites, 114 tests, 0 skipped.
- [ ] Real Firebase, live Gemini and client device/browser verification remain outstanding.

## Part L: static placement question bank (2026-12-08)
- [x] Replaced Gemini placement generation with a static JSON bank: 32 questions and 8 linked reading passages per level (A1–C1); each level has at least 8 grammar, 8 vocabulary and 16 reading questions, with increasing passage lengths and stable `pb_<level>_<sequence>` IDs.
- [x] Added `npm run validate:placement`, the 15-question manual review sample, idempotent `placementBank` seeding, and explicit Firestore Rules denial for direct client access.
- [x] `POST /placement/start` reads only seeded Firestore bank entries, selects four per level with a grammar/vocab question and a same-passage reading pair, prioritizes the onboarding purpose tag, avoids previously seen items where possible, shuffles choices, and stores answer keys privately. Placement still writes no attempts or SRS.
- [x] Kept 3/hour rate limit and grading thresholds; added UID-scoped GET list/detail with cursor pagination and answer review after submission. Mock mobile uses a small local sample bank and Profile exposes the latest review.
- [x] `npm run validate:placement` passes (160 questions/40 passages); `npm run typecheck` passes; full Firebase Emulator suite passes: 27 suites, 113 tests, 0 skipped, including missing-bank 503, seed idempotency, same-passage pairing, privacy, repeat avoidance, scoring, history pagination/UID isolation, and no attempts/SRS.
- [ ] Real-device profile review and Firebase-real seed remain unverified; seed was run only against Emulator.

## Fix: scope grammar content loading to grammar files (2026-12-08)
- [x] Root cause: `seed.ts` passed the `content` root to a recursive loader. It read 13 grammar JSON files first, then `placement/a1.json` as zero-based package 13; the placement schema is not a grammar package. `simple_past.json` is valid.
- [x] Loader now accepts the grammar directory and reads only direct `*.json` files. Seed and grammar validation pass `content/grammar`; practice already uses that directory. Parse/package validation errors include the grammar filename.
- [x] Added tests proving placement JSON and nested JSON are excluded and malformed grammar package errors name their file.
- [x] Verified typecheck; `validate:content` (13 packages/104 questions); `validate:placement` (160 questions/40 passages); Emulator test suite (28 suites/115 tests/0 skipped); `npm run seed` on Emulator (13 lessons, 104 grammar questions, 160 placement questions).

## Part T: đồng bộ streak học theo UID
- [x] Thêm GET/POST `/api/study-streak`, lưu `users/{uid}/settings/studyStreak` trong transaction, xác thực ngày địa phương theo `tzOffsetMinutes`, tính chuỗi hiện tại/dài nhất và tuần bắt đầu Chủ nhật; cắt ngày hoàn thành về 60 ngày, idempotent.
- [x] Emulator kiểm tra ngày đầu, ngày liên tiếp, bỏ lỡ/reset, bấm lặp, ngày quá cũ/tương lai, UID độc lập, múi giờ gần ranh giới ngày và giới hạn 60 ngày. Không ghi attempts/SRS.
- [x] `npm run typecheck` pass; Firebase Auth/Firestore Emulator: 28 suites, 116 tests, 0 skipped.
- [ ] Chưa kiểm tra với Firebase thật.
