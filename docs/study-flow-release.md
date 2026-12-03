# Bàn giao tiếp tục học và luồng bài

Ngày kiểm tra: 2026-12-03. Nhánh `dev`, nền tài khoản `0f654c5`. Thay đổi trong working tree; không commit, push hoặc deploy. Chỉ sử dụng PostgreSQL và tài khoản local tạm, không truy cập dữ liệu staging, không phát sinh dịch vụ trả phí.

## Kết quả triển khai

- Home có điểm tiếp tục được xác nhận từ server, điều hướng theo catalog. Giữ tiến độ Hangeul và gợi ý cho người chưa có checkpoint; không tạo lịch sử giả cho dữ liệu hoàn thành cũ.
- Bài giáo trình có ba phần Từ vựng / Ngữ pháp / Luyện tập. Giữ Flashcard, Trắc nghiệm, Gõ từ, Luyện nghe; hướng thẻ, shuffle, lọc đã thuộc/chưa thuộc, thêm vào ôn tập và tự xác nhận hoàn thành.
- Khôi phục đúng item bằng ID, thứ tự shuffle, bộ lọc và vị trí riêng từng mode. Flashcard mở mặt trước. Điểm phiên và đáp án đang gõ không được khôi phục sau đóng màn/app; phản hồi trong phiên đang mở được giữ khi lưu lỗi.
- Đã thuộc từ, đã xem ngữ pháp và hoàn thành bài là ba dữ liệu độc lập. Không tính tỷ lệ thành thạo tổng từ các đơn vị khác nhau. Học lại không xóa hoàn thành cũ.
- Hangeul khôi phục chữ/vùng quiz; không tự chấm hoặc phát audio. Chọn đáp án ghi nhận vùng quiz cả khi trình duyệt không phát focus event.
- Lỗi checkpoint không chặn học. Writer tuần tự hóa/coalesce request, dừng khi ghi lỗi, đối chiếu server trước khi thử lại; xung đột revision yêu cầu lựa chọn. Scope giữ token của phiên, bỏ phản hồi cũ khi đổi tài khoản.
- Web giữ cyan, App Shell, sidebar cuộn độc lập và giấy kẻ ô co giãn theo nội dung. Expo dùng component native và safe area hiện có.

## File chính và hợp đồng

- `packages/learning/src/domain/study.ts`: types, phục hồi theo ID, deck và bài tiếp theo.
- `packages/learning/src/application/study.ts`: writer dùng chung, CAS/reconcile; không phụ thuộc React/router/HTTP/pg.
- `packages/api-client/src/study-schema.ts`, `src/index.ts`: Zod response và HTTP repository.
- `apps/api/migrations/004_study_checkpoints.sql`, `src/study-routes.ts`: checkpoint và grammar views theo user, khóa ngoại CASCADE, validation và API.
- Hai app: `src/study-context.tsx`, `use-study-tracking.ts`, `checkpoint-notice.tsx`, `resume-card.tsx`; composition root nối adapter.
- Web: `src/textbook-unit.tsx`, `textbook-volume.tsx`, `lesson.tsx`, `home.tsx`, `study-summary.tsx`, `styles.css`.
- Expo: `app/textbook/[volume]/[slug].tsx`, `[volume].tsx`, `app/learn/hangeul/[slug].tsx`, `app/index.tsx`, `src/ui.tsx`.
- Quyết định và giới hạn: [ADR 0004](adr/0004-study-checkpoints.md). Product, UX, architecture, roadmap và quality đã được cập nhật.

Migration 004 phải được áp dụng trước khi chạy API mới ở môi trường khác. Test nâng cấp từ 001–003 chứng minh dữ liệu hoàn thành cũ được giữ; không backfill checkpoint/đã xem. Lệnh triển khai migration production chưa được chạy trong lượt này.

## Kiểm tra thực chạy

Các lệnh đã hoàn tất. Log local tại `/tmp/haru-study-*.log`.

- `pnpm lint`: đạt, 0 lỗi/cảnh báo ESLint.
- `pnpm typecheck`: đạt Web, Expo và API/packages.
- `pnpm test`: 79/79 test, 15/15 file; gồm PostgreSQL thật tạm local.
- `pnpm --filter @haru/api build`: đạt.
- `pnpm check:expo`: đạt, Dependencies are up to date; đã chạy lại có tra metadata sau kiểm tra offline.
- `pnpm build`: đạt; Vite cảnh báo chunk lớn (giữ nguyên ngưỡng, không bỏ kiểm tra).
- `EXPO_OFFLINE=1 pnpm build:mobile`: đạt; xuất bundle iOS và Android.
- `pnpm test:e2e --trace retain-on-failure`: 58/60 đạt trong vòng đầy đủ (30 Chromium + 30 WebKit). Hai ca Chromium về mạng chậm/bố cục không tải được UI; trace bố cục ghi `net::ERR_NETWORK_CHANGED`.
- `pnpm exec playwright test --last-failed --trace retain-on-failure`: hai ca trên đạt 2/2, không đổi mã/test giữa vòng đầy đủ và chạy lại. Toàn bộ 60 ca đã có kết quả đạt, nhưng chưa có một vòng đầy đủ 60/60 liên tục.
- Tất cả 8 ca checkpoint mới đều đạt ngay trong vòng đầy đủ, gồm Hangeul, shuffle/filter, lỗi ngữ pháp, conflict, hoàn thành/ôn lại và tách tài khoản.
- `git diff --check`: đạt.

