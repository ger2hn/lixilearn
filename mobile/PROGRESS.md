# PROGRESS - mobile

## Scoped UI correction (2026-12-12)
- [x] Compared `before-ui-redesign..HEAD`. Root `app/_layout.tsx` has no changes, and the diff adds no root `overflow: hidden`, fixed viewport height, or removed ScrollView. Regression sources found: `d1240ec` added repeated maxWidth/alignSelf content wrappers; `9fb8ef0` made the header title absolute; `b5b3539` imposed custom tab-bar minHeight/padding.
- [x] Restored original widths/ScrollView content styles for login/register, onboarding/placement, chat, review, vocabulary/saved words, grammar/tense/sentence lists/details, game/results, topic/level picker, roadmap, sessions/placement history, Timer, and word detail. Profile remains capped as requested.
- [x] Returned the tab bar to its original platform defaults, made the header title participate in flex layout with a 48px back target, restored the onboarding intro's original page measurement, and returned the chat status actions to their original row structure.
- [x] R1 verification: `npx.cmd tsc --noEmit` and `npx.cmd jest --runInBand` pass (23 suites, 76 tests).
- [x] Keep and simplify the shared search/chat input styling without changing application behavior.
- [x] Finish centered, spaced buttons while preserving Profile's current content width.
- [x] Verify web viewports/screens for this correction in Edge using CDP viewport emulation.

## Previous UI redesign (superseded by scoped correction)
- [x] A: Reused the existing brand theme and added shared layout/control sizing plus common search, form, and responsive content styles. Browser default input outlines are disabled through web-only styles.
- [x] A verification: `npx.cmd tsc --noEmit` and `npx.cmd jest --runInBand` pass (23 suites, 76 tests).
- [x] B: Vocabulary, grammar, tense, and sentence search bars now share the rounded gray field, fixed minimum height, centered icon row, full flex input, and matching placeholder style. Added a style-only focused frame and removed the browser outline width.
- [x] B verification: `npx.cmd tsc --noEmit` and `npx.cmd jest --runInBand` pass (23 suites, 76 tests).
- [x] C: Auth, registration, profile/password, onboarding goals, roadmap rename, and fill-blank inputs now share a framed input with matching focus treatment. Form panels are capped at 720px; profile actions have consistent spacing and centered labels.
- [x] C verification: `npx.cmd tsc --noEmit` and `npx.cmd jest --runInBand` pass (23 suites, 76 tests).
- [x] D1: Chat now has a padded, capped content/input area, a fixed send target, a matching focused input frame, and aligned status/delete actions. The iOS input offset follows the existing overlay tab bar.
- [x] D1 verification: `npx.cmd tsc --noEmit` and `npx.cmd jest --runInBand` pass (23 suites, 76 tests).
- [x] D2: Shared header titles are centered independent of side controls; back/menu targets are 48px and use the common page gutter.
- [x] D2 verification: `npx.cmd tsc --noEmit` and `npx.cmd jest --runInBand` pass (23 suites, 76 tests).
- [x] D3: Bottom tabs now use consistent 24px icons, shared 12px labels, equal navigator items, and the platform safe-area tab bar.
- [x] D3 verification: `npx.cmd tsc --noEmit` and `npx.cmd jest --runInBand` pass (23 suites, 76 tests).
- [x] E: Responsive widths now cap forms/chat/detail pages at 720px and lists at 960px, with a 560px dialog cap; phone layouts stay fluid at 100% width. Onboarding intro page width follows `useWindowDimensions` and the content cap. Existing vertical ScrollViews/FlatLists remain intact.
- [x] E screen audit: onboarding intro/goals/placement/result/roadmap preview; login/register; review/flashcards; session and placement history/detail; game/question/results; grammar, tense and sentence lists/details; vocabulary and saved lists; topic/level picker; roadmap list/detail/draft; chat; timer/reminder modal; profile/password/history; confirm dialog.
- [x] E controls: profile buttons now have consistent gaps, centered labels, and a distinct outlined secondary style. Retry/action/confirmation labels are centered.
- [x] E verification before commit: `npx.cmd tsc --noEmit` and `npx.cmd jest --runInBand` pass (23 suites, 76 tests).
- [ ] No browser viewport, keyboard, rotation, or physical-device interaction was available; those checks remain pending.

Cập nhật lần cuối: 2026-12-12 bởi Codex   Nhánh: feat/ui-redesign

## Trạng thái
`npx.cmd tsc --noEmit` pass; `npx.cmd jest --runInBand` pass (**23 suites, 76/76 tests, 0 skipped**). Browser viewport and physical-device checks are pending. Progress records below include earlier Expo Web export verifications.

## Đã xong
- [x] Giai đoạn 0 hoàn tất; ứng dụng hiện dùng Expo SDK 54.
- [x] Bước 1: thêm Firebase JS SDK, Auth persistence bằng AsyncStorage, cấu hình Auth Emulator theo dev, API client gắn ID token, dữ liệu mock theo schema API và theme dùng chung. `npx tsc --noEmit` pass (commit `7772efd`).
- [x] Bước 2: đăng nhập/đăng ký email, consent bắt buộc, route guard, sửa tên hồ sơ và đăng xuất; mock bỏ qua Auth. `npx tsc --noEmit` pass (commit `8ec0bf9`).
- [x] Bước 3: đọc progress/bookmark từ API, ghi bookmark qua API, chuyển bookmark cũ ở AsyncStorage một lần; giữ streak cục bộ. Tách màn từ vựng thành component nhỏ hơn, giữ nguyên UI. `npx tsc --noEmit` pass (commit `bb87479`).
- [x] Bước 4: thêm tab Ôn tập và flashcard từ dữ liệu Oxford, chấm Again/Hard/Good/Easy và gửi `/review/submit` với thời gian + timezone. Bố cục đã được duyệt trước khi code. `npx tsc --noEmit` pass.
- [x] Bước 5: Game Engine dùng chung cho multiple-choice/fill-blank; từ vựng sinh câu hỏi cục bộ từ Oxford (không gọi `/questions`), ngữ pháp lấy lessons và questions theo `lessonId`; gửi `/attempts` với đúng `itemType`, `itemId`, metadata. Flashcard chỉ gửi `/review/submit`. `npx tsc --noEmit` pass.
- [x] Bước 6: tab Lixi AI gọi `api.sendChat` (Bearer token qua `services/api.ts`, mock giữ nguyên), hiển thị loading, lỗi gửi và thông báo tiếng Việt khi server báo thiếu Gemini key. Tách styles để component gọn; `npx tsc --noEmit` pass.
- [x] Tích hợp bước 1: mobile đọc cấu hình Firebase từ env và chỉ kết nối Auth Emulator khi `EXPO_PUBLIC_FIREBASE_AUTH_EMULATOR_URL` có giá trị (commit `2a18abf`).
- [x] Tích hợp bước 2: thêm danh sách gợi ý `/recommend` trong tab Ôn tập; `probability: null` vẫn dùng thứ tự SRS (commit `945de22`).
- [x] Tích hợp bước 4: tách TimerScreen, xin quyền thông báo, tạo Android channel, đăng ký handler ở root, sửa weekday và chờ thao tác hủy/lập lịch; test weekday 2/2 (commit `fdaa7a3`). Thêm lọc cảnh báo remote push Expo Go (commit `67d795d`).
- [x] Thêm hướng dẫn thử tay cho đăng ký, từ vựng, game, flashcard, ngữ pháp, chat và timer trong [README gốc](../README.md) (commit `df06d0b`).

