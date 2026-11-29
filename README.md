# Haru

**Learn Korean. Every day.**

Haru là ứng dụng học tiếng Hàn trên Web, iOS và Android hướng tới người Việt, vận hành theo kiến trúc **Online-first với Backend API (`apps/api`) và PostgreSQL thuần**.

## Bắt đầu

1. Đọc [AGENTS.md](AGENTS.md) để nắm nguyên tắc đọc tài liệu và ranh giới kiến trúc.
2. Xem [đặc tả sản phẩm](docs/product.md), [hướng UI/UX](docs/ux.md), [kiến trúc](docs/architecture.md) và [ADR PostgreSQL API](docs/adr/0002-postgresql-api.md).
3. Đối chiếu trạng thái và các giả định mở tại [lộ trình](docs/roadmap.md).
4. Kiểm tra kết quả theo [ma trận kiểm thử](docs/quality.md).

## Stack hiện tại

- **Web responsive (`apps/web`):** React 19, Vite, React Router, Tailwind CSS (`Noto Sans` & `Noto Sans KR`, WCAG 2.2 AA).
- **Mobile native (`apps/mobile`):** React Native, Expo SDK 58, Expo Router cho iOS và Android.
- **Backend API (`apps/api`):** Node.js, TypeScript strict, Fastify, Zod validation, `pg` parameterized queries và SQL migrations (`apps/api/migrations/`).
- **Package dùng chung:** `@haru/learning` (domain & application ports thuần) và `@haru/content` (nội dung & audio Hangeul).

## Chạy local

Cài Node theo [.nvmrc](.nvmrc) và dùng pnpm 11.25.0 từ `packageManager`.

1. Khởi tạo cấu hình server tại [apps/api/.env.example](apps/api/.env.example) thành `apps/api/.env` (điền `DATABASE_URL` PostgreSQL của bạn và `AUTH_SECRET`).
2. Chạy migration và khởi động API:

```sh
pnpm install --frozen-lockfile
pnpm db:migrate
pnpm dev:api
```

3. Chạy Web hoặc Mobile (proxy `/api/*` của Vite mặc định trỏ tới `http://127.0.0.1:3001` hoặc đặt `VITE_API_URL` / `EXPO_PUBLIC_API_URL` từ file `.env.example` tương ứng):

```sh
pnpm dev:web
pnpm dev:mobile
pnpm android
pnpm ios
```

## Nội dung Hangeul

`pnpm content:build` kiểm tra catalog và file audio trong `@haru/content`. Chạy `pnpm dev:web` hoặc `pnpm dev:mobile` để xem chặng nhập môn Hangeul gồm bảy bài draft, bắt đầu từ `hangeul-basic-vowels`. Bản build production (`pnpm build`) chỉ đóng gói các bài `published`. Xem thêm [hợp đồng dữ liệu và quy trình duyệt](docs/content.md).

## Kiểm tra chất lượng

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
pnpm check:expo
EXPO_OFFLINE=1 pnpm build:mobile
```
