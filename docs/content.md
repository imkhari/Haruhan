# Hợp đồng nội dung bài Hangeul

Dùng dữ liệu JSON có phiên bản và schema kiểm tra khi build. Cấu trúc dưới đây là hợp đồng dự kiến cho P02. Giữ trường tối thiểu đáp ứng UI.

| Đối tượng | Trường chính |
| --- | --- |
| Bài | `id` ổn định, `slug` duy nhất, `schemaVersion`, `contentVersion`, `order`, `status` draft/published, `titleVi`, `objectiveVi`, `characters`, `questions` |
| Chữ | `id`, `glyph`, `kind`, `descriptionVi`, phiên âm tùy chọn, audio tùy chọn có `src` và `creditId` |
| Câu nhận diện | `id`, `promptVi`, các lựa chọn có ID, `correctOptionId`, `explanationVi` |
| Nguồn/giấy phép | `creditId`, tác giả hoặc đơn vị có quyền, nguồn hay hồ sơ cấp quyền, điều kiện sử dụng, người duyệt và ngày duyệt |

Validate kiểu, slug/order trùng, tham chiếu câu và đáp án, credit của audio, file audio khai báo và mục tiêu học. Bài xuất bản phải có danh sách chữ và câu hỏi hợp lệ. Luồng duyệt cần người chịu trách nhiệm xác nhận tính chính xác tiếng Hàn, lời giải tiếng Việt và quyền sử dụng. Chỉ đóng gói catalog published trong bản phát hành web và mobile. ID, thứ tự và metadata phải nhất quán giữa hai bản.

Khi nhập hoặc so sánh chuỗi tiếng Hàn, ưu tiên chuẩn hóa Unicode NFC. Giữ dấu tiếng Việt và Hangul gốc khi hiển thị. Tránh biến phiên âm thành quy tắc chấm khi bài tập kiểm tra chữ Hàn. Giữ fixture nhỏ, có nhãn, và chỉ dùng ở local/test. Khi chưa có audio được duyệt, cung cấp chữ và giải thích, đồng thời hiển thị trạng thái thiếu audio.