## Đang làm (dở dang)
- Không có.

## Chưa làm
- Chưa xác minh thao tác trên điện thoại thật; hướng dẫn và các bước kiểm tra Firestore nằm trong README gốc.
- Emulator không có attempts để tạo snapshot app; xem trạng thái Step 5 trong HANDOFF/README.

## Giai đoạn 1 (2026-12-06)
- [x] Sửa sentence list render component React thay vì gọi component như hàm; bỏ icon menu/bookmark không có hành động và nối bookmark màn chi tiết từ với API hiện có.
- [x] Trang chi tiết thì kiểm tra lesson/câu hỏi khả dụng rồi mới hiện quiz/exercises; game nhận `lessonId` và tự mở lesson được chọn. Trang chi tiết loại câu ẩn các nút do chưa có lesson tương ứng.
- [x] API client đặt timeout fetch 15 giây, thử làm mới ID token đúng một lần sau 401, đăng xuất khi phiên vẫn bị từ chối; lỗi mạng/401 được hiển thị tiếng Việt.
- [x] Bỏ migration bookmark từ khóa AsyncStorage toàn thiết bị để tránh nhập bookmark không rõ UID; thêm generation guard khi tải dữ liệu ở từ vựng và Ôn tập, cleanup cho I/O timer.
- [x] Thêm log theo giai đoạn quyền/channel/lên lịch/xác nhận lịch nhắc; lỗi thao tác hiển thị Alert có chi tiết kỹ thuật, không suy đoán nguyên nhân trên thiết bị.
- [x] Xác minh: `npx tsc --noEmit` pass; `npx jest --runInBand` — 2 suites, 4 tests pass.
- [ ] Chờ chủ dự án thử luồng trên điện thoại thật; chưa xác minh quyền/notification runtime.

## Giai đoạn 2A (2026-12-06)
- [x] Thêm tìm kiếm dùng chung, không phân biệt hoa thường/dấu tiếng Việt; Grammar tìm gộp thì và loại câu, trang Thì lọc theo Anh/Việt; giữ nguyên hành vi tìm kiếm trang Các loại câu.
- [x] Thêm xóa nhanh và trạng thái không có kết quả; gỡ nút lọc không có hành động ở trang Thì.
- [x] Thêm bookmark thì/loại câu và danh sách Đã lưu trong Ngữ pháp bằng AsyncStorage theo UID (mock dùng khóa riêng trên thiết bị); không thay đổi API/schema.
- [x] Rà soát nút không phản hồi trong phạm vi: gỡ đính kèm chat, nút Explore/See all/filter rỗng; các nút đã có hành động được giữ.
- [x] Xác minh: `npx tsc --noEmit` pass; `npx jest --runInBand` — 3 suites, 7 tests pass (bao gồm kiểm thử chuẩn hóa/tìm kiếm).
- [ ] Chưa thử tìm kiếm/bookmark trên điện thoại thật.

## Giai đoạn 2B (2026-12-06)
- [x] Đợt UI: Việt hóa nhãn/nút/hướng dẫn/thông báo ở app và tập trung chuỗi trong `constants/strings.ts`; ánh xạ lỗi Auth/API/nhắc nhở sang tiếng Việt.
- [x] Gỡ hai khối quảng bá ngữ pháp cùng styles; bỏ dòng consent khỏi Profile nhưng giữ xác nhận consent bắt buộc khi đăng ký.
- [x] Đủ 13 thì hiện có: mỗi thì có phần giải thích tiếng Việt và ví dụ tiếng Anh kèm nghĩa tiếng Việt.
- [x] Đủ 8 loại câu hiện có: thêm phần giải thích tiếng Việt và ví dụ tiếng Anh kèm nghĩa tiếng Việt.
- [x] Rà soát UI và tập trung chuỗi hiển thị trong `constants/strings.ts`; bài học dùng `data/tenses.ts` và `data/sentences.ts`.
- [x] Được duyệt bổ sung ba trường tùy chọn cho câu grammar; đã cập nhật type phía mobile và giao diện hỗ trợ bản Việt kèm prompt tiếng Anh/nghĩa câu, fallback bản tiếng Anh khi thiếu.
- [x] Xác minh cuối: `npx.cmd tsc --noEmit` pass; `npx.cmd jest --runInBand` — 3 suites, 7 tests pass.
- [ ] Nội dung Oxford (5.946 mục) và câu trả lời do AI tạo vẫn giữ nguyên tiếng Anh; câu grammar cũ không có các trường Việt tùy chọn vẫn dùng được với nội dung tiếng Anh gốc.

## Bổ sung Giai đoạn 2C (2026-12-06)
- [x] Chế độ danh sách từ vựng đã lưu hiện nút quay lại ở góc trái; gọi `router.back()` khi có lịch sử, nếu không thì quay về tab Từ vựng. Không đổi nội dung hoặc logic dữ liệu Oxford/bookmark.
- [x] Rà các màn đã nêu: danh sách đã lưu ngữ pháp, chi tiết từ, game và Profile đã có nút quay lại Header; không cần thay đổi thêm.
- [x] Xác minh: `npx.cmd tsc --noEmit` pass; `npx.cmd jest --runInBand` — 3 suites, 7 tests pass.

## Vướng mắc / cần chủ dự án quyết định
- Các thay đổi tích hợp hiện nằm trên `feat/integration`; `main` chưa có các commit tích hợp sau `290454f`.
- Bookmark trên trang chi tiết từ đã được nối với API hiện tại trong Giai đoạn 1.
- Tài khoản mới có thể chưa có flashcard đến hạn; cần chờ SRS hoặc dùng tài khoản thử riêng để đặt `dueAt` về quá khứ.
- Nội dung `past_continuous` mới và các lỗi rà soát trong `mobile/data/tenses.ts` vẫn chờ chủ dự án duyệt; không thuộc nhiệm vụ này.
- Giai đoạn 2C và phần mobile của 2D đã hoàn tất; chờ chủ dự án duyệt nội dung tại `server/content/review-vi.md` và kiểm tra ứng dụng trên điện thoại.

