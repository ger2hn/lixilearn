# LixiLearn - HANDOFF (toàn cảnh dự án)

Chỉ chủ dự án hoặc agent "Tích hợp" được sửa file này. Ba agent song song (mobile, server, ml-service)
chỉ ghi vào PROGRESS.md của thư mục mình. Ngoại lệ: AI sắp bị thay giữa chừng được phép cập nhật
file này trước khi dừng.

Cập nhật lần cuối: 08/12/2026

## 1. Trạng thái hiện tại

| Hạng mục | Agent | Nhánh | Trạng thái | Ghi chú |
|---|---|---|---|---|
| Giai đoạn 0: dọn dẹp repo | Copilot | main | [x] xong | Đã hoàn tất; các nhánh tính năng cũ đã được tích hợp vào `main`. |
| /mobile | Copilot | feat/mobile | [x] xong | Expo SDK 54; xem mobile/PROGRESS.md. Các sửa đổi tích hợp mới nằm trên `feat/integration`. |
| /server | Copilot | feat/server | [x] xong | ML `/predict` đã tích hợp vào `/recommend`; 50 test Emulator pass, 0 skipped. |
| /ml-service (E1, E2, E3, E3b + so sánh mô hình) | Copilot | feat/ml | [x] xong | Pipeline hoàn tất; không sửa `/ml-service` trong giai đoạn tích hợp này. |
| ml-service FastAPI /predict | Copilot | feat/ml | [x] xong | Dùng `rf_tuned_app`; xem ml-service/PROGRESS.md. |
| Tích hợp local | Codex | feat/integration | [~] Phần I–J xong, dừng chờ chủ dự án | I sửa placement (server Emulator 27 suites/112 tests); J sửa route roadmap, refresh khi focus, chat cache theo UID (mobile Jest 17 suites/45 tests). Mobile tsc pass; chưa thử thiết bị. |
| K: shared user data | Codex | feat/integration | [x] implementation complete, owner review pending | UID-scoped Firestore APIs, mobile sync/cache and Emulator verification: 27 suites, 114 tests, 0 skipped. Device/browser and real Firebase/Gemini not tested. |
| L: placement question bank | Codex | feat/integration | [x] implementation complete, owner review pending | Static bank: 160 questions/40 passages, validation pass; Emulator 27 suites/113 tests, 0 skipped. No real Firebase seed or device review. See `server/content/review-placement.md`. |
| M: onboarding redirect loop | Codex | feat/integration | [x] code fixed, device verification pending | Redirect effects now use stable primitive dependencies and route-target guards; mobile tsc and Jest 18 suites/54 tests pass. Skip/completed flows were tested at helper level, not on a physical device. |
| Thu dữ liệu người dùng thử | bạn | - | [ ] chưa làm | Mục tiêu 20 đến 50 người |
| Chạy E1 chính thức trên snapshot | - | - | [ ] chưa làm | |

Ký hiệu: [ ] chưa làm, [~] đang làm, [x] xong.

Worktree hiện ở `feat/integration`; `main` dừng tại `290454f`. Các commit tích hợp sau mốc đó chưa được merge.



## 2. Quyết định đã chốt (không đổi nếu chưa hỏi chủ dự án)