Các vòng E2E trước phát hiện test thao tác trước khi phiên khách sẵn sàng và một khác biệt focus radio WebKit. Đã sửa cách đồng bộ test và việc ghi nhận thao tác thật; giữ nguyên yêu cầu focus, cuộn, axe và responsive. Trace lần trang trống Chromium ghi 294 lỗi tải module/audio `net::ERR_NETWORK_CHANGED`. Kết quả full suite và lượt kiểm tra lại được ghi riêng ở trên; không đổi ngưỡng hoặc bật retry để che lỗi. Khuyến nghị chạy lại gate CI trên Node 22 và môi trường mạng ổn định trước phát hành.

## Preview và phần chưa xác minh

- Web local: http://127.0.0.1:5176/
- Bài mẫu: http://127.0.0.1:5176/textbook/so-cap-1/bai-1
- API local: http://127.0.0.1:3103/health
- Database preview riêng được khởi tạo cùng migration, không dùng dữ liệu staging. Phiên khách preview là dữ liệu thử, không cam kết lưu sau khi dừng database tạm.
- Đã kiểm tra ảnh chụp desktop 1440 px của Trang chủ có checkpoint và Bài 1 Quyển 1. API health trả `status: ok`, `database: connected`. Lệnh mở hai tab trong Codex trả trạng thái queued; có thể mở trực tiếp các URL trên.
- Không có `simctl` khả dụng và không có `adb`; chưa thử trực tiếp trên thiết bị iOS/Android, VoiceOver/TalkBack hoặc bàn phím native. Typecheck/export không thay thế QA thiết bị thật.
- Máy chạy Node 24.22.3 trong khi repo yêu cầu Node 22.22.x; các lệnh có cảnh báo engine. Không đổi engine hoặc nâng dependency để che cảnh báo.

## Bước tiếp theo

Thử thủ công trên thiết bị native và đánh giá luồng học với người dùng. Khi người dùng yêu cầu phát hành, áp dụng migration 004 và triển khai API/Web cùng hợp đồng; không coi preview local là bản đã phát hành. Phục hồi mật khẩu qua email vẫn là quyết định D07 riêng trong roadmap.

## Điều chỉnh bố cục theo yêu cầu tiếp theo (2026-12-03)

Người dùng yêu cầu giữ các tính năng mới và trở về UI trước lượt cập nhật. Thực hiện trên Web và Expo:

- Đưa CTA tiếp tục học vào hero cũ; bỏ thẻ resume độc lập và CSS thu nhỏ hero.
- Khôi phục hai tab Từ vựng / Ngữ pháp, bốn chế độ học trong vùng từ vựng và danh sách đầy đủ các mẫu ngữ pháp. Khôi phục kiểu thẻ bài thay các override hàng một cột.
- Giữ bộ lọc, vị trí theo từng mode, thứ tự xáo trộn, hướng thẻ, đã xem từng mẫu, tự hoàn thành và gợi ý bài tiếp theo. Khôi phục ngữ pháp cuộn đến mẫu bằng ID; thao tác chọn mẫu khác không tự cuộn làm mất click.
- Thông báo checkpoint dùng văn bản gọn và component/nền hiện có. Không đổi API, migration, revision/CAS, dữ liệu lưu hoặc chức năng tài khoản.
- Các test UI được cập nhật locator theo hai tab/danh sách; giữ nguyên kiểm tra khôi phục dữ liệu, lỗi, conflict, responsive và axe.

Kiểm tra sau khi khôi phục: lint và typecheck đạt; unit/integration 79/79; 26/26 E2E liên quan (MVP, checkpoint, giáo trình, Chromium/WebKit, responsive/axe 360/768/1440) đạt trong một vòng. Đã xem ảnh chụp Home và Bài 1 ở desktop. Build Web và export Expo iOS/Android đều đạt. Chưa QA thiết bị native thật; môi trường vẫn có cảnh báo Node engine và chunk Web lớn như đã ghi ở trên. Không commit/push/deploy.

## Trạng thái Git sau bàn giao

Theo yêu cầu tiếp theo của người dùng, các thay đổi được commit trên nhánh `dev` với tiêu đề `Add study checkpoints while preserving existing web and Expo layouts`. Không push hoặc deploy trong bước này. Các dòng chưa commit ở trên ghi trạng thái của lượt triển khai trước yêu cầu commit.
