# Getting Nan's Telly

You need a TV service that gives you an Xtream login: a server address, a username and a password. Nan's Telly does not come with one.

## Fire TV

**[Download the APK](https://github.com/bensincs/nanstelly/releases/latest/download/nans-telly.apk)**

Install the Downloader app, allow it to install unknown apps in the Fire TV's developer options, and enter `github.com/bensincs/nanstelly/releases/latest/download/nans-telly.apk`.

Open it, type your login once, and pick your countries. If your Fire TV has parental controls on, it may ask for your PIN after an update.

## LG TV

For TVs from 2020 (webOS 5) on. **It has not been tried on a real LG TV yet**: the screens are tested in the versions of Chrome those TVs use, but video depends on LG's own player.

1. Make a free account at [webostv.developer.lge.com](https://webostv.developer.lge.com), install **Developer Mode** from the TV's app store, sign in, and turn on Dev Mode Status and Key Server. The TV restarts.
2. On a computer on the same network, with Node 22: `git clone https://github.com/bensincs/nanstelly && cd nanstelly && lg/install.sh <TV's IP address> <passphrase>`. Both are shown in the Developer Mode app.

LG switches Developer Mode off after a while, which removes the app. Open the Developer Mode app and extend the session before then.

## Updating

Install the new version over the old one in the same way. Your login, favourites and place in things are kept.