- Phạm vi: FE, BE, DB, ML. Bỏ Gamification (XP, bảng xếp hạng) và chấm phát âm. Streak/nhắc giờ giữ nguyên ở tab Hẹn giờ.
- Ưu tiên P0: Auth, Từ vựng + SRS + Flashcard, Game Engine + ghi log, RF. P1: Ngữ pháp, AI Mentor, thống kê. P2: còn lại.
- Pipeline ML đã mở rộng từ RF Baseline (E1) sang Feature Engineering (E2), Hyperparameter Tuning (E3) và so sánh Logistic Regression/XGBoost trên cùng mẫu và split.
- Mô hình dùng cho `/predict` là `rf_tuned_app` (RF tuned, bỏ hai cột ngôn ngữ vì app không có); chỉ dùng để xếp hạng, không dùng như xác suất tuyệt đối.
- Cấu trúc thư mục phẳng: /mobile /server /ml-service /design. Luật chung ở AGENTS.md.
- Backend Node.js + TypeScript (Express) đã được chủ dự án xác nhận và triển khai.
- Mobile chỉ dùng Firebase cho đăng nhập; mọi dữ liệu học tập đi qua server để log `attempts` sạch.
- Nhãn ML = `correct` (app). Duolingo: recalled = p_recall >= ngưỡng (đề xuất 0.8, chốt sau khi xem phân bố).
- Chia train/test theo user_id; cả 3 phiên bản RF dùng cùng snapshot và cùng split.
- wordId phải cố định (gán bằng script ở Giai đoạn 0).
- Chạy song song bằng git worktree, mỗi agent một thư mục và một nhánh.
- Firebase project Spark đã được chủ dự án tạo cho chạy local. Trong lần kiểm tra này không có `server/.env`/credentials thực; không kết nối Firebase thật. Emulator chỉ dùng cho kiểm thử cục bộ và automation. Thiếu Gemini key phải giữ fallback thân thiện.

## 3. Việc của chủ dự án (agent không làm được)

- [ ] Revoke Gemini API key cũ trên Google AI Studio (từng nằm trong app/(tabs)/chat.tsx)
- [x] Xác nhận backend dùng Node.js/Express
- [ ] Báo TS. Nguyễn Đức Hiền việc bỏ Gamification và chấm phát âm (có trong đề cương đã ký)
- [x] Tạo Firebase project Spark cho chạy local
- [ ] Cấu hình credentials thật bên ngoài repository khi cần chạy kiểm chứng Firebase thật
- [ ] Tạo Gemini key mới nếu cần dùng Lixi AI thật
- [ ] Duyệt tay nội dung ngữ pháp (cờ `reviewed: false`)
- [ ] Lên danh sách và hẹn ngày phát bản thử cho người dùng (dự kiến tuần 11)
- [ ] Đọc lại các chỗ dễ sai trước khi merge: SRS, transaction và các trường "trước lượt" của attempt, Security Rules, tạo nhãn và chia theo user trong data.py

## 4. Mốc thời gian (đề cương ký 06/10/2026, tuần 18 sát Tết 06/02/2027)

| Tuần | Mục tiêu |
|---|---|
| 9 | Giai đoạn 0 |
| 10 | 3 agent song song |
| 11 | Game Engine + log, tích hợp, phát bản thử |
| 12 đến 13 | Thu dữ liệu, P1, /predict |
| 14 | Đóng băng snapshot, chạy E1 chính thức |
| 15 | Kiểm thử, E2/E3 nếu kịp |
| 16 đến 18 | Báo cáo, bảo vệ |

## 5. Vấn đề mở và rủi ro

- (08/12/2026) Placement no longer depends on Gemini. The 160 authored bank questions are intentionally not marked reviewed; owner should inspect `server/content/review-placement.md` and the JSON bank before any Firebase-real seed. Emulator seed and APIs pass. The profile history view and onboarding skip/completion routes still need device verification.

- (07/12/2026) Live Gemini placement: 4 cấp sinh đủ; hai lượt B1 trong batch song song trả HTTP 503 upstream. Gọi riêng B1 sau đó sinh được 4 câu. Cần theo dõi độ ổn định Gemini khi chạy đồng thời; app hiện báo mã AI unavailable thay vì lỗi server chung.
- (07/12/2026) Expo Router khai báo `/roadmaps` là URL cho `app/roadmaps/index.tsx`; các link `/roadmaps/index` bị ép `as Href`, nên không được compiler bắt. Chat history hiện có cache cục bộ theo UID; Phần K cần chuyển lịch sử thành nguồn Firebase dùng chung web/điện thoại.