## Bổ sung Giai đoạn 2D (2026-12-06)
- [x] Kiểu `Question` có `promptVi`, `explanationVi`, `sentenceVi` tùy chọn; mock có mẫu câu song ngữ.
- [x] Game ưu tiên hướng dẫn tiếng Việt, hiển thị prompt tiếng Anh và nghĩa câu nếu có; phần giải thích dùng tiếng Việt trước, fallback tiếng Anh; đáp án/chấm điểm giữ nguyên tiếng Anh.
- [x] Chuỗi cố định game, kết quả, ôn tập/flashcard được rà soát tiếng Việt; nghĩa, ví dụ và từ Oxford vẫn giữ tiếng Anh.
- [x] Helper chọn bản hiển thị và kiểm tra đáp án có Jest; xác minh `npx.cmd tsc --noEmit` pass, Jest — 4 suites, 10 tests pass.
- [ ] Chờ duyệt 15 mẫu dịch ở `server/content/review-vi.md` trước khi seed dữ liệu Firebase thật.

## Bổ sung Giai đoạn 3 - Phần 0: Nhắc nhở (2026-12-06)
- [x] Đổi lịch nhắc nhở từ CALENDAR sang WEEKLY theo từng ngày; chọn đủ 7 ngày dùng DAILY. Mọi trigger có channel ID Android.
- [x] Nếu tạo một lịch trong nhóm thất bại, hủy các lịch đã tạo dở và trả thông báo tiếng Việt. Khi mở Timer, kiểm tra ID đã lưu còn tồn tại; tự lập lại lịch đang bật nếu ID trống hoặc không hợp lệ và lưu ID mới.
- [x] Thêm nút gửi thử, hẹn thông báo sau 5 giây; kiểm tra quyền và tạo kênh Android trước khi lên lịch.
- [x] Jest kiểm tra ánh xạ ngày và trigger WEEKLY/DAILY; rà không còn calendar trigger.
- [x] Xác minh: `npx.cmd tsc --noEmit` pass; `npx.cmd jest --runInBand` — 4 suites, 12 tests pass.
- [ ] Chưa thử trên điện thoại Android/iOS thật; cần xác minh quyền, channel và thông báo thực tế trên thiết bị.

## Bổ sung Giai đoạn 3A: Profile và đăng nhập (2026-12-06)
- [x] Chuyển Profile thành tab ngang cấp; bỏ nút mở Profile khỏi trang Từ vựng, giữ URL `/profile` qua route group tabs.
- [x] Giữ thông tin tài khoản, sửa tên và đăng xuất; thêm đổi mật khẩu Firebase có xác thực lại bằng mật khẩu hiện tại và lỗi tiếng Việt cho phiên cần xác minh lại.
- [x] Thêm khu Lịch sử làm bài với trạng thái rỗng chờ nối API ở 3D; không thêm Lộ trình.
- [x] Thêm logo biểu tượng LixiLearn dùng Ionicons và bố cục thân thiện hơn cho đăng nhập/đăng ký; giữ tick đồng ý bắt buộc khi đăng ký.
- [x] Xác minh: `npx.cmd tsc --noEmit` pass; `npx.cmd jest --runInBand` — 4 suites, 12 tests pass.
- [ ] Chưa kiểm tra bố cục tab trên màn hình nhỏ và chưa thử luồng đổi mật khẩu/đăng xuất trên thiết bị thật.

## Bổ sung Giai đoạn 3B: Trung tâm Ôn tập (2026-12-06)
- [x] Chuyển tab Ôn tập thành màn chọn nguồn và chế độ, có khối Nên ôn trước từ `/recommend` nhưng không hiển thị xác suất. Nguồn gồm từ đến hạn, từ đã lưu, ngữ pháp đã lưu, bài ngữ pháp và từ vựng ngẫu nhiên; trạng thái rỗng/lỗi có hướng dẫn.
- [x] Flashcard chạy trong Ôn tập và chỉ gọi `/review/submit`; các mode trắc nghiệm/điền từ mở Game, tiếp tục dùng `/attempts` với hợp đồng hiện tại.
- [x] Sau khi hoàn tất đúng toàn bộ câu của bộ ngữ pháp, lưu ID câu đã hoàn tất trong AsyncStorage theo UID; lần sau lọc các câu đó và gợi ý luyện bài tiếp theo. Không thêm XP/huy hiệu.
- [x] Gỡ khối Daily Practice, dữ liệu giả 85%/12 ngày và các nút/style luyện tập cũ ở Từ vựng, Thì, Loại câu; giữ route Game vì Ôn tập sử dụng.
- [x] Jest kiểm tra tiến độ ngữ pháp theo UID; xác minh `npx.cmd tsc --noEmit` pass, Jest — 5 suites, 14 tests pass.
- [ ] Chưa thử luồng nguồn/chế độ, bookmark ngữ pháp và chuyển bài sau khi hoàn thành trên điện thoại thật.

## Bổ sung Giai đoạn 3C: Chế độ chơi mới (2026-12-06)
- [x] Điền từ hiển thị gợi ý số ký tự bằng dấu gạch dưới; người học có thể bật gợi ý chữ cái đầu. Không thêm trường vào attempt.
- [x] Game Engine hỗ trợ `arrange_sentence` cho câu ngữ pháp từ `/questions`; từ vựng chỉ sinh câu sắp xếp cục bộ khi Oxford có ví dụ, xáo trộn ổn định theo `wordId`.
- [x] Thêm lựa chọn Sắp xếp câu ở Ôn tập. Gửi attempt theo các trường hiện có, dùng `itemType: question` cho ngữ pháp và `itemType: word`/`wordId` cho từ vựng.
- [x] Thêm Jest cho gợi ý, so khớp câu, thứ tự sinh ổn định và trường hợp Oxford không có ví dụ; `npx.cmd tsc --noEmit` pass, Jest: 7 suites, 19 tests pass.
- [ ] Chưa thử các chế độ mới trên điện thoại thật.

## Bổ sung Giai đoạn 3D: AI tạo đề và Lịch sử làm bài (2026-12-06)
- [x] Mở rộng `services/api.ts` (gọi `POST /api/practice/generate` timeout 45s và `GET /api/history`, cập nhật mock AI + đọc hiểu + lịch sử làm bài) và tập trung chuỗi tiếng Việt trong `constants/strings.ts` (`9afdc48`).
- [x] Thêm nguồn **"AI tạo đề"** (đã lưu, bài yếu, kết hợp, theo bài; chọn số câu 3/5/8/10 và dạng câu gồm đọc hiểu) trong Ôn tập; hiển thị trạng thái đang tạo, lỗi, thông báo fallback, đoạn đọc hiểu trước câu hỏi, nhãn **"Câu do AI tạo"** và nút **"Báo câu sai"** lưu AsyncStorage theo UID (`f143c20`).
- [x] Nối **"Lịch sử làm bài"** trong tab Profile với `GET /api/history`: nhóm theo ngày, tóm tắt số lượt & tỉ lệ đúng, ghép từ Oxford cục bộ cho từ vựng/flashcard, tải thêm khi cuộn, trạng thái tải/lỗi/rỗng (`eef169b`).
- [x] Thêm Jest cho `reported-questions`, `generated-practice-session` / `parseSavedGrammarItems`, và `history-format`; `npx tsc --noEmit` pass, `npx jest --runInBand`: **10 suites, 26/26 tests pass, 0 skipped** (`cc22b70`).
- [ ] Chưa thử trên điện thoại thật và chưa gọi Gemini API thật (chưa có `GEMINI_API_KEY` thật).

