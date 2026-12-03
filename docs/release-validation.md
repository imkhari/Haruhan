# Kiểm tra cập nhật staging — 2026-12-03

## Tài khoản và kết nối

`pnpm exec playwright test e2e/account-security.spec.ts e2e/study-resume.spec.ts`: **14/14 đạt**, Chromium và WebKit. Database local riêng, email thử `example.test`. Bao gồm đăng ký guest giữ checkpoint, đổi mật khẩu, đăng nhập lại, thu hồi phiên, xóa tài khoản thử, lỗi mạng/lưu không chặn học, đối chiếu ghi và xung đột, tách tài khoản và Hangeul. Đây là kiểm thử local, không được diễn đạt là đã kiểm tra trên staging.

Theo yêu cầu tiếp theo của chủ dự án, bỏ qua điện thoại thật vì thiết bị đang hỏng; không dùng WebKit giả lập làm bằng chứng iPhone thật. VoiceOver/TalkBack, SecureStore và bàn phím native chưa được xác minh trên thiết bị.

## Sao lưu / khôi phục

Đã bổ sung công cụ và runbook tại [database-backup.md](database-backup.md). Diễn tập hai database tạm độc lập đạt: mọi bảng public khớp row/hash, sequence giữ nguyên, phiên/đăng nhập và checkpoint hoạt động, từ chối restore đích không trống. Dump fixture và manifest lưu local quyền 600 trong `.local-backups` bị Git ignore. Đây là diễn tập fixture; backup staging thật được kiểm tra riêng ở phần dưới.

## Git và staging

- Push `dev` tới `d730e1c` thành công bằng fast-forward từ `2dd16cb`, gồm account commit `0f654c5`.
- Render quan sát: service `srv-dc8562t9fdbs73bhfm40`, Free, deployment cũ `e846d06`, chưa auto-deploy khi push.
- GET health staging: `status=ok`, `database=connected`; cold start lần đầu timeout 60 giây, lần kiểm tra tiếp đạt.
- Build Web trỏ `https://haru-staging-api.onrender.com` đã chuẩn bị; kiểm tra Cloudflare Free đạt 2.336 file, tổng 22,8 MiB, không file >25 MiB. Chưa đồng nghĩa đã deploy.
- CLI Wrangler đăng nhập đúng tài khoản Haru; không cấp quyền mới hoặc thay billing.
- Không xuất toàn bộ environment Render: kiểm tra phê duyệt từ chối vì gồm cả AUTH_SECRET và DATABASE_URL. Chủ dự án sau đó cho phép dùng riêng DATABASE_URL và lưu file tạm quyền 600; không xuất AUTH_SECRET.
- Backup Neon staging thật: `.local-backups/staging-before-004-1796295931245.dump`, manifest và report `.verified.json`; tạo theo snapshot read-only, khôi phục nguyên archive vào cluster local PostgreSQL18.7 riêng, hash/số hàng mọi bảng khớp, migration004 trên clone đạt.
- Migration staging đã chạy thành công: chỉ `004_study_checkpoints.sql` được thêm, không sửa001–003.
- Công cụ Postgres.app18.1 không restore được metadata pg_attver từ server18.7. Đã cài Homebrew PostgreSQL18.7 riêng để diễn tập, không start brew services hoặc đổi server/database Postgres.app. Không sửa dump để bỏ lỗi.
- Sự cố bảo mật trong lượt thao tác UI: Render trả connection string trong AX output dù ô đang che. Không chép giá trị vào mã/Git/tài liệu; cần thay database credential trước khi nhận dữ liệu thật. Không thay AUTH_SECRET. File secret tạm đã được xóa; archive backup được giữ local quyền600.

### Triển khai đã xác minh

