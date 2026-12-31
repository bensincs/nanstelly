<img src="web/happy.webp" width="220" align="right" alt="Nan in her armchair with a cup of tea and the remote">

# Nan's Telly

A daft, friendly TV player for Xtream logins. Put in the address, username and password your TV provider gave you, and Nan does the rest: live channels with a guide, films, series, search, favourites, and carrying on where you left off.

- **It is only a player.** It comes with no channels, films or logins. Use it with a service you have the right to watch.
- **There is no server.** Your login is kept on your device and is only ever sent to your provider. No accounts, no adverts, no tracking.

## Get it

**[Download the APK](https://github.com/bensincs/nanstelly/releases/latest/download/nans-telly.apk)** for Fire TV and Android.

On a Fire TV, install the Downloader app, allow it to install unknown apps in the Fire TV's developer options, and enter `github.com/bensincs/nanstelly/releases/latest/download/nans-telly.apk`.

## Where it runs

| Device | State |
| --- | --- |
| Fire TV, Android TV | Works. Tested on an Android TV emulator with a pretend provider. |
| Android phones and tablets | Same app, touch layout. Layout tested in a phone-sized browser. |
| iPhone and iPad | In `ios/`. You build it yourself on a Mac with Xcode. |
| LG TV | Packages, but has not been tried on a real TV yet. |
| Web browser | Not supported. Browsers block most providers, and getting round that would need a server in the middle. |

## Building

You need Node 22, and Docker for Android.

```sh
npm ci
android/build.sh          # build/nans-telly.apk, signed
android/release.sh        # the same, then publishes it as a GitHub release
lg/build.sh               # build/nans-telly.ipk
npm run build && cd ios && xcodegen && open NansTelly.xcodeproj   # on a Mac: brew install xcodegen
```

The first Android build makes a signing key in `~/.nans-telly-signing`. **Back that folder up.** Without it you cannot update an installed app, only remove it and start again.

For an LG TV, turn on [developer mode](https://webostv.developer.lge.com/develop/getting-started/developer-mode-app) and install the `.ipk` with `ares-install`. Without a paid Apple account, an iPhone app you build yourself needs reinstalling every 7 days.

## Working on it

```sh
npm run dev               # http://localhost:5180/both shows TV and phone, and refreshes on every save. Pretend provider: localhost:5181, login nan / biscuits
./dev-vpn.sh              # the same, with everything going out through a VPN (needs Docker, see the top of the file)
npm test                  # logic
test/media.sh             # makes test clips, once
test/ui.sh                # walks through the app in a browser
test/tv.sh                # installs the debug app on an Android TV emulator and uses the remote
```

`src/` and `web/` are the whole app (`home.jsx`, `guide.jsx`, `screens.jsx` and `player.jsx` are the pages) and are shared by every device. `android/`, `ios/` and `lg/` are thin shells that play the video and make the provider calls. `src/device.js` is the only shared file that knows which one it is in. `dev.mjs` is for development only: never put it on the internet.

Nan is drawn by code, in `art/`.

## Thanks

[Preact](https://preactjs.com) (MIT), [AndroidX Media3](https://github.com/androidx/media) (Apache 2.0), [VLCKit](https://code.videolan.org/videolan/VLCKit) on iPhone and iPad (LGPL 2.1), and the [Figtree](https://fonts.google.com/specimen/Figtree) and [Lilita One](https://fonts.google.com/specimen/Lilita+One) fonts (OFL, licences in `web/`).

Nan's Telly itself is [MIT](LICENSE).