## Sửa đổi sau khi thử — Phần A: Sửa nhanh mobile (2026-12-07)
- [x] Gỡ nút **"Gửi thử thông báo"** ở `TimerScreen.tsx`, hàm `scheduleTestNotification` trong `reminder-notifications.ts` và các chuỗi liên quan trong `strings.ts`; giữ nguyên tạo/sửa/xóa nhắc nhở WEEKLY/DAILY (`71e838b`).
- [x] Sửa hiển thị bài tập (`question-localization.ts`, `QuestionPrompt.tsx`, `gameStyles.ts`, `strings.ts`, `question-localization.test.ts`): chỉ hiển thị đề tiếng Anh, bỏ bản dịch `promptVi`/`sentenceVi` khỏi phần đề, giữ hướng dẫn chung tiếng Việt và hiển thị giải thích `explanationVi` sau khi trả lời (`44f85d3`).
- [x] Xóa lựa chọn nguồn **"Từ đến hạn"** (`"due"`) trong `PracticeSourcePicker.tsx` và `ReviewPracticeHub.tsx`, chuyển mặc định sang **"Ngẫu nhiên"**; vẫn giữ chế độ Flashcard (dùng từ đến hạn bên trong qua `/review/submit`) và khu **"Nên ôn trước"** (`175edb0`).
- Kiểm tra sau Phần A: `npx tsc --noEmit` pass (0 lỗi), `npx jest --runInBand` pass (**10 suites, 26/26 tests, 0 skipped**).

## Quyết định kỹ thuật đã đưa ra
- Dùng `firebase@11.10.0`: bản mới nhất kéo `@firebase/ai` yêu cầu Node `>=24.12.0`, trong khi môi trường hiện dùng Node 22.
- Khởi tạo Auth với `getReactNativePersistence(AsyncStorage)`; thêm khai báo type React Native do public type entry của Firebase không khai báo hàm này, dù runtime React Native có export.
- Chỉ kết nối Auth Emulator khi `EXPO_PUBLIC_FIREBASE_AUTH_EMULATOR_URL` có giá trị; thiết bị thật cần URL dùng IP LAN laptop.
- Mock chỉ bật khi `__DEV__` và `EXPO_PUBLIC_USE_MOCK=true`; API thật lấy ID token từ Firebase Auth.
- Bookmark/status hiện lấy từ `/words/progress`; cập nhật bookmark qua `PUT /words/:wordId/bookmark`. Bookmark cũ với định dạng `letter_word_index` được đổi sang wordId ổn định và xóa khỏi AsyncStorage chỉ sau khi API lưu thành công.
- Câu từ vựng được sinh deterministic trên máy từ Oxford data; distractor multiple-choice cùng loại từ, fill-blank chỉ dùng ví dụ có từ đích nguyên dạng. Câu ngữ pháp lấy từ `/questions?lessonId=`.
- `/attempts` gửi `itemType: "word"` cùng `wordId` cố định cho từ vựng và `itemType: "question"` cùng ID câu hỏi cho ngữ pháp; metadata `topic`/`level` được gửi khi có. Flashcard chỉ dùng `/review/submit`.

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
1. Chờ chủ dự án xác nhận trước khi bắt đầu Phần C hoặc D.
2. Chủ dự án chạy checklist trên điện thoại với tài khoản thử và Firebase thật.
3. Khi Emulator có attempts, chạy lại exporter/train trên snapshot app để xác minh dữ liệu thật; không dùng smoke test `mock=true` làm kết quả thực nghiệm.

## Sửa đổi sau khi thử - Phần A/B (2026-12-07)
- [x] Phần A: gỡ nút gửi thử thông báo, chỉ hiển thị đề tiếng Anh trong game và bỏ nguồn “Từ đến hạn”; giữ Flashcard/SRS.
- [x] Phần B: khóa đồng bộ để một lượt bấm chỉ gửi một request `/practice/generate`; hiển thị riêng lỗi kết nối, giới hạn 429 có thời gian chờ và lý do fallback từ server.
- [x] Xác minh: `npx tsc --noEmit` pass; Jest 10 suites/26 tests, 0 skipped.


## Bổ sung Phần C: Lịch sử bộ câu hỏi (2026-12-07)
- [x] Thêm API /sessions có xác thực, phân trang, chi tiết, cập nhật kết quả khi làm lại, xóa session riêng; bảo toàn attempts và đánh dấu /history deprecated. Bổ sung schema, route tests và Emulator tests cho quyền truy cập, idempotency, phân trang, làm lại, xóa.
- [x] Chuyển lịch sử từ Profile sang nút ở đầu tab Ôn tập; thêm danh sách nhóm theo ngày, tải thêm, chi tiết câu trả lời/giải thích, xác nhận xóa và làm lại đúng bộ cũ.
- [x] Game lưu snapshot sau khi hoàn tất, thử gửi lại một lần nếu lỗi nhưng không chặn màn hình kết quả. Flashcard vẫn ngoài session; câu hỏi tiếp tục gửi attempt theo luồng hiện tại.
- [x] Tạo bộ mới với thứ tự thay đổi theo seed và ưu tiên mục chưa thấy trong session gần đây; ID câu ổn định. Cập nhật mock và kiểm thử playback/ưu tiên từ vựng.
- [x] Xác minh: npx.cmd tsc --noEmit pass; Jest 11 suites, 30 tests pass. Server npm.cmd run typecheck pass; với Firebase Emulator: 20 suites, 79 tests pass, 0 skipped.
- [ ] Chưa kiểm tra giao diện và luồng làm lại/xóa trên thiết bị thật.

## Part D: vocabulary levels and topic progression (2026-12-07)
- [x] Assigned all 5,946 stable Oxford word IDs to four relative levels using frequency in Oxford definitions/examples, estimated syllables, length, and morphology; counts are 1,487/1,486/1,487/1,486. This is an internal ranking, not official CEFR; source Oxford files remain unchanged.
- [x] Added levels to VocabularyWord and local vocabulary questions; coverage test verifies all words.
- [x] Added practice progress API/mock, topic/level list and 80% unlock; results can start a fresh set at the same topic/level or select another topic.
- [x] Grammar level 1 uses curated content; levels 2-4 request Gemini, persist level to attempt/session and show an updating state instead of lower-level fallback.
- [x] Verified: mobile tsc passes; Jest 12 suites/32 tests pass. Server typecheck passes; Firebase Emulator 21 suites/85 tests pass, 0 skipped.
- [ ] Manual device flow and real Gemini key remain unverified.

