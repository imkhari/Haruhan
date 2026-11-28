# Kiểm thử và nghiệm thu

## Lệnh dự kiến từ P01

Tạo script `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e` khi suite E2E có test, và `pnpm build`. Commit lockfile và khai báo phiên bản Node/pnpm. GitHub Actions chạy cài đặt frozen lockfile, lint, typecheck, unit test và production build trên PR. Bổ sung Playwright từ P03 với browser dependencies và báo cáo khi lỗi. Dùng dữ liệu kiểm thử cách ly khi thêm Supabase.

## Ma trận

| Giai đoạn | Kiểm tra bắt buộc để nghiệm thu giai đoạn |
| --- | --- |
| P01 | Cài từ checkout sạch, build, ba route chính hoặc scaffold route với nội dung mẫu rõ ràng. Kiểm tra ranh giới import bằng lint. |
| P02 | Schema từ chối ID/slug trùng, đáp án lỗi, credit vắng. Route chỉ lấy bài published. Kiểm tra nút nghe, lỗi phát và điều khiển bằng bàn phím. |
| P03 | Unit cho quiz đúng/sai, lộ trình rỗng, bài đã gỡ và bài tiếp theo. Kiểm tra lưu lặp và lỗi lưu. E2E bài đầu → quiz → hoàn thành → reload → tiếp tục, cả mobile và desktop. |
| P04 nếu thực hiện | Kiểm thử RLS với khách và hai tài khoản. Kiểm tra retry import, đổi tài khoản, đăng xuất và đọc dữ liệu trên trình duyệt thứ hai. |
| P05 | Kiểm tra manifest/icons, HTTPS, lần tải đầu, tải lại ngoại tuyến, cache cập nhật và fallback bài chưa lưu. Kiểm tra tránh lưu dữ liệu riêng tư vào service worker cache. |

## Thiết bị và UI

- Playwright dùng Chromium và WebKit cho luồng chính. Prototype kiểm tra 360, 768 và 1440 CSS px, thao tác với bàn phím và không có cuộn ngang ngoài vùng chủ đích.
- Trước khi phát hành, test Safari trên iPhone và Chrome trên Android, đặc biệt về audio, hiển thị chữ, lưu trữ và PWA. Báo rõ giả lập hoặc thiết bị thật đã dùng.
- Chạy axe cho màn chính và kiểm tra thủ công focus, tên truy cập, trạng thái quiz, nhãn audio và tương phản theo mục tiêu WCAG 2.2 AA. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
