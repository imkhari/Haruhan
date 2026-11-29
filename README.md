# Haru

**Learn Korean. Every day.**

Haru là ứng dụng học tiếng Hàn trên web, iOS và Android hướng tới người Việt. Mục tiêu bản đầu là giúp người mới học một bài Hangeul ngắn, nghe chữ, tự kiểm tra và quay lại đúng bài đang học.

Haru có quiz nhận diện, tiến độ khách trên web và mobile, cùng đăng nhập email/Google và đồng bộ tài khoản khi cấu hình Supabase. Bài đầu hiện có trong bản xem trước để duyệt nội dung. Trạng thái kiểm thử và việc còn lại nằm trong [lộ trình](docs/roadmap.md).

## Bắt đầu

1. Đọc [AGENTS.md](AGENTS.md) để biết agent cần đọc gì và xử lý quyết định chưa rõ thế nào.
2. Xem [đặc tả sản phẩm](docs/product.md), [hướng UI/UX](docs/ux.md) và [kiến trúc](docs/architecture.md).
3. Chọn đúng một prompt trong [lộ trình triển khai](docs/roadmap.md). Với Codex hoặc công cụ chat khác, yêu cầu agent đọc trực tiếp file prompt. Với GitHub Copilot trên bề mặt có hỗ trợ prompt files, chọn prompt tương ứng trong chat. [Tài liệu GitHub Copilot](https://docs.github.com/en/copilot/reference/customization-cheat-sheet)
4. Kiểm tra kết quả theo [ma trận kiểm thử](docs/quality.md) và cập nhật trạng thái lộ trình sau mỗi giai đoạn.

## Stack đã chọn ở P00

- Web responsive dùng **React JS, Vite, React Router và Tailwind CSS**. Mobile dùng **React Native, Expo và Expo Router** cho iOS và Android. Hai app dùng chung nghiệp vụ học qua một workspace pnpm với TypeScript. [Vite](https://vite.dev/guide/) · [Expo monorepo](https://docs.expo.dev/guides/monorepos/)
- Backend dùng **Supabase và PostgreSQL**. Thêm Supabase Auth và đồng bộ ở P04. Tiến độ khách ở MVP lưu bằng IndexedDB trên web và Expo SQLite trên mobile. [Supabase với Expo](https://supabase.com/docs/guides/getting-started/quickstarts/expo-react-native)

Xem [ADR stack](docs/adr/0001-web-stack.md) và [kết quả P00](docs/roadmap.md#kết-quả-p00).


## Chạy local

Cài Node theo [.nvmrc](.nvmrc) và bật Corepack để dùng pnpm 11.25.0 từ package manifest.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev:web
```

Web mặc định ở `http://localhost:5173`. Mở trực tiếp `/learn/hangeul/nguyen-am-co-ban` để xem bài Hangeul đang chờ duyệt. Host bản production cần SPA fallback để các URL này mở trực tiếp được.

```sh
pnpm dev:mobile
pnpm android
pnpm ios
```

Chọn một lệnh Expo theo thiết bị. Android emulator cần Android Studio/SDK, iOS Simulator cần Xcode đầy đủ. Dùng bản Expo Go tương thích SDK 58 hoặc development build. Hai app chạy được khi không cấu hình Supabase. [Expo Go](https://expo.dev/go)

## Nội dung Hangeul

`pnpm content:build` kiểm tra catalog và file audio. Chạy dev web hoặc mobile để xem bản nháp bốn nguyên âm. Bản production chỉ đóng gói bài published. [Hợp đồng dữ liệu, nguồn và quy trình duyệt](docs/content.md)

## Supabase local

Khởi động Docker-compatible runtime trước, sau đó chạy:

```sh
pnpm db:start
pnpm exec supabase status
pnpm db:stop
```

API local dùng cổng `54321`, PostgreSQL dùng `54322` và Studio dùng `54323`. Sao chép file mẫu ở [web](apps/web/.env.example) và [mobile](apps/mobile/.env.example) thành `.env.local` trong app tương ứng để bật tài khoản. [Cấu hình email OTP, Google và đồng bộ](docs/account-sync.md). Trên Android emulator, dùng `10.0.2.2` để tới máy phát triển. Ứng dụng client dùng publishable key. Khóa đặc quyền để ở backend. [Phát triển Supabase local](https://supabase.com/docs/guides/local-development)

Khi có thay đổi schema, tạo migration bằng `pnpm exec supabase migration new <tên>` rồi lưu SQL trong `supabase/migrations/`. Kiểm tra migration trong database local bằng `pnpm exec supabase migration up --local`.

## Kiểm tra mã nguồn

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
pnpm check:expo
pnpm build:mobile
```

`pnpm build:mobile` kiểm tra Metro có thể xuất bundle cho iOS và Android. Mở app trên simulator hoặc thiết bị để nghiệm thu hành vi native.

## Phát hành

Xem [quy trình P05](docs/release.md) để dựng preview web, tạo build nội bộ và khôi phục khi có lỗi. [Bảng việc tiếp theo theo mức ưu tiên](docs/next-priorities.md) ghi các điều kiện còn thiếu.
