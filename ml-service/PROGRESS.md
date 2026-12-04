# PROGRESS - ml-service

Cập nhật lần cuối: 04/12/2026 bởi Copilot   Nhánh: feat/ml   Commit triển khai E1: 4f5af81

## Trạng thái
Xanh: `.venv\Scripts\python.exe -m pytest -q` (8 passed); `compileall` thành công.

## Đã xong
- [x] Pipeline RF Baseline E1, huấn luyện được từ Duolingo theo chunk, lấy mẫu seed 42 đủ 500.000 dòng.
- [x] Tạo nhãn, split GroupShuffleSplit 80/20 theo user và lưu danh sách split tại `splits/duolingo.json`.
- [x] Xây đặc trưng dùng chung, chặn trường leakage, metrics, biểu đồ và tracking theo từng run.
- [x] Thêm sinh mock attempts và chạy thử `--source app`; output đã đánh dấu `mock=true`, không dùng báo cáo.
- [x] Thêm exporter snapshot Firestore/Emulator, notebook, requirements và tests.
- [x] Chạy `python train_baseline.py --source duolingo` thành công; artifacts nằm trong `results/baseline/`, model tại `models/rf_baseline/model.joblib`.
- [x] E2 Feature Engineering: thêm `build_features_v2`, metric PR-AUC/F1 lớp âm, chạy cùng 500.000 dòng và `splits/duolingo.json`; artifacts tại `results/rf_feature_engineering/`, model tại `models/rf_feature_engineering/model.joblib`.
- [x] E2 train/test: Accuracy 0.9872/0.7886, F1 0.9925/0.8794, ROC-AUC 0.9980/0.5323, PR-AUC 0.9997/0.8648, F1 lớp âm 0.9547/0.1423; fit 92.01 giây.

## Đang làm (dở dang)
- Không có.

## Chưa làm
- Chưa chạy exporter với Firebase Emulator hoặc snapshot app thật; cần có attempts trong Firestore.
- E3 và FastAPI chưa làm; chỉ tiếp tục E3 sau khi chủ dự án duyệt.

## Vướng mắc / cần chủ dự án quyết định
- Không có quyết định chặn việc hoàn thành E1. Đánh giá Duolingo có mất cân bằng nhãn và ROC-AUC test gần ngẫu nhiên; cần xem đây là hạn chế thực nghiệm, không diễn giải điểm F1 là hiệu năng tốt.
- Artifacts E1 cũ không lưu PR-AUC/F1 lớp âm; không chạy lại hay chỉnh sửa E1 để bổ sung hai metric này.

## Quyết định kỹ thuật đã đưa ra
- Dùng lấy mẫu random-key cố định seed khi đọc CSV theo chunk để không nạp toàn bộ dữ liệu.
- Giữ ngưỡng `p_recall >= 0.8` theo cấu hình HLR; phân bố tập trung tại 1.0, còn đổi lên 0.9 chỉ giảm tỉ lệ dương khoảng 1.4 điểm phần trăm.
- Tách split mock trong `data/mock/` khỏi split app thật để lần chạy thử không làm hỏng split tương lai.
- Chỉ lưu model mới nhất ở `models/rf_baseline/`; các bản sao joblib dung lượng lớn không được nhân đôi.
- E2 thêm `log_delta`, `historical_accuracy`, `history_wrong` và `delta_x_historical_accuracy`; lần đầu có `history_seen = 0` cho accuracy bằng 0.
- E2 giới hạn worker fit tạm thời còn 1 do bộ nhớ khả dụng thấp; model vẫn giữ `n_jobs=-1` đã chốt và mọi dữ liệu/nhãn/split trùng E1.

## Cách chạy và kiểm tra nhanh
- `.\.venv\Scripts\python.exe -m pytest -q`
- `.\.venv\Scripts\python.exe train_baseline.py --source duolingo`
- `.\.venv\Scripts\python.exe generate_mock_logs.py`
- `.\.venv\Scripts\python.exe train_baseline.py --source app`
- `.\.venv\Scripts\python.exe train_feature_engineering.py`
- `.\.venv\Scripts\python.exe export_snapshot.py` (cần Firestore/Emulator đang chạy)

## Bước tiếp theo đề xuất
1. Chạy exporter trên Emulator sau khi có dữ liệu attempts app.
2. Chờ chủ dự án duyệt trước khi bắt đầu E3.
3. Giữ nguyên E1 artifacts, nhãn và split đã chốt.
