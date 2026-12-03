# Lộ trình Haru và quyết định mở

## Kiến trúc hiện hành

Từ ngày 2026-11-29, Haru dừng hoàn toàn chuỗi P04/P05 cũ (Supabase, IndexedDB offline-local và `expo-sqlite`) và chuyển sang mô hình **Online-first với Backend API riêng (`apps/api`) và PostgreSQL thuần**.

## Trạng thái các bước

| Giai đoạn | Phạm vi | Trạng thái |
|---|---|---|
| Bước 1 | Backend API (`apps/api`) + PostgreSQL thuần (`users`, `sessions`, `lesson_progress`, `learning_preferences`), dọn gói cũ và dựng App Shell mới + Study-first Dashboard cho Web/Mobile | Hoàn thành |
| Bước 2 | Bảy nhóm nhập môn Hangeul, bảng chữ cái tương tác trên Web/Expo và duyệt nội dung, audio (D01/D02) | Đã duyệt xuất bản 7/7 bài (Tuan Khai · 2026-11-29); 40 chữ cái Hangeul và âm tiết CV đồng bộ bằng macOS Yuna (.m4a), 3 mẫu patchim/quy tắc (`각`, `간`, `좋다`) giữ bản ghi CC BY-SA 4.0 |
| Bước 3 | Mở rộng `Từ vựng TOPIK I` (`/vocab` với 18 từ & phát âm) và `Ôn tập` (`/review` SRS) trên PostgreSQL qua `@haru/api-client` | Hoàn thành và đã xuất bản 18/18 từ vựng |
| Bước 4 | Giáo trình `Tiếng Hàn tổng hợp` (`/textbook/:volume`, `/textbook/:volume/:unitSlug` kèm Flashcard, Trắc nghiệm, Gõ từ, Luyện nghe, đồng bộ `★ Thêm cả bài vào ôn tập`) và `Ngữ pháp` (`/grammar`) với Bài 1–3 Sơ cấp 1 (36 từ, 6 điểm ngữ pháp) | Đã hoàn thiện Quyển 1 Bài 1–3 + `/grammar` trên Web, Mobile và PostgreSQL (`003_textbook_and_grammar.sql`) |
| Bước 5 | Mở rộng Quyển 1–6 và bổ sung `Tra từ điển` (`/dictionary`) | Đang thực hiện |

**Quyển 1:** 15 bài có nội dung theo thứ tự và chủ đề giáo trình người dùng cung cấp. Các trang từ vựng, ngữ pháp cơ bản đã được đối chiếu để mở rộng catalog; ví dụ được biên soạn cho Haru. Các phần nghe, nói, đọc, viết và văn hóa của sách chưa được số hóa đầy đủ. Theo quyết định của người dùng, dùng Yuna và không thêm bước duyệt nội dung riêng; quyền phân phối audio vẫn cần được xác minh trước phát hành công khai.

**Quyển 2:** Đã đối chiếu đầy đủ 15 bài trong sách (`기본 어휘`, `새 단어` cuối bài và `기본 문법`): 756 mục từ có ví dụ ngữ cảnh + audio Yuna và 47 mẫu ngữ pháp kèm giải thích chi tiết và nhiều ví dụ theo sách. Các phần nghe, nói, đọc, viết, phát âm và văn hóa của sách chưa được số hóa đầy đủ.

**Quyển 3:** Đã đối chiếu 15 trang từ vựng chính và 15 trang từ mới cuối bài trong PDF; catalog có 955 mục từ (bao gồm một số mục mở rộng và tách cách nói thay thế), ví dụ tiếng Hàn–Việt và audio Yuna; 49 mẫu ngữ pháp theo bảng nội dung. Các phần nghe, nói, đọc, viết, phát âm và văn hóa của sách chưa được số hóa đầy đủ. Đã thay 278 câu mẫu chung của Quyển 1 bằng ví dụ ngữ cảnh.

**Điều hướng và Ngữ pháp:** Web có sidebar cuộn độc lập; Web và Expo có menu nhóm, tìm kiếm và luồng chọn giáo trình → bài → mẫu ngữ pháp từ catalog. Các mục chưa có chức năng được đánh dấu `Sắp ra mắt`; chưa có sổ tay, tiến độ hoặc bài tập riêng cho mẫu ngữ pháp.

## Bảng quyết định mở và giả định

