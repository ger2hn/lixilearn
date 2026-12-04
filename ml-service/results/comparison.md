# So sánh mô hình

## Phạm vi và cách tính

Bảng so sánh gốc dùng artifacts của năm run Duolingo `mock=false`; phần E3b bên dưới là phép so sánh bổ sung. Không huấn luyện lại các mô hình cũ. Tất cả dùng cùng mẫu 500.000 dòng và cùng split theo `user_id`. Test metrics được tính từ `predictions_test.csv`; F1 và các metric phụ thuộc ngưỡng được tính lại từ `y_proba` ở cả hai ngưỡng.

Ngưỡng thứ hai là tỉ lệ lớp dương train chung **0.8533343**. Giá trị lấy từ `metrics.train.class_distribution` của E1/E2/E3 và `config.train_positive_rate` của Logistic Regression/XGBoost; không cần tính lại từ dữ liệu thô. PR-AUC trong báo cáo là Average Precision. Mốc “luôn đoán lớp dương” dùng score hằng bằng 1; Accuracy bằng tỉ lệ dương test, ROC-AUC bằng 0.5 và PR-AUC bằng tỉ lệ dương test.

### Quy tắc tại ngưỡng 0.5

Các chỉ số trong bảng so sánh được tính lại từ `y_proba` với quy tắc lớp dương nếu `y_proba >= 0.5`. `metrics.json` và `experiments.csv` giữ chỉ số từ `model.predict`; với các run E1/E2 này, dự đoán lưu sẵn tương đương quy tắc `y_proba > 0.5`, nên xác suất đúng 0.5 được gán lớp 0. Đã xác nhận có 130 dòng hòa ở E1 (103 nhãn dương, 27 âm) và 222 ở E2 (186 dương, 36 âm). Vì phần lớn dòng hòa là nhãn dương, dùng `>= 0.5` làm Accuracy/F1 cao hơn:

| Run | Nguồn `model.predict` (`metrics.json`/`experiments.csv`) | Tính lại với `y_proba >= 0.5` |
|---|---:|---:|
| E1: Accuracy / F1 dương | 0.7783 / 0.8726 | 0.7790 / 0.8731 |
| E2: Accuracy / F1 dương | 0.7886 / 0.8794 | 0.7901 / 0.8804 |

Khi chép **bảng so sánh theo ngưỡng** vào báo cáo, dùng `comparison.csv` (và các số đã trình bày ở đây), vì file này áp dụng cùng quy tắc `>=` cho mọi mô hình. `metrics.json` và `experiments.csv` vẫn là nguồn đúng cho metric gốc được tính bằng `model.predict`; không sửa các artifacts đó.

| Mô hình | Ngưỡng | ROC-AUC | PR-AUC | F1 dương | F1 lớp âm | Balanced accuracy | Accuracy |
|---|---:|---:|---:|---:|---:|---:|---:|
| RF E1 | 0.5000 | 0.5274 | 0.8638 | 0.8731 | 0.1444 | 0.5090 | 0.7790 |
| RF E1 | 0.8533 | 0.5274 | 0.8638 | 0.7748 | 0.2194 | 0.5210 | 0.6504 |
| RF E2 | 0.5000 | 0.5322 | 0.8648 | 0.8804 | 0.1407 | 0.5113 | 0.7901 |
| RF E2 | 0.8533 | 0.5322 | 0.8648 | 0.7693 | 0.2269 | 0.5263 | 0.6446 |
| RF E3 (tuned) | 0.5000 | 0.6082 | 0.8945 | 0.9220 | 0.0244 | 0.5055 | 0.8555 |
| RF E3 (tuned) | 0.8533 | 0.6082 | 0.8945 | 0.7397 | 0.2796 | 0.5736 | 0.6175 |
| Logistic Regression | 0.5000 | 0.5989 | 0.8902 | 0.9219 | 0.0083 | 0.5019 | 0.8552 |
| Logistic Regression | 0.8533 | 0.5989 | 0.8902 | 0.7629 | 0.2743 | 0.5691 | 0.6425 |
| XGBoost | 0.5000 | 0.6076 | 0.8945 | 0.9220 | 0.0301 | 0.5068 | 0.8557 |
| XGBoost | 0.8533 | 0.6076 | 0.8945 | 0.7373 | 0.2799 | 0.5739 | 0.6151 |
| Luôn đoán lớp dương | 0.5000 | 0.5000 | 0.8550 | 0.9218 | 0.0000 | 0.5000 | 0.8550 |
| Luôn đoán lớp dương | 0.8533 | 0.5000 | 0.8550 | 0.9218 | 0.0000 | 0.5000 | 0.8550 |

