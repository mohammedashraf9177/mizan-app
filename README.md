# Mizan

Minimalist, offline-first Islamic Salah & Muhasabah habit tracker designed for Android via Capacitor.

- **App Name:** Mizan
- **Package / Bundle ID:** `com.mizan.muhasabah`
- **Storage:** Local-first IndexedDB (`mizan_db`) with `localStorage` fallback and JSON Export/Import backup
- **Sync:** Optional last-write-wins cloud sync interface (`src/services/syncAdapter.ts`), cleanly disabled when unconfigured
- **Typography:** Google Sans

## Adaptive Launcher Icon

Flat geometric adaptive icon with zero text, zero crescent-star, and zero mosque dome. All 5 rounded horizontal bars sit inside the 60% safe zone (`x: 31..77`, `y: 28.75..79.25` on a `108x108` viewport) so circle, squircle, and rounded-square masks never clip them.

Source files live in `resources/icon/`:

| File | Role | Colors |
| --- | --- | --- |
| `ic_launcher_background.svg` | Default/dark background layer | `#111312` |
| `ic_launcher_foreground.svg` | Default/dark foreground layer | `#ECEFED` bars, `#7E9C8E` center bar |
| `ic_launcher_background_light.svg` | Light-mode alternative background | `#F4F5F3` |
| `ic_launcher_foreground_light.svg` | Light-mode alternative foreground | `#1E2220` bars, `#4E6E61` center bar |
| `mizan-icon-preview.svg` | Combined 432x432 preview | Dark default |

### Generating Android Mipmap Assets

Replace the default Capacitor placeholder icons before building your release APK:

1. Convert `ic_launcher_background.svg` and `ic_launcher_foreground.svg` into 1024x1024 PNGs named:
   - `resources/icon-background.png`
   - `resources/icon-foreground.png`
   - `resources/icon-only.png` (from `mizan-icon-preview.svg`)
2. Run:
   ```bash
   npx capacitor-assets generate --android
   ```
3. Or manually place vector drawables into:
   - `android/app/src/main/res/values/ic_launcher_background.xml` (`<color name="ic_launcher_background">#111312</color>`)
   - `android/app/src/main/res/drawable/ic_launcher_foreground.xml`
   - `android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml` (template in `android-setup/ic_launcher.xml`)
   - `android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml`

For the light-mode alternative, swap `#111312` -> `#F4F5F3`, `#ECEFED` -> `#1E2220`, and `#7E9C8E` -> `#4E6E61`.

## Wrapping into an Android APK (Capacitor)

```bash
# 1. Install web dependencies and build dist/
npm install
npm run build

# 2. Add Capacitor and Android platform
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli @capacitor/assets
npx cap add android

# 3. Copy adaptive icon assets (see section above) and check manifest notes
#    See android-setup/AndroidManifest.notes.xml for:
#    android:windowSoftInputMode="adjustResize"

# 4. Sync web build into the Android project
npx cap sync android

# 5. Build a release APK via Gradle (Android SDK required)
cd android
./gradlew assembleRelease
```

The unsigned release APK is output to:

`android/app/build/outputs/apk/release/app-release-unsigned.apk`

Sign it with your keystore via `apksigner` (or configure `signingConfigs` in `android/app/build.gradle`) before attaching it to a GitHub Release.

## Optional Cloud Sync (Firebase Auth + Firestore)

This build runs purely local-first by default (`DisabledLocalSyncAdapter`). To enable cross-device sync in a fork:

1. Create a Firebase project with Authentication and Firestore.
2. Implement `FirebaseBridgeConfig` from `src/services/syncAdapter.ts`.
3. Call `registerCloudSyncAdapter(createFirebaseSyncAdapter(bridge))` during app bootstrap (`src/main.tsx`).
4. Conflict resolution uses deterministic last-write-wins comparison on ISO `updatedAt` timestamps keyed by `YYYY-MM-DD`.