| Mã | Nội dung | Hiện trạng / Giả định | Thời điểm chốt |
|---|---|---|---|
| D01 | Duyệt nội dung, bảng chữ cái và ví dụ cho các bài Hangeul và từ vựng TOPIK I (`status: "published"`) | Đã duyệt 7/7 bài Hangeul và 18/18 từ vựng (`reviewer: "Tuan Khai (Haru Team)"`, `reviewedOn: "2026-11-29"`). Test production trống vẫn dùng fixture `--e2e-published` | Đã chốt cho MVP |
| D02 | Giọng audio phát âm | Người dùng chọn macOS `Yuna (ko_KR)` cho Haru. Các từ vựng giáo trình Quyển 1 dùng Yuna; 3 mẫu Hangeul `각`, `간`, `좋다` hiện vẫn dùng bản ghi CC BY-SA 4.0 của HappyMidnight. Điều kiện phân phối bản ghi Yuna chưa được xác minh | Đã chọn giọng; điều kiện phân phối còn mở |
| D06 (Giả định) | Cho phép học thử bằng **guest session trên server (`POST /auth/guest`)** rồi nâng cấp lên tài khoản email/mật khẩu (`POST /auth/register`) | Người mới học được ngay không vấp tường đăng nhập; khi nâng cấp giữ nguyên tiến độ/cài đặt cùng `user_id` trong PostgreSQL. Có thể đảo ngược nếu đổi sang bắt buộc đăng nhập trước | Khi rà soát luồng onboarding |

## Bảng skill sử dụng

| Công việc | Skill |
|---|---|
| Domain, port/adapter, ranh giới Clean Architecture | `.github/skills/haru-clean-feature/SKILL.md` |
| Nội dung Hangeul, fixture preview/published và audio | `.github/skills/haru-hangeul-content/SKILL.md` |
| Web responsive, Playwright và WCAG 2.2 AA | `.github/skills/haru-responsive-qa/SKILL.md` |

## Chuẩn bị staging 0 đồng (2026-12-02)

Người dùng yêu cầu không phát sinh chi phí, đã có Cloudflare Free; email hỗ trợ là `letuankhai.hk@gmail.com`. Đang chuẩn bị cấu hình Web static tại Cloudflare; API Fastify/PostgreSQL giữ kiến trúc hiện tại. Người dùng đã chọn Render Free + Neon Free (2026-12-03); đã tạo branch Neon staging riêng và áp dụng schema 001–003, đã triển khai và kiểm tra API/Web online, lưu quiz/cài đặt qua reload và cô lập hai phiên khách đạt. Link và bằng chứng tại docs/staging.md. Production kiểm tra origin HTTPS, secret và port; `/live` kiểm tra tiến trình, `/health` kiểm tra PostgreSQL. Theo dõi phần còn lại tại [staging](staging.md). Khôi phục mật khẩu qua email và các gate vận hành/phát hành còn mở; trạng thái kiểm thử mới nhất tại release-validation.md.

## Tài khoản và phục hồi kết nối (đã kiểm tra local)

Phạm vi: xác nhận mật khẩu đăng ký, đổi mật khẩu, thu hồi phiên khác, xóa tài khoản có xác minh, trạng thái phiên hết hạn, HTTP timeout/cold start và giữ phản hồi quiz. Đã commit local `0f654c5`, chưa push/deploy trong lượt tài khoản. Đã đạt 70 unit/integration, 52 E2E Chromium/WebKit, lint/typecheck, build API/Web và export Expo iOS/Android. Bằng chứng và giới hạn kiểm chứng tại [bàn giao tài khoản](account-release.md).

| Mã | Quyết định còn mở | Điều kiện tiếp tục |
|---|---|---|
| D07 | Khôi phục mật khẩu qua email chưa khả dụng; chưa có domain và dịch vụ gửi | Chọn dịch vụ gửi phù hợp ngân sách 0đ, xác minh người gửi, cấu hình secret server; thiết kế token một lần có hạn và kiểm thử chống dò tài khoản trước khi bật UI |

## Tiếp tục học và cải thiện luồng bài (đã triển khai local)

Checkpoint theo bài/phần/mode và đã xem mẫu ngữ pháp trên Web/Expo; bố cục đã trở về hai tab và thẻ bài theo quyết định bên dưới. Không thay nội dung giáo trình. Migration 004 tương thích dữ liệu cũ; ADR 0004 ghi hợp đồng mới. Đã push và triển khai staging từ ca014ef ngày 2026-12-03; xem release-validation.md. Unit/integration 79/79; E2E full 58/60, hai ca lỗi tải tài nguyên đạt khi chạy lại riêng 2/2. Build Web/API và export Expo iOS/Android đạt; chưa QA thiết bị thật. Bằng chứng/gate tại `docs/study-flow-release.md`.

