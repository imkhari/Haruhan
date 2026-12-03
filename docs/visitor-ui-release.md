# Khách truy cập và phản hồi UI — 2026-12-03

## Hành vi đã chốt

- Trang chủ không hiện banner đăng nhập/hết phiên. Người chưa có phiên hợp lệ có nhãn Phiên khách; không giả mạo thành viên, không xóa dữ liệu cũ hoặc tự gộp tài khoản.
- Lời nhắc đăng nhập ở route học; vùng tổng kết/checkpoint chỉ trình bày cho thành viên. Học thử bằng guest API vẫn tương thích để nâng cấp giữ dữ liệu.
- Cài đặt giao diện khách lưu trên thiết bị, hoạt động khi không có phiên API. Theme/font/màu preview ngay; nhấn Lưu giữ lại, đóng bỏ phần chưa lưu. Tài khoản đã đăng nhập vẫn dùng API/PostgreSQL. Xem ADR0006.
- Bìa sách đã hoàn tác về chữ Hàn lớn/đường cong; bỏ dải liên kết nhanh và nút motion cuối Trang chủ. Motion chỉ chạy một lần dưới5 giây và tôn trọng reduced-motion.
- Mốc lộ trình giữ bảy màu ban đầu. Giữ bố cục nhãn Đang mở và nút Vào học cũ; chỉ cho hàng tiêu đề phủ hai cột để nhãn căn đúng mép phải. Không đổi kích thước hai ô hoặc gộp thành cụm.
- Panel settings tách header/actions khỏi vùng lựa chọn cuộn để nút Lưu không che tùy chọn.

## File chính

PreferencesProvider và device-preferences.ts ở Web/Expo; SettingsDialog và SettingsScreen; HomePage/HomeScreen; ConnectionStatus; StudySummary, AppShell, LearnPath và styles.css. Không đổi schema API hoặc xóa tiến độ. Native dùng key SecureStore riêng, Web dùng localStorage riêng; không lưu đáp án hoặc tiến độ offline.

## Kiểm tra

- 82 unit/integration đạt. Lint/typecheck/build Web đạt trước lượt căn phải cuối, được chạy lại sau sửa.
- Bộ guest/checkpoint/compact-home: 14/14 Chromium/WebKit đạt, gồm guest theme không API, preview/đóng/reload và thành viên resume/conflict; kiểm tra axe responsive.
- Đã cập nhật fixture thành viên cho các test cần xem tiến độ. Lượt hồi quy chạy trong quá trình sửa có ca dùng kỳ vọng guest cũ và lỗi occlusion settings; kết quả chạy lại được cập nhật cuối. Không coi các lượt cũ là pass toàn bộ.
- Expo export iOS/Android đã đạt, chưa kiểm tra thiết bị thật theo quyết định trước.
- Preview local http://localhost:5173/ và /learn; chưa deploy staging, chưa commit/push.

## Kiểm tra hoàn tất phản hồi

Luồng khách/theme/checkpoint đã đạt14/14. Test tiến độ sử dụng tài khoản thử example.test, không sửa tài khoản người dùng. Đã bổ sung chặn response đọc cài đặt cũ ghi đè lựa chọn mới khi chuyển phiên/lưu. Bộ căn phải16 ca được chạy với server E2E mới hoàn toàn sau khi phát hiện server cũ dừng giữa lượt; lỗi connection-refused của lượt cũ không được tính là kết quả UI.

Lượt xác minh cuối sau sửa căn phải và độ tương phản: 4/4 ca Chromium/WebKit đạt (tablet 768px và journey/settings, gồm đo mép phải nhãn ở 768px/1440px). ESLint và typecheck sáu workspace đạt; Expo export iOS/Android đạt. Chưa xác minh trên điện thoại thật.


## Giai đoạn phát triển bằng khách

Đã bỏ lời nhắc đăng nhập ở màn học trên Web/Expo. Giữ tài khoản, dữ liệu và guest API hiện có. ESLint và typecheck Web/Expo đạt; 4/4 E2E Chromium/WebKit đạt (không banner trong route học; theme khách preview/lưu/reload, responsive axe). Chưa thử thiết bị thật. Log local: /tmp/haru-guest-dev-e2e.log. Push/deploy được xác minh riêng sau khi hoàn thành; không coi commit là đã deploy.
