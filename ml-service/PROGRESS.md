# PROGRESS - ml-service

Cập nhật lần cuối: 04/12/2026 bởi Copilot   Nhánh: feat/ml   Commit triển khai E1: 4f5af81

## Trạng thái
Xanh: `.venv\Scripts\python.exe -m pytest -q` (33 passed); `compileall` thành công.

## Đã xong
- [x] Pipeline RF Baseline E1, huấn luyện được từ Duolingo theo chunk, lấy mẫu seed 42 đủ 500.000 dòng.
- [x] Tạo nhãn, split GroupShuffleSplit 80/20 theo user và lưu danh sách split tại `splits/duolingo.json`.
- [x] Xây đặc trưng dùng chung, chặn trường leakage, metrics, biểu đồ và tracking theo từng run.
- [x] Thêm sinh mock attempts và chạy thử `--source app`; output đã đánh dấu `mock=true`, không dùng báo cáo.
- [x] Thêm exporter snapshot Firestore/Emulator, notebook, requirements và tests.
- [x] Chạy `python train_baseline.py --source duolingo` thành công; artifacts nằm trong `results/baseline/`, model tại `models/rf_baseline/model.joblib`.
- [x] E2 Feature Engineering: thêm `build_features_v2`, metric PR-AUC/F1 lớp âm, chạy cùng 500.000 dòng và `splits/duolingo.json`; artifacts tại `results/rf_feature_engineering/`, model tại `models/rf_feature_engineering/model.joblib`.
- [x] E2 train/test: Accuracy 0.9872/0.7886, F1 0.9925/0.8794, ROC-AUC 0.9980/0.5323, PR-AUC 0.9997/0.8648, F1 lớp âm 0.9547/0.1423; fit 92.01 giây.
- [x] E3: chọn E2 bằng train-only GroupKFold average precision (E1 0.8618, E2 0.8683), tune trên 10.000 dòng train và fit model cuối trên toàn bộ train; artifacts tại `results/rf_tuned/`, model tại `models/rf_tuned/model.joblib`.
- [x] E3 test: Accuracy 0.8555, F1 0.9220, ROC-AUC 0.6082, PR-AUC 0.8945, F1 lớp âm 0.0244; search 28.73 giây, fit toàn train 52.51 giây.
- [x] Bước so sánh 1: huấn luyện Logistic Regression (StandardScaler) và XGBoost bằng đặc trưng E2, mẫu 500.000 dòng và split E1; không tuning, giới hạn worker.
- [x] Logistic Regression run `20261204T104951410581Z_duolingo`: train/test ROC-AUC 0.5959/0.5989, PR-AUC 0.8875/0.8902, F1 dương 0.9210/0.9219, F1 âm 0.0085/0.0083; fit 1.15 giây.
- [x] XGBoost run `20261204T105003957018Z_duolingo`: train/test ROC-AUC 0.6247/0.6076, PR-AUC 0.9003/0.8945, F1 dương 0.9215/0.9220, F1 âm 0.0294/0.0301; fit 7.78 giây.
- [x] Thêm XGBoost vào requirements; evaluate hỗ trợ tree importance và trị tuyệt đối hệ số tuyến tính. Prediction CSV ghi train positive rate để phục vụ ngưỡng cố định ở bước compare.
- [x] Bước so sánh 2: thêm `compare.py`; chỉ đọc prediction test/run metrics/config/tracking hiện có, không huấn luyện lại.
- [x] Chọn E1 mới nhất `20261204T091502494822Z_duolingo`; E2 `20261204T100207559876Z_duolingo`; E3 `20261204T102042527999Z_duolingo`; Logistic Regression `20261204T104951410581Z_duolingo`; XGBoost `20261204T105003957018Z_duolingo`.
- [x] Tính lại test metrics ở ngưỡng 0.5 và train positive rate chung 0.8533343; 95% CI ROC-AUC/PR-AUC dùng bootstrap theo user 200 lần (seed 42). Tỉ lệ train lấy từ config hoặc `metrics.train.class_distribution`, không cần fallback sang raw sample.
- [x] Sinh `results/comparison.csv`, ROC/PR chung và bar chart ROC-AUC/PR-AUC có CI; CSV có run_id, thời gian train, train/test metrics và train-test gaps tại ngưỡng 0.5.
- [x] Bước 3: tạo `results/comparison_pairs.csv` bằng paired user bootstrap 200 lần, seed 42, và `results/comparison.md`; không fit lại mô hình.
- [x] Paired deltas (E3 trừ mô hình so sánh): E3−E2 ROC +0.07603 [0.07013, 0.08169], PR +0.02962 [0.02652, 0.03224]; E3−XGBoost ROC +0.00070 [−0.00046, 0.00221], PR +0.00003 [−0.00063, 0.00079]; E3−Logistic ROC +0.00937 [0.00687, 0.01193], PR +0.00432 [0.00312, 0.00561]. E2−E1 ROC +0.00492 [0.00216, 0.00737], PR +0.00105 [−0.00006, 0.00205].
- [x] Kết luận theo paired CI và đối chiếu CI riêng; chọn RF E3 làm mục tiêu `/predict` theo trọng tâm đề tài, không tuyên bố vượt trội XGBoost.
- [x] Bước 4, việc 1: xác nhận chênh lệch E1/E2 do 130/222 dòng có `y_proba == 0.5`; `model.predict` tương đương `> 0.5`, còn `comparison.csv` dùng `>= 0.5`. Đã ghi quy tắc và nguồn chuẩn cho bảng so sánh vào `results/comparison.md`; không sửa metric artifacts gốc.
- [x] Bước 4, việc 2 (E3b): thêm `train_tuned_app.py`; fit E2 features bỏ `learning_language`, `ui_language` bằng đúng tham số E3 (`max_depth=10`, `min_samples_leaf=4`, `max_features=log2`, `class_weight=None`), cùng mẫu 500.000 dòng và `splits/duolingo.json`; dùng `n_jobs=1`, nhãn dự đoán `y_proba >= 0.5`. Run `20261204T131720169021Z_duolingo`; test ROC-AUC 0.6053, PR-AUC 0.8932, F1 lớp âm 0.0302.
- [x] Bổ sung paired bootstrap E3−E3b (200 lần, seed 42): Δ ROC-AUC +0.00287 [0.00185, 0.00397], Δ PR-AUC +0.00128 [0.00078, 0.00196]; E3b thấp hơn E3 với CI không chứa 0 ở cả hai metric, chênh lệch tuyệt đối nhỏ. Chỉ append vào `results/comparison_pairs.csv`, không chạy lại comparison tổng thể.
- [x] FastAPI `/predict`: nạp `rf_tuned_app` lúc startup, dùng `build_features_v2` chung với huấn luyện, validate tối đa 200 item; thiếu model trả health `modelLoaded=false` và predict 503 kèm lệnh huấn luyện.
- [x] Test API với TestClient: health, predict, item lần đầu, validation 422, giới hạn và thứ tự, thiếu model 503, xác suất trùng trực tiếp với pipeline đặc trưng (<1e-9); thêm README và dependencies FastAPI/uvicorn/httpx.

