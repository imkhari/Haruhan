# Đặc tả sản phẩm Haru

**Haru — Learn Korean. Every day.**

Haru là ứng dụng học tiếng Hàn cho người Việt trên Web responsive và Mobile native (iOS/Android), vận hành theo kiến trúc Online-first gắn Backend API và PostgreSQL thuần.

## Mục tiêu cốt lõi (Bước 1)

- **Trang chủ Study-first (`/`):** mở ra không gian học trực tiếp, không banner quảng cáo che nội dung; hiển thị tiến độ Chặng 1 từ PostgreSQL, nút CTA chính theo trạng thái tiến độ (`Bắt đầu học` / `Tiếp tục học` / `Ôn lại`), bộ chuyển chế độ `Theo giáo trình` / `Theo chủ đề`, kệ sáu quyển và liên kết nhanh. Giới thiệu và CTA tiếp tục nằm trong một thẻ gọn; chặng chi tiết nằm ở trang Lộ trình.
- **App Shell nhất quán:** điều hướng theo hai nhóm `HỌC TẬP` (Trang chủ, Lộ trình, Bảng chữ cái, Từ vựng, Ngữ pháp, Ôn tập, Tra từ điển) và `HỆ THỐNG` (Cài đặt học tập, Tài khoản). Các mục chưa mở nội dung chính thức được hiển thị rõ trạng thái `Sắp ra mắt` kèm lối quay lại Chặng 1.
- **Lộ trình và bài học Hangeul (`/learn`, `/learn/hangeul/:slug`):** chọn ký tự, nghe phát âm chuẩn với ghi nguồn đầy đủ, làm quiz nhận diện, xem giải thích từng câu và lưu hoàn thành về PostgreSQL.
- **Cài đặt học tập (`learning_preferences`):** đồng bộ PostgreSQL qua tài khoản/phiên: bật/tắt phiên âm Latinh, tốc độ phát âm (`0.8x`, `1.0x`, `1.25x`), cỡ chữ tiếng Hàn (`Tiêu chuẩn` / `Lớn`), theme (`Sáng` / `Tối` / `Hệ thống`), bảy màu nhấn và font (`Noto Sans` / `Itim` / `Baloo 2`). Nhấn Lưu để đồng bộ và áp dụng trên Web/Expo; xem ADR 0005.
- **Tài khoản (`/account`):** cho phép học thử ngay bằng phiên khách trên server hoặc đăng ký/đăng nhập email + mật khẩu để đồng bộ tiến độ giữa các thiết bị.

## Hoàn thiện tài khoản trước release

Bản local bổ sung xác nhận mật khẩu khi đăng ký, đổi mật khẩu có xác minh mật khẩu cũ, đăng xuất thiết bị khác và xóa tài khoản có xác nhận. Giữ tiến độ guest khi đăng ký mới; không tự gộp khi đăng nhập tài khoản có sẵn. Phiên hết hạn không tự chuyển sang guest. Phản hồi mạng chậm/timeout rõ ràng, không tự gửi lại thao tác ghi; giữ đáp án quiz khi lưu lỗi. Khôi phục mật khẩu qua email chưa khả dụng do chưa có dịch vụ gửi và tên miền riêng.

## Tiếp tục học và luồng bài giáo trình

Trang chủ ưu tiên nội dung học được server ghi gần nhất, đưa về đúng bài/phần/mục. Khi chưa có checkpoint hợp lệ vẫn gợi ý Hangeul, không suy diễn bài gần nhất từ completion cũ. Người đã hoàn thành có thể mở bài tiếp theo hoặc chủ động ôn lại.

Bài giáo trình dùng hai tab Từ vựng / Ngữ pháp; trong Từ vựng có Flashcard, Trắc nghiệm, Gõ từ và Luyện nghe. Không khóa thứ tự. Thuộc từ, đã xem mẫu, vị trí và hoàn thành bài được tính riêng. Hoàn thành vẫn do người học tự xác nhận, giữ tương thích dữ liệu cũ. Xem ADR 0004 về giới hạn lưu vị trí và phiên luyện tập.

Quyết định UI ngày 2026-12-03: khôi phục bố cục trước cập nhật checkpoint trên Web/Expo; giữ tính năng mới, tích hợp CTA tiếp tục vào hero cũ, hai tab và bộ chọn bốn mode. Không thay dữ liệu học hoặc API.

## Điều chỉnh trải nghiệm khách và cài đặt

Trang chủ cho xem như khách, không banner đăng nhập. Vào màn học mới nhắc đăng nhập để lưu và xem tiến độ. Giữ khả năng học thử/nâng cấp guest API tương thích; không tự gộp tài khoản. Khách có thể thay theme/font/màu ngay và lưu cài đặt trên thiết bị theo ADR0006; đây là ngoại lệ cho preferences, không phải lưu tiến độ offline.


Tạm ưu tiên phát triển bằng phiên khách (2026-12-03): bỏ lời nhắc đăng nhập ở màn học trên Web/Expo. Luồng tài khoản giữ nguyên để hoàn thiện sau; không ép đăng xuất hoặc xóa tiến độ đã có. Khách mới tiếp tục dùng guest API như hiện tại.


## Tra từ điển

Bản local2026-12-03 tích hợp NIKL Hàn–Việt trên Web/Expo theo ADR0007. Tìm từ mục tiếng Hàn, kết quả theo nguồn, guest dùng được; key chỉ server. Không migration, không lưu tiến độ/lịch sử tra trên thiết bị. Phạm vi, kiểm tra và phần nối tiếp tại [dictionary-release.md](dictionary-release.md), hợp đồng tại [ADR0007](adr/0007-korean-dictionary.md). Chưa deploy staging lượt này.
