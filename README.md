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
- Arabic and English live TV channels with guide, favorites, and history.
- Subtitles, playback quality, aspect ratio, themes, RTL, PiP, and resume support.
- Touch-player swipe controls for volume, brightness (Android/iOS), and seeking, with a timestamp preview while scrubbing. TV remotes keep D-pad controls.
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

```powershell
npx expo export --platform web --output-dir dist-web --clear
npm run android:apk
npm run ios:ipa
npm run build:landing
```

Windows Electron build:

```powershell
cd desktop
npm ci
npm run dist:msi
```

## Links

- [Landing page](https://coffe-house-stream.pages.dev)
- [Download instructions](https://coffe-house-stream.pages.dev/download/)
- [Privacy](https://coffe-house-stream.pages.dev/privacy/)
- [Changelog](https://coffe-house-stream.pages.dev/changelog/)
- [GitHub Releases](https://github.com/hamandiiii/CoFFe-Stream/releases)
- [Issues](https://github.com/hamandiiii/CoFFe-Stream/issues)

## License

GNU General Public License v3.0. See [LICENSE](./LICENSE).
