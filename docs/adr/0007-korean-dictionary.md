# ADR 0007 — Tra cứu Từ điển tiếng Hàn cơ bản

Ngày: 2026-12-03. Trạng thái: chọn theo yêu cầu tích hợp API từ điển của chủ dự án.

## Quyết định

Dùng Open API của Viện Quốc ngữ Hàn Quốc: https://krdict.korean.go.kr/vie/openApi/openApiInfo. Backend gọi HTTPS `/api/search`, `translated=y`, `trans_lang=7`, `part=word`, tìm bao gồm từ khóa. `KRDICT_API_KEY` chỉ ở environment apps/api, không VITE_/EXPO_PUBLIC_, không ghi vào Git/log/DTO. Chỉ dùng dịch vụ API miễn phí; khi hết hạn mức báo lỗi, không chuyển sang nhà cung cấp trả phí.

Web/Expo -> @haru/api-client -> GET /dictionary?q=<Hangul>&page=<1..100> -> adapter server NIKL. Route public, không cần phiên đăng nhập; không bỏ bảo vệ API tiến độ/tài khoản. Domain thuần ở @haru/learning chỉ chứa DTO và chuẩn hóa NFC/query. Zod kiểm tra request và cả response upstream/client. xml2js0.6.0 parse XML; từ chối DTD/ENTITY, chặn redirect, timeout10giây và giới hạn body1MiB. Không log URL upstream vì chứa key. Link nguồn được tạo từ ID số, client chỉ chấp nhận hostname nguồn HTTPS.

Mỗi bấm Tra từ hoặc chuyển trang tạo request; không tự gọi từng ký tự. Giới hạn15request/phút trên địa chỉ mà Fastify quan sát và300request/giờ trên process; đây không phải bộ đếm phân tán/persist qua restart. Không cấu hình trustProxy rộng để tin header tùy ý. Provider error010, missing/invalidkey, timeout, badXML có trạng thái riêng hoặc thông báo an toàn. Không lưu response lâu dài hoặc copy toàn bộ từ điển. Chưa thêm cache cho đến khi xem xét điều khoản lưu trữ cụ thể.

## Phạm vi giao diện

Ô tìm/xóa, nghĩa Hàn–Việt theo số thứ tự, phát âm bằng chữ, từ gốc, từ loại, cấp độ nguồn (không suy ra điểm TOPIK), link từ điển gốc, tối đa10kết quả/trang. Tra gần đây chỉ trong bộ nhớ khi mở ứng dụng, tối đa6từ; reload/đóng ứng dụng sẽ mất, không lưu tiến độ hoặc lịch sử cá nhân trên thiết bị.

Bản đầu xác minh tìm từ mục tiếng Hàn; chưa hứa tìm ngược bằng tiếng Việt. Search API không cung cấp audio trong hợp đồng đang dùng: chỉ hiện nút nghe khi có từ trùng chính xác với bản ghi giáo trình Haru, có ghi nguồn Yuna/Haru. Không tự phát/giả giọng đọc. Nghĩa/giải thích nguồn không được gọi là câu ví dụ do Haru biên soạn.

Không thêm nút sổ tay hoặc nhận diện viết tay giả. Lưu từ từ điển ngoài giáo trình cần hợp đồng ID và lưu trữ riêng; API review hiện chỉ chấp nhận nội dung catalog nên không tái sử dụng sai ID. Đây là bước sau cần chốt riêng. Không cần migration ở giai đoạn tra cứu read-only này.

## Triển khai

KRDICT_API_KEY cấu hình riêng trên API server. Thiếu key vẫn khởi động bình thường; UI báo chưa sẵn sàng khi tra và có link nguồn. Key đã cấu hình local và kiểm tra nguồn thật; staging chưa được cập nhật trong lượt phát triển này. Không nhúng key vào test/fixture/ảnh.
