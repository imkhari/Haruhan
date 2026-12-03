# Hướng dẫn UI/UX Haru

## Nhận diện thị giác

- **Bảng màu thương hiệu Web và Mobile.** Nút chính và thanh tiến độ dùng cyan `#0E7490`. Chữ nhấn, trạng thái hover và vòng focus Web dùng cyan đậm `#155E75`. Nền mục đang chọn dùng `#CFFAFE` và khối phụ dùng `#ECFEFF`. Trên Web, nền ngoài và các thẻ dùng trắng `#FFFFFF`; chữ chính `#172930` và chữ phụ `#41565E`. Màu đỏ báo lỗi và xanh lá báo thành công.
- **Kiểu chữ:** `Noto Sans` (tiếng Việt) và `Noto Sans KR` (tiếng Hàn) thông qua Fontsource trên Web và font hệ thống rõ nét trên Mobile. Không dùng nền giấy kẻ ô, chữ viết tay hoặc viền phác thảo.
- **Tương phản & Tiếp cận:** mọi cặp chữ/nền và điều khiển đạt ngưỡng tối thiểu WCAG 2.2 AA (`>= 4.5:1`), kích thước chạm tối thiểu `44×44 px` trên mobile, tiêu đề và vùng sống (`role="status"` / `role="alert"`) chuẩn hóa cho trình đọc màn hình.

## Bố cục App Shell & Responsive

- **Desktop Web (`>= 1024 px`):** Khung ứng dụng cố định trong viewport. Logo ở đầu sidebar trái (~232 px) cố định; danh sách điều hướng bên dưới và vùng nội dung bên phải cuộn độc lập. Sidebar không có hiệu ứng kéo quá mép; vùng nội dung giữ hiệu ứng cuộn quá mép tự nhiên của trình duyệt mà không truyền cuộn sang khung ngoài. Nội dung nền kẻ ô và chân trang nằm trong hai khối bo góc riêng trong vùng bên phải. Menu Từ vựng và Ngữ pháp có nhóm con; tính năng chưa triển khai được đánh dấu `Sắp ra mắt`.
- **Mobile Web (`< 1024 px`):** Header sticky gọn (56 px) có nút mở Drawer trượt trái, logo `Haru` và nút `Cài đặt`. Drawer dùng thẻ `<dialog>` mở bằng `showModal()` nên tự động cô lập nền (`inert`), quản lý focus và đóng bằng phím `Esc` hoặc click nền.
- **Mobile Expo (iOS/Android):** Dùng Expo Router `Stack` tôn trọng safe-area và nút Back hệ thống Android; nút menu trên header mở điều hướng cuộn được, có nhóm con Từ vựng và Ngữ pháp. Trang chủ có bộ chuyển `Theo lộ trình` / `Theo chủ đề`, thẻ tiến độ và đường dẫn nhanh.

- Khối giấy kẻ ô trên Web cao tối thiểu gần bằng viewport khi nội dung ngắn; chân trang nằm phía dưới và xuất hiện khi cuộn. Khi nội dung dài, khối tự mở rộng theo nội dung.

## Ngữ pháp theo giáo trình

Web và Expo dùng cùng catalog để tìm cấu trúc tiếng Hàn, giải thích và ví dụ tiếng Việt; người học chọn giáo trình → bài → mẫu ngữ pháp. Những quyển chưa có dữ liệu ghi `Sắp ra mắt`. Chi tiết mẫu hiển thị cấu trúc, cách dùng và ví dụ hiện có; không suy diễn tiến độ ngữ pháp từ tiến độ từ vựng. Bài tập và sổ tay ngữ pháp chưa được triển khai.

## Trang chủ và Lộ trình Web

- Trang chủ đặt bài kế tiếp và tiến độ trong thẻ **Hôm nay học gì?**. Tab **Theo lộ trình** hiển thị các chặng Haru và kệ sáu quyển **Tiếng Hàn tổng hợp** với thiết kế bìa riêng. Kệ ghi rõ nội dung học theo giáo trình đang được chuẩn bị.
- Lộ trình hiển thị các chặng theo trục dọc, mở danh sách bài theo nhóm trong chặng Hangeul và dùng nhãn **Sắp ra mắt** cho các chặng chưa mở. Mỗi bài là một hàng liên kết có số thứ tự, tên bài, mục tiêu và trạng thái khi có dữ liệu.

