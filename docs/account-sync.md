# Tài khoản và đồng bộ tiến độ

## Cách hoạt động

Haru hỗ trợ email với mã xác minh sáu chữ số và Google qua Supabase Auth. Tiến độ của khách nằm trên thiết bị. Sau khi đăng nhập, các lượt hoàn thành mới được ghi vào tài khoản hiện tại. Lộ trình đọc dữ liệu khi mở, khi app quay lại foreground và sau thao tác lưu hoặc nhập.

Để nhập dữ liệu, mở **Tài khoản → Nhập tiến độ khách → Xác nhận nhập**. Trên thiết bị dùng chung, chỉ xác nhận khi tiến độ đó thuộc về mình. Bản lưu khách được giữ lại. PostgreSQL gộp theo bài, giữ thời điểm hoàn thành hợp lệ sớm nhất và cho phép thử lại an toàn. Đăng xuất đưa app về dữ liệu khách. Đăng nhập tài khoản khác sẽ tải tiến độ của tài khoản đó.

## Local và kiểm tra

1. Chạy Supabase local theo [README](../README.md#supabase-local), rồi áp dụng migration. Lấy URL và publishable key từ `pnpm exec supabase status` và điền vào `.env.local` trong app muốn thử.
2. Khởi động lại Vite hoặc Expo sau khi thay biến môi trường. Khi dùng Android emulator, đặt URL tới máy host là `http://10.0.2.2:54321` hoặc dùng ADB reverse với URL loopback.
3. Thử email trong môi trường local, lấy mã từ Mailpit tại `http://127.0.0.1:54324`. Template local dùng `{{ .Token }}` ở hai mục Confirmation và Magic Link. [Mẫu email Supabase](https://supabase.com/docs/guides/auth/auth-email-templates)
4. Chạy `node supabase/tests/progress.integration.mjs` với `HARU_TEST_SUPABASE_PUBLISHABLE_KEY` từ môi trường local. Có thể đặt `HARU_TEST_SUPABASE_URL` và `HARU_TEST_MAILPIT_URL` nếu đổi cổng. Bài test tạo hai tài khoản dữ liệu giả trong stack local dùng cho kiểm thử.

## Staging và Google

- Áp dụng migration ở staging rồi cấu hình URL và publishable key của staging cho hai app. Đặt khóa đặc quyền và Google client secret trong cấu hình server hoặc dashboard. Với email, bật gửi mã bằng hai template có `{{ .Token }}` và chọn SMTP phù hợp trước khi gửi ra ngoài.
- Bật Google provider trong Supabase. Trong Google Cloud, khai báo callback do Supabase cung cấp, thường là `https://<project-ref>.supabase.co/auth/v1/callback`. Trong danh sách redirect của Supabase, thêm URL web HTTPS kết thúc bằng `/account` và `haru://auth/callback` cho native. [Google Auth trong Supabase](https://supabase.com/docs/guides/auth/social-login/auth-google)
- Đặt `VITE_SUPABASE_GOOGLE_ENABLED=true` trên web hoặc `EXPO_PUBLIC_SUPABASE_GOOGLE_ENABLED=true` trên native khi provider đã sẵn sàng. Google trên native dùng development build hoặc bản cài có scheme `haru`. Expo Go hỗ trợ thử email OTP vì luồng đó không cần nhận URL callback. [OAuth trong Expo](https://docs.expo.dev/guides/authentication/)

## Khi có lỗi

- Nếu tài khoản tải tiến độ thất bại, dùng nút **Thử lại** ở lộ trình hoặc mở lại app. Nếu ghi quiz thất bại, thử lưu lại từ phản hồi quiz. Tiến độ tài khoản cần kết nối tới Supabase.
- Nếu nhập bị ngắt, đăng nhập lại đúng tài khoản rồi xác nhận lại. Bản khách vẫn còn và nhập lại giữ bản ghi sớm nhất.
- Khi cần tạm dừng Auth ở staging hoặc production, bỏ cấu hình Supabase ở app rồi build lại để mở chế độ khách. Giữ bảng `lesson_progress` để phục hồi khi bật lại.
