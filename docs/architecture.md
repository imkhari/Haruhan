# Clean Architecture cho Haru

Một ứng dụng Next.js, tổ chức theo tính năng. Tách các lớp theo chiều phụ thuộc. Sơ đồ mô tả cấu trúc dự kiến, tạo thư mục khi có code sử dụng.

```text
src/app/                         # Route, layout, composition root, tham số URL
src/features/learning/
  domain/                        # HangeulLesson, QuizResult, Progress, quy tắc thuần
  application/                   # Use case và port đọc nội dung/ghi tiến độ
  infrastructure/                # Adapter nội dung tĩnh, IndexedDB, Supabase về sau
  presentation/                  # UI, hook phục vụ tương tác và view model
src/shared/ui/                   # Component giao diện thực sự được dùng lại
content/hangeul/                 # Nội dung gốc, manifest và fixture tách riêng
public/audio/                    # Audio xuất bản có quyền sử dụng
supabase/                        # Migration và kiểm thử RLS từ P04
```

## Chiều phụ thuộc

| Lớp | Phụ thuộc được phép |
| --- | --- |
| Domain | TypeScript và quy tắc thuần trong domain. |
| Application | Domain và các port do application sở hữu. |
| Infrastructure | Port/domain và SDK cần cho từng adapter. |
| Presentation | Application, kiểu domain và component UI chung. |
| Composition root | Khởi tạo adapter phù hợp môi trường, truyền use case cho entry point. |

Thêm quy tắc ESLint về chiều import ở P01. Module server-only đặt ngoài cây import client. IndexedDB chỉ gọi trong browser adapter. Chỉ tách port cho nguồn dữ liệu thực sự phải thay thế hoặc giả lập. Tách DTO, domain model và view model khi hợp đồng có khác biệt.

## Điểm vào và luồng dữ liệu

- `/` dẫn tới lộ trình và đề xuất bài tiếp tục. `/learn` hiển thị các bài đã xuất bản theo thứ tự. `/learn/hangeul/[slug]` mở nội dung bài. Slug chưa tồn tại hoặc bài nháp trả 404.
- Server component đọc nội dung đã xác thực và truyền dữ liệu tuần tự hóa cho vùng tương tác cần chạy trên client. Sau hydration, client tải tiến độ khách. Hiển thị trạng thái đang tải để tránh hiện sai nút tiếp tục.
- Use case `GetLearningPath` sắp bài theo thứ tự đã xuất bản và chọn bài chưa hoàn thành đầu tiên. Khi xong hết, hiển thị trạng thái hoàn thành và đường dẫn ôn lại. Use case `SubmitLessonQuiz` chấm bằng đáp án của phiên bản bài đang mở, trả giải thích, rồi gọi port ghi hoàn thành sau khi đạt. Đáp án MVP được phép có ở client vì đây là tự luyện.
- `ProgressRepository` đọc danh sách bài đã hoàn thành và ghi hoàn thành theo `lessonId`. Với IndexedDB, dùng transaction và khóa duy nhất theo `lessonId`, giữ lần hoàn thành đầu khi thao tác lặp hoặc nhiều tab. Chỉ xác nhận đã lưu khi transaction thành công. Khi không đọc được dữ liệu, UI vẫn mở bài và thông báo trạng thái lưu chưa xác định.
- Tiến độ đếm giao giữa ID đã hoàn thành và ID hiện đang xuất bản. Khi catalog rỗng, hiển thị trạng thái chưa có bài. Giữ IDs đã hoàn thành khi đổi slug hoặc đổi thứ tự. Thay đổi lớn về mục tiêu bài cần quyết định về ID và di trú trước khi phát hành.

## Tài khoản và PWA được mở theo giai đoạn

P04 đặt port mới ở ranh giới cần thiết cho việc đọc/ghi tiến độ theo tài khoản. PostgreSQL dùng khóa `(user_id, lesson_id)`, RLS theo `auth.uid()` và xác minh auth tại server. Import khách hợp nhất các bài đã hoàn thành, giữ lần hoàn thành sớm nhất, idempotent và báo lỗi có thể thử lại. Chỉ hướng dẫn xóa dữ liệu khách sau khi xác nhận đồng bộ thành công. Dữ liệu của phiên đăng nhập phải tách khỏi bộ nhớ khách khi đăng xuất hoặc đổi tài khoản. Chi tiết luồng chọn và dữ liệu thiết bị dùng chung cần được duyệt ở P04.

P05 chỉ cache tài nguyên công khai đã chọn và trang fallback, có phiên bản cache và cách cập nhật. Bài chưa lưu cần kết nối. Giới hạn ngoại tuyến cần được xác nhận trước khi hứa trong UI. Trình duyệt vẫn là đường vào khi thiết bị không hỗ trợ cài.
