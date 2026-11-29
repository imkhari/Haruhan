# Hợp đồng nội dung bài Hangeul

Dùng dữ liệu JSON có phiên bản và schema kiểm tra khi build. Catalog lưu chặng Hangeul, các nhóm và bài theo thứ tự học.

| Đối tượng | Trường chính |
| --- | --- |
| Nhóm | `id`, `order` duy nhất và `titleVi`, cùng cờ `showInAlphabet` cho nhóm dùng ở bảng chữ cái |
| Bài | `groupId` tham chiếu nhóm, `id` ổn định, `slug` duy nhất, `schemaVersion`, `contentVersion`, `order`, `status` draft/published, `titleVi`, `objectiveVi`, `characters`, `questions` |
| Chữ | `id`, `glyph`, `kind` phân biệt ký tự, âm tiết và từ, `descriptionVi`, tên/cách đọc `nameKo` và phiên âm tùy chọn, audio tùy chọn có `src` và `creditId` |
| Câu luyện tập | `id`, `promptVi`, lựa chọn tham chiếu mục trong bài, `correctOptionId`, `explanationVi` và loại tùy chọn `recognition` / `syllable` / `listening`. Câu nghe có `audioCharacterId` trỏ đến đáp án với bản ghi thật |
| Nguồn/giấy phép | `creditId`, tác giả hoặc đơn vị có quyền, nguồn hay hồ sơ cấp quyền, điều kiện sử dụng, người duyệt và ngày duyệt |

Validate kiểu, slug/order trùng, tham chiếu câu và đáp án, credit của audio, file audio khai báo và mục tiêu học. Bài xuất bản phải có danh sách chữ và câu hỏi hợp lệ. Luồng duyệt cần người chịu trách nhiệm xác nhận tính chính xác tiếng Hàn, lời giải tiếng Việt và quyền sử dụng. Chỉ đóng gói catalog published trong bản phát hành web và mobile. ID, thứ tự và metadata phải nhất quán giữa hai bản.

Khi nhập hoặc so sánh chuỗi tiếng Hàn, ưu tiên chuẩn hóa Unicode NFC. Giữ dấu tiếng Việt và Hangul gốc khi hiển thị. Tránh biến phiên âm thành quy tắc chấm khi bài tập kiểm tra chữ Hàn. Giữ fixture nhỏ, có nhãn, và chỉ dùng ở local/test. Khi chưa có audio được duyệt, cung cấp chữ và giải thích, đồng thời hiển thị trạng thái thiếu audio.

## Catalog nhập môn Hangeul

| Nhóm bài | Phạm vi trong bản xem trước |
| --- | --- |
| Nguyên âm cơ bản | Mười chữ mở đầu, cách ghép với ㅇ và câu nghe 아 |
| Nguyên âm mở rộng | Mười một chữ còn lại, gồm ㅒ và ㅖ |
| Phụ âm cơ bản | Mười phụ âm trong bài và tên chữ |
| Phụ âm bật hơi và căng | Bốn chữ bật hơi và năm chữ căng |
| Ghép âm tiết | Mẫu CV với trục đứng, trục ngang và khối kết hợp |
| Patchim và CVC | Bảy nhóm âm cuối, ví dụ mặt chữ khác âm cuối và patchim kép |
| Quy tắc phát âm | Ví dụ nối âm, bật hơi hóa và mũi hóa |

Bảng chữ cái lấy dữ liệu từ năm nhóm đầu. Các nhóm và bài mới là draft.
Bài đầu giữ ID `hangeul-basic-vowels`, slug `nguyen-am-co-ban` và
tăng `contentVersion`. Tiến độ PostgreSQL đã lưu tiếp tục gắn với ID này.
Catalog schemaVersion 1 cũ, gồm fixture phát hành, vẫn đọc được và dùng
nhóm nguyên âm cơ bản mặc định.

