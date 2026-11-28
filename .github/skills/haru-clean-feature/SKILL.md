---
name: haru-clean-feature
description: Implement or review changes to Haru routes, learning use cases, storage adapters, and dependency boundaries.
---

# Thay đổi tính năng Haru

1. Đọc [kiến trúc](../../../docs/architecture.md) và tiêu chí tương ứng trong [đặc tả](../../../docs/product.md). Xác định entry point thực và use case chịu trách nhiệm.
2. Khi thêm luật học, viết luật dưới dạng thao tác thuần. Dùng port application khi use case cần đọc hoặc ghi. Khởi tạo adapter ở composition root của từng app. Soát public exports để package chung độc lập với API browser, Expo và Supabase.
3. Với thay đổi tiến độ, đi theo đường nộp quiz thật. Xác minh ID ổn định, ghi lặp an toàn và thất bại được báo trước khi UI xác nhận hoàn thành. Giữ tương thích với tiến độ đã ghi. Khi thay đổi schema, kiểm tra nâng cấp từ dữ liệu cũ.
4. Chạy kiểm tra thích hợp trong [ma trận](../../../docs/quality.md). Báo file entry point, invariant đã kiểm tra và bất kỳ adapter nào còn giả lập.
