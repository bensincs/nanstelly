# Nan's Telly

A TV player for Xtream logins, for Fire TV and LG TV. It works like a telly: it comes on with the last channel you watched, up and down change channel, and Back opens the guide with the picture still playing in the corner.

- **Live TV**, full screen, with what's on now and next.
- **TV Guide**, two days ahead, with real channel names, logos and listings for the countries you choose. Different versions of a channel (HD, 4K and so on) are one row, and if one fails the next is tried.
- **Movies** and **Series**, with resume, next episode, sound and subtitle choices, and a list of your own.
- **Countries** can be turned on and off in Settings, and everything else disappears.

It is only a player. It comes with no channels, films or logins. Use it with a service you have the right to watch.

## What it talks to

There is no server behind it. Your login is kept on your device and is only ever sent to your provider. Listings come from free public guides, [epgshare01.online](https://epgshare01.online) first, with [epg.pw](https://epg.pw) and [Freeview-EPG](https://github.com/dp247/Freeview-EPG) filling gaps in the UK, fetched directly by your device with nothing about you in the request; channels missing from those use your provider's own listings. Pictures load from wherever the provider or the listings keep them.

## Get it

### Fire TV

**[Download the APK](https://github.com/bensincs/nanstelly/releases/latest/download/nans-telly.apk)**

Install the Downloader app, allow it to install unknown apps in the Fire TV's developer options, and enter `github.com/bensincs/nanstelly/releases/latest/download/nans-telly.apk`.

### LG TV

For TVs from 2020 (webOS 5) on. **It has not been tried on a real LG TV yet**: the screens are tested in the versions of Chrome those TVs use, but video depends on LG's own player.

1. Make a free account at [webostv.developer.lge.com](https://webostv.developer.lge.com), install **Developer Mode** from the TV's app store, sign in, and turn on Dev Mode Status and Key Server. The TV restarts.
2. On a computer on the same network, with Node 22: `git clone https://github.com/bensincs/nanstelly && cd nanstelly && lg/install.sh <TV's IP address> <passphrase>`. Both are shown in the Developer Mode app.

LG switches Developer Mode off after a while, which removes the app. Open the Developer Mode app and extend the session before then.

## The remote

| Button | Watching TV | In the guide |
| --- | --- | --- |
| Up, Down | Change channel | Move between channels |
| OK | Options: guide, channels, coming up, favourite, sound, quality | Watch, or details if it's on later |
| Left, Right | Channel list, coming up | Earlier and later, then the menu |
| Hold OK | | Details and favourites |
| Channel buttons, numbers (LG) | Change channel | |
| Back | TV Guide | Back to now, then the categories, then the bar, then full screen |

## Building

You need Node 22 and Docker.

```sh
npm ci
android/build.sh          # build/nans-telly.apk, signed
lg/build.sh               # build/nans-telly.ipk
android/release.sh        # both, then publishes them as a GitHub release
```

The first build makes a signing key in `~/.nans-telly-signing`. **Back that folder up.** Without it you cannot update an installed app, only remove it and start again.

## Working on it

```sh
npm run dev               # http://localhost:5180, refreshes on every save. Pretend provider: localhost:5181, login nan / biscuits
./dev-vpn.sh              # the same, with everything going out through a VPN (see the top of the file)
npm test                  # names, regions, listings and the provider
test/media.sh             # makes test clips, once
test/ui.sh                # uses the whole app with remote keys, in a browser
test/lg.sh                # runs the LG app in the old versions of Chrome that LG TVs use
test/tv.sh                # installs the debug app on an Android TV emulator and uses the remote
```

- `src/tv.js` is the telly: it keeps playing whichever screen is on top. `telly.jsx` is live TV, `guide.jsx` the guide, `browse.jsx` Movies and Series, `player.jsx` a film or episode, `screens.jsx` the rest.
- `src/names.js` and `src/regions.js` make sense of provider labels, `src/listings.js` reads the public guides, and `src/service.js` puts them together.
- `android/` is a thin shell that plays the video with ExoPlayer and makes the network calls. `lg/` holds what an LG TV needs to run the same files by itself. `src/device.js` is the only file that knows which it is on.
- `dev.mjs` is for development only: never put it on the internet.

## Thanks

[Preact](https://preactjs.com) and [fflate](https://github.com/101arrowz/fflate) (MIT), [AndroidX Media3](https://github.com/androidx/media) and, on the development page, [mpegts.js](https://github.com/xqq/mpegts.js) (Apache 2.0), and the [Figtree](https://fonts.google.com/specimen/Figtree) font (OFL, see `web/figtree-OFL.txt`).

Nan's Telly itself is [MIT](LICENSE).