- Ít người dùng thử thì dữ liệu app nghèo: đã có Duolingo bổ sung, đánh giá GroupKFold, báo cáo riêng `source = app`.
- (04/12/2026) Kết quả ML dùng nhãn proxy `p_recall >= 0.8`, không phải đúng/sai quan sát trực tiếp; lớp dương lệch khoảng 85%. Nền chỉ có 3 đặc trưng thô (`delta`, `history_seen`, `history_correct`) cùng các biến dẫn xuất; E3 tìm kiếm trên mẫu train con 10.000 dòng theo average precision. Mỗi mô hình chỉ có một seed. F1 lớp âm thấp, nhất là E3/Logistic Regression/XGBoost tại ngưỡng 0.5; so sánh paired bootstrap chưa phân biệt E3 và XGBoost ổn định.
- Mô hình được huấn luyện từ người dùng Duolingo; xác suất chưa hiệu chỉnh cho người dùng app. ROC-AUC khoảng 0.61 và F1 lớp âm rất thấp, nên chỉ dùng xác suất để xếp hạng nội dung.
- Tích hợp `/recommend` mới được xác minh bằng Firebase Emulator; chưa kiểm chứng với Firebase project hoặc dữ liệu người dùng thật.
- Timer notifications đã được kiểm tra bằng TypeScript và test mapping weekday, nhưng chưa chạy trên điện thoại thật/Expo Go.
- Tài khoản mới không có review đến hạn vì bookmark khởi tạo `dueAt: null`; cần chờ SRS hoặc dùng tài khoản test riêng để kiểm tra flashcard ngay.
- Bookmark ở màn chi tiết từ đã nối với API hiện tại trong Giai đoạn 1; mục này đã xử lý.
- Step 5: exporter kết nối Emulator sau khi cấp ADC tạm nhưng không có attempts nên không tạo snapshot. `train_baseline.py --source app` chỉ được smoke-test trong bản sao tạm với dữ liệu `mock=true`; không có kết quả thực nghiệm và không giữ model/artifacts. `ml-service/PROGRESS.md` vẫn ghi exporter chưa chạy vì `/ml-service` được giữ chỉ đọc.
- `ml-service/export_snapshot.py` dùng Firebase Admin ADC; cần credentials runtime để khởi tạo client ngay cả khi trỏ Emulator. Chưa kiểm thử exporter trên Firebase thật.
- Giai đoạn 2D đã thêm trường tùy chọn `promptVi`, `explanationVi`, `sentenceVi` vào câu grammar và phản hồi `/questions`; câu cũ vẫn tương thích. 104 câu đã dịch, nhưng cần chủ dự án duyệt `server/content/review-vi.md` trước seed Firebase thật. Oxford (5.946 mục) và câu trả lời AI vẫn giữ tiếng Anh.
- Ba câu nguồn grammar cần duyệt về cách dùng: `q_7274e8a10ee9df50e84a` (vị trí “just”), `q_8b87d9c28f77aac5f610` (“just now” với Present Continuous), `q_022653b05b88106231d0` (“since dawn before” trong Past Perfect Continuous). Không sửa tiếng Anh nguồn hoặc đáp án.
- Một ngữ cảnh khác thường cần xem xét: `q_343bd4f9523626ad199b` (`present_simple.json`), học sinh chuẩn bị bữa tối trước bữa sáng; cấu trúc và đáp án chưa bị sửa.
- (06/12/2026) Phần 3D (`POST /api/practice/generate`, `GET /api/history`, đọc hiểu, báo câu sai cục bộ) mới được kiểm thử bằng mock Gemini và Firebase Emulator; chưa kiểm chứng với `GEMINI_API_KEY` thật và chưa chạy thử trên điện thoại thật.

- (07/12/2026) Phần C thêm session snapshot cho bộ câu hỏi; attempts/SRS vẫn độc lập. Kiểm chứng qua Emulator gồm Rules, UID isolation, replay và delete. UI chưa được thử trên thiết bị thật.
- (07/12/2026) Phần G mobile đã qua tsc/Jest nhưng chưa chạy trên thiết bị/Gemini thật. Phần H bổ sung trang quản lý/mở lộ trình sau placement; thiết bị thật và Gemini thật vẫn chưa được kiểm chứng.


