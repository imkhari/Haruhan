# Hướng UI/UX của Haru

## Quan sát từ tài liệu tham khảo

Ảnh Nhại TOPIK có điều hướng rõ theo tác vụ, thẻ bài tách bạch, tiêu đề Việt/Hàn, tiến độ ở lộ trình và nút tiếp tục nổi bật. Ảnh từ điển đưa ô tìm kiếm lên đầu, dễ nhận biết tác vụ chính. Trong lần xem, trình duyệt chuyển URL bảng chữ cái sang trang hệ sinh thái. Các nhận xét thị giác về màn học, lộ trình và từ điển dựa trên ảnh người dùng gửi. [Trang bảng chữ cái được yêu cầu](https://nhaitopik.com/alphabet)

## Định hướng riêng của Haru

- Dùng wordmark `haru.`, cảm giác nhẹ nhàng của ảnh thương hiệu và tagline “Learn Korean. Every day.”. Màu đề xuất: xanh thương hiệu `#087553`, nền ấm `#F8F7F2`, chữ đậm `#172822`, trắng cho bề mặt. Xác minh tương phản theo cặp màu thực tế và có riêng token focus, lỗi, thành công.
- Dùng nền phẳng, đường viền mảnh, thẻ bo vừa và khoảng trống quanh chữ Hàn. Chọn Noto Sans cho tiếng Việt và Noto Sans KR cho nội dung tiếng Hàn (đặt `lang="ko"` trên web), với fallback hệ thống. Kiểm tra dấu tiếng Việt và chữ Hàn trên thiết bị thật.
- Trang chủ có một hành động chính theo tiến độ. Lộ trình dùng danh sách theo trình tự với tên chặng, trạng thái chữ và nút tiếp tục. Màn bài học ưu tiên mục tiêu, lưới chữ, vùng chi tiết và CTA làm quiz.
- Dùng tài sản thương hiệu Haru đã được duyệt hoặc wordmark dạng văn bản trong giai đoạn prototype. Thẻ bài, thanh tiến độ và lưới ký tự là mẫu tương tác tham khảo. Logo, linh vật, nội dung bài, phối nền kẻ ô và đổ bóng đậm của trang đối chiếu thuộc bản tham khảo.

## Web responsive và tương tác

| Kích thước kiểm tra | Bố cục đề xuất |
| --- | --- |
| 360–599 px | Một cột, tiêu đề ngắn, điều hướng trên cùng gọn, chi tiết chữ nằm dưới lưới, tránh che nội dung bằng CTA cố định. |
| 600–1023 px | Tăng số cột lưới dựa trên chiều rộng thực, duy trì thứ tự đọc tự nhiên. |
| Từ 1024 px | Dùng thanh điều hướng bên trái khi có đủ nội dung, ghép lưới và vùng chi tiết ở hai cột. |

Dùng semantic HTML cho chữ, nút nghe, lựa chọn quiz và thanh tiến độ. Vùng chạm ưu tiên 44 × 44 CSS px. Có focus nhìn rõ, thao tác bàn phím, hỗ trợ giảm chuyển động và thông báo phản hồi phù hợp cho trình đọc màn hình. Phát tối đa một audio tại một thời điểm. Kiểm tra loading, thiếu audio, lỗi mạng/lưu, chưa học, đã học và retry. Với UI có nhập Hangul, tôn trọng IME composition trước khi xử lý Enter.

## App iOS và Android

Giữ màu, nhịp chữ và thứ tự luồng học như web. Dùng màn native cho trang chủ, lộ trình và bài học. Tôn trọng safe area, nút quay lại của Android, cỡ chữ hệ thống và trạng thái khi app vào nền. Dùng nhãn và trạng thái truy cập cho lựa chọn quiz, nút nghe và tiến độ. Kiểm tra VoiceOver, TalkBack và hành vi dừng phát khi rời màn hoặc bị gián đoạn.
