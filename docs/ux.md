# Hướng dẫn UI/UX Haru

## Nhận diện thị giác

- **Bảng màu thương hiệu Web và Mobile.** Nút chính và thanh tiến độ dùng cyan `#0E7490`. Chữ nhấn, trạng thái hover và vòng focus Web dùng cyan đậm `#155E75`. Nền mục đang chọn dùng `#CFFAFE` và khối phụ dùng `#ECFEFF`. Giữ nền giấy ấm `#F8F7F2`, thẻ trắng `#FFFFFF`, chữ chính `#172930` và chữ phụ `#41565E`. Màu đỏ báo lỗi và xanh lá báo thành công.
- **Kiểu chữ:** `Noto Sans` (tiếng Việt) và `Noto Sans KR` (tiếng Hàn) thông qua Fontsource trên Web và font hệ thống rõ nét trên Mobile. Không dùng nền giấy kẻ ô, chữ viết tay hoặc viền phác thảo.
- **Tương phản & Tiếp cận:** mọi cặp chữ/nền và điều khiển đạt ngưỡng tối thiểu WCAG 2.2 AA (`>= 4.5:1`), kích thước chạm tối thiểu `44×44 px` trên mobile, tiêu đề và vùng sống (`role="status"` / `role="alert"`) chuẩn hóa cho trình đọc màn hình.

## Bố cục App Shell & Responsive

- **Desktop Web (`>= 1024 px`):** Sidebar trái (~232 px) bám đầu viewport khi cuộn, chia hai nhóm `HỌC TẬP` và `HỆ THỐNG`, kèm liên kết bỏ qua nội dung chính và nhãn phiên ở chân sidebar. Nội dung bên phải cuộn theo trang. Trang chủ và Lộ trình dùng vùng rộng tối đa 1280 px cho lưới thẻ và trục chặng. Các trang còn lại dùng vùng rộng tối đa 1024 px.
- **Mobile Web (`< 1024 px`):** Header sticky gọn (56 px) có nút mở Drawer trượt trái, logo `Haru` và nút `Cài đặt`. Drawer dùng thẻ `<dialog>` mở bằng `showModal()` nên tự động cô lập nền (`inert`), quản lý focus và đóng bằng phím `Esc` hoặc click nền.
- **Mobile Expo (iOS/Android):** Dùng Expo Router `Stack` tôn trọng safe-area và nút Back hệ thống Android; Trang chủ study-first có bộ chuyển `Theo lộ trình` / `Theo chủ đề`, thẻ tiến độ, các đường dẫn nhanh và màn hình modal `Cài đặt học tập`.

## Trang chủ và Lộ trình Web

- Trang chủ đặt bài kế tiếp và tiến độ trong thẻ **Hôm nay học gì?**. Tab **Theo lộ trình** hiển thị các chặng Haru và kệ sáu quyển **Tiếng Hàn tổng hợp** với thiết kế bìa riêng. Kệ ghi rõ nội dung học theo giáo trình đang được chuẩn bị.
- Lộ trình hiển thị các chặng theo trục dọc, mở danh sách bài theo nhóm trong chặng Hangeul và dùng nhãn **Sắp ra mắt** cho các chặng chưa mở. Mỗi bài là một hàng liên kết có số thứ tự, tên bài, mục tiêu và trạng thái khi có dữ liệu.

## Bảng chữ cái và bài học Hangeul

- Web và Expo dùng cùng catalog để tra chữ, tên/cách đọc, cấu tạo và mẫu ghép. Các nhóm trong bảng chữ cái là cách chia để học; phần giải thích âm dùng quy tắc phát âm đã dẫn nguồn.
- Cài đặt áp dụng cho phiên âm, cỡ chữ Hàn và tốc độ audio. Khi thiếu bản ghi, hiển thị trạng thái ngay trong phần chi tiết. Phát tối đa một bản ghi và dừng khi đổi chữ hoặc rời màn.
- Trang chủ gợi ý bài chưa hoàn thành đầu tiên. Màn bài học mở bài đứng tiếp theo trong thứ tự của chặng sau khi lưu thành công.

## Phản hồi trạng thái mạng & cơ sở dữ liệu

- Phân biệt đang tải, chưa đăng nhập, chưa có bài xuất bản, lỗi tải tiến độ và tiến độ đã xác nhận. Khi lỗi, hiển thị **Thử lại** trong thẻ tiến độ và tiếp tục hiển thị danh mục có sẵn.