- (2026-12-07) Part D assigns 5,946 Oxford words to four internal relative levels; these are heuristic rankings, not official CEFR labels. Progress/unlocks derive from sessions at an 80% threshold. Device flow and real Gemini key are unverified.
- (2026-12-07) Part E verified session DELETE against the Firebase Emulator: the server route removes the session and returns 204. The client path and ID were correct; the reported failure could not be reproduced in a device UI, and missing success confirmation was the verifiable UX issue. Removed the two static Grammar percentages; the Timer chart is real data and remains.
- (2026-12-07) Part F stores onboarding and placement answers under the authenticated user's document tree; placement scores stay outside attempts/SRS. Roadmap refs are checked against supplied vocabulary topics and Firestore grammar lessons; rules still deny client writes. Emulator passed 27 suites/108 tests. No Firebase-real or live-Gemini verification.
- (2026-12-07) Part G connects the F endpoints to mobile onboarding, server-scored placement, Vietnamese result explanations and roadmap draft/save. Vocabulary refs are grouped locally by letter and level; Jest covers the onboarding gate, vocabulary catalog and result summary. Device and live-Gemini flows remain unverified.

- (07/12/2026) Part K moves user chat, grammar bookmarks, reports, reminder settings, grammar completion flags and generated practice snapshots under users/{uid}. Emulator verified UID isolation, validation, chat persistence/pagination/delete; global legacy reminder and vocabulary keys were not migrated because they do not identify an owner.

## 6. Nhật ký phiên (thêm dòng mới ở TRÊN CÙNG)

- (08/12/2026) Parts L and M completed on `feat/integration`: placement now uses the seeded static question bank, returns UID-scoped history, and keeps answers private; onboarding/auth redirects are idempotent. Server validation/typecheck pass, Firebase Emulator 27 suites/113 tests/0 skipped; mobile tsc and Jest 18 suites/54 tests pass. Physical-device flows and Firebase-real seed were not run. Commits: M `5800958`, `47d7908`; L server `3341e45`, `84d5b2d`, `2346736`; L mobile `9a8a7b0`, `de98165`; docs `3d90054`.

- (07/12/2026) Part K completed pending owner review. Server typecheck; Emulator 27 suites/114 tests, 0 skipped; mobile tsc and Jest 17 suites/45 tests. Web/device and live service checks remain outstanding.

| 07/12/2026 | Codex | Phần J: sửa `/roadmaps/index` sang route canonical `/roadmaps`, tải lại roadmaps khi focus/kéo refresh, lưu chat cục bộ theo UID và xóa khi đăng xuất. Mobile TypeScript pass; Jest 17 suites/45 tests pass. | Dừng chờ chủ dự án duyệt rồi mới làm Phần K. Chat còn lưu local đến khi chuyển Firebase ở K. |
| 07/12/2026 | Codex | Phần I: sửa placement theo generation từng cấp, retry bù, nhận 15–20 câu với tối thiểu 3/cấp; lỗi AI/Firestore có mã riêng. Live: 4 cấp pass, B1 503 hai lần trong batch rồi riêng lẻ thành công. Server Emulator 27 suites/112 tests, mobile Jest 15 suites/41 tests, 0 skipped. | Dừng chờ chủ dự án duyệt rồi mới làm Phần J. |

