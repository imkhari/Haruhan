# Cài đặt giao diện — 2026-12-03

## Thay đổi

- Model/tokens/use case: packages/learning/src/domain/preferences.ts, appearance.ts, application/preferences.ts.
- API: validation.ts, app.ts, migration005_appearance_preferences.sql. Old PUT thiếu trường appearance giữ giá trị hiện tại; người dùng cũ có defaults sáng/cyan/Noto.
- Web: appearance.tsx, PreferencesProvider, SettingsDialog, styles.css, font imports.
- Expo: useUi trong ui.tsx, các screen dùng token động và style factories, Stack header cập nhật trực tiếp, Expo Font load TTF local. Không đổi key navigator theo theme nên không remount bài đang học.
- ADR: docs/adr/0005-appearance-preferences.md. Font/licenses trong apps/mobile/assets/fonts, Web dùng @fontsource/itim và @fontsource/baloo-2.
- Migration local đã chạy thành công. Không thay staging, không commit/push trong lượt này.

## Kiểm chứng

Lint/typecheck, 81 unit/integration đạt. Build Web đạt (cảnh báo bundle lớn và engine Node24 thay Node22 có sẵn). Kiểm tra Expo offline báo dependency up to date nhưng không xác minh registry; export iOS/Android cuối đạt, đóng gói Noto Sans, Itim và Baloo 2 local. Điện thoại thật chưa thử theo yêu cầu trước đó.

E2E: 6/6 đạt trên Chromium/WebKit, kiểm tra lưu/reload theme/font/màu, theo hệ thống, axe trên 360/768/1440, các trang chính và giữ draft khi lỗi. Tiến trình API E2E cũ đã được xác minh và khởi động lại để nhận schema mới.

Preview http://localhost:5173/learn, API local3001. Công cụ browser trong chat không kết nối; đã gửi yêu cầu mở panel preview và kiểm tra UI bằng screenshot E2E. Không coi queued mở panel là đã quan sát trình duyệt.

Preview API đã được khởi động lại vì tiến trình cũ chưa hỗ trợ appearance; health200 và GET preferences trả đủ ba trường mới. Các token của phiên khách kiểm tra không được in ra log/chat.

Hồi quy MVP + checkpoint: 16/18 đạt lần đầu; hai ca mobile360 đo hàng chữ bị sticky header che một phần khi auto-scroll. Đã thêm scroll margin và đưa toàn grid vào viewport trước axe; chạy lại 2/2 đạt trên Chromium/WebKit. Không tắt rule axe.

## Sửa phản hồi preview

Web chế độ sáng giữ nền ngoài trắng (#FFFFFF), tách khỏi nền kem của native. Thông báo chưa có phiên dùng thanh gọn thay status-panel lớn, có Đăng nhập và Học thử do người dùng chủ động chọn; không tự tạo guest hoặc giấu trạng thái401. Không kết luận người dùng vừa đăng xuất nếu chỉ biết phiên không hợp lệ. Không đổi xác thực hoặc xóa tiến độ.
