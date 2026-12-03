# Tài khoản và kết nối — bàn giao local

Ngày: 2026-12-03. Phạm vi Web, API, HTTP client dùng chung và Expo. Không commit, push hoặc deploy staging trong lượt này. Không sửa tài khoản, credentials hay dữ liệu thật trên staging. Không phát sinh dịch vụ hoặc chi phí.

## Thay đổi

- `apps/api/src/app.ts`, `validation.ts`: đổi mật khẩu và thu hồi phiên khác; xóa tài khoản có mật khẩu + xác nhận `XÓA`. Transaction khóa user và kiểm tra lại phiên; đăng nhập khóa cùng hàng để ngăn mật khẩu cũ tạo phiên sau khi đổi mật khẩu. Xóa dùng CASCADE hiện có, không cần migration mới. Không nhận user_id từ client. Rate limit và che password/currentPassword/newPassword trong log.
- `apps/web/src/account.tsx`, `account-security.tsx`, `delete-account.tsx` và các màn tương ứng trong `apps/mobile`: xác nhận mật khẩu đăng ký, hiện/ẩn mật khẩu, bảo mật và xác nhận xóa trong trang. Lỗi giữ dữ liệu nhập cần thiết. Thông tin sản phẩm không còn nêu tên PostgreSQL trong màn tài khoản.
- Session context hai app: không tạo guest âm thầm khi token hết hạn; lưu trạng thái đăng xuất qua reload/khởi động lại. Mạng/503/timeout không xóa token. Bootstrap dùng chung một promise để tránh guest trùng do StrictMode. Các provider dữ liệu học được tạo lại theo danh tính phiên để không ló dữ liệu người dùng trước.
- `packages/api-client/src/index.ts`: báo chậm sau 8 giây; deadline 75 giây bao gồm body; AbortController, dọn timer; phân biệt lỗi network/timeout/HTTP. Gộp GET đồng thời theo token + path trong thời gian request, không cache dữ liệu lâu dài; không gộp hoặc retry ghi.
- `packages/learning/src/application/progress.ts`: retry quiz đọc lại tiến độ trước khi gửi ghi. Nếu server đã commit nhưng mất response thì xác nhận bản đã lưu, không ghi lần nữa.
- Khi phản hồi xóa mất, giao diện ẩn dữ liệu có thể đã bị xóa, giữ token chỉ để kiểm tra lại. Phiên không còn hợp lệ dẫn về đăng xuất; điều này không được diễn đạt như bằng chứng chắc chắn đã xóa.
- Expo cập nhật ba bản vá theo `expo install --check`: @expo/ui ~58.1.0, expo ~58.1.1, expo-router ~58.0.34. Lockfile và ngoại lệ tuổi phát hành ghi chính xác các bản phụ thuộc được pnpm thêm; không đổi SDK chính hoặc pnpm toàn máy.

## Kiểm tra

- Lint và typecheck: đạt.
- Unit/integration PostgreSQL: 70/70 đạt, gồm đổi mật khẩu đồng thời, rollback xóa khi bảng phụ lỗi, CASCADE/cô lập người dùng, rate limit, timeout/gộp GET và retry quiz.
- Build API: đạt.
- Build Web, `pnpm check:expo` và `EXPO_OFFLINE=1 pnpm build:mobile`: đạt trên mã cuối, có bundle iOS và Android.
- Playwright đầy đủ: 52/52 đạt trên Chromium và WebKit, bao gồm axe WCAG và các viewport 360/768/1440. Hai lỗi selector cũ trùng với nút mới đã được sửa bằng tên chính xác. Test hình học chờ phiên ổn định trước đo, không giảm ngưỡng kích thước hay assertion accessibility.

Kiểm tra chạy trên Node 24.22.3 có cảnh báo engine (repo yêu cầu Node 22.x); không đổi engine để bỏ cảnh báo. Build Web có cảnh báo chunk lớn đã tồn tại, không chặn build. Cần giữ Node theo `.nvmrc` khi đưa lên môi trường phát hành.

## Preview

Web local: http://127.0.0.1:5175/account

API local: http://127.0.0.1:3102/health, dùng PostgreSQL tạm riêng. Tiến trình preview cần tiếp tục chạy để truy cập link. Không dùng database staging. Đã gửi yêu cầu mở panel preview trong Codex; điều khiển browser trực tiếp không khả dụng ở lượt này.

## Chưa xác minh và bước tiếp theo

- Quên mật khẩu qua email cố ý chưa triển khai: chưa có domain và dịch vụ gửi, không có reset token hay thông báo gửi email giả. Xem D07 trong roadmap.
- Chưa chạy thủ công trên iPhone/Android thật, VoiceOver/TalkBack hoặc SecureStore qua khởi động lại app thật. WebKit của Playwright không thay thế iOS thật; bundle Expo không chứng minh mọi tương tác native hoạt động.
- Chưa deploy các endpoint/UI mới lên staging. Bước tiếp theo: người dùng thử preview, kiểm tra thiết bị thật theo `docs/quality.md`; sau đó mới quyết định commit/deploy. Dữ liệu staging không cần migration schema mới cho phần này.