## Part E: quick mobile fixes (2026-12-07)
- [x] Verified session deletion route and Firestore Emulator behavior: authenticated DELETE returns 204 and removes only the selected user's session. The mobile ID/path mapping is correct; the UI previously lacked a clear success confirmation, making the operation difficult to verify. Added explicit success/failure feedback and tested delete callback handling.
- [x] Removed static 75%/40% progress bars from the Grammar overview and deleted their unused styles. No fake progress bars exist on tense/sentence list or detail pages; the Timer weekly chart uses stored data and remains.
- [x] Verified: `npx.cmd tsc --noEmit` pass; Jest 13 suites/34 tests pass. Firebase Emulator: 21 suites/85 tests pass, 0 skipped.
- [ ] The full mobile confirmation flow has not been manually exercised on a device.

## Part G: onboarding and placement (2026-12-07)
- [x] Added an authenticated startup check against `GET /me`; incomplete profiles enter onboarding, completed profiles continue to the app, and Profile can reopen the goal form.
- [x] Added swipeable introduction, required purpose/target-level selection, optional daily study time, skip-or-start choice, one-question-at-a-time placement with real 1/20 progress, reading passages, and confirmed exit.
- [x] Connected placement start/submit, server-scored level results and Vietnamese explanations; successful placement automatically requests a roadmap draft, with save or later actions.
- [x] Added mobile mock implementations for onboarding, placement, roadmap generation and roadmap creation. Vocabulary refs are built locally from Oxford words, grouped by letter and level (at most 104 catalog entries).
- [x] Verified: `npx tsc --noEmit` passes; Jest 14 suites/37 tests pass, 0 skipped, including onboarding completion, vocabulary catalog and result summary logic.
- [x] Part H now opens the saved roadmap after placement, and adds roadmap list/detail actions and step navigation.
- [ ] Not tested on a physical device or with live Gemini; no mobile UI automation is configured.

## Part H: roadmap experience (2026-12-07)
- [x] Added a roadmap screen with active and archived plans, real step completion counts, optimistic step updates with rollback, activate/archive, rename and delete actions.
- [x] Added step navigation to Oxford vocabulary or grammar practice; custom steps explain that their content is not available in the app.
- [x] Added AI and local-template creation from the roadmap screen, including preview and save-and-activate flow.
- [x] Added a Roadmaps action to the Review menu; AI Mentor can request a roadmap using saved onboarding goals or a short goal form, preview it, save it and open it.
- [x] Placement completion now offers a direct route to the saved roadmap; empty roadmap state offers placement retake and roadmap creation.
- [x] Added focused roadmap interaction tests. Verified `npx.cmd tsc --noEmit`; Jest 15 suites/41 tests pass, 0 skipped. Server typecheck and Firebase Emulator 27 suites/108 tests (0 skipped) were verified during Part H; no server files changed.
- [ ] Physical-device and live Gemini flows remain unverified.

## Phần I: lỗi tạo bài test năng lực (2026-12-07)
- [x] Onboarding chấp nhận bài test 15–20 câu (tối thiểu 3 câu/cấp); UI hiển thị đúng lỗi AI không tạo được, đã hết lượt hoặc lỗi lưu. Lỗi mạng và timeout giữ thông báo kết nối riêng.
- [x] Xác minh `npx tsc --noEmit`; Jest 15 suites/41 tests pass.
- [ ] Chưa thử trên điện thoại thật; B1 từng nhận Gemini HTTP 503 khi chạy song song rồi thành công khi gọi riêng.

## Phần J: sửa điều hướng lộ trình và giữ chat (2026-12-07)
- [x] Nguyên nhân route: Expo Router tạo URL `/roadmaps` cho `app/roadmaps/index.tsx`; menu Ôn tập, chat và onboarding lại đẩy `/roadmaps/index` dưới `as Href`, che lỗi route. Đổi các link sang `/roadmaps`; rà các `router.push/replace` còn lại với route types.
- [x] Lộ trình tải lại mỗi lần focus và hỗ trợ kéo để làm mới; trạng thái rỗng đã có hai nút theo yêu cầu. Luồng lưu từ chat báo lỗi tiếng Việt và đổi nút sang “Thử lại”.
- [x] Chat history có cache AsyncStorage theo UID, khôi phục sau unmount/app restart, và xóa khi đăng xuất. Kiểm tra UID để không hiển thị nhầm lịch sử trong lúc đổi tài khoản.
- [x] Test save roadmap rồi đọc lại; test khôi phục chat, dữ liệu sai định dạng và xóa riêng theo UID. Xác minh `npx tsc --noEmit`; Jest 17 suites/45 tests pass.
- [ ] Chưa kiểm tra thao tác điều hướng/pull-to-refresh trên thiết bị; chat vẫn lưu cục bộ tạm thời đến Phần K.

## Part K: cross-device user data
- [x] Synced grammar bookmarks, reported questions, grammar completion flags, chat history, reminders and generated practice snapshots through authenticated API/Firestore scoped by UID. Existing chat local history migrates only into an empty server history; UID-scoped caches remain available offline.
- [x] Added chat history delete confirmation, platform guard for Expo Notifications on web and web reminder note. Onboarding, sessions, roadmaps and vocabulary review state were already server-backed; streak and weekly timer state stay local.
- [x] Mock API updated. Verified mobile TypeScript and Jest: 17 suites, 45 tests, 0 skipped.
- [ ] Real device/browser and network-offline UI verification remain outstanding.

## Part L1: screen scrolling audit (2026-12-07)
- [x] Placement question content now scrolls independently from a fixed safe-area footer containing progress and next/submit; long onboarding choices, intro, goals form, game questions/results, chat, profile, roadmap/chat modals, and timer content adapt to short screens and the keyboard.
- [x] Reviewed onboarding, target form, placement result, roadmap draft/list/detail, review, session list/detail, game/question/result, topic/level picker, profile/history/password, chat, timer/reminder, tense/sentence detail/list, saved vocabulary, login and registration scroll/modal structures. No same-direction FlatList-in-ScrollView nesting introduced.
- [ ] Browser/phone gesture and keyboard verification remain pending.

## Part L2: shared loading label (2026-12-07)
- [x] All visible data/generation/pagination wait labels now use strings.common.loading, whose exact text is the shared Vietnamese label; removed task-specific loading copy.
- [x] Searched /mobile for Vietnamese wait phrases and English Loading labels; remaining matches are state variable names, a code comment, and historical PROGRESS notes, not user-facing wait text.
- [x] Verified TypeScript and Jest after this step.

## Part L3: onboarding route gate (2026-12-07)
- [x] Startup now holds protected screens until GET /me resolves; completed users continue to tabs, incomplete/new users route to onboarding, and profile-load errors show retry UI.
- [x] Registration now navigates directly to onboarding after account/profile creation. Added decision-helper tests for registered, complete, incomplete, loading and error states.
- [x] Verified TypeScript and Jest after this step.