Ở ngưỡng 0.5, Accuracy của RF E3, Logistic Regression và XGBoost xấp xỉ mốc đoán dương; F1 lớp âm cũng rất thấp. Ngưỡng train-positive-rate tăng F1 lớp âm và balanced accuracy nhưng làm giảm Accuracy và F1 dương. ROC-AUC và PR-AUC không phụ thuộc ngưỡng.

## Khoảng tin cậy riêng theo mô hình

Các khoảng dưới đây là CI 95% percentile bootstrap theo user, 200 lần, seed 42. Bảng đầy đủ và run IDs nằm trong [comparison.csv](./comparison.csv).

| Mô hình | ROC-AUC (95% CI) | PR-AUC (95% CI) |
|---|---:|---:|
| RF E1 | 0.5274 (0.5184–0.5380) | 0.8638 (0.8607–0.8671) |
| RF E2 | 0.5322 (0.5235–0.5444) | 0.8648 (0.8615–0.8679) |
| RF E3 (tuned) | 0.6082 (0.5997–0.6191) | 0.8945 (0.8916–0.8978) |
| Logistic Regression | 0.5989 (0.5902–0.6107) | 0.8902 (0.8870–0.8937) |
| XGBoost | 0.6076 (0.5988–0.6186) | 0.8945 (0.8916–0.8976) |

## So sánh paired theo user

Mỗi bootstrap resample lấy cùng danh sách user cho cả hai mô hình trong cặp. Hiệu số là mô hình đứng trước trừ mô hình đứng sau; CI 95% và cả hiệu số quan sát được lưu trong [comparison_pairs.csv](./comparison_pairs.csv). Kết luận bên dưới dựa trên CI của hiệu số, không chỉ dựa vào việc CI riêng lẻ chồng lấp hay không.

| Cặp | Δ ROC-AUC trung bình (95% CI) | Δ PR-AUC trung bình (95% CI) | Kết luận |
|---|---:|---:|---|
| E2 − E1 | +0.0049 (+0.0022–+0.0074) | +0.0011 (−0.0001–+0.0020) | ROC-AUC: khác biệt ổn định nhưng nhỏ. PR-AUC: CI chứa 0, chưa phân biệt được. CI ROC-AUC riêng của E1/E2 chồng lấp, nhưng CI paired không chứa 0. |
| E3 − E2 | +0.0760 (+0.0701–+0.0817) | +0.0296 (+0.0265–+0.0322) | Cả hai hiệu số ổn định và đáng kể về độ lớn. CI riêng của E3 và E2 không chồng lấp ở cả hai metric. |
| E3 − XGBoost | +0.0007 (−0.0005–+0.0022) | +0.00003 (−0.00063–+0.00079) | Cả hai CI paired chứa 0, chưa phân biệt được. CI riêng của E3/XGBoost cũng chồng lấp ở ROC-AUC và PR-AUC. PR-AUC quan sát được của XGBoost cao hơn E3 khoảng 0.00002, nhưng khác biệt không ổn định. |
| E3 − Logistic | +0.0094 (+0.0069–+0.0119) | +0.0043 (+0.0031–+0.0056) | Cả hai hiệu số ổn định nhưng nhỏ. CI riêng của E3/Logistic chồng lấp; paired CI không chứa 0 ở cả hai metric. |
| E3 − E3b | +0.0029 (+0.0019–+0.0040) | +0.0013 (+0.0008–+0.0020) | E3 cao hơn E3b ở cả hai metric; cả hai CI paired không chứa 0. Chênh lệch có ý nghĩa thống kê nhưng nhỏ về độ lớn. |