## Đang làm (dở dang)
- Không có.

## Chưa làm
- Chưa chạy exporter với Firebase Emulator hoặc snapshot app thật; cần có attempts trong Firestore.

## Vướng mắc / cần chủ dự án quyết định
- Không có quyết định chặn việc hoàn thành E1. Đánh giá Duolingo có mất cân bằng nhãn và ROC-AUC test gần ngẫu nhiên; cần xem đây là hạn chế thực nghiệm, không diễn giải điểm F1 là hiệu năng tốt.
- Artifacts E1 cũ không lưu PR-AUC/F1 lớp âm; không chạy lại hay chỉnh sửa E1 để bổ sung hai metric này.
- E3 test có F1 lớp âm 0.0244 và accuracy gần tỉ lệ lớp dương; không xem F1 dương cao là hiệu năng tốt cho lớp thiểu số.
- Kết quả so sánh giới hạn ở một seed, nhãn proxy và split Duolingo hiện có; xem mục hạn chế trong `results/comparison.md`.

## Quyết định kỹ thuật đã đưa ra
- Dùng lấy mẫu random-key cố định seed khi đọc CSV theo chunk để không nạp toàn bộ dữ liệu.
- Giữ ngưỡng `p_recall >= 0.8` theo cấu hình HLR; phân bố tập trung tại 1.0, còn đổi lên 0.9 chỉ giảm tỉ lệ dương khoảng 1.4 điểm phần trăm.
- Tách split mock trong `data/mock/` khỏi split app thật để lần chạy thử không làm hỏng split tương lai.
- Chỉ lưu model mới nhất ở `models/rf_baseline/`; các bản sao joblib dung lượng lớn không được nhân đôi.
- E2 thêm `log_delta`, `historical_accuracy`, `history_wrong` và `delta_x_historical_accuracy`; lần đầu có `history_seen = 0` cho accuracy bằng 0.
- E2 giới hạn worker fit tạm thời còn 1 do bộ nhớ khả dụng thấp; model vẫn giữ `n_jobs=-1` đã chốt và mọi dữ liệu/nhãn/split trùng E1.
- E3 chọn feature bằng average precision trên GroupKFold 3 folds, chỉ từ 10.000 dòng lấy ngẫu nhiên cố định trong train; RandomizedSearchCV 8 lượt, GridSearchCV 5 cấu hình quanh nghiệm tốt.
- E3 dùng một worker cho search và final fit do giới hạn RAM; cấu hình tuned được lưu riêng, không dùng test để chọn feature hay tham số.
- E3b đọc tham số E3 đã lưu, không tuning; bỏ hai categorical language columns để tương thích input app. `OneHotEncoder(handle_unknown="ignore")` ở E3 xử lý ngôn ngữ lạ bằng vector one-hot toàn 0 cho cột categorical đó, không phát sinh lỗi.
- So sánh LR/XGBoost dùng StandardScaler cho numeric của LR, OneHotEncoder cho ngôn ngữ, XGBoost `n_jobs=1`; tham số cố định, không tuning.
- Compare chọn run `source=duolingo`, `mock=false` mới nhất cho từng version; train/time lấy theo run_id khớp giữa metrics và experiments. Ngưỡng train lấy từ config hoặc class distribution đã lưu; nếu thiếu mới đọc lại mẫu cố định và split, không fit.
- Paired CI so hiệu số ROC-AUC/PR-AUC bằng cùng resample user cho cả hai mô hình trong từng cặp; kết luận khác biệt chỉ dựa trên CI hiệu số, đồng thời đối chiếu CI riêng.
- Mục tiêu `/predict` được chọn là RF E3 theo định hướng đề tài; CI paired không cho thấy E3 khác biệt rõ với XGBoost.

## Cách chạy và kiểm tra nhanh
- `.\.venv\Scripts\python.exe -m pytest -q`
- `.\.venv\Scripts\python.exe train_baseline.py --source duolingo`
- `.\.venv\Scripts\python.exe generate_mock_logs.py`
- `.\.venv\Scripts\python.exe train_baseline.py --source app`
- `.\.venv\Scripts\python.exe train_feature_engineering.py`
- `.\.venv\Scripts\python.exe train_tuned.py`
- `.\.venv\Scripts\python.exe train_classical_models.py`
- `.\.venv\Scripts\python.exe compare.py`
- `.\.venv\Scripts\python.exe export_snapshot.py` (cần Firestore/Emulator đang chạy)

## Bước tiếp theo đề xuất
1. Giữ nguyên artifacts E1/E2/E3 và kết quả comparison cũ.
2. Tích hợp API `/predict` với luồng `/recommend` ở server khi được giao.
