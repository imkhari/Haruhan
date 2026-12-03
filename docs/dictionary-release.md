# Bàn giao tra từ điển — 2026-12-03

## Thay đổi

- Backend: apps/api/src/dictionary.ts, config.ts, server.ts, app.ts; .env.example chỉ có tên biến trống. NIKL XML -> DTO Hàn–Việt, validation/giới hạn/timeout, guest truy cập được. Dependency xml2js khai báo trực tiếp/pinned, không phụ thuộc bắc cầu Expo.
- Shared: packages/learning/src/domain/dictionary.ts; packages/api-client/src/dictionary-schema.ts và method searchDictionary.
- Web: /dictionary thay placeholder bằng apps/web/src/dictionary.tsx và use-dictionary.ts; CSS theo palette/theme, thẻ kết quả gần ảnh tham khảo, không thay nền shell/sidebar. Hiển thị nguồn và link riêng mỗi mục.
- Expo: apps/mobile/app/dictionary.tsx và use-dictionary.ts; cùng hợp đồng/tra gần đây/session-memory. Thẻ theo font/theme hiện có, nút nghe tái dùng player quản lý dừng khi mất focus.
- Mục Tra từ điển trong chế độ Theo chủ đề chuyển active. Không merge vào main hoặc deploy staging trong lượt phát triển này.

## Kiểm tra API và đơn vị

87/87 unit/integration đạt, gồm5ca dictionary: parse singleton/multiple translations, DTD/XML lỗi, validation/missingkey, rate limit, provider errors và che key. Lint/typecheck được chạy cho các workspace liên quan. API thật với từ trong ảnh đã trả nghĩa tiếng Việt; không lưu key hoặc toàn bộ response vào artifact Git.

## Kiểm tra Web

Playwright fixture Chromium/WebKit2/2 đạt trên360/768/1440, nhập/xóa/tra gần đây/linknguồn, trạng thái chưa cấu hình và axe. Live API smoke local2/2 Chromium/WebKit đạt. Lượt xác minh cuối **4/4 Chromium/WebKit đạt**, gồm theme tối/màu cam và giữ kết quả khi phiên khách khởi tạo chậm. Đã đọc ảnh chụp từ kết quả API thật và thu gọn khoảng trắng.

## Expo và phần chưa làm

Export iOS/Android đạt; chưa chạy thiết bị thật theo quyết định trước. Bản đầu tra từ mục tiếng Hàn, chưa tra ngược tiếng Việt, chưa tìm thành ngữ/tục ngữ riêng hoặc nhận diện viết tay. Không có sổ tay cho từ ngoài catalog. Audio chỉ hiện khi khớp bản ghi Haru; không cam kết mọi từ có audio. Xem ADR0007 để nối tiếp. Staging vẫn bản triển khai trước, không đồng nghĩa preview local đã public.


## Thu gọn theo phản hồi

Dictionary dùng chiều ngang vùng chính thay giới hạn1024px của màn thường; header/form/cards giảm margin/padding, không đặt chiều cao cố định cho thẻ. Paper vẫn giữ min-height và tự mở rộng theo nội dung như yêu cầu trước. Expo Screen có lựa chọn compact chỉ bật ở từ điển. Lượt compact đạt4/4 Chromium/WebKit (360/768/1440, theme tối/cam, guest bootstrap chậm), lint/typecheck đạt; ảnh thật đã kiểm tra.


## Lưu mã nguồn — 2026-12-04

Theo yêu cầu chủ dự án, commit và push tính năng lên nhánh dev. Key tiếp tục chỉ nằm trong cấu hình API local bị Git ignore; không đưa vào commit. Chưa deploy staging phần từ điển.
