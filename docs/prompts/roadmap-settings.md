# Cập nhật Lộ trình và Cài đặt theo ảnh tham khảo

Triển khai trên Web và Expo, giữ logo Haru, cyan, khối nội dung giấy kẻ ô tự mở rộng và footer phía dưới. Sidebar cuộn độc lập. Giữ nguyên bố cục hai tab và bốn mode trong bài.

Lộ trình: tiêu đề, mô tả, thẻ Hành trình của bạn với checkpoint thật, timeline Hangeul + sáu quyển Tiếng Hàn tổng hợp. Mỗi mốc có số thứ tự, tên, mô tả, số bài và thanh tiến độ dựa trên completion thật. Quyển chưa có nội dung ghi Đang chuẩn bị. Hangeul mở rộng danh sách bảy bài. Không đồng nhất quyển sách với chứng chỉ TOPIK; không giả tiến độ khi tải lỗi. Không khóa học tuần tự.

Cài đặt: panel sáng, nhóm tùy chọn dạng thẻ, dấu chọn rõ, tiêu đề và hành động luôn tiếp cận được, chỉ nội dung panel cuộn. Expo dùng màn riêng tôn trọng safe area. Các lựa chọn đang hỗ trợ (phiên âm, tốc độ, cỡ chữ Hàn) lưu qua API; giữ draft khi lỗi. Hiển thị tiếng Việt và giọng Yuna đúng cấu hình hiện tại, không giả bộ chọn ngôn ngữ/giọng chưa có dữ liệu. Dùng mẫu chữ Hàn xem trước. Các tùy chọn theme, bảng màu, font và tiện ích trong ảnh là phần mở rộng cần triển khai đầy đủ hợp đồng và kiểm thử trước khi thêm điều khiển; không đưa nút không hoạt động vào sản phẩm.

Dùng @haru/learning cho logic tiến độ chung, adapter HTTP tại composition root; không sửa ID, nội dung bài hoặc dữ liệu cũ. Chạy lint/typecheck/test/build, kiểm tra Expo và export; E2E Chromium/WebKit 360/768/1440 gồm timeline, điều hướng, lưu cài đặt/reload, focus/Escape/axe. Mở Web local đã nối API để xem; không tự cập nhật staging trong task thiết kế này.

Yêu cầu bổ sung: thiết kế sát ảnh, tránh không gian thừa; thẻ vừa nội dung, tiêu đề/badge gọn, CTA bên phải desktop, stack trên mobile. Viền tối 2px, bóng lệch 2–3px, mốc màu riêng và panel settings xanh rất nhạt. Giữ kích thước chạm tối thiểu và khối giấy cao tối thiểu theo viewport.