## Part L4: web-safe action confirmations (2026-12-07)
- [x] Added a shared Modal confirmation dialog for native and web, with no browser confirm API. Replaced action alerts for deleting roadmaps/sessions/chat history, signing out, placement exit, onboarding completion actions, AI fallback continuation and timer completion acknowledgement.
- [x] Roadmap, chat and session deletes update the visible state immediately or return directly to the refreshed list; success/failure feedback is shown in Vietnamese, with rollback for roadmap/chat failures.
- [x] Added confirmation action tests. Verified TypeScript and Jest after this step.
- [ ] Manual web and native dialog/deletion verification remains pending.

## Part M: stop onboarding route redirect loops (2026-12-08)
- [x] Root cause addressed in `app/_layout.tsx`: route effects could request the same redirect again on rerender and depended on the Firebase User object. Redirects are now guarded by route target refs and effects depend on primitive route/UID/auth state.
- [x] Audited every `router.replace`/`router.push`; only the auth/onboarding redirects occur in effects. Other navigation calls are user actions or async completion callbacks.
- [x] Added tests for idempotent redirect decisions, the skip/completed route transition, exact placement question count and Vietnamese bank/rate-limit/storage errors.
- [x] Verified `npx tsc --noEmit` and Jest: 18 suites, 54 tests pass.
- [ ] Phone runtime logs for skip and completed-placement flows remain unverified; no physical device is attached to this session.

## Part L: placement bank client flow (2026-12-08)
- [x] Mock placement now returns a small five-level sample with paired reading passages and stable question IDs; onboarding accepts exactly 20 items and no longer displays an AI-generation error.
- [x] Added UID-scoped placement history/detail API clients and a latest-test review section in Profile with passage, options, learner answer, correct answer and Vietnamese explanation.
- [x] Verified `npx tsc --noEmit` and Jest: 18 suites, 54 tests pass.
- [ ] Profile history and placement completion remain unverified on a physical device.

## Part N: giữ navigator khi làm mới onboarding (2026-12-08)
- [x] Nguyên nhân có bằng chứng trong `app/_layout.tsx`: mỗi lần route đổi, effect gọi `/me` và đặt `onboardingState` thành `loading`; nhánh render thay cả `Stack` bằng màn chờ. Khi onboarding chuyển sang tabs, cây navigation bị tháo rồi dựng lại trong lúc trạng thái/route đang hội tụ. Effect còn bỏ qua route onboarding nên lần đầu kiểm tra hồ sơ tài khoản mới thường chạy đúng lúc thoát onboarding.
- [x] Sửa kiểm tra hồ sơ chạy cả trên route onboarding, chỉ đặt gate loading khi UID mới, và chỉ chặn navigator cho trạng thái loading ban đầu/lỗi. Refresh hồ sơ sau skip hoặc hoàn tất placement giữ `Stack` đang mount; đổi UID vẫn khởi tạo gate mới.
- [x] Thêm test cho quyết định block/redirect, tài khoản mới, onboarding hoàn tất, skip, placement hoàn tất, lỗi `/me`, đăng xuất và đổi UID.
- [x] Xác minh `npx.cmd tsc --noEmit`; Jest 18 suites, 61 tests, 0 skipped. Expo web bundle hoàn thành 1.584 modules và HTTP 200 (`EXPO_OFFLINE=1`).
- [ ] Không tái hiện chính xác lỗi Maximum update depth trên renderer Jest hoặc Expo Go trong phiên này; test xác nhận luồng gây tháo navigator đã được loại bỏ. Chưa thử trên điện thoại thật.

## Part O: chuyển điều hướng đăng nhập về root layout (2026-12-08)
- [x] Luồng lỗi có bằng chứng: Login thay route sang tabs ngay sau `signIn`; do root bỏ qua kiểm tra `/me` trong nhóm auth, lần kiểm tra UID mới bắt đầu sau khi vào tabs và thay Stack bằng màn loading. Register đi thẳng onboarding nên tránh lần chuyển route đó.
- [x] Login không tự điều hướng sau sign-in. Root chờ `/me` và chọn một đích; Register giữ chuyển thẳng onboarding nhưng dùng cùng `getPostAuthDestination`. Redirect guard và trạng thái/ref theo dõi được reset khi UID thay đổi, gồm đăng xuất.
- [x] Test mô phỏng đăng xuất, tài khoản mới, tài khoản cũ hoàn tất onboarding và tài khoản chưa hoàn tất; mỗi luồng có đúng một quyết định điều hướng. `npx.cmd tsc --noEmit` pass; test onboarding 22/22 pass.
- [ ] Chưa chạy trên điện thoại thật; crash nội bộ React Navigation chưa tái hiện trực tiếp trong Jest.
- [x] Expo web auth flow bundle pass sau thay đổi; không có provider chat/context riêng trong app. Log `[RENDER-DEBUG]` tạm thời đã gỡ; Jest mô phỏng quyết định route, chưa tái hiện crash của React Navigation.

## Part P: bỏ ghi chú nhắc nhở trên web (2026-12-08)
- [x] Gỡ dòng nhắc “chỉ hoạt động trên điện thoại” khỏi màn Timer web và xóa chuỗi đã không còn dùng; web vẫn không lên lịch notification.
- [x] Expo Web bundle thành công offline, HTTP 200.

## Part Q: đưa lịch sử placement vào Lịch sử làm bài (2026-12-08)
- [x] Gỡ bài test năng lực gần nhất khỏi Profile; thêm hai tab Bộ câu hỏi/Bài test năng lực trong `/sessions`.
- [x] Tab placement đọc `GET /placement` theo cursor, có tải/lỗi/rỗng/tải thêm; mở chi tiết qua `GET /placement/:id` với passage, lựa chọn, câu trả lời, đáp án và giải thích, có nút quay lại.
- [x] Dùng mock placement hiện có, bổ sung thời điểm hoàn tất và test cho trạng thái đang làm, hoàn tất, phân trang, đáp án và giải thích.
- [x] Xác minh `npx.cmd tsc --noEmit`; test tập trung 23/23 pass.
- [x] Xác minh cuối `npx.cmd tsc --noEmit`; Jest 19 suites, 66 tests, 0 skipped; Expo Web bundle thành công.
- [ ] Chưa thử UI lịch sử placement hoặc đăng nhập trên điện thoại thật.

## Part R: sửa luồng lưu lộ trình sau placement
- [x] Xác minh lỗi `GO_BACK`: `Header.tsx` gọi `router.back()` vô điều kiện; onboarding thay route bằng `replace`, khiến `/roadmaps` không có màn phía sau. Root `_layout.tsx` không phát lệnh back trong luồng này.
- [x] Header/onboarding dùng điều hướng quay lại an toàn; lộ trình từ trong app vẫn mở bằng `/roadmaps`, và Header quay về tab chính khi lộ trình là route gốc.
- [x] Sau lưu placement không điều hướng tự động; hiển thị thông báo tự tắt sau 2,5 giây, nút đổi thành “Vào ứng dụng”, lưu được khóa một lần. Lỗi cho phép thử lại và giữ “Để sau”.
- [x] Jest kiểm tra nhánh điều hướng, lưu một lần/thành công, lưu lỗi/thử lại. `npx tsc --noEmit` pass; Jest 21 suites, 70 tests pass.
- [x] Bổ sung test cho trạng thái nhãn/khóa nút theo lưu thành công và đang lưu. React Test Renderer hiện cài không tương thích phiên bản React nên không dùng để render component trong Jest.
- [ ] Chưa thử trên thiết bị/web.

