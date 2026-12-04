# PROGRESS - ml-service

Cập nhật lần cuối: 04/12/2026 bởi Copilot   Nhánh: feat/ml   Commit gần nhất trước E1: ac876a6

## Trạng thái
Xanh: `.venv\Scripts\python.exe -m pytest -q` (5 passed); `compileall` và kiểm tra JSON notebook thành công.

## Đã xong
- [x] Pipeline RF Baseline E1, huấn luyện được từ Duolingo theo chunk, lấy mẫu seed 42 đủ 500.000 dòng.
- [x] Tạo nhãn, split GroupShuffleSplit 80/20 theo user và lưu danh sách split tại `splits/duolingo.json`.
- [x] Xây đặc trưng dùng chung, chặn trường leakage, metrics, biểu đồ và tracking theo từng run.
- [x] Thêm sinh mock attempts và chạy thử `--source app`; output đã đánh dấu `mock=true`, không dùng báo cáo.
- [x] Thêm exporter snapshot Firestore/Emulator, notebook, requirements và tests.
- [x] Chạy `python train_baseline.py --source duolingo` thành công; artifacts nằm trong `results/baseline/`, model tại `models/rf_baseline/model.joblib`.

## Đang làm (dở dang)
- Không có.

## Chưa làm
- Chưa chạy exporter với Firebase Emulator hoặc snapshot app thật; cần có attempts trong Firestore.
- E2, E3 và FastAPI nằm ngoài phạm vi hiện tại.

## Vướng mắc / cần chủ dự án quyết định
- Không có quyết định chặn việc hoàn thành E1. Đánh giá Duolingo có mất cân bằng nhãn và ROC-AUC test gần ngẫu nhiên; cần xem đây là hạn chế thực nghiệm, không diễn giải điểm F1 là hiệu năng tốt.

## Quyết định kỹ thuật đã đưa ra
- Dùng lấy mẫu random-key cố định seed khi đọc CSV theo chunk để không nạp toàn bộ dữ liệu.
- Giữ ngưỡng `p_recall >= 0.8` theo cấu hình HLR; phân bố tập trung tại 1.0, còn đổi lên 0.9 chỉ giảm tỉ lệ dương khoảng 1.4 điểm phần trăm.
- Tách split mock trong `data/mock/` khỏi split app thật để lần chạy thử không làm hỏng split tương lai.
- Chỉ lưu model mới nhất ở `models/rf_baseline/`; các bản sao joblib dung lượng lớn không được nhân đôi.

## Cách chạy và kiểm tra nhanh
- `.\.venv\Scripts\python.exe -m pytest -q`
- `.\.venv\Scripts\python.exe train_baseline.py --source duolingo`
- `.\.venv\Scripts\python.exe generate_mock_logs.py`
- `.\.venv\Scripts\python.exe train_baseline.py --source app`
- `.\.venv\Scripts\python.exe export_snapshot.py` (cần Firestore/Emulator đang chạy)

## Bước tiếp theo đề xuất
1. Chạy exporter trên Emulator sau khi có dữ liệu attempts app.
2. Huấn luyện `--source app` với snapshot thật và xem GroupKFold cùng metrics riêng app.
3. Giữ nguyên E1; không triển khai E2/E3 nếu chưa được giao.
