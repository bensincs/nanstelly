# Weekend review

Overnight work for review. Nothing here is on `main`, released, or installed on a TV until you say so.

## Where it started (31 December 2026, measured on a real catalogue)

"On now" means the guide can say what is on this minute.

| | Channels | On now, public guides | On now, with the provider's own guide |
| --- | --- | --- | --- |
| UK and Ireland | 480 | 283 (59%) | 339 (71%) |
| US, main list | 643 | 406 (63%) | 442 (69%) |
| US, local stations and loops | 2,959 | 1 (0%) | 153 (5%) |
| 24/7 | 3,008 | 91 (3%) | 91 (3%) |

## Plan: first 20 passes

Channels and listings
1. A coverage scoreboard that can be run again, so each change is measured
2. UK regions: BBC and ITV regional channels show their network's programmes
3. Names: spellings and renamed channels that miss a guide entry
4. Streaming channels: Pluto, Samsung TV Plus and Plex guides
5. 24/7 shows: proper names, and say what is on when there is no schedule
6. US local stations: listings fetched one station at a time
7. Listings that stay fresh on a TV left on for days, and survive a failed download
8. Never the wrong programme: check matches against each other
9. Channel list: duplicates, junk and order
10. Speed and memory with the extra guides

Settings
11. Where you appear to be, so you can tell whether a VPN is working
12. Settings laid out properly, with what the guide is made of

Using it
13. Guide: moving around in time
14. Guide: legibility from the sofa
15. Watching: the banner, changing channel, going back to the last channel
16. Search that finds programmes, not just channels
17. PPV and sport
18. Movies and Series
19. What it says when things go wrong
20. Old LG browsers, the Fire TV app, and everything again from the top

The second 20 are planned from what the first 20 turn up.

## What happened

**1. Scoreboard.** `test/coverage.mjs` measures any saved channel list against every guide the app uses.

**2 and 3. Regions and names.** BBC and ITV regions use their network's programmes. About 90 renamed or misspelled channels now find their guide, which also merged 37 duplicate rows. Guides for Sweden, Norway and Brazil were downloaded but matched almost nothing, because they decorate their channel names; they work now.

**4. Streaming channels.** Pluto, Samsung TV Plus, Roku and Plex guides, about 12 MB for the US, so only fetched when you open a tab that needs them. Compared with each other first: they agree about 80 to 90% of the time within a country, but not between countries, so countries are never mixed. One set of Plex files had the wrong times and was left out. Fixed a bug that read only the first channel of these files.

**5. 24/7 shows.** Were one list of 3,000 with nothing to say. Now Kids, Comedy, Crime, Reality, Films, Series and Music, in alphabetical order, with proper names, and each says what it is.

**6. US local stations.** 790 stations are recognised by call sign, duplicates merged (about 300 rows), named like "NBC 5 Dallas", and each one's listings are fetched when it is on screen.

**7. Freshness.** Listings were only fetched when the app started. They now renew themselves while the telly is on, a failed download keeps the old ones, and old ones are shown at once while new ones arrive.

**8. Accuracy.** Checked against the provider's own guide for 438 channels. Of those that differed, nearly all were the provider's placeholders, different wording, or the provider using the wrong feed for +1 and West Coast channels. Notices such as "This channel is now closed" are no longer shown as programmes.

**9. Channel list.** A group labelled "8K" holds spare copies of most sport channels; they are now backups for the channels you have. Racing, Cricket and Tennis have tabs, using groups that were hidden before.

**11. Where you appear to be.** Settings, Connection shows the town and country the internet sees, and whether a VPN looks to be on, by comparing that with the clock the telly is set to. It also says whether your provider is answering. Tested through a real VPN in Paris.

**12. Settings.** Sections down the side: What you see, TV guide, Connection, Account, About. The guide section shows how many of your channels have listings and where they come from.

**10. Speed and memory.** 44 MB with the UK, Irish and US guides, 86 MB with every streaming guide too. Names and time zones are worked out once instead of on every redraw: opening PPV (2,700 events) at a sixth of the speed of this computer went from 0.8 to 0.5 seconds, and scrolling stays smooth.

**8, again: a guide with the wrong times.** EPG.PW, used to fill gaps since version 0.5, turned out to be 8 or 16 hours out for most of its channels, in every country checked: right for 55 of 712 UK channels, where the Freeview guide was right for all 154. It is gone. That costs six channels, nearly all closed ones. (Its separate one-channel-at-a-time service, used for US local stations, was right 24 times out of 24.) The app now also checks every secondary guide against the main one before believing it, and drops it if they disagree.

**13. Moving through the guide.** Fast-forward and rewind go a day at a time, channel up and down go a page, play/pause comes back to now. While watching, rewind goes to the last channel and back again; it is also a button in the options.

**14. Easier to read.** Dark logos sit on light plates, worked out from each logo's colours. Changing tab shows what is on straight away. The tabs had grown to 28: now 14, with a second row for Sports, United States and 24/7.

**15 and 17. Sport.** Football, F1 and motorsport (with the driver cameras), Boxing and UFC, Rugby, GAA, Golf, DAZN, Racing, Cricket and Tennis. The same match listed twice is one row, with the second as a backup stream. Your own countries' events come first at any given hour. Matches still listed from last season are hidden, and upcoming ones say when they start instead of "On now".

