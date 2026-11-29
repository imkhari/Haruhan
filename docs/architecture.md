# Clean Architecture cho Haru

Haru có một workspace pnpm với hai ứng dụng và một lõi nghiệp vụ dùng chung. Tạo các thư mục khi giai đoạn có code sử dụng.

```text
apps/web/                        # React JS + Vite + React Router, giao diện và adapter web
apps/mobile/                     # React Native + Expo Router, giao diện và adapter native
packages/learning/
  src/domain/                    # Bài, kết quả quiz, tiến độ và quy tắc thuần
  src/application/               # Use case và port đọc bài/ghi tiến độ
packages/content/                # Schema, catalog nguồn và đầu ra kiểm tra khi build
supabase/                        # Cấu hình local, migration, kiểm thử RLS và functions khi cần
```

## Chiều phụ thuộc

| Lớp | Phụ thuộc được phép |
| --- | --- |
| Domain | Kiểu TypeScript và logic thuần. |
| Application | Domain và port do application sở hữu. |
| Infrastructure | Port, schema và SDK phù hợp với adapter. |
| Presentation | Use case được truyền vào, kiểu domain và component UI của nền tảng. |
| Composition root | Ghép adapter và use case cho từng app tại entry point. |

Xác minh import boundaries bằng ESLint ở P01. Domain và application độc lập với React, Expo, Supabase và API môi trường. Các app dùng public exports của package chung. Adapter audio dùng API browser trên web và Expo Audio trên mobile. Tạo package chung mới khi có sử dụng thực tế. Secret và code quản trị ở phía backend.

## Điểm vào và luồng học

- Web dùng `/`, `/learn`, `/learn/hangeul/:slug`. Native có các màn tương ứng với điều hướng Expo Router. Host web chuyển URL SPA hợp lệ về entry point, router hiển thị màn không tìm thấy với slug nháp hoặc không tồn tại.
- Cả hai app dùng catalog được tạo từ dữ liệu Zod đã kiểm tra. Vite và Metro chọn entry theo chế độ chạy. Entry production chỉ import bài published và audio tương ứng. Entry dev thêm bài draft được chỉ định cho xem trước local. Hiển thị trạng thái đang tải tiến độ trước khi chọn hành động **Tiếp tục học**.
- `GetLearningPath` chọn bài published chưa hoàn thành đầu tiên. `SubmitLessonQuiz` chấm bằng đáp án của phiên bản bài đang mở, trả giải thích rồi gọi port lưu nếu đạt. Đây là quiz tự luyện nên đáp án được đóng gói ở client.
- `ProgressRepository` đọc và ghi hoàn thành bằng `lessonId`. Adapter web dùng IndexedDB, adapter native dùng Expo SQLite. Dùng khóa duy nhất và transaction để giữ lần hoàn thành đầu khi ghi lặp hoặc đồng thời. Chỉ xác nhận đã lưu sau khi ghi thành công.
- Tiến độ đếm giao giữa ID đã hoàn thành và bài đang xuất bản. Khi catalog rỗng, hiển thị trạng thái chưa có bài. Đổi slug hoặc thứ tự giữ nguyên ID. Khi sửa mục tiêu học đáng kể, quyết định về ID và di trú trước khi phát hành.

## Supabase và đồng bộ

P01 thêm cấu hình Supabase local, tài liệu biến môi trường mẫu và quy trình migration. Tại P04, hai client dùng Supabase Auth và Data API với publishable key và JWT của người dùng. PostgreSQL dùng khóa `(user_id, lesson_id)` và RLS theo `auth.uid()` trên bảng được công khai qua API. Bảo vệ quyền đọc/ghi bằng grants và policy. Khóa đặc quyền chỉ có ở backend.

Web và native chọn adapter tại `LearningProvider`: IndexedDB hoặc SQLite cho khách và Supabase theo tài khoản đã đăng nhập. Thay đổi tài khoản tạo lại phần giao diện có tiến độ và quiz. Bộ nhớ của tài khoản A không được đưa sang tài khoản B hoặc chế độ khách. RLS và tham số đối chiếu `auth.uid()` trong RPC bảo vệ các yêu cầu đến muộn khi đổi phiên.

Import tiến độ khách sau khi người dùng xác nhận. Lấy hợp các bài đã hoàn thành, giữ thời điểm hợp lệ sớm nhất và đảm bảo retry idempotent bằng một giao dịch PostgreSQL. RPC dùng quyền caller và định danh từ JWT. Giữ dữ liệu khi import lỗi, báo có thể thử lại, và tách cache tài khoản khi đăng xuất hoặc đổi tài khoản. Luồng đã xác nhận ở P04 dùng Google OAuth hoặc email OTP và giữ bản khách khi nhập.

P05 kiểm tra phát hành web và build native. PWA web và cache offline chủ động là lựa chọn riêng. [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
