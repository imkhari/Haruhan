# Đặc tả sản phẩm Haru

## Mục tiêu

Haru giúp người Việt mới bắt đầu đọc và nhận diện Hangeul qua các phiên học ngắn. Nội dung hướng dẫn bằng tiếng Việt, chữ và ví dụ tiếng Hàn có ngữ cảnh và nghe được khi có audio đã duyệt. Dùng chữ Hàn làm trung tâm, phiên âm là hỗ trợ tùy chọn.

## Luồng MVP đề xuất

1. Vào trang chủ, chọn **Bắt đầu học** hoặc **Tiếp tục học** ngay từ lần truy cập đầu.
2. Xem lộ trình nhập môn và mở bài. Đề xuất bắt đầu với nguyên âm cơ bản, phụ âm cơ bản, ghép âm tiết, rồi giới thiệu patchim. Số bài, thứ tự chi tiết và audio được duyệt ở P00.
3. Trong bài, chọn chữ để xem chi tiết, nghe nếu có bản ghi, làm quiz nhận diện, xem giải thích rồi thử lại hoặc sang bài.
4. Xem trạng thái đã hoàn thành và tiếp tục trên cùng hồ sơ trình duyệt. Tải lại trang hoặc mở tab mới vẫn nhận đúng tiến độ đã lưu.

## Tiêu chí nghiệm thu

| Mã | Hành vi cần thấy |
| --- | --- |
| MVP-01 | Khách mở được trang chủ, lộ trình và bài học bằng URL trực tiếp. Bài hoặc slug không tồn tại có trang 404 với lối về lộ trình. |
| MVP-02 | Người học mở chi tiết chữ bằng chạm hoặc bàn phím. Audio chỉ phát theo yêu cầu, có thông báo khi thiếu hoặc lỗi. |
| MVP-03 | Quiz chỉ nộp khi đã chọn đáp án, trả phản hồi và giải thích bằng tiếng Việt. Bản đề xuất đánh dấu hoàn thành khi nộp đúng tất cả câu hỏi trong một lượt. Có thể thử lại. |
| MVP-04 | Tiến độ tính theo bài đã hoàn thành trên tổng bài xuất bản. Tải lại vẫn tiếp tục được và nộp lại bài đã hoàn thành giữ nguyên tổng. Khi lưu thất bại, hiển thị thông báo và cho thử lại. |
| MVP-05 | Luồng học dùng được trên điện thoại, tablet, desktop và với bàn phím. Trạng thái đang học, đúng và sai có chữ hoặc biểu tượng kèm nhãn. |

Từ vựng, ngữ pháp, từ điển Hàn–Việt, TOPIK, bảng xếp hạng và cộng đồng là hướng mở rộng cần ưu tiên lại sau MVP. Tài khoản và đồng bộ nhiều thiết bị nằm ở P04 có điều kiện. PWA và giới hạn ngoại tuyến nằm ở P05. Ảnh giao diện đối chiếu không xác lập phạm vi các tính năng này.

## Dữ liệu và kết quả

Tiến độ khách gắn với hồ sơ trình duyệt hiện tại và có thể mất khi người dùng xóa dữ liệu trang. Khi bổ sung tài khoản, cho người dùng biết khi nào tiến độ đã đồng bộ. Đề xuất theo dõi tỷ lệ hoàn thành bài đầu và khả năng quay lại đúng bài trong thử nghiệm. Việc chọn công cụ analytics là quyết định riêng.
