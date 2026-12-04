# PROGRESS - server

Cập nhật lần cuối: 2026-12-04 bởi Copilot   Nhánh: feat/server   Commit mới nhất: xem `git log`

## Trạng thái
Xanh: `npm --prefix server run typecheck` và `npm --prefix server test` đều pass.

## Đã xong
- [x] Bước 1: khởi tạo Express + TypeScript, env, cấu hình Firebase Emulator, `/health`, Vitest và README hướng dẫn chạy (commit của bước này).

## Đang làm (dở dang)
- Chưa có bước nào dở dang.

## Chưa làm
- [ ] Bước 2: Firebase ID token middleware và GET/PUT `/me`.
- [ ] Bước 3: SM-2 và unit test.
- [ ] Bước 4: review, attempts, progress và bookmark trong transaction.
- [ ] Bước 5: sinh/validate/seed nội dung và GET `/lessons`, `/questions`.
- [ ] Bước 6: `/chat` và `/recommend`.
- [ ] Bước 7: Firestore rules và kiểm thử Emulator/Supertest.

## Vướng mắc / cần chủ dự án quyết định
- Không có. HANDOFF ghi Node.js đang chờ xác nhận; yêu cầu tác vụ này chỉ định Express + TypeScript nên đang thực hiện theo yêu cầu đó.

## Quyết định kỹ thuật đã đưa ra
- Dùng Express, TypeScript strict, Vitest và Firebase Admin SDK; cấu hình Emulator theo project `demo-lixilearn`.
- Các thay đổi và lệnh npm chỉ đặt trong `/server`.

## Cách chạy và kiểm tra nhanh
- `npm --prefix server run dev`
- `npm --prefix server run typecheck`
- `npm --prefix server test`
- `npm --prefix server run emulator` (cần cài Java và Firebase CLI)

## Bước tiếp theo đề xuất
1. Thêm khởi tạo Firebase Admin hỗ trợ Auth/Firestore Emulator.
2. Bắt buộc xác thực cho API trừ `/health` và triển khai `/me`.
