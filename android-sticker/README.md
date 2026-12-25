# IDOL PENGUIN WhatsApp Sticker Pack

Android app for the REALSIFO DIARY / IDOL PENGUIN sticker collection.

## Build
Run from this directory:

```bash
gradle assembleDebug
```

APK output: `app/build/outputs/apk/debug/app-debug.apk`.

GitHub Actions builds the APK when this directory changes on branch `sticker`, or when manually dispatched.

## WhatsApp pack layout
WhatsApp currently supports up to 30 stickers per pack, so the 100-sticker collection is exposed as four packs (25 stickers each).

## Important artwork note
The app currently generates its sticker images locally as simple themed placeholders. Replace the generated artwork in `StickerProvider.java` with approved transparent 512×512 WebP character artwork before public release. This scaffold is not a finished faithful export of the 100 illustrated stickers.
