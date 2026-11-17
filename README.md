# InAura website

Vite + vanilla TypeScript + hand-written WebGL 1. No framework and no animation library. About 44 KB of JS minified (16.5 KB gzipped).

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build → dist/
npm run preview    # serve dist/
npm run images     # rebuild /public/images from /assets-src (ImageMagick 7 + cwebp)
```

## Inquiry form: connect before launch

Copy `.env.example` to `.env` and set `VITE_FORM_ENDPOINT` to any URL that accepts a JSON `POST` and returns 2xx on success, such as Formspree, Basin, Getform, a serverless function or a CRM webhook. The payload type is `InquiryPayload` in `src/components/contact.ts`.

Without an endpoint, the form validates as normal. It then tells the visitor plainly that nothing was sent and offers a pre-filled email to guptamanav99@yahoo.com. It never shows a fake success message.

## Documentation

- `docs/DESIGN.md`: brand system, art direction and motion language
- `docs/VERIFY.md`: **facts the client must confirm** before launch
- `docs/ASSETS.md`: asset inventory, gaps and the photography brief
- `CLAUDE.md`: architecture notes for future development