Đối chiếu chữ cái, quy tắc và cách phiên âm với Viện Quốc ngữ Hàn Quốc.
[Hệ thống chữ Hangeul](https://m.korean.go.kr/eng_hangeul/principle/001.html) ·
[Quy tắc phát âm chuẩn](https://www.korean.go.kr/front/page/pageView.do?mn_id=30&page_id=P000098) ·
[Quy tắc phiên âm](https://www.korean.go.kr/front_eng/roman/roman_01.do)

## Nguồn và ghi công audio

- Dữ liệu chính ở [catalog.json](../packages/content/data/catalog.json). Chạy `pnpm content:build` để kiểm tra bằng Zod, kiểm tra file audio và tạo catalog cho các app. ID, slug, thứ tự, ID ký tự, lựa chọn và tham chiếu đáp án đều được kiểm tra.
- [Bài đầu](../packages/content/data/catalog.json) là bản soạn tiếng Việt của Haru. Nội dung ban đầu về ㅏ, ㅓ, ㅗ, ㅜ được mở rộng thành mười chữ và thêm một câu nghe 아. Đối chiếu nhóm nguyên âm và cách ghép với ㅇ theo *Mastering Hangeul I* của HRD Korea và đối chiếu phiên âm `a / eo / o / u` theo NIKL. [HRD Korea](https://www.hrdkorea.or.kr/download/epstopik/EPS-TOPIK-1.pdf) · [NIKL](https://www.korean.go.kr/front_eng/roman/roman_01.do%3Bfront%3DCDA543C9253DE78A128510B8AE4FF6CF)
- Bản xem trước có sáu bản ghi của HappyMidnight theo CC BY-SA 4.0 gắn vào bảy mục. Bài Nguyên âm cơ bản có 아 và 이; bài ghép CV dùng 가 và tái sử dụng 아; bài patchim có 각 và 간; bài quy tắc phát âm có 좋다. Nguồn, tác giả, giấy phép và thông tin chuyển mã hiển thị ngay dưới nút nghe. [Bản ghi và ghi công](../packages/content/audio/README.md)
- Bản ghi *Korean vowels* của Koreanchick80 có giấy phép CC BY-SA 3.0 và chứa một chuỗi nguyên âm. Đây là nguồn nghe tham khảo cho các âm còn thiếu. Cần xác minh thứ tự, điểm cắt và chất lượng từng âm trước khi dùng trong bài. [Bản ghi chuỗi nguyên âm](https://commons.wikimedia.org/wiki/File:Korean_vowels.ogg)

## Xem trước và duyệt xuất bản

`pnpm dev:web` và `pnpm dev:mobile` sử dụng catalog xem trước cho phát triển local. Bản xem trước chứa cả bảy bài draft và dùng thêm âm thử tổng hợp cho ㅓ để kiểm tra trình phát. Câu nghe dùng bản ghi 아 đã đối chiếu tác giả và giấy phép. Các mục thiếu bản ghi hiển thị “Chưa có bản ghi phát âm”. Bản production chỉ dùng catalog published. Nếu chưa có bài đã duyệt, lộ trình hiển thị thông báo đang chuẩn bị và đường dẫn thẳng đến draft trả màn không tìm thấy.

Để duyệt bài, ghi `review.reviewer` và `review.reviewedOn` vào bài và ghi riêng cho từng credit audio được sử dụng, sau đó đổi bài sang `published`. Trong CLI, ngày theo định dạng YYYY-MM-DD. Schema cho phép audio vắng mặt. Âm thử có `testOnly` và bị từ chối khi dùng cho bài published.

## Tạo mẫu giọng tổng hợp tiếng Hàn

Script `packages/content/scripts/synthesize-hangeul.mjs` lập danh sách 40 chữ
từ catalog. Mỗi chữ dùng âm tiết mẫu, trong đó ㅏ và ㅇ đầu dùng chung 아.
Chạy bằng Node theo `.nvmrc`. Dự án Google Cloud được chọn cần bật billing và
Cloud Text-to-Speech API, với quyền thực hiện tổng hợp qua `gcloud`.

```sh
node --experimental-strip-types packages/content/scripts/synthesize-hangeul.mjs
node --experimental-strip-types packages/content/scripts/synthesize-hangeul.mjs \
  --project PROJECT_ID --samples /tmp/haru-tts-samples
node --experimental-strip-types packages/content/scripts/synthesize-hangeul.mjs \
  --project PROJECT_ID --apply
pnpm content:build
```

Nghe thử các mẫu trước khi áp dụng, nhất là 어/으 và 가/카/까, 다/타/따.
Bước áp dụng dùng một giọng `ko-KR-Neural2-A` cho toàn bộ bảng chữ, lưu MP3 và
gắn nguồn giọng tổng hợp trong catalog draft. Web và Expo phát cùng tệp
và hiển thị ghi công trong màn học. D01/D02 áp dụng trước khi xuất bản.
[Hướng dẫn tạo audio](https://docs.cloud.google.com/text-to-speech/docs/create-audio) ·
[Điều khoản Google Cloud](https://cloud.google.com/terms)
