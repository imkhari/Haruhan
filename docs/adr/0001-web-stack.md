# ADR 0001 — Stack web, mobile và backend của Haru

**Trạng thái cập nhật ngày 29/11/2026:** Người dùng chọn React JS, React Native, PostgreSQL và Supabase. P00 ghi các lựa chọn kỹ thuật dưới đây theo phạm vi được giao.

| Phần | Lựa chọn |
| --- | --- |
| Web | React JS, Vite, React Router, TypeScript strict, Tailwind CSS và CSS custom properties. SPA cần cấu hình host fallback cho URL bài học. |
| Mobile | React Native với Expo và Expo Router cho iOS và Android. Thiết lập SDK tương thích và kiểm tra Metro ở P01. |
| Workspace | pnpm monorepo. Hai app có UI và composition root riêng. Chia sẻ domain, use case, port, schema nội dung và giá trị token phù hợp. |
| Backend | Supabase Auth, Data API, PostgreSQL và Storage khi có tài sản cloud. Dùng SQL migration và RLS để bảo vệ dữ liệu. Khởi tạo cấu hình Supabase local ở P01. |
| Logic phía server | Dùng PostgreSQL RPC khi cần giao dịch nguyên tử, ví dụ hợp nhất tiến độ. Dùng Supabase Edge Functions cho tích hợp cần secret hoặc logic HTTP phía server khi xuất hiện nhu cầu cụ thể. Kiến trúc MVP chưa cần tiến trình Node API riêng. |
| Dữ liệu cục bộ | IndexedDB trên web và Expo SQLite trên mobile cho tiến độ khách. Hai app đi qua cùng port. Tài khoản và đồng bộ cloud thuộc P04. |

Vite phù hợp với luồng học tương tác và nội dung nhập môn đóng gói. Expo giảm khối lượng cấu hình native và hỗ trợ workspace pnpm. Đến P01, khóa Node LTS, pnpm và các phiên bản tương thích theo SDK thực tế. [Vite](https://vite.dev/guide/) · [Expo monorepo](https://docs.expo.dev/guides/monorepos/)

Supabase phục vụ cả hai client bằng cùng hợp đồng dữ liệu. RLS gắn với người dùng, migration được lưu trong repo và RPC phục vụ các thao tác giao dịch. Xem lại phương án backend nếu xuất hiện xử lý nền dài, điều phối nhiều dịch vụ hoặc yêu cầu vận hành độc lập. [Supabase](https://supabase.com/docs) · [Supabase với Expo](https://supabase.com/docs/guides/getting-started/quickstarts/expo-react-native) · [Supabase Edge Functions](https://supabase.com/docs/guides/functions)
