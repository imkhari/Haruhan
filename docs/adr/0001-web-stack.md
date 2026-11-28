# ADR 0001 — Stack web của Haru

**Trạng thái:** Đề xuất, xác nhận trong P00.

Chọn Next.js App Router, React, TypeScript strict, pnpm và Tailwind CSS với token CSS. Dùng render phía server cho nội dung public theo route và JavaScript client cho quiz, audio và IndexedDB. Vercel là hosting đề xuất cho preview và production. Chốt Node LTS cùng phiên bản được các dependency hỗ trợ ở P01. [App Router](https://nextjs.org/docs/app)

Tiến độ MVP lưu theo trình duyệt, giảm phụ thuộc dịch vụ ở vòng thử nghiệm đầu. Supabase Auth và PostgreSQL có migration/RLS nếu cần tài khoản đồng bộ từ P04. Tổ chức adapter để hoãn việc chọn nhà cung cấp mà vẫn triển khai được luồng học. [Supabase với Next.js](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs) · [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)

PWA dùng manifest, icons, service worker và phạm vi cache public có giới hạn khi luồng học đã được kiểm chứng. Việc cài đặt và hành vi ngoại tuyến phụ thuộc trình duyệt, cần kiểm tra trên thiết bị thật. [Next.js PWA](https://nextjs.org/docs/app/guides/progressive-web-apps)

## Khi nào xem xét lại

- Nếu thử nghiệm chỉ cần phát hành tĩnh, có thể dùng Vite + React để giảm nhu cầu runtime phía server. Xác định cách xử lý route trực tiếp, metadata và auth trước khi đổi.
- Nếu App Store hoặc Play Store là yêu cầu bắt buộc, thực hiện thử nghiệm riêng với Capacitor hoặc Expo. Xác minh chia sẻ được domain/use case và nhu cầu native trước khi chọn.
- Nếu có yêu cầu hosting hoặc dữ liệu cụ thể, đánh giá hỗ trợ runtime, chi phí và quy trình migration trước khi gắn nhà cung cấp.
