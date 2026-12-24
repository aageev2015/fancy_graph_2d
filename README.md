# Fancy Graph 2D

A 2D graph editor packaged as an Android app with Capacitor.

## Features

- Star, planet, moon, and galaxy node types
- Curvy and rectangular branches
- Add, drag, rename, and remove nodes
- Add branches between nodes
- Shift-select multiple nodes
- Separate selection and highlight states
- Read-only mode
- Pan, zoom, and reset canvas navigation
- Random graph generation from depth and per-level node ranges
- Custom node and branch palettes

## Download the Android APK

Every push to `main` builds an installable debug APK. To download it:

1. Open the repository's **Actions** tab and select **Build Android APK**.
2. Open the latest successful run.
3. Download the `fancy-graph-2d-android` artifact, extract it, and install `app-debug.apk` on your Android phone.

You can also start a build from **Actions → Build Android APK → Run workflow**.
Android may ask you to allow installation from your browser or file manager.

## Development

```bash
npm ci
npm run dev
```

To build the Android APK locally, install the Android SDK and Java 21, then run:

```bash
npm run android:apk
```
