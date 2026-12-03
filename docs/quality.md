# Ma trận kiểm thử và chất lượng Haru

| Lớp kiểm tra | Lệnh | Yêu cầu đạt |
|---|---|---|
| Lint & kiến trúc | `pnpm lint` | ESLint 0 lỗi, 0 cảnh báo; giữ nguyên ranh giới `@haru/learning` thuần |
| Kiểu dữ liệu | `pnpm typecheck` | TypeScript strict pass toàn bộ `packages/*` và `apps/*` (`api`, `web`, `mobile`) |
| Build Backend API | `pnpm --filter @haru/api build` | Biên dịch `apps/api` sang `apps/api/dist/` không lỗi TypeScript |
| Unit & Integration PostgreSQL | `pnpm test` | Domain quiz, preferences, vocab & review (`@haru/learning`), validation/auth/rate-limit API, Web/Mobile HTTP adapters và test tích hợp `apps/api` chạy trực tiếp với PostgreSQL thật (migration `001` + `002` idempotent, `ON CONFLICT DO NOTHING`, lịch ôn tập SRS, cô lập User A/B, từ chối token sai, dọn phiên hết hạn) |
| Đóng gói Web | `pnpm build` | `vite build` tạo asset production kèm static fallback routes |
| E2E Web + Accessibility | `pnpm test:e2e` | Playwright trên **Chromium & WebKit** tại **360 / 768 / 1440 px**, nối backend API + PostgreSQL thật: phiên khách tự tạo, Study-first Dashboard + chuyển chế độ, sidebar desktop / drawer mobile, Cài đặt học tập lưu PostgreSQL qua reload, bảng chữ cái chọn bằng bàn phím, cài đặt phát âm và dừng audio khi đổi chữ, chuyển giữa các bài, học + quiz lưu PostgreSQL qua reload, từ vựng (`/vocab`) lọc chủ đề & đánh dấu đã học lưu PostgreSQL, ôn tập (`/review`) trả lời cập nhật streak/lịch ôn tập PostgreSQL, nâng cấp/đăng nhập tài khoản, trang `Sắp ra mắt` (`/grammar`), báo lỗi + Retry khi API gián đoạn, và `axe-core` WCAG 2.2 AA 0 vi phạm |
| Kiểm tra Mobile Expo | `pnpm check:expo` và `EXPO_OFFLINE=1 pnpm build:mobile` | Xác nhận tương thích SDK 58 và xuất bundle Metro iOS/Android thành công |

## Bổ sung tài khoản và HTTP client

- Integration PostgreSQL kiểm tra đổi mật khẩu đồng thời, mật khẩu sai/cũ, thu hồi phiên, giữ phiên hiện tại, xóa CASCADE và cô lập người dùng.
- `packages/api-client/tests/connection.test.ts`: nhiều request chậm, timeout body/hủy signal, dọn timer, phân biệt 401/429/503/network, không tự retry ghi.
- `e2e/account-security.spec.ts`: xác nhận mật khẩu, bảo mật, xóa tài khoản test, đăng xuất qua reload, phản hồi chậm phục hồi, token được giữ khi 503, phiên bị thu hồi không tạo guest; axe/responsive 360/768/1440 trên Chromium/WebKit.
- `packages/learning/tests/practice.test.ts`: trước khi thử lưu lại quiz phải đối chiếu hoàn thành đã commit, tránh gửi ghi lặp khi mất response.
