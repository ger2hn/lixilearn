# PROGRESS - mobile

Cập nhật lần cuối: 2026-12-04 bởi Antigravity   Nhánh: main   Commit mới nhất: af7f3db (trước commit PROGRESS.md)

## Trạng thái
xanh:
- `npx expo install --fix` trong `mobile/`: exit code 0, đồng bộ 18 gói trong phạm vi Expo SDK 53 / RN 0.79.6 (không nâng bản major; tự thêm config plugins `@react-native-community/datetimepicker`, `expo-audio`, `expo-font`, `expo-web-browser` vào `app.json`).
- `npx tsc --noEmit --noUnusedLocals --noUnusedParameters` trong `mobile/`: exit code 0, 0 lỗi (đã kiểm tra khi có `.expo/types/router.d.ts`).
- `npx expo start --port 8081` trong `mobile/`: khởi động sạch tới `Starting Metro Bundler` / `Waiting on http://localhost:8081`, không còn cảnh báo lệch phiên bản gói.
- `node mobile/scripts/assign-word-ids.js`: gán 5.946 `id` duy nhất trên 26 file JSON (44 hậu tố trùng `(word, pos)`).

## Đã xong
- [x] Khởi tạo git (`main`), commit baseline (`b424255`), tạo cấu trúc monorepo và chuyển Expo vào `/mobile` (`af2f17f`)
- [x] Dọn dẹp thư viện thừa, file mẫu, ảnh trùng, code chết, import thừa, `console.log` (`194596c`)
- [x] Xóa Gemini API key hard-code trong `mobile/app/(tabs)/chat.tsx`, đổi persona AI Mentor trung tính (`bcb1f4b`)
- [x] Tạo `mobile/scripts/assign-word-ids.js`, gán `id` cố định cho `oxford_words/*.json`, cập nhật `index.tsx` (`97dddf2`)
- [x] Sửa link `simple_present` -> `present_simple` trong `mobile/data/tenses.ts` (`042f8a5`)
- [x] Chuẩn hóa `.gitignore`, `mobile/.env.example`, `README.md`, `.github/copilot-instructions.md` (`50ad394`)
- [x] Đổi tên `mobile/assets/md/grammar/tenses/future/future_perfect_continous.md` -> `future_perfect_continuous.md` (`15513c1`)
- [x] Viết lại Usage 3, Structure, Adverbs Commonly Used, Notes, Examples cho `case "past_continuous"` trong `mobile/data/tenses.ts` (`7fd94f0`)
- [x] Sửa kiểu `Href` cho `tense.link` trong `mobile/app/tenses/index.tsx` để pass `typedRoutes` sau khi sinh `.expo/types/router.d.ts` (`d61ee26`)
- [x] Chạy `npx expo install --fix` đồng bộ patch/minor SDK 53 và xác minh `tsc` + `expo start` xanh (`af7f3db`)

## Đang làm (dở dang)
- Không có (hoàn thành Giai đoạn 0 và phần bổ sung).

## Chưa làm
- [ ] Giai đoạn tiếp theo trên nhánh riêng (`feat/mobile`): Auth (Firebase JS SDK), `services/api.ts`, Game Engine, SRS, tích hợp `/server` và `/ml-service`.

## Vướng mắc / cần chủ dự án quyết định
- **Chờ chủ dự án duyệt**: Nội dung mới viết lại cho `case "past_continuous"` trong `mobile/data/tenses.ts` (Usage 3, Structure, Adverbs Commonly Used, Notes, Examples).
- **Rà soát 12 thì còn lại trong `mobile/data/tenses.ts`** (chưa sửa theo chỉ đạo):
  - `present_continuous`: tiêu đề & mô tả bảng trạng từ (dòng 295–296) bị copy nhầm từ `present_simple` (`Adverbs of Frequency`); `#### **Notes` thiếu `**` đóng (dòng 311); dòng 280 thiếu dấu chấm.
  - `future_continuous`: thiếu mục `#### **Examples**`; lỗi viết hoa trong bảng trạng từ (dòng 236–237).
  - `near_future`: thiếu mục `Adverbs Commonly Used` (khác với 11 thì còn lại).
  - `present_simple`: `#### **Notes` thiếu `**` đóng (dòng 172).
  - `future_simple`: lỗi `**` ở Usage 2 (`Predictions...` và `It will likely rain**`, dòng 742–743).
  - `present_perfect`, `simple_past`, `past_perfect`: vài lỗi chính tả/ngữ pháp nhỏ trong câu ví dụ (`The job done`, `Pasts facts`, `Did you visited grandparents.`, `two year ago`, `When I arrived. she...`).
- Ảnh `mobile/assets/images/grammar/others.png`, `sentences.png`, `words.png` chưa được import ở đâu.

## Quyết định kỹ thuật đã đưa ra (nằm trong phạm vi thư mục)
- `mobile/scripts/assign-word-ids.js`: chuẩn hóa `slug(word)_slug(pos)` bằng NFKD bỏ dấu, chỉ giữ `[a-z0-9_]`, thêm hậu tố `_2`, `_3` khi trùng `(word, pos)`.
- Sửa `router.push(tense.link.toString())` -> `router.push(tense.link as Href)` ở `mobile/app/tenses/index.tsx` vì `typedRoutes` từ `.expo/types/router.d.ts` không nhận kiểu `string` chung chung.

## Cách chạy và kiểm tra nhanh
- `cd mobile && yarn install`
- `cd mobile && npx tsc --noEmit`
- `cd mobile && npx expo start`

## Bước tiếp theo đề xuất
1. Chủ dự án duyệt nội dung `past_continuous` mới trong `mobile/data/tenses.ts` (và các lỗi rà soát ở 12 thì còn lại nếu muốn sửa trước khi `/server` import).
2. Chủ dự án revoke Gemini API key cũ trên Google AI Studio.
3. Khởi tạo worktree/nhánh `feat/mobile`, `feat/server`, `feat/ml`.
