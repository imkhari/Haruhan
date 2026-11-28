---
name: haru-responsive-qa
description: Verify responsive web layouts and native iOS and Android behavior for Haru learning flows.
---

# Kiểm tra giao diện Haru

1. Dùng [hướng UI/UX](../../../docs/ux.md) và [ma trận](../../../docs/quality.md) để chọn route và trạng thái cần kiểm tra.
2. Tại 360, 768 và 1440 px, đi từ trang chủ đến bài, chọn ký tự, phát audio, trả lời, nộp và tiếp tục sau tải lại khi các bước đã có. Dùng bàn phím trên desktop. Với iOS và Android, chạy cùng luồng, khởi động lại app, kiểm tra safe area, VoiceOver/TalkBack và quay lại. Kiểm tra cả lựa chọn đúng/sai, thiếu audio và nộp lại.
3. Chạy axe nếu đã có suite. Kiểm tra thủ công focus, tương phản, vùng chạm và phần nội dung bị che. Với lỗi responsive, ghi kích thước, browser, thao tác, kết quả mong đợi và thực tế. Báo rõ trường hợp WebKit giả lập và thiết bị thật.
