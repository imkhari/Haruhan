# Haru

**Learn Korean. Every day.**

Haru là ứng dụng học tiếng Hàn trên web, iOS và Android hướng tới người Việt. Mục tiêu bản đầu là giúp người mới học một bài Hangeul ngắn, nghe chữ, tự kiểm tra và quay lại đúng bài đang học.

P00 đã hoàn tất phần lập kế hoạch. Mã ứng dụng bắt đầu ở P01. Trạng thái từng giai đoạn và các quyết định còn mở nằm trong [lộ trình](docs/roadmap.md).

## Bắt đầu

1. Đọc [AGENTS.md](AGENTS.md) để biết agent cần đọc gì và xử lý quyết định chưa rõ thế nào.
2. Xem [đặc tả sản phẩm](docs/product.md), [hướng UI/UX](docs/ux.md) và [kiến trúc](docs/architecture.md).
3. Bắt đầu với [P01](.github/prompts/haru-01-foundation.prompt.md) hoặc chọn đúng một prompt trong [lộ trình triển khai](docs/roadmap.md). Với Codex hoặc công cụ chat khác, yêu cầu agent đọc trực tiếp file prompt. Với GitHub Copilot trên bề mặt có hỗ trợ prompt files, chọn prompt tương ứng trong chat. [Tài liệu GitHub Copilot](https://docs.github.com/en/copilot/reference/customization-cheat-sheet)
4. Kiểm tra kết quả theo [ma trận kiểm thử](docs/quality.md) và cập nhật trạng thái lộ trình sau mỗi giai đoạn.

## Stack đã chọn ở P00

- Web responsive dùng **React JS, Vite, React Router và Tailwind CSS**. Mobile dùng **React Native, Expo và Expo Router** cho iOS và Android. Hai app dùng chung nghiệp vụ học qua một workspace pnpm với TypeScript. [Vite](https://vite.dev/guide/) · [Expo monorepo](https://docs.expo.dev/guides/monorepos/)
- Backend dùng **Supabase và PostgreSQL**. Thêm Supabase Auth và đồng bộ ở P04. Tiến độ khách ở MVP lưu bằng IndexedDB trên web và Expo SQLite trên mobile. [Supabase với Expo](https://supabase.com/docs/guides/getting-started/quickstarts/expo-react-native)

Xem [ADR stack](docs/adr/0001-web-stack.md) và [kết quả P00](docs/roadmap.md#kết-quả-p00).
