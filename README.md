<div align="center">
  <img src="./assets/applogo/ic_launcher.jpeg" width="120" alt="CoFFe House logo">
  <h1>CoFFe House</h1>
  <p><strong>Your movies. Your series. Your cozy corner.</strong></p>
  <p>
    <a href="https://github.com/hamandiiii/CoFFe-Stream/actions"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/hamandiiii/CoFFe-Stream/ci.yml?branch=main&label=Build"></a>
    <img alt="Version" src="https://img.shields.io/badge/version-1.2.0-blue">
    <img alt="License" src="https://img.shields.io/badge/license-GPLv3-green">
    <img alt="Platforms" src="https://img.shields.io/badge/platform-Android_iOS_Windows_Web-b23a24">
  </p>
</div>

CoFFe House is a warm, simple way to discover movies and series, keep favorites and reminders, manage downloads, watch live TV, and continue from where you stopped.

العربية: [README.ar.md](./README.ar.md) · [Landing page](https://coffe-house-stream.pages.dev) · [Releases](https://github.com/hamandiiii/CoFFe-Stream/releases)

## Downloads

| Platform | Version | Download |
|---|---|---|
| Android | 1.2.0 | [APK / GitHub Releases](https://github.com/hamandiiii/CoFFe-Stream/releases) |
| iOS | 1.2.0 | [IPA / GitHub Releases](https://github.com/hamandiiii/CoFFe-Stream/releases) |
| Windows | 1.2.0 | [Desktop installer / Releases](https://github.com/hamandiiii/CoFFe-Stream/releases) |
| Web / PWA | 1.2.0 | [Open landing / app](https://coffe-house-stream.pages.dev) |

## Features

- Recently Added, Coming Soon, Top 10, and personalized watch rows.
- Direct or streamed downloads with progress, pause, resume, and episode grouping.
- Release-day notifications on mobile.
- Live TV guide, favorites, and history with alphabetized channels and per-channel hide/restore controls.
- Subtitles, playback quality, aspect ratio, themes, RTL, PiP, and resume support.
- Touch-player swipe controls for volume, brightness (Android/iOS), and seeking, with a timestamp preview while scrubbing. TV remotes keep D-pad controls.
- Player controls: lock screen, double-tap left/right seek, long-press 2x temporary speed, playback speed/subtitles/quality/audio/aspect settings, PiP, and episode drawer.
- Player stack: Android/iOS use the native `react-native-video` player; Windows desktop (Electron/web bundle) uses the built-in HLS.js web player with the same in-app controls/overlay. Progress bar supports chapter markers and thumbnail-preview hooks when metadata is available.
- Windows desktop playback with compatibility recovery and selectable storage.

## Screenshots

<table>
  <tr>
    <td><img src="./docs/screenshots/home.jpeg" width="220" alt="Home"></td>
    <td><img src="./docs/screenshots/new.jpeg" width="220" alt="New"></td>
    <td><img src="./docs/screenshots/downloads.jpeg" width="220" alt="Downloads"></td>
  </tr>
</table>

## Development

```powershell
git clone https://github.com/hamandiiii/CoFFe-Stream.git
cd CoFFe-Stream
npm ci
npx expo start
```

Create `.env` from `.env.example` and provide the required TMDB and optional service keys.

## Build

Windows Android builds require Android Studio/Android SDK and JDK 17, with `JAVA_HOME` pointing to the installed JDK.

```powershell
npm ci
npm ci --prefix desktop
npx expo export --platform web --output-dir dist-web --clear
Push-Location android
.\gradlew.bat assembleRelease
Pop-Location
npm run ios:ipa
npm run build:landing
```

Windows desktop installer (run after exporting the web bundle):

```powershell
npm run dist:nsis --prefix desktop
```

The Android APK is written to `android\app\build\outputs\apk\release\app-release.apk`. The Windows installer is written to `desktop\release\CoFFeHouse-Setup-1.2.0.exe`.

## Installation

- **Windows:** Run the `CoFFeHouse-Setup-*.exe` installer and follow its prompts.
- **Android:** Copy the release APK to the device, allow your browser or file manager to install unknown apps if prompted, then open the APK and confirm installation.

The Android release build currently uses the project's debug signing configuration. Configure a private release keystore before publishing through an app store.

## Links

- [Landing page](https://coffe-house-stream.pages.dev)
- [Download instructions](https://coffe-house-stream.pages.dev/download/)
- [Privacy](https://coffe-house-stream.pages.dev/privacy/)
- [Changelog](https://coffe-house-stream.pages.dev/changelog/)
- [GitHub Releases](https://github.com/hamandiiii/CoFFe-Stream/releases)
- [Issues](https://github.com/hamandiiii/CoFFe-Stream/issues)

## License

GNU General Public License v3.0. See [LICENSE](./LICENSE).
