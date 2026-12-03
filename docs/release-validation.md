# Kiểm tra trước cập nhật staging — 2026-12-03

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
- Sự cố bảo mật trong lượt thao tác UI: Render trả connection string trong AX output dù ô đang che. Không chép giá trị vào mã/Git/tài liệu; cần thay database credential trước khi nhận dữ liệu thật. Không thay AUTH_SECRET. File secret tạm sẽ được dọn sau thao tác; archive backup được giữ local quyền600.

Chưa xác nhận deployment API/Web mới: thao tác Render bị ngắt khi Chrome đổi cửa sổ. Kiểm tra endpoint mới hiện còn404; không bấm deploy lặp khi chưa đối chiếu trạng thái. Web mới chưa deploy trước API. Kết quả cuối được cập nhật theo bằng chứng thực chạy.

## Mất mạng thực tế giả lập

`e2e/offline-answer.spec.ts`: 2/2 đạt trên Chromium và WebKit với context offline thật. Cả ba đáp án và feedback3/3 được giữ khi ghi lỗi; bật mạng lại, chỉ ghi khi nhấn Thử lưu lại; reload giữ hoàn thành. Không tự retry ghi. Lint/typecheck và79 unit/integration đã đạt sau khi thêm công cụ; chuẩn bị build Web đạt giới hạnCloudflare Free.
