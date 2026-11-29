# Ma trận kiểm thử và chất lượng Haru

| Lớp kiểm tra | Lệnh | Yêu cầu đạt |
|---|---|---|
| Lint & kiến trúc | `pnpm lint` | ESLint 0 lỗi, 0 cảnh báo; giữ nguyên ranh giới `@haru/learning` thuần |
| Kiểu dữ liệu | `pnpm typecheck` | TypeScript strict pass toàn bộ `packages/*` và `apps/*` (`api`, `web`, `mobile`) |
| Unit & Integration PostgreSQL | `pnpm test` | Domain quiz & preferences (`@haru/learning`), validation/auth API, Web/Mobile HTTP adapters và test tích hợp `apps/api` chạy trực tiếp với PostgreSQL thật (migration idempotent, `ON CONFLICT DO NOTHING`, cô lập User A/B, từ chối token sai) |
| Đóng gói Web | `pnpm build` | `vite build` tạo asset production kèm static fallback routes |
| E2E Web + Accessibility | `pnpm test:e2e` | Playwright trên **Chromium & WebKit** tại **360 / 768 / 1440 px**, nối backend API + PostgreSQL thật: phiên khách tự tạo, Study-first Dashboard + chuyển chế độ, sidebar desktop / drawer mobile, Cài đặt học tập lưu PostgreSQL qua reload, bảng chữ cái chọn bằng bàn phím, cài đặt phát âm và dừng audio khi đổi chữ, chuyển giữa các bài, học + quiz lưu PostgreSQL qua reload, nâng cấp/đăng nhập tài khoản, trang `Sắp ra mắt`, báo lỗi + Retry khi API gián đoạn, và `axe-core` WCAG 2.2 AA 0 vi phạm |
| Kiểm tra Mobile Expo | `pnpm check:expo` và `EXPO_OFFLINE=1 pnpm build:mobile` | Xác nhận tương thích SDK 58 và xuất bundle Metro iOS/Android thành công |
