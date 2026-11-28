# Hợp đồng nội dung bài Hangeul

Dùng dữ liệu JSON có phiên bản và schema kiểm tra khi build. Cấu trúc dưới đây là hợp đồng dự kiến cho P02. Giữ trường tối thiểu đáp ứng UI.

| Đối tượng | Trường chính |
| --- | --- |
| Bài | `id` ổn định, `slug` duy nhất, `schemaVersion`, `contentVersion`, `order`, `status` draft/published, `titleVi`, `objectiveVi`, `characters`, `questions` |
| Chữ | `id`, `glyph`, `kind`, `descriptionVi`, phiên âm tùy chọn, audio tùy chọn có `src` và `creditId` |
| Câu nhận diện | `id`, `promptVi`, các lựa chọn có ID, `correctOptionId`, `explanationVi` |
| Nguồn/giấy phép | `creditId`, tác giả hoặc đơn vị có quyền, nguồn hay hồ sơ cấp quyền, điều kiện sử dụng, người duyệt và ngày duyệt |

Validate kiểu, slug/order trùng, tham chiếu câu và đáp án, credit của audio, file audio khai báo và mục tiêu học. Bài xuất bản phải có danh sách chữ và câu hỏi hợp lệ. Luồng duyệt cần người chịu trách nhiệm xác nhận tính chính xác tiếng Hàn, lời giải tiếng Việt và quyền sử dụng. Chỉ đóng gói catalog published trong bản phát hành web và mobile. ID, thứ tự và metadata phải nhất quán giữa hai bản.

Khi nhập hoặc so sánh chuỗi tiếng Hàn, ưu tiên chuẩn hóa Unicode NFC. Giữ dấu tiếng Việt và Hangul gốc khi hiển thị. Tránh biến phiên âm thành quy tắc chấm khi bài tập kiểm tra chữ Hàn. Giữ fixture nhỏ, có nhãn, và chỉ dùng ở local/test. Khi chưa có audio được duyệt, cung cấp chữ và giải thích, đồng thời hiển thị trạng thái thiếu audio.

## Catalog P02 và nguồn bài đầu

- Dữ liệu chính ở [catalog.json](../packages/content/data/catalog.json). Chạy `pnpm content:build` để kiểm tra bằng Zod, kiểm tra file audio và tạo catalog cho các app. ID, slug, thứ tự, ID ký tự, lựa chọn và tham chiếu đáp án đều được kiểm tra.
- [Bài đầu](../packages/content/data/catalog.json) là bản soạn tiếng Việt của Haru về hướng nét ngắn của ㅏ, ㅓ, ㅗ, ㅜ, kèm ví dụ 아, 어, 오, 우 và hai câu nhận diện. Đối chiếu nhóm nguyên âm và cách ghép với ㅇ theo *Mastering Hangeul I* của HRD Korea và đối chiếu phiên âm `a / eo / o / u` theo NIKL. [HRD Korea](https://www.hrdkorea.or.kr/download/epstopik/EPS-TOPIK-1.pdf) · [NIKL](https://www.korean.go.kr/front_eng/roman/roman_01.do%3Bfront%3DCDA543C9253DE78A128510B8AE4FF6CF)
- Ký tự ㅏ có bản ghi âm tiết 아 của HappyMidnight theo CC BY-SA 4.0 trong bản xem trước. Nguồn, tác giả, giấy phép và thông tin chuyển mã được hiển thị ngay dưới nút nghe. [Bản ghi và ghi công](../packages/content/audio/README.md)
- Bản ghi *Korean vowels* của Koreanchick80 có giấy phép CC BY-SA 3.0 và chứa một chuỗi nguyên âm. Đây là nguồn nghe tham khảo cho các âm còn thiếu. Cần xác minh thứ tự, điểm cắt và chất lượng từng âm trước khi dùng trong bài. [Bản ghi chuỗi nguyên âm](https://commons.wikimedia.org/wiki/File:Korean_vowels.ogg)

## Xem trước và duyệt xuất bản

`pnpm dev:web` và `pnpm dev:mobile` sử dụng catalog xem trước cho phát triển local. Bản xem trước gắn nhãn draft và dùng thêm âm thử tổng hợp cho ㅓ. Bản production chỉ dùng catalog published. Nếu chưa có bài đã duyệt, lộ trình hiển thị thông báo đang chuẩn bị và đường dẫn thẳng đến draft trả màn không tìm thấy.

Để duyệt bài, ghi `review.reviewer` và `review.reviewedOn` vào bài và ghi riêng cho từng credit audio được sử dụng, sau đó đổi bài sang `published`. Trong CLI, ngày theo định dạng YYYY-MM-DD. Schema cho phép audio vắng mặt. Âm thử có `testOnly` và bị từ chối khi dùng cho bài published.