**16. Search finds programmes.** "Harry Potter" shows which channels it is on, now and over the next two days, as well as films and series.

**18. Movies and Series.** Movies had 60 rows and no way to jump, so there is a Browse row of kinds. A film's page shows more like it. Films with no wide picture take their background from the poster's colours.

**19. When things go wrong.** If the telly starts before the Wi-Fi, everything now arrives by itself once there is a connection: channels, listings and the picture. Before, you had to find Try again. A channel that will not play is quietly tried again. The app opens on its own blue instead of a second of black.

**20. Everything again.** The whole walk-through passes in a browser and in the two old versions of Chrome that LG TVs use, and the Fire TV app was driven by remote on an Android TV emulator with the real UK guide. Not yet run on your own Fire TV.

## Plan: second 20 passes

21. Radio out of the TV list, into a tab of its own
22. A channel keeps the same number in every tab
23. Hide channels you never want
24. Reminders
25. Every UK and Irish name, read by eye
26. Text size
27. Films and episodes: the player
28. Signing in and the first few minutes
29. Other countries' lists
30. Do the main channels really play?
31. Start with the version that worked last time
32. What is on now, at a glance
33. Favourites
34. LG again
35. Left on for hours
36. Privacy and leaks
37. Reading the code again
38. README pictures and guides
39. Everything again
40. The pull request

## What happened, continued

**21, 22, 23, 25. The channel list.** 88 radio stations have their own tab, and 25 Red Button streams moved to Sports. A channel has the same number in every tab. Hold OK to hide a channel; Settings brings it back. All 476 UK and Irish names were read by eye, and the odd ones fixed or merged.

**24. Reminders.** Pick something later in the guide and choose Remind me. A card appears when it starts, while the app is open. Programmes with a reminder have a bell.

**26. Text size.** Settings has Bigger text, which makes everything 15% larger.

**27. The player.** The next episode is offered 30 seconds before the end. After four episodes with nobody touching the remote it asks "Still watching?", which also frees your provider's one stream. It remembers the language you choose for sound and subtitles.

**31. The copy that works.** If the first copy of a channel fails and another plays, that one is tried first next time. A stream that connects but shows nothing is given up on after 20 seconds; before, it would spin for ever.

**32. At a glance.** Search now opens with films on TV tonight, live sport over the next day, and what you watched recently.

**28. Signing in.** Show password, because typing one blind with a remote is miserable. One long link from a provider now fills in all three boxes. The emulator run caught Down from the password box landing on Show password instead of Sign in; fixed.

**29. Other countries.** Providers put where they got a channel in front of its name ("WOW:", "Play+:", "CA EN:"), which hid it from the guide and listed it twice. Fixed everywhere at once. Channels with something on: Germany 28% to 37%, Netherlands 13% to 21%, Czechia 32% to 68%, Belgium 48% to 60%, Balkans 34% to 50%, India 29% to 40%.

**33. Favourites.** Hold OK on one to move it to the top.

**36. Privacy.** No login, server name or key in any commit on this branch. No known faults in the libraries that ship. The only outside addresses are the listings sites, artwork your provider links to, and the location check on the Connection page.

**37. Reading the code again.** Three faults found and fixed: picking an unnamed "Track 2" would have been remembered and used on every channel; pause during the next-episode card closed the card; Quality ticked the wrong copy when a fallback was playing. Search also lost its films, sport and programmes if the guide had been left on PPV.

**38. Pictures and guides.** Every README picture retaken, with new ones for tonight's films and sport and for the VPN check. The remote guide covers films and series. New photos credited.

**30. Do the main channels play?** At 3.30am, with nobody watching, the 80 main UK channels were each opened through the Paris VPN. All 80 sent picture data on the first try, from the first copy, mostly within a second and a half. That shows the streams open, not that every picture is the right programme.

**34. LG.** All tests pass again in the browsers of 2020 and 2021 LG sets, including after everything above.

**35. Left on for hours.** Two hours of random remote presses against the full channel list: over 18,000 presses, no errors, and memory settled back to where it started (46 to 51 MB, with a brief peak of 127).

**39. Everything again.** The tests ran once more after midnight, because dates are where guides go wrong. New Year's Eve turned up two faults of its own, both fixed: event names with garbled apostrophes ("Yearâ€™s"), and "**Visually Signed**" in programme titles. Stand-in logos that were the same grey picture for several channels are now ignored.

## Still to check or decide

- It has since run on a real Fire TV, which showed it was slow; see below. It has not run on a real LG TV.
- About 30% of UK and Irish rows have no listings. Most are closed channels, karaoke, local radio or Red Button, which no public guide covers.
- PPV took about half a second to open on a slowed-down copy. It has not been timed since the speed work.
- The version number has not been changed. Merging this does not release it.

## Afterwards: speed

Measured on a real Fire TV. Moving down the guide took about 150ms a press and now takes about 45ms; held down, about 115ms and now about 33ms. The causes were a slow built-in way of writing the time, redrawing every row on every press, posters ten times bigger than they are shown, and sorting the channel list in one long go. Movies and start-up were improved too, but timed only on a slowed-down copy.
