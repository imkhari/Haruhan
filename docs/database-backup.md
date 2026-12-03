# Sao lưu và diễn tập khôi phục PostgreSQL

Công cụ dùng `pg_dump` custom format và `pg_restore`, không thay nhà cung cấp hoặc tạo dịch vụ trả phí. Dùng binary PostgreSQL tương thích phiên bản server, bao gồm bản vá minor hiện tại; Neon staging hiện là PostgreSQL18.7. Postgres.app18.1 đã gặp lỗi pg_attver khi restore dump18.7; dùng `POSTGRES_BIN_DIR=/opt/homebrew/opt/postgresql@18/bin` với bộ18.7 đã cài riêng. [Giải thích từ PostgreSQL](https://www.postgresql.org/message-id/E1xQQG1-000000003jI-2cdw@gemulon.postgresql.org). Có thể chỉ định thư mục binary bằng `POSTGRES_BIN_DIR`.

## Sao lưu

Chạy từ `apps/api`, cấp `DATABASE_URL` bằng môi trường process hoặc file secret local quyền `600` ngoài Git. Không ghi connection string vào lệnh shell/history hoặc chat. Không xuất toàn bộ environment của Render chỉ để lấy connection database.

```bash
pnpm exec tsx scripts/database-backup.ts backup ../../.local-backups/staging-before-migration.dump
```

Lệnh chỉ đọc database, tạo file dump và manifest SHA-256/phiên bản/thời điểm/kích thước quyền `600`, không ghi đè file có sẵn. Thư mục `.local-backups`, file `.dump` và manifest tương ứng được Git ignore. Backup chứa email, password hash, session hash và tiến độ; không upload vào artifact công khai hoặc commit. SHA-256 phát hiện lỗi file, không thay chữ ký hoặc mã hóa. Backup local chưa phải chiến lược dự phòng ngoài máy; cần bản sao được mã hóa trên nơi lưu do chủ dự án quản lý trước khi nhận dữ liệu thật.

## Khôi phục an toàn

Cấp `RESTORE_DATABASE_URL` cho **database riêng, trống**. Giữ nguyên database nguồn và cấu hình API đang phục vụ. Không dùng URL staging hiện tại làm đích.

```bash
pnpm exec tsx scripts/database-backup.ts restore ../../.local-backups/staging-before-migration.dump
```

Công cụ kiểm tra checksum, từ chối đích có bảng/view/sequence, restore trong một transaction và dừng khi lỗi. Không có `--clean`, không drop dữ liệu hoặc tự đổi DATABASE_URL của API. Sau restore đối chiếu schema/migration, số hàng và hash dữ liệu, sequence, foreign keys, quyền truy cập của role và các luồng API. Role/ACL không nằm trong dump (`--no-owner --no-acl`), cần cấp quyền riêng khi khôi phục môi trường khác. Session còn hợp lệ chỉ khi giữ cùng `AUTH_SECRET`; secret này phải được bảo quản riêng, không nằm trong dump. Không đổi secret đang dùng chỉ để diễn tập.

## Diễn tập local có dữ liệu đại diện

Từ `apps/api`:

```bash
pnpm db:verify-backup
```

Script tự tạo **hai PostgreSQL local tạm độc lập**, từ chối `HARU_TEST_DATABASE_URL`, không đọc `apps/api/.env`, không dùng staging. Nạp user/phiên, tiến độ Hangeul, preferences, vocab/review, hoàn thành giáo trình, trạng thái từ, checkpoint và đã xem ngữ pháp. Sau dump/restore kiểm tra:

- Hash và số hàng của mọi bảng public khớp; sequence checkpoint không mất.
- Migration chạy lại không có thay đổi.
- Phiên và đăng nhập mật khẩu dùng được; checkpoint đọc/ghi tiếp được.
- Restore vào đích đã có dữ liệu bị từ chối; file dump quyền `600`.

Hai cluster được dừng sau test; dump và manifest vẫn còn trong `.local-backups` để kiểm tra. Dữ liệu diễn tập là fixture dùng email `example.test`, không có tài khoản thật. Kết quả lần chạy ngày 2026-12-03: đạt; xem [bàn giao release](release-validation.md).

## Trước migration staging

1. Xác minh đúng nhánh Neon `haru-staging`, gói Free và người quản trị; không thay billing.
2. Sao lưu từ database staging trước migration, bảo quản dump và secret riêng.
3. Khôi phục dump vào database khác, xác minh các kiểm tra tương ứng; chỉ dữ liệu thử, không gửi email thật.
4. Chạy migration một lần bằng cơ chế khóa/transaction sẵn có. Với release checkpoint, chỉ thêm migration 004; không sửa 001–003 đã áp dụng.
5. Deploy API trước Web, kiểm tra health/CORS và test account riêng. Không rollback schema bằng cách xóa bảng; rollback code về deployment cũ khi cần.

Nếu chưa có connection được chủ dự án cho phép sử dụng hoặc chưa sao lưu được staging, dừng trước migration/deploy API mới. Diễn tập local không được ghi là đã sao lưu Neon staging.

## Công cụ thao tác staging có kiểm soát

`staging-backup.ts` đọc riêng file connection đã được chủ dự án cho phép, đổi endpoint pooler sang direct cho pg_dump theo [hướng dẫn Neon](https://github.com/neondatabase/website/blob/main/content/docs/manage/backup-pg-dump.md), giữ TLS, export snapshot, kiểm tra dump trên cluster local18.7 và thử migration trên clone. Report chỉ có thống kê/hash, không có connection string. `migrate-staging.ts <verified-report>` kiểm tra checksum archive, tuổi backup dưới1giờ, identity database, quyền600 và migration001–003 trước khi gọi migrator hiện có. Không tự deploy hay đổi secret.
