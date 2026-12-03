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

## Lộ trình và Cài đặt theo ảnh tham khảo (2026-12-03)

`/learn` có tiêu đề, thẻ Hành trình của bạn và timeline Hangeul + sáu quyển. Completion Hangeul và giáo trình đọc qua use case hiện có; lỗi tiến độ không biến thành 0%. Danh sách Hangeul mở rộng bằng details/summary, các quyển đang chuẩn bị không có nút vào bài giả. Không suy diễn trình độ TOPIK từ hoàn thành sách. Checkpoint hợp lệ dùng CTA tiếp tục hiện có trên cả Web và Expo.

Cài đặt Web dùng panel căn giữa có nền sáng, thẻ chọn cyan, header/actions sticky trong panel cuộn; Expo dùng màn safe-area. Tiếng Việt và Yuna là thông tin cấu hình, không phải bộ chọn giả. Ba tùy chọn hiện có vẫn đồng bộ server, có mẫu chữ xem trước và giữ draft khi lưu lỗi. Chưa triển khai theme, nhiều màu, font, đa ngôn ngữ, giọng nam/nữ và tiện ích chat/âm đúng sai trong ảnh. Không thêm field lưu trữ hoặc migration trong lượt này.

## Cập nhật Cài đặt giao diện

Theo yêu cầu tiếp theo, Web và Expo có Chế độ Sáng/Tối/Hệ thống, bảy màu nhấn và ba font Noto Sans/Itim/Baloo 2 dạng ô chọn. Nút Lưu đồng bộ server, không tự retry ghi; lỗi giữ draft. Theme hệ thống theo máy đang dùng, không sao chép kết quả dark/light giữa thiết bị. Các lựa chọn mới đã thay phần giới hạn về theme/font/màu trong đoạn bàn giao trước. Giọng Yuna, ngôn ngữ Việt và bố cục bài học giữ nguyên. Xem ADR0005.

## Trang chủ gọn và màu sắc đồng bộ (2026-12-03)

Trang chủ gộp giới thiệu/tiếp tục trong một thẻ, tiếp theo là tab Theo giáo trình/Theo chủ đề, kệ sáu quyển và dải liên kết nhanh. Không còn bốn thẻ chặng lớn phía trên sách. Web sáu cột desktop, ba cột tablet, hai cột mobile; Expo hai/ba cột theo chiều rộng, giữ CTA resume thật và trạng thái mạng. Số bài lấy từ catalog; quyển chưa mở ghi Đang chuẩn bị.

Hai đường vòng nền Web chuyển động chậm bằng transform, không bắt pointer; Expo có vòng nhẹ trong hero dùng native driver. Có nút dừng/bật; prefers-reduced-motion và AccessibilityInfo giảm chuyển động được tôn trọng. Không flash, không audio hoặc tài nguyên ngoài.

Màu nhấn điều khiển cả giấy kẻ ô, đường kẻ, tint chọn, nút, link, mốc lộ trình và dải bìa sách. Native giữ nền tint từ cùng palette (không giả định đã có grid native). Nền ngoài Web sáng vẫn trắng, nội dung không bị ép chiều cao; footer tiếp tục nằm sau khối giấy tối thiểu theo viewport.

## Điều chỉnh theo phản hồi tiếp theo

Bỏ banner đăng nhập Trang chủ. Khách xem danh mục và chọn bài tự nhiên; lời nhắc đăng nhập cho tiến độ nằm trong route học. Cài đặt khách lưu thiết bị theo ADR0006; theme/font/màu preview ngay, nhấn Lưu để giữ, Đóng để bỏ thay đổi chưa lưu. Không chuyển tiến độ sang local storage.

Bìa sách giữ kiểu chữ Hàn lớn và đường cong; bỏ dải liên kết nhanh và nút motion cuối trang. Trang trí chạy một lần dưới5 giây, không cần điều khiển dừng và tôn trọng reduced-motion. Mốc Hangeul/sáu quyển giữ bảy màu nhận diện ban đầu, không đổi theo accent. Nội dung này thay các quyết định trước đó về bìa nhãn trắng, liên kết nhanh, motion lặp và màu mốc theo theme.


Tạm ưu tiên phát triển bằng phiên khách (2026-12-03): bỏ lời nhắc đăng nhập ở màn học trên Web/Expo. Luồng tài khoản giữ nguyên để hoàn thiện sau; không ép đăng xuất hoặc xóa tiến độ đã có. Khách mới tiếp tục dùng guest API như hiện tại.


## Trải nghiệm tra từ

Bản local2026-12-03 tích hợp NIKL Hàn–Việt trên Web/Expo theo ADR0007. Tìm từ mục tiếng Hàn, kết quả theo nguồn, guest dùng được; key chỉ server. Không migration, không lưu tiến độ/lịch sử tra trên thiết bị. Phạm vi, kiểm tra và phần nối tiếp tại [dictionary-release.md](dictionary-release.md), hợp đồng tại [ADR0007](adr/0007-korean-dictionary.md). Chưa deploy staging lượt này.