## Part S: mở app sau khi lưu roadmap placement
- [x] Nguyên nhân gốc: `services/roadmap-save-view.ts` đặt `disabled` thành `isSaving || isSaved`; trạng thái đã lưu khiến nút “Vào ứng dụng” bị khóa. `onPress` vốn đã chọn `onOpenApp` đúng; route `/(tabs)` tồn tại. Toast là Text trong ScrollView, không phải overlay chặn chạm.
- [x] Chỉ khóa nút lúc đang lưu; sau lưu, nút gọi callback vào app, không gọi lại lưu. Thêm Jest kiểm tra nút enabled và callback replace route đúng một lần, không gọi save.
- [x] Kiểm tra cuối: `npx tsc --noEmit` pass; Jest 22 suites, 73 tests pass.
- [ ] Chưa thử trên điện thoại thật.

## Part T: Timer streak theo UID
- [x] Timer lấy `completedToday`, chuỗi và tuần từ server; hoàn thành gọi POST với ngày địa phương/offset, khóa nút khi đang lưu hoặc đã xong, có tải/lỗi/thử lại và giữ dữ liệu đang hiển thị khi request lỗi. Đổi UID sẽ xóa state trong bộ nhớ; reminder cache/pending và notification ID ở local cache gắn UID.
- [x] Xóa một lần các khóa legacy không UID (`englishReminders`, `streakCount`, `lastLearned`, `weeklyProgress`), không chuyển dữ liệu cũ sang tài khoản. Mock streak và reminder được tách theo UID.
- [x] Đồng bộ mock với tính streak theo ngày hôm qua/hôm nay và reset sau ngày bỏ lỡ; có Jest kiểm tra qua ranh giới ngày.
- [x] Rà khóa lưu trữ khác: Firebase Auth persistence do SDK quản lý; chat, grammar bookmark, grammar practice, AI report và reminder cache/pending đều có UID. Bookmark từ vựng cũ không UID bị xóa, không import; khóa báo câu cũ anonymous bị xóa, không import. Dữ liệu học chính đồng bộ server.
- [x] Jest 23 suites/76 tests pass; `npx tsc --noEmit` pass; Expo Web export thành công, gồm `/timer`.
- [ ] Chưa thử trên điện thoại thật. Web export có cảnh báo push token listener của `expo-notifications` chưa được hỗ trợ trên web, không làm bundle lỗi.

## UI correction R2 (2026-12-12)
- Restored checkpoint TextInput behavior/styles across authentication, onboarding, game answers, and roadmap rename; retained themed search fields and chat input only.
- Removed the shared StyledTextInput wrapper and its focus state so the UI correction introduces no input hooks or state changes.
- Verification: `npx.cmd tsc --noEmit` passed; `npx.cmd jest --runInBand` passed (23 suites, 76 tests).
- Browser viewport checks remain pending unless an available local browser runner can be used.

## Responsive onboarding intro pages (2026-12-12)
- Selected the three sequential pages in `components/onboarding/OnboardingIntro.tsx`; they share one pager and the content in `constants/strings.ts`.
- Kept page order, copy, skip/continue callbacks, and pager state; made each slide fill its current viewport and centered/capped its content on wide screens. Pager offset now reads the current viewport width so rotation uses the new page width.
- Gave the intro page the app background and preserved vertical scrolling inside each slide for short screens.
- Browser matrix: all three slide titles/descriptions and both controls checked at 320x568, 360x800, 390x844, 430x932, 568x320, 844x390, 768x1024, 1024x768, 1440x900, and 1920x1080. Document width matched the viewport; controls stayed inside the viewport. At short landscape sizes, slide content scrolls while controls remain visible.
- Capped the wide-screen action group at 720px and aligned it centrally.
- Verification after commit: `npx.cmd tsc --noEmit` passed; `npx.cmd jest --runInBand` passed (23 suites, 76 tests).

## Web horizontal filter scrolling (2026-12-12)
- Audited every `horizontal`, `showsHorizontalScrollIndicator`, `FlatList`, and `overflow` match in `/mobile`. Horizontal selectable filter rows are vocabulary letters, vocabulary part-of-speech chips, and Timer reminder skill categories; the onboarding pager is an intentional page carousel, and other matches are card/progress clipping or vertical lists.
- Enabled horizontal indicators on web only, kept native indicators hidden as before, added thin/light web scrollbar styling, and constrained the filter row and parent widths to allow overflow scrolling.
- Edge matrix at 320, 390, 768, 1024, 1440, and 1920px: document width matched the viewport. At 320px, category and letter viewports were 288px while their content widths were 540px and 1040px; scrollbar width computed as `thin`. At 390px, 358px viewports remained constrained. Wider sizes fit the rows when possible.
- Verification after commit: `npx.cmd tsc --noEmit` passed; `npx.cmd jest --runInBand` passed (23 suites, 76 tests).

## Search and chat focus frames (2026-12-12)
- Audited `TextInput` usages and active search fields. The four search screens are vocabulary, grammar, tense list, and sentence-type list; one additional multi-line input is Lixi AI chat. `SentenceItem.tsx` contains unused legacy search styles, not an input.
- Added one focus frame for all five fields. The TextInput itself uses transparent background, zero border/padding where applicable, `flex: 1`, `minWidth: 0`, and web `outlineStyle: none`/`outlineWidth: 0`. Only the rounded outer frame changes to the primary border on focus; chat keeps a bounded multi-line field and an in-frame send control.
- Kept text, accessibility labels, value state, handlers, and app behavior unchanged.
- Focus-tested the four search fields and chat input at 320, 390, 768, 1024, 1440, and 1920px. Each input reported `outline: none`, zero border, and transparent background; each frame reported a 1px primary border on focus. Document width matched the viewport. At 320px, the chat send button stayed inside the rounded frame.
- Verification after commit: `npx.cmd tsc --noEmit` passed; `npx.cmd jest --runInBand` passed (23 suites, 76 tests).

## Intro landscape follow-up (2026-12-12)
- Browser viewport testing showed the first slide's content needed a smaller illustration and top alignment when viewport height is below 480px. It remains in the slide's vertical ScrollView while the navigation controls stay visible.
- Verified by Edge with CDP: exact viewport emulation is required on this machine because Edge's `--window-size` alone reports a different CSS viewport.
- Follow-up verification: `npx.cmd tsc --noEmit` passed; `npx.cmd jest --runInBand` passed (23 suites, 76 tests). On 568x320 and 844x390, all three pages have vertical overflow inside their slide scroll areas while both buttons remain within the viewport.