Điều chỉnh UI tiếp theo theo yêu cầu: trở lại bố cục cũ trên Web/Expo, giữ checkpoint, đã xem ngữ pháp, gợi ý bài tiếp và xử lý xung đột. Hai tab Từ vựng/Ngữ pháp thay thanh ba bước; không thay migration hoặc dữ liệu.

## Gate vận hành sau push dev

Đã push ca014ef, kiểm tra tài khoản local14/14 và mất mạng2/2 browser, backup/restore Neon thật và migration004 đã đạt. API Render và Web Cloudflare đã triển khai thành công từ ca014ef; staging account smoke đạt, tài khoản thử đã dọn. Bỏ qua điện thoại thật theo yêu cầu. Công cụ và bằng chứng tại docs/database-backup.md và docs/release-validation.md. Cần thay database credential do sự cố AX output trước nhận dữ liệu thật.

## Lộ trình và Cài đặt theo ảnh tham khảo

Prompt thực hiện: `docs/prompts/roadmap-settings.md`. Web/Expo chuyển lộ trình sang Hangeul + sáu quyển, tiến độ thật và mở rộng danh sách bài Hangeul; cài đặt dạng thẻ với ba lựa chọn hiện có và mẫu xem trước. Không đổi nội dung, ID, hợp đồng lưu trữ hoặc bố cục bài học. Theme, font, nhiều màu nhấn và các tiện ích mở rộng của ảnh chưa được triển khai. Bằng chứng thực chạy cập nhật tại `docs/roadmap-settings-release.md`.

## Cài đặt theme, font và màu nhấn

Đã triển khai Web/Expo và migration005 theo ADR0005. Có Sáng/Tối/Hệ thống, bảy màu nhấn, Noto Sans/Itim/Baloo 2; đồng bộ server và tương thích client cũ. Đã áp dụng migration trên local, chưa staging. Bàn giao: docs/appearance-release.md. Font native đã đóng gói OFL, chưa thử điện thoại thật.

## Trang chủ gọn và palette đồng bộ

Theo yêu cầu mới, Trang chủ Web/Expo ưu tiên kệ sách, gom giới thiệu và resume, bỏ lưới chặng lớn; thêm trang trí chuyển động nhẹ có pause/reduced-motion. Palette sinh màu giấy/grid/bìa theo accent, giữ nền ngoài Web trắng. Bàn giao: docs/home-refresh-release.md. Chưa deploy staging.

## Phản hồi khách và theme

Theo yêu cầu mới, Trang chủ không có banner đăng nhập; các tổng kết tiến độ được dành cho thành viên và lời nhắc đăng nhập nằm ở màn học. Theme hoạt động ngay khi chọn, khách có cài đặt thiết bị theo ADR0006, không lưu tiến độ offline. Bìa sách đã hoàn tác về chữ Hàn/đường cong, bỏ liên kết nhanh/nút motion cuối trang và giữ màu mốc lộ trình ban đầu. Chưa deploy staging.

Bàn giao các phản hồi UI gần nhất: docs/visitor-ui-release.md. Nhãn Đang mở đã căn đúng mép phải bằng hàng tiêu đề phủ hai cột; không thay kích thước hay gộp với nút Vào học.


Tạm ưu tiên phát triển bằng phiên khách (2026-12-03): bỏ lời nhắc đăng nhập ở màn học trên Web/Expo. Luồng tài khoản giữ nguyên để hoàn thiện sau; không ép đăng xuất hoặc xóa tiến độ đã có. Khách mới tiếp tục dùng guest API như hiện tại.


## Tra từ điển API

Bản local2026-12-03 tích hợp NIKL Hàn–Việt trên Web/Expo theo ADR0007. Tìm từ mục tiếng Hàn, kết quả theo nguồn, guest dùng được; key chỉ server. Không migration, không lưu tiến độ/lịch sử tra trên thiết bị. Phạm vi, kiểm tra và phần nối tiếp tại [dictionary-release.md](dictionary-release.md), hợp đồng tại [ADR0007](adr/0007-korean-dictionary.md). Chưa deploy staging lượt này.