| Ngày | Agent/AI | Việc đã làm | Việc còn dở / bước tiếp |
|---|---|---|---|
| 07/12/2026 | Codex | Part H: roadmap overview and archived plans, step completion with rollback, activation/rename/archive/delete, navigation to vocabulary/grammar practice, creation from AI/template, Review menu entry and Chat roadmap save/open; mobile tsc and Jest 15 suites/41 tests pass; server Emulator 27 suites/108 tests pass, all 0 skipped. | Awaiting owner review; physical-device and live-Gemini flows remain unverified. |
| 07/12/2026 | Codex | Part G: mobile onboarding intro/goals, placement test and result flow, local Oxford topic catalog, roadmap draft/save, API mocks; `npx tsc --noEmit` pass and Jest 14 suites/37 tests pass, 0 skipped. | Part H now opens saved roadmaps; device/Gemini verification remains pending. |
| 07/12/2026 | Codex | Part F: onboarding, private placement assessment, AI/template roadmap draft and CRUD, and chat roadmap intent. `npm run typecheck` pass; Firebase Emulator 27 suites/108 tests pass, 0 skipped. | Awaiting owner review; no Firebase-real/live-Gemini test. |
| 07/12/2026 | Codex | Part E committed: added tested session-delete result handling and Vietnamese feedback; removed fake Grammar progress bars/styles. `npx tsc --noEmit`, mobile Jest 13 suites/34 tests, Firebase Emulator 21 suites/85 tests pass, 0 skipped. | No device-level repro; review the confirmation flow on a device. |
| 07/12/2026 | Codex | Part D implemented: four internal levels for 5,946 Oxford words, 80% progression, fresh sets by topic/level, higher-level Gemini path; mobile Jest 12 suites/32 tests, server typecheck, Emulator 21 suites/85 tests pass, 0 skipped. | Awaiting owner review/device check; vocabulary levels are heuristic, not official CEFR. |
| 07/12/2026 | Codex | Hoàn thành code Phần C: API /sessions, lịch sử bộ câu hỏi trên tab Ôn tập, snapshot/replay/delete và ưu tiên câu mới; mobile 11 suites/30 tests, server Emulator 20 suites/79 tests đều pass, 0 skipped. | Chờ chủ dự án xem xét Phần C và kiểm tra UI trên thiết bị; chưa bắt đầu Phần D. |
| 06/12/2026 | Antigravity | Hoàn thành Phần 3D (server + mobile): hoàn thiện `POST /api/practice/generate`, `GET /api/history`, kiểm tra tự động câu AI, lưu `generatedQuestions`/`generatedPassages`, `itemSource` trên `attempts`, UI "AI tạo đề" + đọc hiểu + "Báo câu sai" ở Ôn tập/Game và Lịch sử làm bài ở Profile. Server: `typecheck` pass, 18 suites/72 tests Emulator pass (0 skipped). Mobile: `tsc --noEmit` pass, 10 suites/26 tests Jest pass (0 skipped). | Chủ dự án thử trên điện thoại thật, kiểm thử với `GEMINI_API_KEY` thật, duyệt `server/content/review-vi.md` và tự chạy seed Firebase thật khi sẵn sàng. |
| 06/12/2026 | Codex | Bổ sung 2C: nút quay lại danh sách từ đã lưu (`d19a41e`). Bổ sung 2D: ba trường bản dịch tùy chọn, 104 câu grammar, 15 mẫu duyệt, UI/mock/test; `validate:content` 13/104, typecheck pass, 13 suites/53 tests Emulator pass, seed Emulator giữ `reviewed:true` và tổng 104 questions/13 lessons. | Chủ dự án đọc `server/content/review-vi.md`, duyệt ba câu nguồn cần rà soát và tự chạy seed Firebase thật sau khi duyệt; thử app trên điện thoại. |
| 06/12/2026 | Codex | Giai đoạn 2B: Việt hóa chuỗi giao diện tập trung, gỡ khối quảng bá và dòng consent Profile; thêm phần Việt hóa song song cho 13 thì và 8 loại câu. Các nhóm nội dung đã commit riêng, nhóm cuối `885ee29`; `npx.cmd tsc --noEmit` và Jest (3 suites, 7 tests) pass. | Chờ người dùng thử UI trên điện thoại. |
| 05/12/2026 | Copilot | Thêm checklist thử tay trên điện thoại vào README (`df06d0b`); tách TimerScreen, thêm quyền/channel/handler, sửa weekday và LogBox (`fdaa7a3`, `67d795d`) | Chờ chủ dự án thử trên thiết bị thật |
| 05/12/2026 | Copilot | Thử ML Step 5: Emulator khởi động và exporter kết nối nhưng không có attempts; app training smoke chạy trong thư mục tạm với `mock=true`, không lưu artifacts vào repo | Cần dữ liệu attempts trên Emulator để export/train snapshot app thật; không sửa `/ml-service` |
| 05/12/2026 | Copilot | Tích hợp Firebase/env, seed, CORS và LAN; thêm recommendations và script kiểm tra tích hợp (`2a18abf`, `945de22`, `a71a806`) | Các commit `feat/integration` chưa merge vào `main`; real Firebase và thiết bị chưa kiểm tra |
| 04/12/2026 | Copilot | Tích hợp server `/recommend` với ML `/predict`; xác minh xác suất khớp direct predict, ghi prediction và SRS fallback trên Emulator; 49 test pass, không skip | Tích hợp/merge nhánh server và kiểm chứng lại khi có Firebase project thật |
| 04/12/2026 | Copilot | Hoàn tất FastAPI `/health` và `/predict` dùng `rf_tuned_app`; thêm TestClient tests, README và dependencies | Tích hợp `/predict` vào luồng `/recommend` khi được giao |
| 04/12/2026 | Copilot | Cập nhật trạng thái và quyết định triển khai FastAPI `/predict` dùng `rf_tuned_app` | Triển khai API, test, cập nhật README và requirements |
| 04/12/2026 | Copilot | Hoàn tất ML E1-E3, so sánh 5 mô hình và báo cáo paired bootstrap; chọn RF E3 làm mục tiêu `/predict` theo đề tài, không tuyên bố vượt trội XGBoost | `/predict` chỉ triển khai khi được giao riêng |
| 03/12/2026 | Claude (lập kế hoạch) | Viết AGENTS.md, PROMPTS.md, HANDOFF.md | Chạy Giai đoạn 0 |