## Lixi AI chat composer spacing (2026-12-12)
- Removed the 80px bottom margin from the white input area, which created a large blank strip above the tab bar. The tab navigator already handles its own bottom area.
- Reduced the composer to compact spacing and a 48px one-line frame; the input grows to at most 96px, uses balanced vertical padding and centered text, and the send button remains centered in the frame.
- Audited other gray framed inputs with an adjacent send/action icon: the four search fields have no adjacent action button; Lixi AI is the only matching composer.
- Root cause in `components/chat/chatStyles.ts`: `inputContainer.marginBottom: 80` caused the excess gap; `inputWrapper.minHeight: touchTarget + medium` forced 60px before border-box effects; `input.textAlignVertical: "top"` placed the placeholder at the top while the wrapper centered the send button.
- Browser verification and physical keyboard/rotation checks: pending.
- Follow-up: React Native Web renders multiline `TextInput` as `<textarea>` and maps `textAlignVertical: "center"` to CSS `vertical-align: middle`, which does not center text inside a textarea. The inner input now has a 48px minimum and balanced 12px vertical padding; the surrounding frame no longer adds vertical padding. This centers a single-line placeholder/text within the field on web while keeping equal inner top/bottom padding on native.

## Android UI correction: tense list header placement (2026-12-14)
- Kept the tense search field outside the scrolling list and moved the group heading out of the `ScrollView`, so it remains directly beneath the search field. The heading has an opaque page background and balanced spacing before the first card.
- Code audit found no `SectionList`, `stickyHeaderIndices`, negative margin, or positioned heading on this screen. The overlap could not be reproduced from the checked code structure; the Android screenshot still needs owner verification.
- Verification after layout change: `npx.cmd tsc --noEmit` passed; `npx.cmd jest --runInBand` passed (23 suites, 76 tests).

## Android UI correction: safe area audit (2026-12-14)
- Replaced all 14 app `SafeAreaView` imports from `react-native` with `react-native-safe-area-context`. The Expo Router root provider is present in the installed `ExpoRoot`; no provider or dependency change was needed.
- Added top safe area to custom-header routes that previously had none: Timer, practice topics, roadmaps, sessions list/detail, and placement detail. Added safe area to the not-found screen.
- Tab screens apply top and horizontal insets only; tab navigation owns the bottom inset. Standalone screens use all edges. The Timer's fixed platform padding (iOS 60px/Android 30px) is removed and its route applies the actual top inset. The reminder bottom sheet applies the bottom inset once.
- Audited login/register, onboarding, vocabulary, review, grammar, tense list/detail, sentence-type list/detail, word detail, game/result, sessions/placement history, roadmap, chat, Timer, profile, and not-found routes. Reviewed the centered confirmation/roadmap dialogs and chat tools modal; the Timer reminder sheet was the only bottom-anchored modal needing a safe-area edge.
- Status bar audit: Expo `StatusBar` is used by root, vocabulary, and word detail; React Native `StatusBar` is used by tense/sentence lists, grammar, and chat. No `translucent`, `StatusBar.currentHeight`, or Android-specific fixed top inset remains. `app.json` was read only; it has no explicit edge-to-edge setting and was not changed.
- Verification after safe-area changes: `npx.cmd tsc --noEmit` passed; `npx.cmd jest --runInBand` passed (23 suites, 76 tests). Physical Android/iOS verification remains pending.

## Android UI correction: popular badge fit (2026-12-14)
- Kept the “Phổ biến” badge in the tense card title row. The title now has `flexShrink: 1` and `minWidth: 0`; the badge does not shrink, leaving the trailing arrow in its own column.
- Root cause: the title and badge shared a horizontal flex row without a shrink constraint on the title. No negative right offset or overflow clipping was present.
- Verification after style change: `npx.cmd tsc --noEmit` passed; `npx.cmd jest --runInBand` passed (23 suites, 76 tests). Physical Android check remains pending.

## Android UI follow-up: tense list matches sentence list (2026-12-14)
- Removed the “Các thì cơ bản” row from the tense list without deleting its string key. The search remains outside the scrolling list; list/search spacing and padding now match the sentence-type list.
- Audit found no `SectionList` or sticky header here; the extra row was a normal view and is now removed. No filtering, item order, tap route, or displayed copy was changed.
- Verification: `npx.cmd tsc --noEmit` passed; `npx.cmd jest --runInBand` passed (23 suites, 76 tests).

## Android UI follow-up: remove duplicate Stack headers (2026-12-14)
- Added `headerShown: false` at the root Stack for `practice/topics` and the `sessions` parent route. Their screens keep the existing custom `Header`; the nested sessions Stack already hides its own headers.
- Route audit: custom headers already paired with hidden defaults: `(tabs)`, `(auth)`, `game`, `onboarding`, `roadmaps/index`, `word`, `tenses/index`, `tenses/[tense]`, `sentences/index`, and `sentences/[sentence]`. Newly fixed: `practice/topics`, `sessions` (covers list, session detail, and placement detail). `+not-found` keeps the default header because its screen has no custom Header.
- The default header at root was the duplicate: root Stack had no global `headerShown: false`, and those two routes had no root screen override. Custom back handlers/buttons and `Header` touch target remain unchanged.
- Verification: `npx.cmd tsc --noEmit` passed; `npx.cmd jest --runInBand` passed (23 suites, 76 tests).

## Android UI follow-up: chat composer keyboard clearance (2026-12-14)
- Set the chat `KeyboardAvoidingView` vertical offset to 0 on Android; preserved the existing 100px offset for iOS and web. Kept its Android `height` behavior and the composer’s compact 8px bottom padding.
- Root cause for extra clearance while the keyboard is open: `app/(tabs)/chat.tsx` passed offset 100 although the KAV frame starts below the custom header/actions; React Native subtracts that offset from keyboard Y and adds the clearance to the view's shrink amount. Native source confirms `height` behavior applies no height change when its keyboard bottom is zero. The chat safe area excludes bottom, tab navigation owns the bottom inset, `chatStyles.inputContainer` has only 8px bottom padding and no margin, and the composer has no spacer. Thus a larger gap while the keyboard is closed is not represented in current styles and still needs device confirmation.
- Other KeyboardAvoidingViews audited: auth login/register, profile, game answer, onboarding goals, chat roadmap modal, and roadmap rename modal use iOS-only `padding` (Android behavior undefined); no same Android offset/inset pattern was found.
- Verification before commit: `npx.cmd tsc --noEmit` passed; `npx.cmd jest --runInBand` passed (23 suites, 76 tests). Android keyboard and closed-state spacing need physical-device review.

## Android chat composer tab clearance (2026-12-14)
- Added an 8px Android-only bottom margin to the chat composer container so it sits slightly above the six-tab footer. Web and iOS layout remain unchanged; input padding and KAV behavior are unchanged.
- Verification before commit: `npx.cmd tsc --noEmit` passed; `npx.cmd jest --runInBand` passed (23 suites, 76 tests). Physical Android spacing remains to be confirmed by the owner.