## Bảng chữ cái và bài học Hangeul

- Web và Expo dùng cùng catalog để tra chữ, tên/cách đọc, cấu tạo và mẫu ghép. Các nhóm trong bảng chữ cái là cách chia để học; phần giải thích âm dùng quy tắc phát âm đã dẫn nguồn.
- Cài đặt áp dụng cho phiên âm, cỡ chữ Hàn và tốc độ audio. Khi thiếu bản ghi, hiển thị trạng thái ngay trong phần chi tiết. Phát tối đa một bản ghi và dừng khi đổi chữ hoặc rời màn.
- Trang chủ gợi ý bài chưa hoàn thành đầu tiên. Màn bài học mở bài đứng tiếp theo trong thứ tự của chặng sau khi lưu thành công.

## Phản hồi trạng thái mạng & cơ sở dữ liệu

- Phân biệt đang tải, chưa đăng nhập, chưa có bài xuất bản, lỗi tải tiến độ và tiến độ đã xác nhận. Khi lỗi, hiển thị **Thử lại** trong thẻ tiến độ và tiếp tục hiển thị danh mục có sẵn.

## Tài khoản và kết nối

- Đăng ký có xác nhận mật khẩu, hiện/ẩn mật khẩu và giải thích giữ tiến độ guest. Đăng nhập tài khoản có sẵn không tự gộp tiến độ guest.
- Tài khoản đã đăng ký có khối bảo mật (đổi mật khẩu, đăng xuất thiết bị khác) và khối xóa tài khoản riêng. Xóa yêu cầu mật khẩu và gõ `XÓA`, mô tả rõ dữ liệu không khôi phục. Form xác nhận mở ngay trong trang, không dùng modal.
- Phiên hết hạn có lối đăng nhập lại hoặc chủ động học thử bằng guest mới. Lỗi mạng/503/timeout giữ token, không đổi danh tính.
- Thông báo phản hồi chậm trung tính, biến mất khi không còn request chậm. Timeout không khẳng định ghi thất bại: cho kiểm tra phiên/tài khoản trước khi gửi lại. Không có retry ghi tự động.
- Khi xóa lỗi không rõ kết quả, nút kiểm tra trạng thái kiểm tra phiên. Phiên không còn hợp lệ chỉ chứng minh không thể truy cập bằng phiên đó, không phải bằng chứng chắc chắn tài khoản đã xóa.
- Quên mật khẩu qua email ghi rõ chưa khả dụng trong bản thử nghiệm, không hiển thị thông báo gửi email giả.

## Tiếp tục học trong bố cục hiện có

- Khi có checkpoint hợp lệ, Trang chủ có một CTA Tiếp tục học chính, tên quyển/bài và phần hiện tại. Tiến độ Hangeul giữ trong hero hiện có; không mất lối mở lộ trình.
- Theo quyết định hoàn tác bố cục ngày 2026-12-03: dùng hai tab Từ vựng / Ngữ pháp, bộ chọn bốn chế độ Flashcard / Trắc nghiệm / Gõ từ / Luyện nghe ở vị trí cũ. Ngữ pháp hiển thị toàn danh sách và xác nhận Đã xem từng mẫu; checkpoint đưa về mẫu đang xem. Danh sách bài giữ dạng thẻ ban đầu. Không thêm thẻ hero hoặc thanh điều hướng ba bước mới.
- Bộ lọc Tất cả/Đã thuộc/Chưa thuộc lưu cùng vị trí. Empty filter trở về tất cả và giải thích; khôi phục mặt trước, không phát audio.
- Thông báo vị trí phân biệt đang tải, pending, đã xác nhận, lỗi và xung đột. Có tải vị trí mới hoặc chủ động lưu đề xuất. Chưa đọc metadata không được hiển thị Chưa học thay thế lỗi.
- Danh sách bài dùng hàng liên kết gọn. Đang học dựa vào checkpoint hoặc hoạt động từ đã lưu; completed cũ vẫn hiển thị hoàn thành. Không bịa lịch sử gần nhất từ số từ đã thuộc.
- Khi reload, đáp án đang gõ/điểm phiên cũ không được phục hồi; vị trí câu được phục hồi và kết quả tính trong phiên mới, có giải thích ngay trên màn.
