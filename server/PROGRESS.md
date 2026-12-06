# PROGRESS - server

Cập nhật lần cuối: 2026-12-06 bởi Codex   Nhánh: feat/integration

## Trạng thái
`npm run typecheck` pass; lần xác minh Giai đoạn 2D: 53/53 test pass với Auth/Firestore Emulator bật, 0 skipped.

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
- Chưa có bước nào dở dang.

## Chưa làm
- Không còn bước nào trong phạm vi được giao.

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
1. Chủ dự án thử các luồng trên điện thoại bằng tài khoản Firebase thử theo checklist trong README gốc.
2. Khi sẵn sàng, xác minh API với cấu hình Firebase thật; không đưa credentials vào repository.
