# PROGRESS - mobile

Cập nhật lần cuối: 2026-12-04 bởi Antigravity   Nhánh: main   Commit mới nhất: 50ad394 (trước commit PROGRESS.md)

## Trạng thái
xanh:
- `yarn install` trong `mobile/`: exit code 0 (đã cập nhật `yarn.lock` sau khi gỡ 4 package thừa).
- `npx tsc --noEmit --noUnusedLocals --noUnusedParameters` trong `mobile/`: exit code 0, 0 lỗi.
- `npx expo start --port 8081` trong `mobile/`: khởi động thành công tới `Starting Metro Bundler` / `Waiting on http://localhost:8081` (tiến trình còn sống, không crash; có cảnh báo phiên bản minor/patch của một số package Expo SDK 53).
- `node mobile/scripts/assign-word-ids.js`: gán 5.946 `id` duy nhất trên 26 file JSON (44 hậu tố trùng `(word, pos)`), đã kiểm tra không trùng lặp.

## Đã xong
- [x] Khởi tạo git (`main`) và commit baseline trước khi di chuyển (`b424255`)
- [x] Tạo `/mobile`, `/server/.gitkeep`, `/ml-service/.gitkeep`, `/design/.gitkeep` và `git mv` project Expo vào `/mobile` (`af2f17f`)
- [x] Dọn dẹp thư viện thừa (`expo-ads-admob`, `@react-native-firebase/admob`, `react-native-google-mobile-ads`, `@react-native-firebase/app`), xóa `mobile/images/`, `react-logo*`, `partial-react-logo.png`, `scripts/reset-project.js`, `data/vocabulary.ts`, `assets/images/grammar/tabbar/*`, code chết, import không dùng, `console.log` thừa và sửa 3 lỗi TypeScript có sẵn (`194596c`)
- [x] Xóa Gemini API key hard-code trong `mobile/app/(tabs)/chat.tsx`, đổi sang thông báo chưa kết nối server và persona AI Mentor trung tính (`bcb1f4b`)
- [x] Tạo `mobile/scripts/assign-word-ids.js`, gán `id` cố định cho toàn bộ `mobile/assets/json/oxford_words/*.json`, cập nhật `mobile/app/(tabs)/index.tsx` dùng `word.id` (`97dddf2`)
- [x] Kiểm tra `mobile/data/tenses.ts` và sửa link `/tenses/simple_present` -> `/tenses/present_simple` (`case "present_simple"`) khớp `present_simple.md` (`042f8a5`)
- [x] Chuẩn hóa `.gitignore` ở gốc, `mobile/.env.example`, `README.md`, `.github/copilot-instructions.md` (`50ad394`)

## Đang làm (dở dang)
- Không có (hoàn thành Giai đoạn 0).

## Chưa làm
- [ ] Giai đoạn tiếp theo trên nhánh riêng: Auth (Firebase JS SDK), `services/api.ts`, Game Engine, SRS, tích hợp `/server` và `/ml-service`.

## Vướng mắc / cần chủ dự án quyết định
- File luật chung ở gốc repo hiện tên là `AGENT.md` (không có chữ `S`), trong khi `HANDOFF.md` và `.github/copilot-instructions.md` nhắc tới `AGENTS.md`. Chưa tự ý đổi tên để tuân thủ quy tắc không tự sửa file luật chung.
- `mobile/assets/md/grammar/tenses/future/future_perfect_continous.md` bị sai chính tả (`continous`), trong khi `mobile/data/tenses.ts` dùng đúng chính tả `future_perfect_continuous` (và `[tense].tsx` lấy param này hiển thị tiêu đề trang). Hiện giữ nguyên `future_perfect_continuous` trong `tenses.ts`; cần chủ dự án quyết định có đổi tên file `.md` về `future_perfect_continuous.md` hay không.
- Trong `mobile/data/tenses.ts`: 8 thì còn lại không có file `.md` trong `mobile/assets/md/grammar/tenses/`, và `case "past_continuous"` đang bị dán nhầm nội dung Structure/Adverbs/Notes/Examples của Present Perfect Continuous.
- `expo` báo cảnh báo tương thích phiên bản phụ (ví dụ `expo@53.0.8` vs `~53.0.27`, `react-native@0.79.2` vs `0.79.6`); hiện giữ nguyên theo `yarn.lock` để không tự đổi phiên bản ngoài phạm vi.

## Quyết định kỹ thuật đã đưa ra (nằm trong phạm vi thư mục)
- `mobile/scripts/assign-word-ids.js`: chuẩn hóa `slug(word)_slug(pos)` bằng NFKD bỏ dấu, chuyển chữ thường, thay chuỗi ký tự không phải `[a-z0-9]` bằng `_`, thêm hậu tố `_2`, `_3` nếu trùng `(word, pos)` và kiểm tra regex `/^[a-z0-9_]+$/` + độ duy nhất toàn bộ 5.946 mục.
- Xóa code đăng ký push token thử nghiệm gắn nhầm vào nút bookmark ở `mobile/app/tenses/[tense].tsx`, giữ nguyên icon header.

## Cách chạy và kiểm tra nhanh
- `cd mobile && yarn install`
- `cd mobile && npx tsc --noEmit`
- `cd mobile && npx expo start`

## Bước tiếp theo đề xuất
1. Chủ dự án revoke Gemini API key cũ trên Google AI Studio (từng nằm trong `chat.tsx`).
2. Quyết định thống nhất tên `AGENT.md` vs `AGENTS.md` và `future_perfect_continous.md` nếu cần.
3. Tạo worktree/nhánh `feat/mobile`, `feat/server`, `feat/ml` để triển khai song song.
