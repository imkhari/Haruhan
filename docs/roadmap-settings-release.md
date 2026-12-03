# Lộ trình và Cài đặt — 2026-12-03

Prompt: [roadmap-settings.md](prompts/roadmap-settings.md).

## Thay đổi

- Web: `learn-path.tsx`, `use-path-overview.ts`, `study-summary.tsx`, `settings-dialog.tsx`, `styles.css`.
- Expo: `app/learn/index.tsx`, `app/settings.tsx`, `src/use-path-overview.ts`.
- Timeline Hangeul + sáu quyển, completion qua createGetTextbookOverview; khôi phục checkpoint bằng ResumeCard có sẵn. Không ghi tiến độ chỉ vì mở trang.
- Cài đặt dạng thẻ chọn + xem trước chữ Hàn, vẫn lưu server và giữ phản hồi lỗi. Giọng Yuna/tiếng Việt là cấu hình cố định.
- Không thêm theme, font, ngôn ngữ, giọng nam/nữ, màu nhấn tùy chọn và các tiện ích chưa hoạt động. Đây là phần khác biệt còn lại so với ảnh tham khảo.
- Không thay API/schema/database hoặc nội dung bài. Không deploy staging trong lượt UI này.

## Kiểm chứng

- Lint, typecheck đạt.
- Unit/integration PostgreSQL: 79/79 đạt.
- E2E cuối: 12/12 đạt trên Chromium/WebKit, gồm bố cục giấy kẻ ô/footer và hai ca mới về timeline, cài đặt, lỗi tiến độ/lưu; kiểm tra 360/768/1440, axe WCAG 2.2 AA, điều hướng bài, lưu preferences/reload, Escape.
- Hồi quy đầy đủ đã chạy: 63/64 đạt; một ca Chromium bắt lỗi hai h1 trên Lộ trình. Đã sửa heading thành h3 trong khối summary; chạy lại nhóm liên quan cả hai browser đạt 12/12. Không diễn đạt lần chạy full cũ là 64/64.
- Build Web đạt (cảnh báo bundle lớn có sẵn). Expo dependency check offline báo up to date nhưng tự ghi rõ offline không đảm bảo tra registry; export iOS/Android đạt. Chưa thử thiết bị thật theo yêu cầu trước của chủ dự án.
- Máy local Node24 có cảnh báo khác engine yêu cầu Node22; không đổi engines của repo.
- Preview: http://localhost:5173/learn nối API local cổng3001. Đã quan sát UI qua browser trước lượt chỉnh gọn cuối; sau đó công cụ browser của chat không còn kết nối. Dùng E2E responsive/axe và ảnh screenshot desktop để kiểm tra lượt cuối.
- Theo yêu cầu bổ sung: giảm khoảng trống, bỏ chiều cao dư ở thẻ, viền tối 2px, bóng lệch, mốc màu, tiêu đề nền highlight và panel nền xanh nhạt. Không thay kích thước tối thiểu vùng giấy kẻ ô đã chốt.

## Kiểm tra thị giác cuối

Ảnh desktop 1440px từ E2E đã được quan sát: timeline gọn với CTA bên phải, mốc màu và panel căn giữa; 2/2 ca Chromium chụp ảnh đạt. Ảnh nằm trong test-results (Git ignore). Công cụ browser không còn kết nối ở lượt cuối; người dùng có thể mở URL preview local trực tiếp.
