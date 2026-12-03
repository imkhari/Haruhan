# Ma trận kiểm thử và chất lượng Haru

| Lớp kiểm tra | Lệnh | Yêu cầu đạt |
|---|---|---|
| Lint & kiến trúc | `pnpm lint` | ESLint 0 lỗi, 0 cảnh báo; giữ nguyên ranh giới `@haru/learning` thuần |
| Kiểu dữ liệu | `pnpm typecheck` | TypeScript strict pass toàn bộ `packages/*` và `apps/*` (`api`, `web`, `mobile`) |
| Build Backend API | `pnpm --filter @haru/api build` | Biên dịch `apps/api` sang `apps/api/dist/` không lỗi TypeScript |
| Unit & Integration PostgreSQL | `pnpm test` | Domain quiz, preferences, vocab & review (`@haru/learning`), validation/auth/rate-limit API, Web/Mobile HTTP adapters và test tích hợp `apps/api` chạy trực tiếp với PostgreSQL thật (migration `001`–`004` idempotent, `ON CONFLICT DO NOTHING`, lịch ôn tập SRS, cô lập User A/B, từ chối token sai, dọn phiên hết hạn) |
| Đóng gói Web | `pnpm build` | `vite build` tạo asset production kèm static fallback routes |
| E2E Web + Accessibility | `pnpm test:e2e` | Playwright trên **Chromium & WebKit** tại **360 / 768 / 1440 px**, nối backend API + PostgreSQL thật: phiên khách tự tạo, Study-first Dashboard + chuyển chế độ, sidebar desktop / drawer mobile, Cài đặt học tập lưu PostgreSQL qua reload, bảng chữ cái chọn bằng bàn phím, cài đặt phát âm và dừng audio khi đổi chữ, chuyển giữa các bài, học + quiz lưu PostgreSQL qua reload, từ vựng (`/vocab`) lọc chủ đề & đánh dấu đã học lưu PostgreSQL, ôn tập (`/review`) trả lời cập nhật streak/lịch ôn tập PostgreSQL, nâng cấp/đăng nhập tài khoản, thư viện ngữ pháp và trang tính năng `Sắp ra mắt`, báo lỗi + Retry khi API gián đoạn, và `axe-core` WCAG 2.2 AA 0 vi phạm |
| Kiểm tra Mobile Expo | `pnpm check:expo` và `EXPO_OFFLINE=1 pnpm build:mobile` | Xác nhận tương thích SDK 58 và xuất bundle Metro iOS/Android thành công |

## Bổ sung tài khoản và HTTP client

- Integration PostgreSQL kiểm tra đổi mật khẩu đồng thời, mật khẩu sai/cũ, thu hồi phiên, giữ phiên hiện tại, xóa CASCADE và cô lập người dùng.
- `packages/api-client/tests/connection.test.ts`: nhiều request chậm, timeout body/hủy signal, dọn timer, phân biệt 401/429/503/network, không tự retry ghi.
- `e2e/account-security.spec.ts`: xác nhận mật khẩu, bảo mật, xóa tài khoản test, đăng xuất qua reload, phản hồi chậm phục hồi, token được giữ khi 503, phiên bị thu hồi không tạo guest; axe/responsive 360/768/1440 trên Chromium/WebKit.
- `packages/learning/tests/practice.test.ts`: trước khi thử lưu lại quiz phải đối chiếu hoàn thành đã commit, tránh gửi ghi lặp khi mất response.

## Checkpoint và luồng bài

- `packages/learning/tests/study.test.ts`: ID/ordinal fallback, shuffle/filter rỗng, bài tiếp/cuối quyển, CAS writer coalescing, không retry ghi ngầm, reconcile mất response và disposal.
- Integration API: nâng từ schema 001–003 lên 004 vẫn giữ completion, không backfill checkpoint; ID ngoại bài/payload lạ bị từ chối; CAS insert/update đồng thời; replay mutation không đổi timestamp; user isolation, guest upgrade và cascade xóa.
- `e2e/study-resume.spec.ts`: đi từ bài → Trang chủ → trở lại đúng thẻ/hướng/filter/mẫu/chế độ; lỗi không chặn học, xung đột có lựa chọn, hoàn thành/ôn lại/next và đổi tài khoản; axe/responsive 360/768/1440 trên hai browser. Suite MVP cũ tiếp tục kiểm tra Hangeul quiz, audio/cài đặt, retry và tài khoản.

## Gate sao lưu và mất mạng

- `pnpm --filter @haru/api db:verify-backup`: hai cluster tạm, so khớp hash/số hàng, sequence, phiên/đăng nhập, checkpoint và từ chối restore đích không trống; không dùng staging.
- `e2e/offline-answer.spec.ts`: offline thật trong browser context giữ ba đáp án và feedback, khôi phục mạng rồi lưu có chủ đích và kiểm tra qua reload.
- Backup staging phải có archive, checksum, bản khôi phục riêng và chứng minh migration chạy trên clone trước khi chạy lên staging. Dùng toolchain cùng bản vá PostgreSQL để tránh metadata không tương thích; không bỏ lỗi restore để qua gate.

## Khách và cài đặt thiết bị

`e2e/visitor-settings.spec.ts`: Trang chủ không có banner đăng nhập; không có phiên vẫn preview/lưu/reload theme; đóng không lưu hoàn tác; badge mốc giữ bảy màu. Các test tiến độ dùng fixture thành viên để phân biệt với khách. `roadmap-settings.spec.ts` đo mép phải badge và CTA tại768/1440; axe kiểm tra panel settings không bị footer che tùy chọn.


## Kiểm tra từ điển

Bản local2026-12-03 tích hợp NIKL Hàn–Việt trên Web/Expo theo ADR0007. Tìm từ mục tiếng Hàn, kết quả theo nguồn, guest dùng được; key chỉ server. Không migration, không lưu tiến độ/lịch sử tra trên thiết bị. Phạm vi, kiểm tra và phần nối tiếp tại [dictionary-release.md](dictionary-release.md), hợp đồng tại [ADR0007](adr/0007-korean-dictionary.md). Chưa deploy staging lượt này.

`e2e/dictionary.spec.ts` dùng fixture test-only cho nghĩa/linknguồn/lỗi và axe360/768/1440, theme tối/cam; trì hoãn guest bootstrap để kiểm chứng không mất kết quả. `apps/api/tests/dictionary.test.ts` kiểm tra XML/DTD, input, thiếu key, rate limit và lỗi nguồn; live smoke kiểm tra riêng, không biến response thật thành fixture.
