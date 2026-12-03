# ADR 0006: Khách truy cập và cài đặt thiết bị

- Ngày: 2026-12-03
- Trạng thái: Chấp thuận theo yêu cầu trực tiếp: bỏ banner đăng nhập trên Trang chủ, khách xem ứng dụng trước, chỉ nhắc đăng nhập ở tính năng học để xem tiến độ; theme phải đổi được khi chưa đăng nhập.
- Điều chỉnh ADR0002/0005: cho phép lưu cài đặt hiển thị trên thiết bị. Không cho phép lưu tiến độ offline.

## Quyết định

Trang chủ luôn cho duyệt danh mục, không hiển thị cảnh báo đăng xuất/hết phiên hoặc ép đăng nhập. Nhãn người chưa có phiên hợp lệ là Phiên khách; không giả mạo thành viên hoặc tự xóa dấu đăng xuất. Phiên khách API hiện có vẫn được hỗ trợ để học thử và nâng cấp giữ dữ liệu; không đổi quyền API hoặc tự gộp dữ liệu tài khoản. Các vùng tổng kết tiến độ/checkpoint chỉ trình bày cho thành viên. Lời nhắc Đăng nhập để lưu và xem tiến độ nằm trong route học, không phải banner toàn ứng dụng. Bài học vẫn truy cập được để thử.

Web localStorage và Expo SecureStore giữ riêng key haru.devicePreferences.v1 cho sáu cài đặt học/hiển thị; không chứa token, tài khoản, đáp án, checkpoint, lịch sử hoặc tiến độ. Khách lưu vào thiết bị không cần API. Nếu có guest API còn hợp lệ, gửi một lần bản sao cài đặt tới server để giữ luồng nâng cấp; lỗi bản sao không phủ nhận việc đã lưu thiết bị và không retry ngầm. Thành viên đọc/ghi preferences qua API như trước; local settings không tự ghi đè cài đặt tài khoản đăng nhập sẵn.

Theme/font/màu nhấn áp dụng ngay khi chọn để xem trước; Lưu giữ lại. Đóng mà chưa lưu khôi phục cài đặt trước. Restricted storage báo lỗi, không thông báo lưu thành công giả. Client cũ và migration005 giữ nguyên.

## Điều chỉnh thị giác đã chốt

Bìa sách trở về chữ Hàn lớn/đường cong như trước. Bỏ dải liên kết nhanh và nút điều khiển chuyển động cuối Trang chủ; chuyển động trang trí tự kết thúc dưới5 giây và tôn trọng reduced-motion. Bảy mốc Lộ trình giữ màu riêng ban đầu, không bị accent ghi đè.


## Tạm hoãn lời nhắc đăng nhập

Theo yêu cầu 2026-12-03, tạm bỏ lời nhắc đăng nhập cả trong màn học Web/Expo để tập trung phát triển bằng phiên khách. Không đổi xác thực server, không ép đăng xuất thành viên, không xóa dấu đăng xuất hoặc tiến độ. Khách mới vẫn dùng guest API hiện có. Luồng tài khoản để hoàn thiện sau.