- Đã push `dev` tới `ca014ef`; Render deploy từ commit này thành công, trạng thái **Live**, deployment `dep-dc8lfmmtlv9c73d9vo7g` (1 phút 35 giây). Auto-deploy vẫn Off, gói Free.
- Build Web với URL API staging đạt; kiểm tra giới hạn Cloudflare đạt 2.336 file / 22,8 MiB. Deploy thành công sau API, Worker version `5cfd3e20-3a62-4d31-a281-92e686d566ac`; JS `index-GeL3EtUB.js`, CSS `index-D4zvnIXI.css`.
- `pnpm --filter @haru/api exec tsx scripts/staging-account-smoke.ts`: **đạt trên staging**. Đăng ký giữ dữ liệu khách/checkpoint/cài đặt; đổi mật khẩu và đăng nhập lại; thu hồi phiên khác; mật khẩu cũ bị từ chối; xóa tài khoản thử và xác minh không đăng nhập lại được; CORS đạt. Tài khoản thử `example.test` đã được dọn.
- Kiểm tra Web online: Trang chủ tải tiến độ khách; reload `/account` có xác nhận mật khẩu; deep link quyển 1 tải đủ danh sách 15 bài và mở bài 1 thành công. Bài học giữ hai tab Từ vựng/Ngữ pháp và bốn chế độ luyện tập, có thông báo lưu vị trí học. Không đổi dữ liệu tiến độ khách cũ trong lượt kiểm tra giao diện.
- Log thực chạy local: `/tmp/haru-staging-final-build.log`, `/tmp/haru-staging-final-assets.log`, `/tmp/haru-staging-web-deploy.log`, `/tmp/haru-staging-account-smoke.log`. Log tạm không phải artifact được Git lưu.

Còn trước phát hành: thay database credential do sự cố AX output; khôi phục mật khẩu qua email chưa có nhà cung cấp. Điện thoại thật được bỏ qua theo yêu cầu, không coi các kiểm tra browser là kiểm chứng native.

## Mất mạng thực tế giả lập

`e2e/offline-answer.spec.ts`: 2/2 đạt trên Chromium và WebKit với context offline thật. Cả ba đáp án và feedback3/3 được giữ khi ghi lỗi; bật mạng lại, chỉ ghi khi nhấn Thử lưu lại; reload giữ hoàn thành. Không tự retry ghi. Lint/typecheck và79 unit/integration đã đạt sau khi thêm công cụ; chuẩn bị build Web đạt giới hạnCloudflare Free.


## Cập nhật giao diện và phiên khách — 2026-12-03

### Sao lưu và migration 005

Backup staging `.local-backups/staging-before-004-1796313560312.dump` (tên prefix của script cũ) và report `.verified.json` đạt: snapshot nhất quán read-only, khôi phục database local riêng, hash/số hàng khớp và thử clone migration `005_appearance_preferences.sql` thành công. Sau đó staging chỉ áp dụng005, không sửa001–004. File kết nối tạm quyền600 đã xóa; không xuất AUTH_SECRET hoặc credential vào log/Git.

### API staging

Render Free deployment `dep-dc8p46etlv9c73djotcg` từ `b0e3699` báo **Deploy succeeded | Live**, thời gian1m58s. Health200 và CORS đạt. Script staging-account-smoke kiểm tra theme/font/màu được giữ qua guest upgrade và payload client cũ; checkpoint, đổi mật khẩu/đăng nhập, thu hồi phiên, xóa tài khoản thử đạt. Tài khoản example.test do script tạo đã dọn. Không đổi gói, billing hoặc auto-deploy.

### Web staging

Cloudflare Worker `haru-staging-web`, version `c4ed8948-0030-4725-a548-87d646304d4b`, deploy thành công sau API Live. Build trỏ API staging, asset check2360file/23.2MiB, không file>25MiB. JS `index-B8jXeXQC.js`, CSS `index-BXK0ohIN.css`.

Smoke UI online **2/2 Chromium/WebKit đạt**: sáu bìa sách, theme preview/lưu/reload, deep links `/learn`, `/alphabet`, `/textbook/1`, không lời nhắc đăng nhập. Không phải kiểm chứng thiết bị native thật; Expo iOS/Android chỉ được export local.

Log tạm: `/tmp/haru-staging-005-backup.log`, `/tmp/haru-staging-005-migration.log`, `/tmp/haru-staging-005-smoke.log`, `/tmp/haru-staging-005-web-deploy.log`, `/tmp/haru-staging-005-ui-smoke.log`. Staging tiếp tục dùng gói miễn phí hiện có, không thay thế gate phát hành chính thức.