RF E3 có hiệu số ổn định so với E2 và Logistic Regression. Không có khác biệt ổn định giữa E3 và XGBoost; vì vậy không kết luận một mô hình trong cặp này vượt trội.

### Bổ sung E3b tương thích app

E3b (`rf_tuned_app`) dùng tám đặc trưng E2, bỏ `learning_language` và `ui_language`, nhưng giữ nguyên mẫu/split và tham số tốt nhất của E3. Fit dùng một worker; dự đoán lớp dương theo `y_proba >= 0.5`.

| Mô hình | ROC-AUC | PR-AUC (Average Precision) | F1 lớp âm |
|---|---:|---:|---:|
| E3 | 0.6082 | 0.8945 | 0.0244 |
| E3b | 0.6053 | 0.8932 | 0.0302 |

Paired user bootstrap (200 resamples, seed 42) cho hiệu số **E3 − E3b** là +0.00287 ROC-AUC (95% CI +0.00185 đến +0.00397) và +0.00128 PR-AUC (95% CI +0.00078 đến +0.00196); cả hai CI đều không chứa 0. Vì vậy E3b thấp hơn E3 một chút với khác biệt có ý nghĩa thống kê trong mẫu này, song mức giảm tuyệt đối nhỏ. Kết quả paired được thêm vào `comparison_pairs.csv`; bảng/biểu đồ tổng hợp cũ không bị ghi đè.

## Thời gian và chênh lệch train-test

Gaps bằng metric train trừ metric test tại ngưỡng 0.5; số liệu train và thời gian lấy từ artifacts của đúng run ID. Chi tiết cũng có trong [comparison.csv](./comparison.csv).

| Mô hình | Run ID | Fit (giây) | Δ Accuracy train-test | Δ F1 dương train-test |
|---|---|---:|---:|---:|
| RF E1 | `20261204T091502494822Z_duolingo` | 13.608 | +0.2081 | +0.1194 |
| RF E2 | `20261204T100207559876Z_duolingo` | 92.010 | +0.1971 | +0.1121 |
| RF E3 | `20261204T102042527999Z_duolingo` | 52.509 | −0.0007 | −0.0004 |
| Logistic Regression | `20261204T104951410581Z_duolingo` | 1.152 | −0.0015 | −0.0009 |
| XGBoost | `20261204T105003957018Z_duolingo` | 7.781 | −0.0009 | −0.0005 |

## Hạn chế

- Nhãn Duolingo là proxy `p_recall >= 0.8`, không phải kết quả đúng/sai được quan sát trực tiếp.
- Lớp dương chiếm khoảng 85% dữ liệu; Accuracy/F1 dương cao cần được đọc cùng F1 lớp âm và balanced accuracy.
- Nền tảng chỉ có 3 đặc trưng thô (`delta`, `history_seen`, `history_correct`); các đặc trưng E2 là biến dẫn xuất từ các thông tin này.
- E3 chọn tham số trên mẫu con 10.000 dòng của train bằng average precision; không dùng test để tuning.
- Mỗi mô hình chỉ có một seed (42), nên chưa đánh giá độ biến thiên giữa nhiều lần train.
- F1 lớp âm rất thấp ở ngưỡng 0.5, đặc biệt E3, Logistic Regression và XGBoost; mô hình vẫn yếu trong nhận diện lớp âm.
- Bootstrap phản ánh độ bất định theo user của test set hiện có, không thay thế đánh giá trên snapshot hoặc seed độc lập.

## Mô hình dự kiến dùng cho `/predict`

Chọn Random Forest E3 (`rf_tuned`) cho `/predict` theo mục tiêu đề tài; E3b giữ vai trò phiên bản tương thích app. E3b thấp hơn E3 một mức nhỏ ở ROC-AUC và PR-AUC trong paired bootstrap. So sánh E3/XGBoost vẫn chưa phân biệt được rõ; không tuyên bố E3 vượt trội XGBoost. Chưa xây API `/predict` trong bước này.
