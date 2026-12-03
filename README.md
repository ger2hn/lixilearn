# LixiLearn

Ứng dụng học tiếng Anh cá nhân hóa (Expo + Node.js/Express + Random Forest).

## Cấu trúc monorepo

- `mobile/` — Ứng dụng di động (Expo 53, Expo Router, React Native, TypeScript)
- `server/` — Backend API (Node.js, Express, TypeScript, Firebase Admin SDK) *(đang chuẩn bị)*
- `ml-service/` — Pipeline huấn luyện mô hình Random Forest *(đang chuẩn bị)*
- `design/` — Tài liệu / ảnh tham chiếu giao diện *(nếu có)*

## Hiện trạng `/mobile`

- **Từ vựng**: Danh sách từ vựng Oxford A–Z, lọc theo chữ cái và loại từ, tìm kiếm, phát âm (UK/US qua `expo-av`), đánh dấu từ đã lưu (`AsyncStorage`).
- **Ngữ pháp**: Bài học markdown về các thì (`tenses`) và các loại câu (`sentences`).
- **Hẹn giờ**: Nhắc nhở lịch học bằng thông báo cục bộ (`expo-notifications`) và theo dõi streak cục bộ (`AsyncStorage`).
- **Lixi AI**: Giao diện chat AI Mentor (hiện trả thông báo chưa kết nối server; sẽ gọi proxy qua `server/`).

## Chạy `/mobile`

```bash
cd mobile
yarn install
cp .env.example .env
npx tsc --noEmit
npx expo start
```

> Lưu ý khi chạy trên điện thoại thật: điện thoại không truy cập được `localhost`, hãy đặt `EXPO_PUBLIC_API_URL` trong `mobile/.env` thành địa chỉ IP mạng LAN của máy chạy server (ví dụ `http://192.168.1.x:3000/api`) hoặc dùng tunnel.
