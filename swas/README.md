# Swas

Swas is a breathing and mindfulness app for iOS, Android, and the web. Choose one of six illustrated moods, follow its breathing animation or pick your own, and save the timing as a routine. The library includes breathing sessions and step-by-step mindfulness practices.

## Run Swas locally

Open the `swas` folder in VS Code and run these commands in its terminal.

```sh
npm ci
npx expo start
```

- Press `w` to open the web app.
- Scan the QR code to open Swas on a phone using a compatible Expo Go build. Keep the terminal running while testing.
- Press `i` for a configured iOS simulator on macOS or `a` for a configured Android emulator.

Swas keeps routines, favorites, preferences, and completed sessions in local app or browser storage. Each device or browser profile has its own history. Breathing sessions can play a synchronized breath cue and a separate background track. On the web, tap a sound or **Play selected sounds** to start the saved mix.

In **Library → Meditation**, choose a voice-guided recording, a self-guided practice with optional preparation notes, or a quiet timer. Preparation notes appear before the timer starts. Opening-only music fades out while any recorded guide continues. An optional ending chime plays when the timer finishes while Swas is open and active. See **Audio credits** in the Library for recordings, creators, licenses, and edits, including the Cassini data behind **Space waves**.

## Verify a build

```sh
npx expo lint
npx tsc --noEmit
npx expo export --platform all
```

For a production web release, serve the Expo Router output over HTTPS. Supported browsers can install Swas from the website. The web version requires connectivity to load. iOS and Android store distribution requires separate signed builds.

- [Expo web deployment](https://docs.expo.dev/guides/publishing-websites/)
- [Expo store distribution](https://docs.expo.dev/distribution/introduction/)

The original Drift, Rise, and Ground scene illustrations live in `assets/moods`.
