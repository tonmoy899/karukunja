# Admin guide
Sign in at `/en/login` with the admin created by `npm run admin:create`, then open **Admin** in the header.
- **Products**: New product → fill EN + বাংলা title/description, price in ৳, categories, upload images (↑↓ reorder, choose primary), variants with stock. Status Published makes it visible. Removing a variant deactivates it (order history is kept). Stock cannot be set below currently reserved units.
- **Orders**: filter/search; buttons show only valid next steps. Cancel requires a reason. Online-paid orders confirm automatically on verified payment. Cancelling a paid order flags a refund — refund in the gateway dashboard, then record it (`POST /api/admin/payments/{id}/refund`).
- **COD stock policy**: stock is reserved when the order is placed, deducted when you mark **Shipped**, released if cancelled. COD payment becomes PAID when marked **Delivered**.
- **Coupons**: percent or fixed; min order, max discount, expiry, total and per-customer limits.
- **Settings** (admin only): brand, contacts, WhatsApp, payment methods, delivery charges, free-shipping threshold, district overrides (`Sylhet:150`), online-payment hold minutes. Gateway secrets are environment variables.
- **Content**: announcement bar, hero, brand story, about, articles.
