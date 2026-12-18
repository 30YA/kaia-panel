# KAIA Admin

پنل مستقل مدیریت فروشگاه کایا با Next.js، TypeScript و shadcn/ui. نقطه ورود فاز اول داشبورد فارسی و راست‌چین فروشگاه است. داشبورد در این فاز وضعیت خالی را نمایش می‌دهد و به داده‌ها یا حساب‌های واقعی دسترسی ندارد.

## اجرای محلی

به Node.js نسخه 20.9 یا بالاتر و pnpm نسخه 12.14.0 نیاز است.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

نشانی [localhost:3000](http://localhost:3000) به داشبورد هدایت می‌شود. در توسعه، ورود آزمایشی برای مشاهدهٔ داشبورد لازم است. [راهنمای ورود آزمایشی](docs/admin/authentication-foundation.md) مسیرهای نمونه در [نقشه مسیرها](docs/admin/route-map.md) ثبت شده‌اند.

| فرمان | کاربرد |
| --- | --- |
| `pnpm exec next typegen` | ساخت انواع مسیرها |
| `pnpm exec tsc --noEmit` | بررسی TypeScript |
| `pnpm lint` | بررسی کد با Biome |
| `pnpm build` | ساخت production، شامل دریافت Inter و Geist Mono از Google Fonts |
| `pnpm start` | اجرای خروجی production |

[معماری](docs/admin/architecture.md) · [نقشه راه](docs/admin/roadmap.md) · [وضعیت پیشرفت](docs/admin/progress.md) · [قراردادهای API](docs/admin/api/contract-registry.md) · [مستندات تحویل فروشگاه](docs/backend-handoff/README.md)
