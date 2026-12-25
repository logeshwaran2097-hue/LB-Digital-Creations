# Performance assets

These are responsive WebP derivatives of the existing approved originals in the repository. Original logo, screenshots and hero/showcase images remain untouched. The full-size UI screenshot links still open the original sanitized PNGs; the two 96px thumbnails and 480px previews are resized copies, not fabricated UI.

The fonts under `fonts/` are the original, unmodified WOFF2 files distributed by Google Fonts for Latin and Latin-ext subsets of Cinzel Decorative, Cormorant Garamond, Playfair Display, Plus Jakarta Sans and Space Grotesk. Their individual SIL Open Font License files are included alongside them. Variable weight ranges cover the previous CSS's requested weights. The font-face rules retain the official unicode ranges and use `font-display: swap`.

The two official Font Awesome Free 6.5.1 WOFF2 files under `icons/` are unmodified and distributed under the included license. The shared stylesheet retains the required free glyph mappings; three unavailable Pro-only icon names now map to equivalent free glyphs (book-open, calendar-check, wand-magic-sparkles). No third-party stylesheet or font request is required to render the site's standard English UI. Browser/system fallbacks still handle characters outside the included subsets.

## Performance budget and verification

At a representative 390px mobile viewport at DPR 2, the homepage's old eager images totaled 2,393,302 bytes. The new first-screen image upper bound, counting the two small preview thumbnails even when lazy loading defers them, is 75,676 bytes (96.8% less); the below-fold showcase is lazy-loaded. This is a byte-budget comparison, not a measured browser page-load time. The previous blocking full-screen loader is removed. Decorative particles run at no more than 24fps on mobile and 30fps on desktop; they pause outside the hero or while the document is hidden. Reduced-motion preference suppresses repeating motion. Original release/payment verification data are unchanged.
