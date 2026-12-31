# Building and changing Nan's Telly

## Building it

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

## The pictures in the README

`ART=/folder docs/demo/make.sh` takes them again, using an invented TV service. [CREDITS.md](CREDITS.md) says where the artwork came from.
