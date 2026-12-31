# KAVERI — Heritage Handloom Saree Showroom (Web + Android APK)

A luxury editorial **Digital Saree Showroom** (`#3B0A14` deep maroon, `#C89D54` antique gold, `#FAF6F0` warm ivory) designed for customers to explore Silk Mark certified Indian sarees, shortlist pieces into a **Wishlist**, and directly **Ask Availability on WhatsApp or Call the Showroom** — with **no online checkout**.

## Key Features
- **8-Section Editorial Home**:
  1. Silk & zari curtain reveal opening hero (`"Silk, Woven in Heritage"`) → Showroom hero (`"Draped for Generations"`) with direct WhatsApp & Call buttons
  2. Arched occasion grid (`"Six Moods. Timeless Drape"` — Bridal, Banarasi, Everyday, Festive, Trousseau, Organza)
  3. Interactive `"Try the Drape"` look styling suites (Save Edit to Wishlist / Ask on WhatsApp)
  4. Vertical weave tiles (`"Pick a Weave"` — Kanjivaram, Banarasi, Paithani, Chanderi, Patola, Tussar & Organza)
  5. Product rail & PDP (`"Every Saree, Silk Mark"`) with **Silk Grade / Colourway / Drape Length** swatches, transparent loom price estimate (`Silk Rate × Metres + Zari & Handwork + Loom Finishing + 5% Handloom GST`), availability badges (`In Showroom` / `Limited` / `Woven on Order`), **Wishlist**, **Ask Availability on WhatsApp**, and **Call Showroom**
  6. Shoppable lookbook (`"Draped in Light"`) with pulsing gold pins → Wishlist / WhatsApp
  7. Vertical video stories carousel (`"Silk, in Motion"`)
  8. `"Three Colourways, One Weave"` interactive showcase (`Crimson Bridal`, `Antique Gold Tissue`, `Pearl Ivory`) + Visit Showroom banner + floating WhatsApp button
- **Wishlist Drawer**: Shortlist sarees with selected silk grade, colourway, and length/blouse option, and send **a single saree or the full shortlist** on WhatsApp, or call directly.
- **Admin Dashboard (`/admin`)**: Manage **WhatsApp & Call Settings** live, Silk/Loom Rates (`₹/m`), Loom Finishing Rules, Sarees CRUD + inline stock availability, Banners CMS, Reels CMS, and Availability Inquiries log.
- **Android APK (`android/`)**: Capacitor 7 shell (`KAVERI Sarees`) with Android 11+ WhatsApp/Dialer `<queries>` intents, custom maroon/gold icon & splash, deep links (`kaveri://`), camera/media permissions, and release signing guide (`ANDROID_BUILD.md`).

## Quick Start in VS Code
```bash
cp .env.example .env      # Set JWT_SECRET and ADMIN_PASSWORD (quote if it contains '#')
npm install
npm run seed -- --force
npm run dev:all           # Web: http://localhost:5173 | API: http://localhost:4000
```
Production single-server mode:
```bash
npm run build
npm start
```

## Demo Accounts
- **Admin Console (`/admin`)**: `admin@kaverijewels.in` (password from `ADMIN_PASSWORD` in `.env`)
- **Patron Phone OTP (`/account`)**: `+919820055432` (dev OTP shown in banner)