---

## 7. Đổi sang AI khác giữa chừng

**Trước khi dừng AI cũ** (nếu còn hạn mức): bảo nó cập nhật PROGRESS.md thư mục của nó và bảng mục 1 + nhật ký mục 6
ở file này, commit mọi thay đổi dang dở (hoặc `git stash` kèm ghi chú), rồi báo "file nào đang sửa dở".

**Nếu AI cũ hết hạn mức đột ngột:** không sao, AI mới sẽ đối chiếu với lịch sử git như prompt dưới.

**Mở thư mục đúng** (worktree của agent bị thay) và chọn công cụ đọc được AGENTS.md. Với Claude Code tạo
`CLAUDE.md` một dòng `@AGENTS.md`; với Gemini CLI tạo `GEMINI.md` trỏ về AGENTS.md. Không viết luật thứ hai.

**Prompt đầu tiên cho AI mới:**

```
Bạn là agent mới tiếp quản dự án LixiLearn giữa chừng. CHƯA sửa code. Làm theo thứ tự:
1. Đọc AGENTS.md, HANDOFF.md ở gốc repo, rồi PROGRESS.md của thư mục bạn được giao (<mobile|server|ml-service>).
2. Chạy: git status, git log --oneline -30, git diff main...HEAD --stat. Xem các file thay đổi gần nhất.
3. Nếu PROGRESS.md khác với thực tế trong code/git thì tin code/git và báo chỗ lệch.
4. Chạy test hoặc tsc của thư mục bạn để biết hiện đang xanh hay đỏ.
Sau đó báo cho tôi: (a) đã xong gì, (b) đang dở gì và ở file nào, (c) chỗ lệch giữa ghi chép và thực tế,
(d) đề xuất 3 bước tiếp theo theo mục tasks trong prompt đã giao. Chờ tôi duyệt rồi mới làm.
Chỉ được sửa trong thư mục được giao. Hợp đồng API/schema không được tự đổi.
```

Sau khi AI mới nhận việc, dán lại phần nhiệm vụ còn lại của thư mục đó từ PROMPTS.md (bỏ các bước đã xong).
