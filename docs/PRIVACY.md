# Privacy

There is no server behind it. Your login is kept on your device and is only ever sent to your provider. Listings come from free public guides, [epgshare01.online](https://epgshare01.online) first, with [Freeview-EPG](https://github.com/dp247/Freeview-EPG) filling gaps in the UK, and [i.mjh.nz](https://i.mjh.nz) for free streaming channels such as Pluto TV and Samsung TV Plus. They are fetched directly by your device with nothing about you in the request. Listings for American local stations are asked for one station at a time from [epg.pw](https://epg.pw), which can see which of those are on your screen. Channels missing from those use your provider's own listings. Pictures load from wherever the provider or the listings keep them.

If you open Connection in Settings, your device asks [geojs.io](https://www.geojs.io) (or [ipwho.is](https://ipwho.is) if that doesn't answer) where it appears to be, so you can see whether a VPN is working. Like any website, they see your internet address. It is not asked at any other time.

Once a day your device asks GitHub whether there is a newer version. Nothing about you is sent, though GitHub sees your internet address. You can turn this off in Settings, About.

The phone remote is a page your TV hands directly to your phone; nothing goes over the internet. It is off until you use it, only answers devices on your own network, and needs the code shown on the TV. Your saved login is never sent to the phone. What passes between the two isn't encrypted, so somebody already on your Wi-Fi with the right tools could read it, including a login typed on the phone. Most TV providers send logins the same way. Disconnect every phone at any time in Settings.
