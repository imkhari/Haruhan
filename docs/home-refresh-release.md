# Trang chủ gọn và palette — 2026-12-03

## Entry points

- apps/web/src/home.tsx, study-summary.tsx, styles.css: một thẻ đầu trang, kệ sách sớm, chuyển tab bàn phím và liên kết nhanh.
- apps/mobile/app/index.tsx: cùng cấu trúc, bìa bấm cả vùng, nhãn trạng thái và motion native driver. apps/mobile/src/ui.tsx dùng nền paper theo palette.
- packages/learning/src/domain/appearance.ts: màu giấy/grid/decoration/sáu bìa dùng chung; apps/web/src/appearance.tsx nối CSS variables. Không đổi API, ID hoặc migration.

## Motion

Trang trí nằm phía sau nội dung, không nhận pointer hoặc accessibility focus. Nút pause rõ ràng, Web tự tắt khi reduced-motion, Expo lắng nghe AccessibilityInfo và dọn animation/listener khi rời màn. Không remount màn bài hoặc thay tiến độ.

## Bằng chứng

- Lint/typecheck đạt; 82 unit/integration đạt, bao gồm kiểm tra cả 14 tổ hợp theme/accent và tương phản chữ trên bìa.
- Build Web đạt; export Expo iOS/Android đạt, chưa chạy điện thoại thật theo yêu cầu trước.
- E2E mới kiểm tra kệ sách, màu giấy thay đổi, pause/reduced-motion, axe 360/768/1440, rồi vào Quyển1. Hồi quy theme và luồng học trên Chromium/WebKit: 14/14 đạt, bao gồm axe 360/768/1440.
- Ảnh desktop1440 màu cam đã quan sát từ test-results; sáu bìa nằm trước y500, không có stage-grid cũ. Preview local http://localhost:5173/ nối API3001. Không deploy staging hoặc commit/push trong lượt này.
