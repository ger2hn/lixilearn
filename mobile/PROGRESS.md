# PROGRESS - mobile

Cập nhật lần cuối: 2026-12-04 bởi Copilot   Nhánh: feat/mobile   Commit mới nhất: Game Engine (cùng commit với cập nhật này)

## Trạng thái
`npx tsc --noEmit` pass sau khi nối Lixi AI; đang tiếp tục đối chiếu Game Engine với hợp đồng attempt mới.

## Đã xong
- [x] Giai đoạn 0 và đồng bộ Expo SDK 53 (các commit được ghi lại trong lịch sử bên dưới).
- [x] Bước 1: thêm Firebase JS SDK, Auth persistence bằng AsyncStorage, cấu hình Auth Emulator theo dev, API client gắn ID token, dữ liệu mock theo schema API và theme dùng chung. `npx tsc --noEmit` pass (commit `7772efd`).
- [x] Bước 2: đăng nhập/đăng ký email, consent bắt buộc, route guard, sửa tên hồ sơ và đăng xuất; mock bỏ qua Auth. `npx tsc --noEmit` pass (commit `8ec0bf9`).
- [x] Bước 3: đọc progress/bookmark từ API, ghi bookmark qua API, chuyển bookmark cũ ở AsyncStorage một lần; giữ streak cục bộ. Tách màn từ vựng thành component nhỏ hơn, giữ nguyên UI. `npx tsc --noEmit` pass (commit `bb87479`).
- [x] Bước 4: thêm tab Ôn tập và flashcard từ dữ liệu Oxford, chấm Again/Hard/Good/Easy và gửi `/review/submit` với thời gian + timezone. Bố cục đã được duyệt trước khi code. `npx tsc --noEmit` pass.
- [x] Bước 5: thêm Game Engine dùng chung cho multiple-choice/fill-blank, chọn bài học từ API, lọc câu theo chữ cái Oxford khi mở từ Từ vựng, hiện giải thích/kết quả và gửi `/attempts`; thêm điểm vào từ tab Từ vựng và Ôn tập. `npx tsc --noEmit` pass.
- [x] Bước 6: tab Lixi AI gọi `api.sendChat` (Bearer token qua `services/api.ts`, mock giữ nguyên), hiển thị loading, lỗi gửi và thông báo tiếng Việt khi server báo thiếu Gemini key. Tách styles để component gọn; `npx tsc --noEmit` pass.

## Đang làm (dở dang)
- Đối chiếu Game Engine với hợp đồng mới: local vocabulary generation, grammar questions theo `lessonId`, và attempt itemType/metadata.

## Chưa làm
- Hoàn tất đối chiếu Game Engine và chạy `npx tsc --noEmit`.

## Vướng mắc / cần chủ dự án quyết định
- Repo ban đầu đang ở `feat/server`, chưa có nhánh `feat/mobile`; đã tạo nhánh `feat/mobile` từ HEAD hiện tại theo xác nhận của chủ dự án.
- Thay đổi staged ngoài phạm vi `AGENT.md` → `AGENTS.md` được giữ nguyên, không đưa vào commit mobile.
- Nội dung `past_continuous` mới và các lỗi rà soát trong `mobile/data/tenses.ts` vẫn chờ chủ dự án duyệt; không thuộc nhiệm vụ này.

## Quyết định kỹ thuật đã đưa ra
- Dùng `firebase@11.10.0`: bản mới nhất kéo `@firebase/ai` yêu cầu Node `>=24.12.0`, trong khi môi trường hiện dùng Node 22.
- Khởi tạo Auth với `getReactNativePersistence(AsyncStorage)`; thêm khai báo type React Native do public type entry của Firebase không khai báo hàm này, dù runtime React Native có export.
- Chỉ kết nối Auth Emulator khi `__DEV__` và mock không bật. Android Emulator mặc định dùng `10.0.2.2`; có thể đặt `EXPO_PUBLIC_FIREBASE_AUTH_EMULATOR_URL` cho thiết bị thật.
- Mock chỉ bật khi `__DEV__` và `EXPO_PUBLIC_USE_MOCK=true`; API thật lấy ID token từ Firebase Auth.
- Bookmark/status hiện lấy từ `/words/progress`; cập nhật bookmark qua `PUT /words/:wordId/bookmark`. Bookmark cũ với định dạng `letter_word_index` được đổi sang wordId ổn định và xóa khỏi AsyncStorage chỉ sau khi API lưu thành công.
- Game Engine lấy bài học từ `/lessons?skill=vocabulary`, câu từ `/questions?lessonId=`, chỉ hiển thị multiple-choice/fill-blank và lọc theo từ Oxford cục bộ khi được mở từ tab Từ vựng.

## Cách chạy và kiểm tra nhanh
- `cd mobile && yarn install`
- `cd mobile && npx tsc --noEmit`
- `cd mobile && npx expo start`

## Lịch sử Giai đoạn 0
- [x] Khởi tạo git (`main`), tạo cấu trúc monorepo và chuyển Expo vào `/mobile` (`af2f17f`).
- [x] Dọn thư viện thừa, file mẫu, ảnh trùng, code chết, import thừa và `console.log` (`194596c`).
- [x] Xóa Gemini API key hard-code trong chat (`bcb1f4b`).
- [x] Gán ID cố định cho 5.946 từ Oxford và cập nhật màn từ vựng (`97dddf2`).
- [x] Sửa link `simple_present`, đổi tên markdown bị sai chính tả, viết lại `past_continuous`, đồng bộ Expo SDK 53 (`042f8a5`, `15513c1`, `7fd94f0`, `af7f3db`).
- [x] Chuẩn hóa cấu hình dự án và sửa kiểu route `Href` (`50ad394`, `d61ee26`).
- Trước phiên này: `npx tsc --noEmit --noUnusedLocals --noUnusedParameters` và `npx expo start --port 8081` đã xanh theo ghi nhận cũ.

## Bước tiếp theo
1. Hoàn tất đối chiếu Game Engine với hợp đồng `itemType` và nguồn câu hỏi.
2. Chạy `npx tsc --noEmit` và rà diff trước khi kết thúc.
