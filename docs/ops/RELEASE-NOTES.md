---
status: sop
desk_test: none
sources: []
updated: 2026-12-19
---
# Release notes

The text for each GitHub Release. Newest first. Plain words, for the person installing.
Settings paths are the current names (Settings sections were regrouped after 0.4.0).

**Every paragraph starts with a bold lead (from the entry after 0.28.0).** The lead is also
the bullet in the updates panel's *What's new* (UpdatesButton.md §6.3). Write it as a short
changelog phrase, not a sentence: the change first, the place it shows, about 2 to 8 words,
numerals and pipes welcome. Short wins over complete; the paragraph holds the detail.
Examples: **App updates in 2 seconds.** · **Halved Press's record spin.** · **Choices to
default to 1 | 2 | 4 cards for Max.** · **One-click MCP.** Never a category word alone
("Lists."); **Fixes.** may close an entry, and the panel leaves it out. docs:check 31 tests
the shape.

**Three sections for the update card only** (after a `###`, so nothing below copies them):
`### Intro`, your intro above *What's new* on the version's page; `### Start open`, one lead per
line, the paragraphs that start open on the card (the others start closed until a click; without
the list, the card's fit rule decides; docs:check fails a name that is not a lead); and
`### Show after update`, empty, which makes the card open after an update that brings this
release, a patch too (unmarked patches open nothing). UPDATE-CARD.md §3.13, §3.14, §3.17.

Each entry, up to its first `###`, is copied into the update index by `release:publish` and
shown in the app's update offer and on `deets.solutions/deetsmusic/` (RELEASE.md §6.2, §6.7).
So keep the body to paragraphs and **bold**, and use absolute links only: a relative link
works on GitHub and breaks on the site.

**A hotfix currently outranks the feature release it repairs** — 0.12.1's three bug fixes sit
above 0.12.0's Friends, here, on the website, and in the update offer, which shows the target
version's notes ONLY. So an install that jumps 0.11.1 → 0.12.1 is never told it is getting
Friends. The fix is designed in [DOCS-ORG.md §12](../DOCS-ORG.md) (a derived `line` field, a
grouped website, and an offer that joins every version you missed). **Not built. Until it is,
keep the flat `## <version> — <date>` shape: `publish-update.mjs` parses it, and a `###` ends
an entry.**

**For the next entry:** installers after 0.4.3 are code-signed (RELEASE.md §6.9), but a signed
file still starts with no download reputation. Checked 2026-09-15 with 0.5.0: Microsoft Edge
warned "isn't commonly downloaded" (Keep › Show more › Keep anyway). Checked again 2026-09-15
with 0.6.0, downloaded from `deets.solutions/deetsmusic/`: the same Edge warning, now naming the
publisher (Aditya Sundaram); the box offered Cancel and **Delete ▾**, and the path was
**Delete ▾ › Keep anyway**. Windows showed no "Windows protected your PC", and the install
worked. Copy 0.6.0's Installing lines until a browser download of a new version shows no warning. Only the text above the
first `###` reaches the update offer and the website, so the Installing lines are for a
download page. Older entries stay as written: they were true for their version.

## Next release (draft)

**Read announcements in Updates.** See news and service notices above Bugs and suggestions.
Click View on a notice to read the message. To silence these notices, turn off Announcement
toasts in Settings under Menus, hints and notices.

**See what usage counts include.** Open Settings, About, What is sent. Daily reports now
include activity, repeat use, playback outcomes and announcement views. The first report
date helps measure returns within 30 days. Send usage counts still controls reporting.

**Queue beside the expanded player in Midi.** Expand the player in a wide,
short window to see the Queue beside Now Playing. If there’s room for a third
card, History or your chosen card appears on the other side. Both cards only
appear when they fit without shrinking the cover.

**Last.fm lookups temporarily paused.** Last.fm now requires a paid subscription for apps
to retrieve listening statistics and music information. Previously saved information remains
available for up to 30 days. Scrobbling continues as usual. You do not need to purchase a
subscription.

### Start open

Last.fm lookups temporarily paused

### Show after update

## 1.5.3 — 2026-12-04

**Album covers in other apps that show what's playing.** Apps that read the Windows media
controls, such as DeskThing on a Spotify Car Thing, showed the song's title but not its cover.
They now show the cover too. Thanks to the listener who reported it!

## 1.5.2 — 2026-12-02

**Explicit songs play for everyone.** DeetsMusic no longer blocks explicit songs itself, and
you do not need to sign in again. If Apple Music refuses a song for your Apple ID, DeetsMusic
tells you.

**Fixes.** Weekly health reports now count each version only once.

### Start open

Explicit songs play for everyone

### Show after update

explicit-storefronts

## 1.5.1 — 2026-11-22

**Explicit songs play again.** In some countries, DeetsMusic blocked explicit songs even when
your Apple ID allows them, and said your Apple ID did not allow them. DeetsMusic now uses the
setting from your Apple account. If explicit songs are still blocked for you, sign in to Apple
Music again once: the update page and the notice have a Sign in button.

### Intro

1.5.1 - Fixing the Explicit song issue for users in: Brazil, Guatemala, Hungary, India,
Indonesia, Italy, Laos, Lithuania, Malaysia, Russia, Singapore, South Korea, Switzerland and
Türkiye!

### Start open

Explicit songs play again

### Show after update

explicit-sign-in

## 1.5.0 — 2026-11-16

**Play/Pause on Space.** A new row in Settings › Playback makes Space always play or pause, even
after you click a button. Before, Space pressed the last button you clicked again. A text field
still takes Space. The row is off until you turn it on.

**A clear notice for blocked explicit songs.** When your Apple ID does not allow explicit songs,
DeetsMusic now says so and tells you where to change it, instead of "Couldn't play". Playback
moves on past those songs and no longer stops on them.

**Apple Music results in Ctrl+Space.** Type 3 letters or more in the Compass and Apple Music's
results show beside your library: the artist, albums, songs, a playlist and a station. When your
library has no match they show first; otherwise press Tab. Enter opens the result, and Ctrl+Enter
plays it.

**Claude Desktop finds DeetsMusic again.** Since 0.28.0, the DeetsMusic extension in Claude
Desktop said DeetsMusic was not installed. It now finds the app. If you added the extension
before, press Install on Claude Desktop's line in Settings › Connections › Set up the DeetsMusic
MCP.

### Intro

A couple quick updates!!

### Start open

Apple Music results in Ctrl+Space
Play/Pause on Space
A clear notice for blocked explicit songs

### Show after update

## 1.4.2 — 2026-11-09

**Choose where Add to Queue puts songs.** A new row in Settings › Playback puts them at the end of
the queue or after the songs you added before. A notice now tells you exactly where they landed,
such as "Added 25 songs in positions #25–49." You can turn the notice off.

**Mouse forward button support.** The forward button on your mouse now takes back what the back
button closed, in the card your pointer is over. Go back two pages, and forward brings back the
same two, at the place you left them. It also reopens a search you closed, an Album Review, a
rule in Rulez, and a card that a Go to Album swapped out. Open something new, and the forward
steps reset.

**Friends' names on their albums.** On Home's Friends on DM shelf, each album now shows the
friend's name in a small pill on its cover, and the line under it is the artist again. When two
friends played the same album, the pill reads "Sam +1"; hover over it to see everyone. A friend
you added by code also shows the name they typed now, not "Friend".

**Your uploaded songs, one album at a time.** Songs you added to Apple Music from your own files
now stay together as one album, their covers no longer go blank after a day, they play with the
Equalizer or Match loudness on, and an album plays through to its last track.

**Rewind remembers your place.** The Rewind card's list comes back where you scrolled it after
the card is swapped out or the app restarts.

**Fixes.** The Discord card's progress bar now shows the right position and length after a song
change, a seek or a resume. Marking an Album Review Done from an AI agent or the command line now
copies the review even while the app is behind another window. The Donate panel no longer shows
an older total when you open it quickly several times. A setting saved with a value the app does
not know now goes back to its default, and your other settings stay as they are. The cover
wallpaper no longer stays empty after a fade.

## 1.4.1 — 2026-11-06

**Double-click to play.** A click on an album, playlist or artist opens it, and a double-click now
plays it, in the Library, Playlists, Search and artist pages. Change either in Settings > Playback >
Click a collection, and on Home in Settings > Home. Each pin has its own On Click and On Double
Click rows. For one type only, make a rule in Rulez: When You click a playlist, Use Play.

**Play counts on song rows.** Album and playlist song rows now show each song's Last.fm plays in a
small pill. In a grown card, the album's columns show them under Stats. Turn them off in
Settings > Playback > Show play counts from Last.FM.

**Truer Last.fm counts.** Last.fm counts each spelling of a song title apart, so a count now comes
from the song's largest page. To read only the exact title, change Settings > Playback > Count a
song's plays by. An album's count also no longer reads a wrong, tiny number while its page loads.

**Paused music lets your other devices play.** While a song is paused, Apple Music still counts
this PC as playing, so a paused DeetsMusic could stop the music on an iPhone signed in to the same
Apple ID. Now DeetsMusic lets go of Apple after 10 minutes of pause, or a little sooner when Apple
would check in again first. Your song stays in Now Playing at the same spot, and Play starts it
there, about a second slower than usual. Change the wait, or choose Never, in Settings > Playback >
Let go of Apple after a pause.

**A mark on the playing song.** In an album or playlist you play from, a small chevron beside the
song slides down to the next one. Any other list that holds the song shows a short line.

**Album colors on Press and Cyber.** Your card edges now light up in the colors of the album you
are playing. On Press, the plate and the thin card edges glow in the album's main color. On Cyber,
the thin edges take that color and the lightning takes the album's second color. When a new album
starts, its color turns in around each card. Change the strength, or set it to 0, with Album light
in Settings > Skin settings. To change the color at once, with no turn, switch off Spin in new
colors.

**Match loudness in the Sound panel.** A song can be much louder than the one before it. Turn on
Match loudness, under the Equalizer. The first time a song plays, DeetsMusic adjusts its level and
measures it. After that, the song plays at one fixed level. It is off until you turn it on. To
play quieter at night, turn on the Quieter after sunset recipe in Rulez.

**Truer album colors on Ocean and Glass.** A color error gave these album colors a slight pink
tint. Ocean's glow and neon waves, and Glass's Now Playing text, now show the true color.

**Playlists remember their sort.** A playlist now keeps the sort you choose, each playlist its own,
after you leave it and after a restart. Play follows that sort everywhere: from the playlist, the
Playlists card, Home and your pins.

**Album columns in Search.** An album in a grown Search card now shows its songs in columns.

**Donate button in Max.** A dollar sign in the title bar opens the Donate panel: what donations
pay for, and a link to PayPal.

**Title bar buttons rearranged in Max.** The updates and Network buttons moved left of the Compass.
From the left, the order is now the cog, updates, Donate, Network, the Compass, Rewind and the pin.

**Pinned playlists open from Home.** A click on a pinned playlist did nothing while the Playlists
card was off screen. It opens now, and so does a playlist picked in the Compass.

**Compass and toasts with Now Playing on the right.** Ctrl+Space opened out of sight in Max with Now
Playing on the right. The bar now sits beside the card, and toasts move to the top left.

**Compilations on artist pages.** The Full artist page now shows an artist's compilations, and the
filter on the Albums shelf has a Compilations choice.

**Unshuffled from the top.** With shuffle on, an album's Play button starts on a random song. Turn
on this new recipe in Rulez, and pressing Play or clicking the first song turns shuffle off, so the
album plays in order from its first song. Shuffle stays off until you turn it on again. To make
your own rule, use the new When, You start an album from the top.

### Intro

Welcome to 1.4 squad. Look below for the sea of changes, updates, upgrades, and bug fixes. You'll
find about 11 of the 16 changes in this update were a result of listeners like you putting in
feedback. Keep em coming! Everytime you see a feature or bug people complain about AM not having
that we do, shout out DeetsMusic to help grow the community and build a powerhouse ready to
compete with Apple (to get their attention on actual User Experience for Windows). Thanks again
everyone.

I've also added my paypal for a donation link in the toolbar panel, it has a bar tracking how much
we've raised and what each milestone buys us. Would appreciate any 2 cents y'all can provide,
money or enhancements. Absolutely no pressure, the app will stay free forever.

PS for people following: Happy just got surgery yesterday, docs said it went well and I'm so
excited to see him again today. Rooting for the little guy.

### Start open

Double-click to play
Play counts on song rows
Paused music lets your other devices play
A mark on the playing song
Album colors on Press and Cyber

## 1.3.1 — 2026-11-02

**Flip flip (the side of the Queue and Now Playing).** In Settings > Window, there now exists two
new settings rows. Now Playing and Queue in Max chooses which side the playing card and queue
appear while you have 1/2/4 other cards on screen. Queue in the full player sets which side of
the player the queue falls in while the player is expanded to be fullscreen.

**Mouse back button support.** The back button on your mouse can now be used to go back one step
in the card your pointer is over, like leaving an album you opened for details. It’s the same
step as Escape or the card’s Back arrow.

**Fixes.** The app no longer keeps trying to reconnect to a listening room that ended while it
was closed, asleep or offline.

## 1.3.0 — 2026-11-01

**Find out What's New.** Each sizable update now starts with a full page of what's changed, the
relevant settings that have been added, and updated defaults. Search through patch notes as
needed and check what's about to go in so you don't get defaults or settings you'd rather not
have. To see after you've closed it, you can always open the update panel (the up/down arrow
icon) and hit "See the new settings" in the What's New section.

**Mark a song or album to Listen Later.** Right-click a song or album and hit Listen Later to
add them to a playlist ("Saved for the Right Day" since not every day is a bedroom pop or a
reggae type of day for me anyway). In Settings > Playlists > Remove from Later, you can choose
what takes the song out of the Later list, if you listened anywhere or if you listened
specifically from the playlist (gone are the days of my 2500 video youtube watch later list).

**DeetsMusic Lists category in Playlists.** The lists the app makes on its own for you, like
"Saved for the Right Day" and "Replay" along with webs, are now grouped together in the
Playlists card. The "Made Here" section is now "Created Here" to be a little more accurate to
your created playlists.

**Reporting errors.** An error notice now has a Report button which opens Settings > Bugs with
the form already filled in: what went wrong and logs (with the songs themselves removed /
de-identified).

**Grouping resolved reports.** In Settings > Bugs > My reports, closed / fixed reports fold
away into a "Resolved" folder so the open ones stay on the top for you to reference.

**Quicker Refreshes for your Library.** Clicking the refresh button now does a quicker check
and adds only songs you added since the last refresh. If you hover the icon, you'll have a
dropdown and an option to do a Full Refresh, removing songs you removed on AM and such. Should
speed up pulling a one or two song addition by almost 15-30 seconds in many instances.

### Intro

Welcome to 1.3 gang. There's a slew of new features and some settings that go with them. Wanted
to highlight the settings so you don't get jump-scared by a feature you didn't know about and
have a chance to turn it off. Hope you enjoy!

PS: Continue leaving feedback! Someone had asked about lyrics, and here's the thing, if I want
to do it right, the best option out there is 200/month but would support ~1000 users which is
tough (still job searching moment). Y'all think it's worth it? Lmk with a suggestion or upvote
one if it exists already!

### Start open

Find out What's New
Mark a song or album to Listen Later
DeetsMusic Lists category in Playlists

## 1.2.1 — 2026-10-29

**Friends on DM, a new shelf on Home.** When you have friends in DeetsMusic, Home shows the
albums they are playing now, then a line, then up to 10 albums they played lately. With several
friends, they take turns on the shelf. Click an album to play it. Right-click an album a friend
is playing now to Listen Along. Your friends see your last 3 albums only while *Share what I
play* is on. Turn it off, and your albums are deleted from your friends' apps: at once when
they are online, otherwise within 7 days.

**Clear Queue on the Queue's right-click.** Right-click any song in Up Next and pick *Clear
Queue*: the songs you added by hand, or the entire queue. Each choice shows how many songs it
clears. A second click confirms, and Undo puts the songs back. It works in a listening room
too. To start every launch with an empty Up Next, turn on Settings › Playback › *Clear the
queue on launch*.

## 1.2.0 — 2026-10-27

**Adjust volume by scrolling on the Player!** Roll the mouse wheel anywhere on Now Playing to
turn the volume up or down, 5 % per notch. On a trackpad the volume goes up no faster than 40 %
a second, so a fast swipe never makes the music suddenly loud. Turning it down is never held
back. In Mini and Midi, the small volume bar in the title bar grows while you scroll. It now
grows over the buttons beside it, so the window buttons stay in place. A scroll during the sleep
timer's fade no longer leaves the music at the faded level. Settings › Playback › *Scroll over
the Player for volume* turns it off.

**Filter Singles, EPs and Live on Artist pages.** A small pill at the end of an artist's Albums
shelf shows all releases, or only albums, singles and EPs, or live albums, with a count for
each. Your pick stays the same on the next artist. To make every artist open on All, turn off
Settings › Playback › *Remember Artist filters*.

## 1.1.2 — 2026-10-26

**Singles, EPs, and Live Albums for Artists.** An artist's Apple Music page now shows their singles, EPs
and live albums in the Albums shelf, the whole list, newest first. A new Appears On shelf at the
bottom shows releases by other artists that they are on.

**A cleaner artist page.** No dark band behind Top Songs, and a thin line between each section.

**Setting to move the title under the cover.** Settings › Window › *Title under the cover* puts the song, artist and
album in a row under the cover in the full player, so nothing sits on the art. Off by default.

**Less intrusive album titles in fullscreen.** In the full player with the controls under the cover, a soft
shade behind the title lines takes the place of the dark band. Settings › Window › *Shade behind
the title* brings the band back.

**Notification for Bug/Suggestion replies.** When Aditya replies to a bug report or a suggestion you sent from
Settings › Bugs, the app tells you. It checks your open reports on its own; *Don't show again*
turns the checks off.

**On your left: Queue can move in fullscreen.** In the full player in Max, point at the gap
beside the Queue and click the bar on its edge: the Queue moves to the other side of the cover,
and stays there. When the side column shows, its edge has the same bar.

**On top: Pin widget to keep your music on screen.** Click the pin in the title bar and pick
what stays above your other windows: the album cover alone, the player, Mini, or the window as
it is. Point at the cover to play, pause or skip, and drag it to move it. Click the pin again to
put the window back the way it was. Settings › Window › *Keep on top* is still there for a
lasting choice.

**Fixes.** In a small Library card, Sort and View keep their names; the Filter button shows as a
funnel only while a filter is on. The full player now resizes when you drag only the window's
height.

## 1.0.0 — 2026-10-23

**DeetsMusic 1.0.**

**First-time onboarding screen.**

**6 skins | 6 themes.**

## 0.99.0 — 2026-10-23

**The grand opening.** A welcome screen on a first launch, in five pages: sign in to Apple Music
and Last.FM, pick a window size and your cards, pick a skin and a theme with a live preview, the
smaller settings and rules, and a letter from Deets. Ctrl+Space › Onboarding opens it again.

**A shorter tour, with Next on every step.** The tour starts after the welcome screen, in four
steps, and Deets points at each control.

**Where Rewind's numbers come from.** An i on the Rewind panel and the Rewind card, and the hints
on the Plays and Most Played sorts, say that only listens on DeetsMusic count.

**A stricter page policy.** The app's page now blocks scripts, pictures and connections from any
place it does not list (its Content Security Policy).

**Fixes.** Turning on the look schedule keeps your current look for day and night until you pick
others. The welcome screen's preview covers load before you sign in.

### Not published

A test build for the owner's own PC (2026-10-23), to run the enforced policy for a day. It never
reached the update channel. The public release after it must be 1.0.0 or higher: an install of
0.99.0 takes no lower version. Before that release, put back `installers/velopack/` from
`_DeetsMusic-deetsmusic.before-0.99.0` and take 0.32.0 out of it: 0.32.0 was never published,
so 0.31.0 is the version strangers have, and the delta is built against it (HANDOFF.md).

## 0.32.0 — 2026-10-22

**Happy, a seventh skin.** A pixel-art sky behind the cards, with clouds, the sun and the
moon. Deets and his dog Happy live on the grass, and Happy pushes the cover on to the next
song. Settings › Skin settings › *Sky* follows the time where you are or holds one, and *Card
opacity* lets the sky show through.

**Top Listens by time span.** In the Rewind panel, three boxes pick Songs, Albums or Artists;
Played or Listened; and a span from Today to All time. Each box remembers its choice.

**Metal in the full player.** The cover keeps its square shape, the drum has no wedges on a
large cover, and with *Cover change* set to Zoetrope the song's name sits in its own row
under the cover. The tray panel is brushed metal too, and an empty side slot shows a blank
sleeve.

**Smoother Go to Album and Back.** Each skin opens an album or artist with its own page
motion, the page arrives drawn, and Back is one motion.

**Fixes.** In Max the full player's Queue stays inside the window. A switch to Midi or Mini
from the full player shows the cards again. The Network panel's bars have even cells. The
app now carries a Content Security Policy in report mode: it blocks nothing yet, and the
weekly health counts include how many times it would have.

## 0.31.0 — 2026-10-20

**Metal, a sixth skin.** Finely brushed steel over every theme, with sharp corners, a
thumbwheel scrubber and Bahnschrift titles. Sepia becomes brushed brass. On a song change the
cover turns away on a drum while the next one comes forward, and in Max the previous and next
covers wait at its sides. Settings › Skin settings › *Material*, *Grain*, *Cover change* and
*Peek*.

**Rewind in the Max title bar.** The hourglass button opens your listening time today, your
Top Listens (songs, albums or artists) and your Songs of the Day.

**Network panel in the Max title bar.** The car button shows "Network: Good", OK or Bad, one
row per link (Internet, AirPlay, Apple Music, Stream) with a bar for the last hour, and a
speed test.

**Graphics come back by themselves.** When Windows draws the app in software after a driver
problem, the app restarts quietly while its window is hidden, as soon as the graphics card
works again, and keeps the music playing. A new *Reduce motion* row in Settings › Motion turns
every heavy effect off at once.

**Smoother card grow and full player.** A growing card moves as one whole card, and Escape
reverses an open. In Max the full player grows out of the card's place and shrinks back into
it. In two-card Max, more card edges grow a card.

**Tidier Sound, Sleep and Web panels.** *Remember each output* is its own row under the
Equalizer, the Sleep panel's *End of Up Next* is now *End of Queue*, and the Web panel's i
explains how Web picks songs.

## 0.30.0 — 2026-10-18

**Apple's album notes.** An album's box shows Apple's editorial note in About. Click it for
the full note: in Max it grows over the card, in Midi and Mini it opens inside the card. A
song named in the note plays when you click it, with the album after it.

**Song facts on Song Credits.** A song's page has a box beside the cover: Tags, Listening
Stats, About and Links. In Max, click the stats for presentation mode. Settings › Playback ›
*Notes from* picks Apple, Last.fm, both or none.

**The Diary is now Album Reviews.** The card, its Settings section, the album menu's *Review
This Album* and the Compass use the new name. Your reviews stay as they are.

**Cards open in one smooth wave.** A card waits for its first covers, then shows its rows in
reading order, and a redraw keeps the covers that did not change. Settings › Cards › *Cover
load animations* sets each card to wait or to show at once.

**Songs play on after a license hiccup.** When Apple refuses or stalls a song's license, the
song now reloads in under a second, where it once stopped or sat at its end.

**Spin FPS for the Press record.** The turning record redraws at most 120 times a second by
default, which uses less power. Settings › Skin settings › *Spin FPS* picks 60, 120, 144 or 240.

**Rewind keeps every play right.** A play keeps its playlist's name after you delete the
playlist, the open play's minutes are saved as it goes, and the list no longer flickers.

**Fixes.** The full player in Max closes from all four edges. The Library's ⟳ says how far a
sync is when you click it during one.

## 0.29.0 — 2026-10-16

**Suggest Less.** Right-click a song for Suggest Less, Suggest Less of This Artist or Suggest
Less of This Album. DeetsMusic then skips those songs on stations, in queues and in playlist
webs (Settings › Playback › Suggest Less), and can tell Apple Music too.

**Library Filter | Rulez Playlists.** The Library's Filter pill picks songs by any condition,
as a quick filter or a saved one. A Rulez Playlist fills itself from your library, playlists,
Rewind, Song of the Day, the Diary, loved songs and pins, and stays current: Live, Daily,
Weekly or Off.

**Rooms: long queues and stations.** A room now plays a queue of any length, your whole
Library included, and stations. A song that is no longer in Apple's catalog is skipped, and
the room says so.

**Quick glyphs in right-click menus.** Play, Add to Queue, Add to Library, Favorite and Pin
sit in a column of glyphs on the right of each song, album and playlist menu.

**Expand Player from Now Playing.** Right-click the cover or the title to open or close the
full player (Midi and Max).

**An updates button in Max.** Two arrows right of the Compass show when an update is ready.
Its panel holds the version, Check now, What's new, and Bugs and suggestions.

**New playlist opens Search: On | Never.** Search comes in when you make a playlist, and a new
row lets it come in where Playlists is the only card too.

**A sharp taskbar icon.** The taskbar button, Start and the media controls now show the Deets
head on its city, drawn for your exact display scale, no longer shrunk and soft. The tray keeps
the head alone, and it now fills the tray. **After the update, pin DeetsMusic again:**
right-click its button › Pin to taskbar, then unpin the old one. The old pin still opens the
app, but in a second button.

**Fixes.** The line between the two halves of a split pill shows again. A Compass click that
opens a title bar panel no longer closes it at once.

## 0.28.0 — 2026-10-16

**Updates in two seconds.** DeetsMusic now updates in place. Press *Restart now* and the app
is back in about two seconds, with no installer window. Most updates download only what
changed. Press *Later* and the update applies the next time you start the app. Every update
is signed, and the app refuses one that is not. **To move to this version, uninstall
DeetsMusic in Settings › Apps › Installed apps (leave *Delete app data* off), then run the new installer.** Your library,
settings and pins stay.

**A new icon.** The app, the tray, the taskbar and the browser extension show the hand-drawn
Deets head, sharp at every display scale.

**Easier to read.** Lilac, Green, Sepia and Moonlight have new text colors, and Black-Red a
lighter red, so text is clear on every solid card.

**The right artist.** A song now goes to its main artist, and an album to its real artist,
for Go to Artist, Last.fm, Rewind and the album name. Featured artists are found for every
song in your library.

**Fewer calls to Apple.** A library sync skips work it does not need, and new artists come
with their photos.

**The window fits the screen.** A new install opens in Max when the screen is large enough,
and the window always opens inside the screen's work area.

**The tray icon's hover text** shows three lines, with the time left counting down.

**The Library's refresh button** spins until the sync is done.

## 0.27.0 — 2026-10-14

**Usage counts.** DeetsMusic now sends anonymous counts: how many installs are active, which
versions they run, which settings they pick, and how many errors they hit. No report carries an
ID, your songs or where you are. A notice tells you before the first one. Turn it off in
Settings › About › *Send usage counts*; *What is sent* shows each report exactly.

**Facts about the artist and the album.** An artist's page shows a box from Last.fm beside the
photo: the tags, the plays and listeners, whether the artist is on tour, and a link. An album's
page shows the same box beside the cover, with two sentences about the album. Right-click a box
to open Last.fm or to hide it. Settings › Playback › *Show artist info on the artist's page* and
*Show album info on the album's page*. In Max, click the Listening Stats in the box and the
counts fill the window in large type.

**How many people play this song.** Now Playing shows the song's plays and listeners on
Last.fm, for station songs too. Settings › Playback › *Show play counts from Last.FM*.

**Full | Lib switches smoothly.** The page keeps its top and your place, and the new list rises
in when its songs are ready. Quick presses land, and the last one wins.

**Shuffle off goes back to the list's order.** Press Shuffle off and the music goes on in the
list's order from the song that plays. Settings › Playback › *Shuffle off plays* keeps the
shuffled order if you prefer it.

**History plays from where you click.** Click a song in History and it plays, with the songs
you heard before it queued after it.

**When the graphics fail, the app stays quick.** If Windows starts to draw the app without the
graphics card (after a driver update, for example), the heavy effects turn off and a notice
offers a restart. Settings › Motion › *If graphics fail*.

**Every search box works the same way.** The × clears it, Escape clears it and then closes it,
Ctrl+F finds it, and the Down arrow goes to the first result.

**New looks for a new install.** A new install starts with Ocean as the night look, the record
turning in Press, Ocean's cards a little clear with its album light on, and one album cover
behind the cards in Glass. An install you have now keeps its settings.

**Fixes.** The window no longer stops for a few seconds when the network drops while you play
on an AirPlay speaker. Quit no longer waits on a speaker that is gone. The full player's
controls work while a card is grown, and closing Max no longer ends with a jump. Discord shows the
DeetsMusic icon on the cover's corner.

## 0.26.1 — 2026-10-11

**The full player.** Now Playing grows so the cover is as large as the window allows, with the
song, the controls and the Queue around it. In Midi, click the top or bottom edge of Now
Playing. In Max, click the edge of Now Playing beside the cards. Or type *full player* in
Compass (Ctrl+Space). Escape, the close button or the same edge brings the cards back. A rule
in Rulez can open it too: *Full player · Open*.

## 0.26.0 — 2026-10-11

**Choose how many cards Max shows.** Settings › Window › *Layout for Max* shows 4 cards, 2
columns, 2 rows or 1 card beside Now Playing and the Queue. Each layout remembers its own cards.

**Hide the cards you do not use.** Settings › Cards removes a card from the card picker. The
feature keeps working. You can also right-click a name in the picker › *Hide from picker*.

**Connect an AI app in one click.** Settings › Connections › *Set up the DeetsMusic MCP* finds
Claude Desktop, Claude Code and Codex on this PC, and connects each one to DeetsMusic.

**Rulez is easier to use.** Each rule reads When · While · Do. Type in a menu to find a word.
Delete has Undo. The rules that your Settings make sit in their own fold. Escape goes back one
step at a time.

**A calmer record in Press.** The record turns at 16⅔ turns each minute by default, half as fast
as before. Settings › Skin settings › *Spin speed* still offers 33⅓, 45 and 78. Lists in Press
also scroll more smoothly.

**Quick settings fold.** In the cog's quick panel, each group opens and closes by its header,
and stays the way you left it.

**Fixes.** Drag the window by any empty part of the title bar in Mini and Midi. The window opens
from the tray on the monitor where it was. An album opened from a song shows the album's own
release date. Discord tries again when it fails to show a song. A settings file with one bad
value now loses only that value, not all of your settings.

## 0.25.4 — 2026-10-04

**A song that stops loading picks up again.** Sometimes Apple's stream stopped in the middle
of a song and the music went quiet, and Play did nothing. Now DeetsMusic loads the song again
after 8 seconds and goes on from just before where it stopped.

**AirPlay plays without a gap.** DeetsMusic remembers the best delay for each speaker, so the
music no longer stops for a moment while it tunes the connection in the middle of a song.

**Music keeps going when a list ends.** When an album or a playlist ends, a short web of songs
like it plays next. Turn it off in Settings › Playlists › *Play a web when a list ends*.

**Repeats in your queue play.** Add the same song to the queue as many times as you want. Each
copy plays in its turn, and Next or Previous onto a copy starts it from the beginning.

**Steadier playback.** When a song changes but no sound comes, DeetsMusic now loads it again.
A song that can't play is skipped with a notice, and the next song no longer plays twice.

**A faster start.** The window shows sooner, and Settings shows its first rows at once.

**Your library stays in step.** Signing in syncs your library. Another Apple account starts a
fresh library. A full sync runs each week or when Apple's song count changes.

**Playlists.** *Get songs from Apple copy* can bring only the new songs, so a song you removed
stays out. **Apple Music › Match the Apple Copy** makes a playlist the same as its Apple copy,
and you can undo it.

**Lists.** A sort keeps your place. The first Escape closes the search in a list. An album you
grow shows a ♥ or + / ✓ column, and its track numbers sit under "#".

**Rules.** A rule's hold lasts until its condition changes. A look you pick by hand ends at the
time its chip shows.

**Safer.** Browser extensions can reach only what the extension needs. A friend's key is
remembered, and a message with another key is ignored.

**Fixes.** A grown card stays open while you work beside it (new installs). Less work while the
window is hidden.

## 0.25.3 — 2026-10-01

Built and installed by hand on 2026-10-01; never published. Its notes ride 0.25.4.

**Music keeps going when a list ends.** When an album or a playlist ends, a short web of songs
like it plays next. Turn it off in Settings › Playlists › *Play a web when a list ends*.

**Repeats in your queue play.** Add the same song to the queue as many times as you want. Each
copy plays in its turn, and Next or Previous onto a copy starts it from the beginning.

**Steadier playback.** When a song changes but no sound comes, DeetsMusic now loads it again.
A song that can't play is skipped with a notice, and the next song no longer plays twice.

**A faster start.** The window shows sooner, and Settings shows its first rows at once.

**Your library stays in step.** Signing in syncs your library. Another Apple account starts a
fresh library. A full sync runs each week or when Apple's song count changes.

**Playlists.** *Get songs from Apple copy* can bring only the new songs, so a song you removed
stays out. **Apple Music › Match the Apple Copy** makes a playlist the same as its Apple copy,
and you can undo it.

**Lists.** A sort keeps your place. The first Escape closes the search in a list. An album you
grow shows a ♥ or + / ✓ column, and its track numbers sit under "#".

**Rules.** A rule's hold lasts until its condition changes. A look you pick by hand ends at the
time its chip shows.

**Safer.** Browser extensions can reach only what the extension needs. A friend's key is
remembered, and a message with another key is ignored.

**Fixes.** A grown card stays open while you work beside it (new installs). Less work while the
window is hidden.

## 0.25.2 — 2026-09-28

**Song changes are steadier.** Sometimes the music stopped or stuttered when one song moved to
the next. The cause was a library song that Apple sends with no way to play it. DeetsMusic now
finds that song in the Apple Music catalog and plays it from there. If it can't find the song,
the song shows dimmed and the queue skips it. When a song fails to start, DeetsMusic tries again
once before it shows a notice.

**Next and Previous work before the first Play.** After you open the app, Next and Previous did
nothing until you pressed Play. Now they move to the next or the previous song and stay paused,
as Apple Music does. This works from the buttons, the tray, the media keys and the Compass.

**Play a web from the song playing.** Start a Web from the song that plays now, and the web
plays at once. If you heard most of the song, the web starts at the next song. Two new rows in
Settings › Playlists turn each part off.

**Smoother motion.** A card you grow shows its rows sooner, and it closes without a jump. The
card title menu opens with the same motion as the other menus. A theme you pick by hand now
fades in place.

**Fixes.** An uninstall now removes DeetsMusic from the apps that start with Windows.

## 0.25.1 — 2026-09-27

**Make your own rules.** The new **Rulez** card (in Max) lets you tell DeetsMusic what to do and
when: "When the next song plays, use the EQ preset Warm, only if the genre is Jazz". A rule
reads as one sentence with blanks you fill in. Rules can react to playback, the time, the
window, the sound and your library, and can change the EQ, the volume, the look, the canvas
picture and more. The **Logs** view shows what ran and why. Ready-made recipes are there to
turn on: Night listening, Focus, Headphones, Party, Play on launch, and **Live Theming**, which
picks a light or dark theme from the colors of each album cover. All recipes start off.

**Your own pictures and sounds.** Add pictures for the Glass canvas and short sound clips, then
use them in a rule. Settings › Glass › **Picture** is now a menu of your pictures.

**Smoother theme changes.** When a rule changes the theme, the colors now fade in place instead
of covering the window.

**Playback recovers from a network drop.** When the network drops in the middle of a song,
DeetsMusic checks again quickly and continues from the same spot when the network is back. The
"can't reach Apple Music" notice waits 5 seconds first. Play after a drop also continues from
where the song stopped, not from the start.

**Fixes.** A song no longer plays twice after Apple Music fails to start the next one. Discord
now shows each new song on a station. The keyboard works in Rewind, Diary and Rulez. Go to
Album from Home now opens the album with more room. Less graphics work while music plays on
Ocean, Glass and Cyber.

### Installing

Windows may warn the first time: the installer is signed, but a new version starts with no
download reputation. In Microsoft Edge the path is **Delete ▾ › Keep anyway**.

## 0.25.0 — 2026-09-26

**A rules engine under the app.** Several settings that act by themselves — the look schedule,
Keep on top, Remember each output (the equalizer), Pause sharing for an hour, Sleep every day,
New playlist opens Search, and the Diary's Grow on open — now run on one engine of rules. They
work as before. This is the base for rule sets you can turn on yourself, in a coming version.

**Albums and artists open with more room.** When you open an album or an artist in a card, the
card grows over the card below it in Max (wider in Midi) as soon as the slide ends. Back returns
it. Choose **Vertical**, **Full** or **Off** in Settings › Window › **Grow on album or artist**.

**Your own theme and skin stay yours.** The look schedule now shows its day or night look on top
of your pick, and never replaces it. A theme or skin you pick while it runs holds until the next
change of day or night, also after you restart the app.

**Coloured dots tell you who set what.** A green dot beside a setting means a rule set it, for
example the look schedule. A red dot means your own pick holds: press the red dot to give the
setting back to the rule. The New badge is now a yellow dot. Settings › Tips explains the three.

**Small changes.** A Diary entry you pin stays grown when you go Back. An output the equalizer
has not remembered yet uses the preset you picked last.

### Installing

Windows may warn the first time: the installer is signed, but a new version starts with no
download reputation. In Microsoft Edge the path is **Delete ▾ › Keep anyway**.

## 0.14.8 — 2026-09-26

**The Diary fits a narrow card.** When an album plays, its box and the + box now share the
card's width and get smaller together. Nothing is cut off at the left edge, and the page no
longer scrolls sideways. In a very narrow card, only the top row scrolls sideways.

**More room for the song list in a short Diary card.** When the card is short, the note under
the song list starts smaller, so you see more songs.

## 0.14.7 — 2026-09-26

**Add friends from a listening room.** In a room, each listener's row now has **Add friend**.
Press it, and they get a question: **Add** or **Not now**. One press on each side, and you are
friends. A listener who is already your friend shows **Friend** as soon as they join. Both of
you need DeetsMusic 0.14.7.

**Listen Along no longer stops your music.** When a friend listens along, your song keeps
playing from where it is, and they join you there.

**A room stays together.** Everybody in a room now hears the song within a small fraction of a
second of each other, also right after a song starts.

**The Diary shows the album you are playing.** At the top of the Diary, the album that plays
now has its own box: **Listening now** starts an entry, and **Continue** opens the one you have.
Right-click it for the album's menu.

**The room's Remove is now an ×**, so it cannot be mistaken for **Add friend**. Notices appear
below the Friends panel while it is open, not over it.

**Sort and View take the arrow keys.** New settings show their **N** on the choice that reveals
them. When Apple Music asks the app to slow down, DeetsMusic waits and tries again.

## 0.14.6 — 2026-09-25

**AirPlay comes back by itself.** When your PC sleeps or its Wi-Fi drops, a HomePod can let
go of DeetsMusic while the app still showed it as connected. Now the music pauses, and
DeetsMusic reconnects to the same speaker. If it cannot reach the speaker in about 30
seconds, it says so and offers **Try again**. Your PC speakers never start playing on their
own.

**Play works after starting offline.** If DeetsMusic started before your internet was up (for
example at Windows sign-in), clicking a song did nothing until a restart. Now it tells you it
can't reach Apple Music, and it plays as soon as the connection is back.

**Adaptive sound is gone; the Equalizer stays.** Match loudness, Fuller at low volume and
Headphone crossfeed are removed. If you had Adaptive sound on, songs now play at their own
loudness. The Equalizer and your presets are unchanged. The Ocean sea and the listening-room
faces move with the music while the Equalizer is on.

**Undo instead of a question.** Remove songs from a playlist, delete a folder, or remove or
remake a playlist cover, and an **Undo** button appears. Questions you can back out of now say
**Cancel**.

**Steadier while it saves.** Saving to your library now happens off the window, so the window
keeps responding during a library sync.

**The Glass canvas is brighter** behind the cards.

### Installing

Windows may warn the first time: the installer is signed, but a new version starts with no
download reputation. In Microsoft Edge the path is **Delete ▾ › Keep anyway**.

## 0.14.5 — 2026-09-24

**The Diary card.** Keep a journal of the albums you listen to. Each song and the album get a
note and a score, on the scale you choose (5, 10, 100 or your own). Add an album from its
right-click menu, or drop it on the card. Mark an entry done, and its text is copied, ready to
paste. Sort your entries into folders, and find them from Ctrl+Space.

**See the whole album from your Library.** On an album or an artist in the Library, press
**Full** at the top right to see Apple Music's whole album or artist page, in the same card.
Songs you have show a ✓; the others have a **+** to add them. Press **Lib** to go back to only
your songs.

**Your covers as the Glass background.** Settings › Skin settings › **Canvas** (Glass): show
the playing album large, with the albums coming up in your queue around it, or a picture of
your own. The aurora can take its colors (Aurora color › Cover).

**Albums that are not out yet** show their songs dimmed, with the release date.

**Favorite albums and playlists**, and **Shuffle** in every album and playlist menu. A
right-click anywhere on an album, artist or playlist page opens its menu. Apple Music
playlists can be added to your library.

**The queue keeps its songs.** A song dragged into the queue that had already played could be
skipped, and the queue could lose its place. Fixed.

### Installing

Windows may warn the first time: the installer is signed, but a new version starts with no
download reputation. In Microsoft Edge the path is **Delete ▾ › Keep anyway**.

## 0.14.1 — 2026-09-24

**Updates finish again when an AI app is using DeetsMusic.** The 0.14.0 update could stop
with "Installation Aborted" if an AI app (such as Claude) had the DeetsMusic tools open. Setup
now closes those tools first, and only the ones that belong to this install. If your update to
0.14.0 stopped, this one fixes it: let it install.

Everything 0.14.0 brought is in this update too:

**One right-click menu for each kind of thing.** Right-click a song, an album, an artist, a
playlist or a station, and you get the same menu in every card: the same rows, in the same
order. Rows that remove something (Remove, Hide, Delete) are always at the bottom. Artists
can now play from their menu, playlists and artists have **Copy Link**, and Search results
can be pinned. **Pin** on a song pins that song, even inside an album.

**Start a Web from any menu.** Right-click a song, an album or an artist and choose **Start
a Web**. It makes a web playlist in one step, with the settings you last used in the Web
panel, and opens it in Playlists.

**The Ocean skin has a heavier sea.** The swell rolls slower and deeper, in three bands. A new
slider, Settings › Skin settings › **Album light**, lights the waves in the album's color. Turn
it up and the crests glow like neon.

**The tray icon's song menu** now has **Start Station** and **Pin** too.

### Installing

Windows may warn the first time: the installer is signed, but a new version starts with no
download reputation. In Microsoft Edge the path is **Delete ▾ › Keep anyway**.

## 0.14.0 — 2026-09-23

**One right-click menu for each kind of thing.** Right-click a song, an album, an artist, a
playlist or a station, and you get the same menu in every card: the same rows, in the same
order. Rows that remove something (Remove, Hide, Delete) are always at the bottom. Artists
can now play from their menu, playlists and artists have **Copy Link**, and Search results
can be pinned. **Pin** on a song pins that song, even inside an album.

**Start a Web from any menu.** Right-click a song, an album or an artist and choose **Start
a Web**. It makes a web playlist in one step, with the settings you last used in the Web
panel, and opens it in Playlists.

**The Ocean skin has a heavier sea.** The swell rolls slower and deeper, in three bands. A new
slider, Settings › Skin settings › **Album light**, lights the waves in the album's color. Turn
it up and the crests glow like neon.

**The tray icon's song menu** now has **Start Station** and **Pin** too.

### Installing

Windows may warn the first time: the installer is signed, but a new version starts with no
download reputation. In Microsoft Edge the path is **Delete ▾ › Keep anyway**.

## 0.13.1 — 2026-09-22

**Web is in the title bar.** The web of rings now sits left of the listening room icon. Press
it to make a playlist from an artist, a song or an album and the artists around it, from any
card. The Web button in the Playlists card works as before, with a panel of its own. Press
Ctrl + Space and type **web** to open it too.

**A pause now says where it came from.** When the music pauses, the app notes what paused it:
a button, a key, Windows' media controls, the tray, a HomePod, the sleep timer, or something
outside the app. If your music pauses and you did not pause it, send a report from Settings ›
Updates and bugs, and the note goes with it.

### Installing

Windows may warn the first time: the installer is signed, but a new version starts with no
download reputation. In Microsoft Edge the path is **Delete ▾ › Keep anyway**.

## 0.13.0 — 2026-09-21

**The cog opens a quick settings panel.** Press the cog in the title bar and a row of squares
drops down: Apple Music, Discord, Connections, Fun things, Look, Help and playback, Window,
Updates and bugs, and Reset.
Press a square and its settings open right there, without leaving what you were doing. They
are the same settings as the Settings card, so a change in one shows in the other. The last
square is a cog of its own: it opens Settings at full size, and closes it again.

**New things wear an N.** A square you have not tried yet shows a small N. So does the cog in
the title bar, until you first open the panel. When a later version adds a setting, the N
comes back beside its name, and on the cog and the square that hold it, until you rest the
pointer on it. Settings › Tips › **Show the tour again** puts the square badges back.

**Right-click a term in Search.** A recent search term offers **Pin** and **Remove from
Recent**; a pinned one offers **Unpin**.

**Roll back lists the older versions again.** If the app started in the minutes before a new
version was published, the list in Roll back could stay empty for the whole session.

**Settings › Discord › Connect** is now named **Connect a Discord SOTD channel**, so it is
clear what it connects.

### Installing

Windows may warn the first time: the installer is signed, but a new version starts with no
download reputation. In Microsoft Edge the path is **Delete ▾ › Keep anyway**.

## 0.12.2 — 2026-09-20

**Sharing to Discord no longer freezes the app.** In 0.12.0 and 0.12.1, turning on **Share
activity on Discord** could lock the window up for good — Windows would offer to wait or to
close it, and closing it was the only way out. The app asked Discord to show your song on the
same thread that draws the window, then waited for an answer that never came. It now talks to
Discord on a thread of its own, and every exchange gives up after two seconds. If Discord
stops answering, the card on your profile goes stale and the music and the window carry on.
**0.12.0 and 0.12.1 have been withdrawn**; this release replaces both, so everything they
brought is below.

**Friends.** Add someone by their friend code and see what they are playing — the song, the
artist and the cover, right in the people panel beside the title bar. Your code is yours for
good: it never changes, and it is not tied to a sign-in, because there is no account to make.
Adding is a handshake, so nobody can watch you without your say-so: **you both have to add
each other's code** before either of you sees anything. A friend's box carries a right-click
menu with **Play this** and **Go to Album**, and the whole box is a **Listen Along** button —
press it and you drop straight into what they are hearing, in a room only they can steer.

**Nothing is shared until you ask.** Settings › Sharing starts with *Share activity on
DeetsMusic* **off**, and off means the app never opens the connection at all. **Pause sharing
for an hour** covers Friends and Discord together, because "stop telling anyone what I am
playing" is one decision. And if you move to a new PC, Settings › Friends › **Copy my key**
brings your friend code with you.

**The people panel is now Friends.** Your name sits at the top, where both halves use it, and
Friends and **DeetsRooms** are two sections you can fold away. Start a room and DeetsRooms
slides up to the top, where you need it.

**When a service is having a bad day, it says so in a sentence** — and says that your music is
not affected, which it never was. Rooms used to show you a raw error number.

**Section titles fold again.** Holding a section title for a moment picks the section up so
you can move it. But a relaxed click often lasts that long too, so in Playlists and Settings a
click on a title could pick the section up and put it back instead of folding it. Now holding
only gets the title ready — it grows a little — and the section moves only when you then move
the mouse. Let go without moving and the section folds, however long you held it.

**Glass shows the cover's color again.** The glow around the cover on the Now Playing card
could come out grey. Apple describes each cover with three colors, and the app always put the
same one under the cover, where you cannot see it. For many covers that hidden color was the
bright one. The glow now puts the most colorful of the three around the cover, so a lilac
cover glows lilac. The tray panel's glow follows the same rule.

**Ocean's waves stay in view while you drag.** With **Draw card edges** set to **Sand**,
dragging a song or a section painted the card's color over the whole window and hid the sea
until you let go.

### Installing

Windows may warn the first time: the installer is signed, but a new version starts with no
download reputation. In Microsoft Edge the path is **Delete ▾ › Keep anyway**.

## 0.12.1 — 2026-09-20

**Section titles fold again.** In 0.12.0, holding a section title for a moment picks the
section up so you can move it. But a relaxed click often lasts that long too, so in Playlists
and Settings a click on a title could pick the section up and put it back instead of folding
it. Now holding only gets the title ready — it grows a little — and the section moves only
when you then move the mouse. Let go without moving and the section folds, however long you
held it.

**Glass shows the cover's color again.** The glow around the cover on the Now Playing card
could come out grey. Apple describes each cover with three colors, and the app always put the
same one under the cover, where you cannot see it. For many covers that hidden color was the
bright one. The glow now puts the most colorful of the three around the cover, so a lilac
cover glows lilac. The tray panel's glow follows the same rule.

**Ocean's waves stay in view while you drag.** With **Draw card edges** set to **Sand**,
dragging a song or a section painted the card's color over the whole window and hid the sea
until you let go.

## 0.12.0 — 2026-09-20

**Friends.** Add someone by their friend code and see what they are playing — the song, the
artist and the cover, right in the people panel beside the title bar. Your code is yours for
good: it never changes, and it is not tied to a sign-in, because there is no account to make.
Adding is a handshake, so nobody can watch you without your say-so: **you both have to add
each other's code** before either of you sees anything. A friend's box carries a right-click
menu with **Play this** and **Go to Album**, and the whole box is a **Listen Along** button —
press it and you drop straight into what they are hearing, in a room only they can steer.

**Nothing is shared until you ask.** Settings › Sharing starts with *Share activity on
DeetsMusic* **off**, and off means the app never opens the connection at all. **Pause sharing
for an hour** covers Friends and Discord together, because "stop telling anyone what I am
playing" is one decision. And if you move to a new PC, Settings › Friends › **Copy my key**
brings your friend code with you.

**The people panel is now Friends.** Your name sits at the top, where both halves use it, and
Friends and **DeetsRooms** are two sections you can fold away. Start a room and DeetsRooms
slides up to the top, where you need it.

**When a service is having a bad day, it says so in a sentence** — and says that your music is
not affected, which it never was. Rooms used to show you a raw error number.

### Installing

Windows may warn the first time: the installer is signed, but a new version starts with no
download reputation. In Microsoft Edge the path is **Delete ▾ › Keep anyway**.

## 0.11.1 — 2026-09-18

**Listening rooms start when you press Play.** Starting a room filled it with what you were
playing and then started it by itself, so the Play button in a brand-new room was really a
Pause button. A room you start now waits for you.

**And a room that would not play at all is fixed.** If the first song in your new room was the
song already loaded — which it always was, because a room takes the song you are playing — the
app quietly went silent and stayed silent. Adding more songs did not help, because every song
after it hit the same fault. Rooms now keep the song they already have instead of rebuilding
it, and a room that finds nothing loaded starts the song again instead of doing nothing.

## 0.11.0 — 2026-09-18

**Song of the Day.** Right-click any song and **Mark as Song of the Day**: one song, for one
day, kept on this PC. Your picks gather on a new shelf at the foot of Home, each with the day
it belongs to, and Rewind's new **SOTD** button turns its board into your picks, newest first,
with **Make playlist** to turn a stretch of them into a playlist. Settings › Song of the Day
holds the whole thing: whether a day starts at midnight or 5 AM, how many picks a day may
hold, and a switch to turn the feature off entirely without losing a single pick.

**It can post them to Discord, if you ask it to.** Paste one webhook link from your own
channel — no bot, no account, nothing to register — and a marked song is posted there as a
plain Apple Music link. You choose when: it can ask you each time, post right away, or wait
until a time you set. The webhook link is encrypted on your PC and never appears in a log or
a bug report. **Posted something you would rather take back?** A **Withdraw** button pulls the
message out of the channel and keeps the pick. Settings shows **What has left this PC**: every
post, with its state and the time it went, and a Copy button for the lot.

**Pins.** Keep a playlist, a station, an album, an artist or a song in view. A pinned thing
gets a tile at the top of Library, Playlists or Radio, and a shelf of its own on Home, ordered
by what you play most. The pin badge on a tile is a button: press it to unpin.

**The DeetsBar does sums.** Press **Ctrl + Space** and type a sum — `18*3`, `1h20 in minutes`
— and the answer sits at the top of the list. Press Enter to copy it.

### Installing

Windows 11, 64-bit. The installer is per-user and asks for no administrator prompt.

The installer is code-signed, but a new version starts with no download reputation, so a
browser may still warn. In Microsoft Edge the path is **Delete ▾ › Keep anyway**; the box names
the publisher (Aditya Sundaram). Windows itself shows no warning.

## 0.10.1 — 2026-09-18

**A tour on the first launch.** Deets and Happy, the two sprites from deets.solutions, meet a
new user under the DeetsMusic title and walk them through five steps: sign in to Apple Music,
click **DeetsMusic**, click a section title, press **Ctrl + Space**, and a send-off. Each step
waits for you to do the thing it names, so nothing is clicked past; a **Next** button appears
only after a step has waited a while. **Escape** skips the tour. It runs once, on a fresh
install, and never on an update. Settings › Tips › **Show the tour again** brings it back, and
so does typing **tour** in the DeetsBar.

**Rooms start with your song, and a paused listener rejoins.** In 0.10.0 a room started from
a playing app could open empty: guests joined, nothing played, and both Queue cards stayed
blank. The host now seeds the room with its song and Up Next before it connects. A guest who
pressed Pause and then Play took the room's position but stayed silent; Play now plays. The
count badge on the title bar's room button is gone: the hover hint and the panel already say
who is in the room.

**Home shows what you played and added on your phone.** Recently Played folds in the plays
Apple Music saw on your other devices, in the right order, and Recently Added follows Apple's
own list, so an album you added on the phone this morning leads the shelf here. Neither adds a
date to your play history, so Rewind's minutes stay measured. Signed out, Home asks nothing.

**The surface that shows the player alone is called Player.** It was NP in the Surface menu,
Player in the tray, and Player (NP) in Settings. One name now, everywhere. In the Surface menu
the **Mini | Player** halves are the same width with centred labels. Typing **np** in the
DeetsBar still finds it.

**Ctrl + Space closes the DeetsBar too.** The key that opens the bar puts it away. The compass
button in the title bar still opens it.

**A thin window uses the small volume pill.** Under a certain width the full volume bar pushed
the window buttons off the title bar. A thin window now switches to the small pill by itself,
and the full bar comes back when the window widens.

**Settings labels read plainer.** A pass over every row: *Shuffle button stays on*, *Cover
while playing*, *Web genre chips filter*, *Grown card on a new pick*, *Web prefers songs*,
*Songs not measured get*. Values and stored settings are unchanged. The Playlists rail groups
are now *Made Here*, *Your Apple Playlists*, *Apple Mixes*, *Apple Replays* and *Saved from
Apple Music*.

### Installing

- **The installer is signed by Aditya Sundaram.** A new version has little download history,
  so your browser may still warn that it isn't commonly downloaded.
- **Edge:** in the download list, click **…** › **Keep**, then the arrow on **Delete** ›
  **Keep anyway**.
- **Firefox:** in the downloads panel, click the arrow next to the file and allow the
  download. When you open it, Windows may show a blue screen: click **More info**, then
  **Run anyway**.
- **Chrome:** in the download list, click **Keep**. When you open it, Windows may show a blue
  screen: click **More info**, then **Run anyway**.
- To check the file first, right-click it › **Properties** › **Digital Signatures**. It lists
  **Aditya Sundaram**, and **Details** says the signature is OK.
- Quit any AI app that is connected to DeetsMusic before you install; it keeps a file open
  that the installer must replace.

## 0.10.0 — 2026-09-18

**Listen with friends.** A new item in the title bar — three figures side by side — opens the
**Room** panel. Type your name, click **Start a room**, and the panel shows an eight-character
code with **Copy code** and **Copy invite link**. A friend pastes the code into **Join**, or
clicks your link and DeetsMusic joins for them. Everyone hears the same song at the same
moment, each through their own Apple Music. The room's queue becomes your queue: Now Playing,
Up Next and the Queue card show the room, and Up Next says who added each song. Under
**Permissions**, the host chooses what guests may do — Play, Skip, Seek, Add songs and
Reorder — each **Everyone** or **Host only**. A guest's Pause always works: it stops their own app, and
the room plays on. Room songs count in History, Home, your play counts and Last.fm. Details:
[listening rooms](https://github.com/deets-137/DeetsMusicWindows/blob/main/docs/ROOMS.md).

**Who wrote this song.** Right-click any song — anywhere in the app — and pick **Song
Credits**. The pane names the writers, each one a chip. Click a writer and you see everything
of theirs in your library. The credits come from the song information DeetsMusic already
reads, so this costs no extra Apple Music requests.

**A bigger, squarer cover.** The Max window's left column is rebuilt. The cover is always a
square and is never cropped, at every window height. Now Playing keeps its room and the Queue
takes the rest: the art and the song come first, and the queue is something you open when you
want it. Click the strip above the Queue, or its **Grow** button, to open the Queue over Now Playing.
The default Max window is now 1100×950. Settings › Window › **Max window when short** chooses
what a short screen does: become Midi, or stop at the floor.

**AirPlay asks before Windows does.** The first time you pick a speaker, the **Play on** panel
explains in one sentence why Windows is about to ask for permission, and names what it runs.
**Continue** answers it once; **Not now** leaves the list alone. DeetsMusic also sends the
music to the speaker only — your headphones stay silent.

**More from Ctrl+Space.** A card row now says how the card opens: type **full settings** or
**settings full**, or press **Tab** on the highlighted row to pick Card, Horizontal, Vertical
or Full. The compass mark in the title bar turns as the bar opens, and on through a full circle
when a row takes you somewhere. **Ctrl+L**, **Ctrl+K**, **Ctrl+Q**, **Ctrl+P** and **Ctrl+,**
now work while the bar is open.

**Also:** a list keeps its place — a right-click, a Ctrl+click or Shift+click, or a change of
row size no longer throws the list back to the top. A panel no longer closes under your own
press, which fixes a Settings row inside the Compass bar and several panels besides. Sound ›
Adaptive › **Match loudness** says **Measured.** for a song it has already measured, and the
percentage moves while a new one plays. The Library's **Plays** sort reads the right count.
DeetsMusic now checks every ten minutes that its own database is still writable, and says so
in the app log.

### Installing

- **The installer is signed by Aditya Sundaram.** A new version has little download history,
  so your browser may still warn that it isn't commonly downloaded.
- **Edge:** in the download list, click **…** › **Keep**, then the arrow on **Delete** ›
  **Keep anyway**.
- **Firefox:** in the downloads panel, click the arrow next to the file and allow the
  download. When you open it, Windows may show a blue screen: click **More info**, then
  **Run anyway**.
- **Chrome:** in the download list, click **Keep**. When you open it, Windows may show a blue
  screen: click **More info**, then **Run anyway**.
- To check the file first, right-click it › **Properties** › **Digital Signatures**. It lists
  **Aditya Sundaram**, and **Details** says the signature is OK.
- Quit any AI app that is connected to DeetsMusic before you install; it keeps a file open
  that the installer must replace.

## 0.9.5 — 2026-09-17

**Go anywhere with Ctrl+Space.** Press **Ctrl+Space** (or click the compass right of the
DeetsMusic title) and a bar drops under the title bar. Type a few letters: the cards, the window
sizes, the themes and skins, every Settings row, the transport (play, next, shuffle, repeat,
mute, the sleep timer), the equalizer presets, Up Next, what you played, your AirPlay speakers,
and your library — songs, albums, artists, genres, playlists and stations. Enter goes there;
Ctrl+Enter plays. Chips above the library rows pick a kind (Tab moves between them). A setting
you can flip shows its switch right in the bar. Commands: **fav**, **add**, **queue Fancy 3**,
**web Samara Cyn 1 R&B** (a playlist web, made and opened), **grow library**, **volume 40**.
The bar knows synonyms (skip, prefs, airplay) and forgives a typo. Every term is listed in the
[Compass guide](https://github.com/deets-137/DeetsMusicWindows/blob/main/docs/COMPASS-TERMS.md).
It makes no Apple Music calls while you type. Settings › Window › **Compass closes on outside
click** is on.

**The keyboard, everywhere.** **Space** plays and pauses. In every list — the Library, a
playlist, Up Next, History, Home, Search — **Tab** reaches the rows, the **arrows** move, **Enter**
does what a click does, the **Menu key** opens the right-click menu, **Escape** goes back.

**A card comes back where you left it.** Swap a card out and back, change the window size, or
grow a card and drill: the card returns to the same playlist, album or artist, at the same
scroll, with the filter you typed. Settings › Window › **Keep card places on restart** keeps
that across a restart too (off by default).

**Genres in the Library.** View › **Genres**: one mosaic tile per genre, with song and artist
counts; open one for its songs, albums and artists. The Sort menu of the song list lost Artist,
Album and Genre — those are views now — and a grown card's column headers still sort by them,
in record-shop order (by artist, then album, then track).

### Installing

- **The installer is signed by Aditya Sundaram.** A new version has little download history,
  so your browser may still warn that it isn't commonly downloaded.
- **Edge:** in the download list, click **…** › **Keep**, then the arrow on **Delete** ›
  **Keep anyway**.
- **Firefox:** in the downloads panel, click the arrow next to the file and allow the
  download. When you open it, Windows may show a blue screen: click **More info**, then
  **Run anyway**.
- **Chrome:** in the download list, click **Keep**. When you open it, Windows may show a blue
  screen: click **More info**, then **Run anyway**.
- To check the file first, right-click it › **Properties** › **Digital Signatures**. It lists
  **Aditya Sundaram**, and **Details** says the signature is OK.
- Quit any AI app that is connected to DeetsMusic before you install; it keeps a file open
  that the installer must replace.

## 0.9.0 — 2026-09-17

**Grow a card.** In the Max and Midi windows, move the pointer over a card's title and click the
new **Grow** button, or click the gap beside a card. The card opens over its neighbor. In Max,
click again (**Fill**) to open it over all four cards. Grown, the Library card shows a letter
rail on the side and song columns (Artist, Album, Length, Genre, Year, Plays) that sort when you
click their headers. Click outside the card, press **Esc** or click **Collapse** to close it;
**Pin** keeps it open. Settings › Window has three rows for it, and **Grow cards from edges**
turns it off. Details: [card grow](https://github.com/deets-137/DeetsMusicWindows/blob/main/docs/CARD-GROW.md).

**Playlist webs from a song or an album.** In the web panel (the web button in the Playlists
card header), pick **Artist**, **Song** or **Album** above the search field. A song or album web
starts from every artist credited on it, puts the song or the album's songs first, and picks its
genre chips for you. An album web reaches 2 steps at most. The playlist name now carries the
genres you pick, for example "V (Deluxe) Reggae Web".

**Temporary web playlists.** Under **Make playlist**, choose **Keep** or **Temp**. Temp is the
default: the playlist is deleted a number of days after you last play it. Click the days to go
up (1, 3, 5, 7 or 30 days) and right-click them to go down. A temporary playlist's row shows
**Expires** and the date. To keep one, right-click it › **Keep Playlist**. When one is deleted, a
notice offers **Undo**. A playlist you export to Apple Music is always kept. Web playlists made
before this version are never deleted. Details: [the playlist web](https://github.com/deets-137/DeetsMusicWindows/blob/main/docs/PLAYLIST-WEB.md).

**Add songs to your library from any list.** Point at a song in Search, a playlist, the Queue or
History and click **+** at the end of its row. To see a ✓ on songs you already have, turn on
Settings › Apple Music › **Show ✓ on songs you have**.

**Retro-Future is now Cyber.** The skin has a new name. Your choice moves over by itself.

**Also:** Playlist webs make fewer Apple Music requests: a change during a build stops the old
build, and a search you already made is not sent again. In Sound › Adaptive, **Match loudness**
is now off until you turn it on; songs are still measured, so it works at once when you do.
Connecting Last.fm no longer tries to bring the browser back to the app: after you click
**Allow**, return to DeetsMusic yourself.

### Installing

- **The installer is signed by Aditya Sundaram.** A new version has little download history,
  so your browser may still warn that it isn't commonly downloaded.
- **Edge:** in the download list, click **…** › **Keep**, then the arrow on **Delete** ›
  **Keep anyway**.
- **Firefox:** in the downloads panel, click the arrow next to the file and allow the
  download. When you open it, Windows may show a blue screen: click **More info**, then
  **Run anyway**.
- **Chrome:** in the download list, click **Keep**. When you open it, Windows may show a blue
  screen: click **More info**, then **Run anyway**.
- To check the file first, right-click it › **Properties** › **Digital Signatures**. It lists
  **Aditya Sundaram**, and **Details** says the signature is OK.
- Quit any AI app that is connected to DeetsMusic before you install; it keeps a file open
  that the installer must replace.

## 0.8.0 — 2026-09-16

**Sound: an equalizer and adaptive sound.** Click the three small sliders in the title bar, left
of the alarm clock. Every effect is **off** until you turn it on. The panel has two tabs.
**Equalizer** turns ranges of sound up or down: pick a preset (Bass lift, Vocal, Treble lift,
Late night and more), move the ten sliders, or save your own. Hold **Compare** to hear the music
without the effects at the same loudness. With **Remember each output** on, your headphones,
speakers and AirPlay speakers each keep their own preset. **Adaptive** has three parts:
**Match loudness** plays every song at about the same loudness (it measures a song the first time
you hear most of it, and an album played in order moves as one); **Fuller at low volume** adds
bass and a little treble as you turn the volume down, because quiet music sounds thin to the ear;
**Headphone crossfeed** mixes a little of each side into the other on headphones, as speakers in
a room do. Open **How … decides** under each tab to see what each part is doing to the song now,
and why. The effects change only DeetsMusic's sound, not other apps. After 7 days of use the app
asks once whether to keep them. Details: [the Sound design](https://github.com/deets-137/DeetsMusicWindows/blob/main/docs/SOUND.md).

**Last.fm scrobbling.** Open the title menu › **Account** and click the button on the Last.fm
row, then click **Allow** on the Last.fm page that opens in your browser. A song is sent to your profile when you hear half of it
or 4 minutes. Your profile also shows what is playing now. Plays wait on your PC while you are
offline and are sent later. Settings › **Last.fm** pauses either part. Details:
[Last.fm in DeetsMusic](https://github.com/deets-137/DeetsMusicWindows/blob/main/docs/LASTFM.md).

**Playlist web.** Click the new web button in the Playlists card header, between **+** and
**Sync**. Pick an artist. DeetsMusic makes a playlist from that artist and the artists they make
songs with. **Reach** (1, 2 or 3 steps out), **Size** (25, 50 or 100 songs), **Prefer** (Familiar,
Discover or Mix) and genre chips shape it before you click **Make playlist**. Details:
[the playlist web](https://github.com/deets-137/DeetsMusicWindows/blob/main/docs/PLAYLIST-WEB.md).

**Stream quality.** Settings › Playback › **Stream quality**: **Auto** (the default) picks High
or Low from your connection and follows it while you listen; **High** and **Low** stay put. A
change applies from the next song. Details:
[audio quality](https://github.com/deets-137/DeetsMusicWindows/blob/main/docs/AUDIO-QUALITY.md).

**Fancy Glass.** In the Glass skin, Settings › Look and feel › **Fancy Glass**
turns on the live frost and the moving background. It is off by default: on a PC without a
graphics card it costs most of the frames.

**AI apps can read your library.** An AI app connected to DeetsMusic can list your songs by plays,
length or date added, and ask read-only questions of your library and play history ("what is my
shortest song?"). It cannot change anything this way. To keep your play history from AI apps,
turn off Settings › Connections › **Agents read play history**. Details:
[local data for agents](https://github.com/deets-137/DeetsMusicWindows/blob/main/docs/LOCAL-DATA.md).

**Also:** The AirPlay button is redrawn: a ring the arrow cuts, and the arrow rises when a speaker
plays. In Rewind, **Make playlist** no longer squeezes the two pickers.

### Installing

- **The installer is signed by Aditya Sundaram.** A new version has little download history,
  so your browser may still warn that it isn't commonly downloaded.
- **Edge:** in the download list, click **…** › **Keep**, then the arrow on **Delete** ›
  **Keep anyway**.
- **Firefox:** in the downloads panel, click the arrow next to the file and allow the
  download. When you open it, Windows may show a blue screen: click **More info**, then
  **Run anyway**.
- **Chrome:** in the download list, click **Keep**. When you open it, Windows may show a blue
  screen: click **More info**, then **Run anyway**.
- To check the file first, right-click it › **Properties** › **Digital Signatures**. It lists
  **Aditya Sundaram**, and **Details** says the signature is OK.
- Quit any AI app that is connected to DeetsMusic before you install; it keeps a file open
  that the installer must replace.

## 0.7.0 — 2026-09-16

**Sleep timer.** Click the alarm clock next to the volume bar. Turn the dial to set the
minutes. Or click **End of song** or **End of Up Next**. The music pauses when the time runs
out. **Wind down** lowers the volume over the last minutes. **Play out song** lets the last
song play to its end. **Every day** sets the timer each day, at sunset or at a time you pick.

**Full volume bar.** The volume bar in the title bar is now always full size. It has mute and
AirPlay in every window size. To get the small pill back, turn on Settings › Window ›
**Shrink volume bar**.

**Song bar handle for each skin.** Each skin has its own handle on the song bar: Press, Ocean,
Glass and Retro-Future. To use a plain handle, turn off Settings › Look and feel ›
**Fancy scrubber**.

**Shuffle and Repeat show when on.** The Shuffle and Repeat buttons now fill when they are on.
The Shuffle arrows move each time you click the button. The Repeat loop turns once when you set
it to one song.

**New hover hints.** Hints now show in a box that matches your theme. Settings › Look and feel
has three new rows. **Show hover hints** turns the hints on or off. **Hints appear after** sets
how long you hold the pointer before a hint shows. **Name songs on hover** shows the full song
name when a row cuts it off.

**Also:** The window buttons are in the Windows order: minimize, maximize, close. On an artist
page in Search, the playlist rows now line up with the albums. AI apps connected to DeetsMusic
can read the songs on an album or playlist. They do not change anything to do this.

### Installing

- **The installer is signed by Aditya Sundaram.** A new version has little download history,
  so your browser may still warn that it isn't commonly downloaded.
- **Edge:** in the download list, click **…** › **Keep**, then the arrow on **Delete** ›
  **Keep anyway**.
- **Firefox:** in the downloads panel, click the arrow next to the file and allow the
  download. When you open it, Windows may show a blue screen: click **More info**, then
  **Run anyway**.
- **Chrome:** in the download list, click **Keep**. When you open it, Windows may show a blue
  screen: click **More info**, then **Run anyway**.
- To check the file first, right-click it › **Properties** › **Digital Signatures**. It lists
  **Aditya Sundaram**, and **Details** says the signature is OK.
- Quit any AI app that is connected to DeetsMusic before you install; it keeps a file open
  that the installer must replace.

## 0.6.3 — 2026-09-15

**Home card.** Home shows three rows of tiles. The first row shows the music you played last.
The second row shows the music you added last. The third row shows the music you play most at
this part of the day, on a weekday or on a weekend. The parts of the day are morning (5 to 11),
afternoon (11 to 17), evening (17 to 22) and night (22 to 5). The score is the minutes you
listened in that part of the day, and a play counts half as much after 42 days. The third row
shows when 5 songs, albums, playlists, stations or artists have a score. To remove a tile,
right-click it and click **Hide**. Settings › Home sets how long a tile stays hidden.

**Full play history.** The History card now shows the songs you played before you closed the
app. A small mark shows each song you skipped. To show the day on each row, turn on Settings ›
Playback › **Show the day in History**.

**Select many rows.** Ctrl+click selects a row. Shift+click selects all rows between two rows.
Ctrl+A selects the full list. Escape or a plain click clears the selection. This works in the
Library, Playlists, Search, History, Rewind and Up Next. Drag the selected rows onto a
playlist. Or right-click them to play them, add them to a playlist, or remove them.

**Add to Playlist in more places.** Right-click a song in Up Next or History and click
**Add to Playlist**. You can also right-click the cover in Now Playing or the Queue. This works
for station songs too.

**Empty playlists.** An empty playlist now shows its Play and Shuffle buttons, turned off. It
also shows a space where you can drop songs.

### Installing

- **The installer is signed by Aditya Sundaram.** A new version has little download history,
  so your browser may still warn that it isn't commonly downloaded.
- **Edge:** in the download list, click **…** › **Keep**, then the arrow on **Delete** ›
  **Keep anyway**.
- **Firefox:** in the downloads panel, click the arrow next to the file and allow the
  download. When you open it, Windows may show a blue screen: click **More info**, then
  **Run anyway**.
- **Chrome:** in the download list, click **Keep**. When you open it, Windows may show a blue
  screen: click **More info**, then **Run anyway**.
- To check the file first, right-click it › **Properties** › **Digital Signatures**. It lists
  **Aditya Sundaram**, and **Details** says the signature is OK.
- Quit any AI app that is connected to DeetsMusic before you install; it keeps a file open
  that the installer must replace.

## 0.6.2 — 2026-09-15

**Each window size opens where you want it.** Settings › Window now has a row for every window
size — Mini, NP, Midi and Max. Pick a size from the list, or press **Set current** to save the
size the window has now. That view opens at that size every time, from the title menu, the tray
icon, or when the app starts. NP, the player on its own, is wider and steadier than before, and
it no longer turns into Midi when you make it wider.

**Two fixes in the cards.** Play and Shuffle no longer show above a list with nothing in it. And
a change of skin no longer scrolls the top of a card out of view.

**AirPlay: DeetsAirplay can see the speaker you are using.** If you also run DeetsAirplay, its
speaker list now marks the speaker DeetsMusic is playing to, shows what DeetsMusic is playing,
and can ask DeetsMusic to let the speaker go. You need both apps for this; DeetsMusic alone is
unchanged.

### Installing

- **The installer is signed by Aditya Sundaram.** A new version has little download history,
  so your browser may still warn that it isn't commonly downloaded.
- **Edge:** in the download list, click **…** › **Keep**, then the arrow on **Delete** ›
  **Keep anyway**.
- **Firefox:** in the downloads panel, click the arrow next to the file and allow the
  download. When you open it, Windows may show a blue screen: click **More info**, then
  **Run anyway**.
- **Chrome:** in the download list, click **Keep**. When you open it, Windows may show a blue
  screen: click **More info**, then **Run anyway**.
- To check the file first, right-click it › **Properties** › **Digital Signatures**. It lists
  **Aditya Sundaram**, and **Details** says the signature is OK.
- Quit any AI app that is connected to DeetsMusic before you install; it keeps a file open
  that the installer must replace.

## 0.6.1 — 2026-09-15

**Repeat and shuffle.** Now Playing has a Repeat button next to Shuffle: press it for the whole
list, again for one song, again for off. Shuffle now stays on until you turn it off. Every album,
playlist and artist page has a Play and a Shuffle button above its songs.

**The cover as a record.** Under the Press skin, Settings › Look and feel › Record player turns
the cover into a record that spins while the music plays. Show record on picks where: the big
cover only, or the tray panel too.

**Hover for help.** Hold the pointer on any button for a moment and a short note says what it
does: the theme and skin names, the window sizes, every player button, Sort and View. Settings
has a new Tips section at the top with the six habits that open up the rest of the app.

**Stations do more.** Right-click a station in Radio or Search to play it, add it to the queue,
or copy its link. Drag a station onto the Queue card and it plays after your songs finish; drag
it onto Now Playing and it plays now.

**The tray panel.** Right-click the song in the tray panel to add it to your library, favorite
it, or copy its link.

### Installing

- **The installer is signed by Aditya Sundaram.** A new version has little download history,
  so your browser may still warn that it isn't commonly downloaded.
- **Edge:** in the download list, click **…** › **Keep**, then the arrow on **Delete** ›
  **Keep anyway**.
- **Firefox:** in the downloads panel, click the arrow next to the file and allow the
  download. When you open it, Windows may show a blue screen: click **More info**, then
  **Run anyway**.
- **Chrome:** in the download list, click **Keep**. When you open it, Windows may show a blue
  screen: click **More info**, then **Run anyway**.
- To check the file first, right-click it › **Properties** › **Digital Signatures**. It lists
  **Aditya Sundaram**, and **Details** says the signature is OK.
- Quit any AI app that is connected to DeetsMusic before you install; it keeps a file open
  that the installer must replace.

## 0.6.0 — 2026-09-15

**Artist pages.** Click an artist in the Library or in Search to open its page: a round photo of
the artist, then Albums, Featured Playlists (Apple Music playlists with the artist), Your
Playlists (your own playlists that have the artist's songs), and the songs. Your Playlists can
also check Apple Music playlists you have not opened yet: click Check more on the shelf.

**Sort an artist's songs by popularity.** On a Library artist page, Sort › Popular puts the songs
in the order Apple Music ranks them, and Sort › Most Played puts the songs you play most in
DeetsMusic first. Sort, View and Search sit above the songs and stay in view while you scroll.

**Cards that move.** Settings › Look and feel › Animate card swaps (off at first) moves the cards
when you swap them, in a way that fits your skin. With it on, a playlist you open from an artist
page flies to the card that opens it. Go to Artist and Go to Album no longer swap two cards that
are both on screen.

**Reset settings.** Settings › Reset puts one group of settings back to the defaults: Look and
feel (or only its theme and skin, look schedule, motion, or skin settings), Window, Playback,
Playlists, Rewind, or Everything. It asks first, and you can undo it for 6 seconds. It does not
change Close to tray, Start with Windows, Updates, or what you allowed DeetsMusic to do with
Apple Music and AI apps.

**Find your version.** Settings › Bugs shows the version with a Copy button, and it is the first
line of About. When an AI app changes your theme, skin or window size, the change now plays more
slowly, so you can see it happen.

### Installing

- **The installer is signed by Aditya Sundaram.** A new version has little download history,
  so your browser may still warn that it isn't commonly downloaded.
- **Edge:** in the download list, click **…** › **Keep**, then the arrow on **Delete** ›
  **Keep anyway**.
- **Firefox:** in the downloads panel, click the arrow next to the file and allow the
  download. When you open it, Windows may show a blue screen: click **More info**, then
  **Run anyway**.
- **Chrome:** in the download list, click **Keep**. When you open it, Windows may show a blue
  screen: click **More info**, then **Run anyway**.
- To check the file first, right-click it › **Properties** › **Digital Signatures**. It lists
  **Aditya Sundaram**, and **Details** says the signature is OK.
- Quit any AI app that is connected to DeetsMusic before you install; it keeps a file open
  that the installer must replace.

## 0.5.0 — 2026-09-15

**Day and night looks.** Settings › Look and feel › Change look at switches between a day look
and a night look (a theme and a skin): at sunrise and sunset, at times you set, or with the
Windows light or dark mode. Sun times come from your time zone, so DeetsMusic never asks where
you are.

**A smoother start.** DeetsMusic opens with its cards rising into place instead of drawing in
one by one. A theme or skin change plays the same animation.

**Skins get their own settings.** Under Glass, Settings › Look and feel has Canvas glow, Dim
canvas, Backlight, and Tint cards. Under Ocean, Draw card edges can turn the card edges to sand,
with a Sand width slider. The rows show only while that skin is on.

**Playlist covers.** A new playlist gets a cover with its letters, in the colors of your theme
(Settings › Playlists › New cover). Right-click a playlist › Generate Cover draws one for an
older playlist. A playlist with no cover shows a picture made from up to 100 of its song covers.
To see a playlist's cover in Now Playing and the tray panel while its songs play, choose
Settings › Playlists › Show cover › Playlist.

**A mini player.** In the Surface menu, NP shows Now Playing alone in the small window.
Settings › Window › Keep on top can keep only the player on top, and Tray icon opens chooses
what a click on the tray icon shows.

**Report a bug from the app.** Settings › Bugs sends a bug or a suggestion. A bug can carry the
part of the log that fits the problem, and you can read that text before you send it. My reports
shows the state of each report and any new reply.

**More for AI apps.** An AI app connected to DeetsMusic can now add to your library, make and
edit playlists and folders, edit Up Next, check for updates, and change settings. The first
library or Apple Music change asks you in DeetsMusic. Settings › Connections › Agent changes
settings decides whether a settings change asks you each time, applies at once, or is refused.
An AI app can turn Add to Library and ♥, Export playlists, and Agent control off, but only you
can turn them on.

### Installing

- **The installer is code-signed**, with the publisher Aditya Sundaram. A new version has
  little download history, so Microsoft Edge may say the file "isn't commonly downloaded". In
  Edge's download list, click **…** › **Keep**, then **Show more** › **Keep anyway**.
- To check the file first, right-click it › **Properties** › **Digital Signatures**. It lists
  **Aditya Sundaram**, and **Details** says the signature is OK.
- If Windows shows "Windows protected your PC" when you open it, click **More info**, then
  **Run anyway**.
- Quit any AI app that is connected to DeetsMusic before you install; it keeps a file open
  that the installer must replace.

## 0.4.3 — 2026-09-14

**DeetsMusic updates itself.** When a new version is out, DeetsMusic downloads it in the
background and asks you to restart. The restart takes a few seconds, and the song you were on
comes back where it stopped. Press Later to finish what you are doing, or Skip this version to
wait for the next one. Choose Automatic, Ask, or Off in Settings › Updates.

**Go back to an earlier version.** Settings › Updates › Roll back installs an earlier version
if a new one gives you trouble. Your library, playlists, and settings stay. (Roll back lists
versions from 0.4.3 on.)

**The extension question shows once.** The installer asks about the browser extension only
the first time. It does not ask again after you say No, after the extension is set up, or
during an update.

### Installing

- **Windows SmartScreen will warn you.** The installer is not code-signed yet. Click
  **More info**, then **Run anyway**. Updates after this one install without that warning.
- Quit any AI app that is connected to DeetsMusic before you install; it keeps a file open
  that the installer must replace.

## 0.4.1 — 2026-09-14

**Drag songs between cards.** Press and drag a song, album, artist, or playlist from any card.
Drop it on the Queue card to queue it where the line shows. Drop it on a playlist to add it.
Drop it on the Library card to add it to your library. Drop it on Now Playing to play it at
once; what you had queued plays after it (Settings › Playback › Drop on Now Playing). Press
Escape to cancel a drag.

**Edit your playlists.** Drag songs to reorder a playlist, rename it, give it your own cover,
and delete it (a playlist with songs asks first). Export a playlist to Apple Music, send it
new songs later, or import an Apple playlist to edit it here.

**Playback comes back after a network drop.** When the connection returns, the song you were
on reloads at the place it stopped.

**Smaller fixes.** The Settings scrollbar no longer shifts the rows when a section opens. A
card's title menu uses two columns when the window is too short. Right-click shows DeetsMusic
menus only; a text field gets Cut, Copy, Paste, and Select All. Browser keys such as Ctrl+F and
F5 do nothing in the app.

### Installing

- **Windows SmartScreen will warn you.** The installer is not code-signed yet. Click
  **More info**, then **Run anyway**.
- Quit any AI app that is connected to DeetsMusic before you install; it keeps a file open
  that the installer must replace.

## 0.4.0 — 2026-09-13

**Sign in from a clear page.** The browser sign-in now opens a DeetsMusic sign-in page. When
you finish, the page sends you back to DeetsMusic and a notice confirms the sign-in. Click the
Account button again to cancel a sign-in that is still waiting.

**A large Library scrolls smoothly.** DeetsMusic draws only the rows near the screen, so a
library of thousands of songs scrolls smoothly and uses less memory.

**Settings are easier to scan.** Each section folds and remembers whether you left it open.
Notices now show for every action by default (Settings › Look and feel › Show notices).

### Installing

- **Windows SmartScreen will warn you.** The installer is not code-signed yet. Click
  **More info**, then **Run anyway**.
- Quit any AI app that is connected to DeetsMusic before you install; it keeps a file open
  that the installer must replace.

## 0.3.2 — 2026-09-13

**Signing in works every time.** A sign-in now always asks Apple for a fresh sign-in, and
DeetsMusic checks it before saving it. Before, the sign-in page could reuse an old sign-in
that Apple no longer accepted and still say "Done".

**No restart after a sign-in.** Songs play as soon as you sign in again.

**Playback recovers by itself.** If Apple Music drops the connection for a moment, DeetsMusic
reconnects it before the next song. If Apple has really signed you out, a notice says so and
gives you a Sign in button. At launch, an expired sign-in is named at once instead of a
library sync failing quietly.

**Better bug reports.** The log now records playback and sign-in problems as they happen
(Settings › Bugs › App log).

### Installing

- **Windows SmartScreen will warn you.** The installer is not code-signed yet. Click
  **More info**, then **Run anyway**.
- Quit any AI app that is connected to DeetsMusic before you install; it keeps a file open
  that the installer must replace.

## 0.3.1 — 2026-09-13

**DeetsMusic says what went wrong.** If Apple Music stops working, a notice names the cause
and gives the one button that fixes it: **Sign in**, **Try again**, or **Try now**. If the
problem is on Apple's side, DeetsMusic says your account is fine and keeps trying on its own.
The old "Unable to prepare for playback" box is gone.

**Sign-in is clearer.** Playing a song while signed out asks you to sign in. An expired
sign-in shows as "Sign-in expired" under Account. A sign-in that does not finish says so at
once, with a Try again button.

**Notices.** Short messages confirm or explain actions (Settings › Look and feel › Show notices).

**Also new:** smoother scrolling through a large Library, calmer moving backgrounds with a
Settings › Look and feel › Animate backgrounds choice, an Add to Library square on Search songs,
the official Apple Music icon on Apple playlists, and Settings › About.

### Installing

- **Windows SmartScreen will warn you.** The installer is not code-signed yet. Click
  **More info**, then **Run anyway**.
- Quit any AI app that is connected to DeetsMusic before you install; it keeps a file open
  that the installer must replace.

## 0.3.0 — 2026-09-12

**Favorites.** Right-click a song › Favorite. The ♥ syncs with Apple Music. The Library has
a "Favorites only" filter.

**Faster start.** A song starts sooner after a click. The queue comes back after a restart.

**Songs Apple Music no longer offers are skipped.** DeetsMusic remembers them for 7 days,
then tries them again.

**Copy Link.** Right-click a song or an album › Copy Link. The link opens in Apple Music.

**Also new:** local playlist covers, pinned searches, a weekly Replay, smooth theme and
skin changes, Now Playing text in the album's colors, and a Glass "Play on" panel.

### Installing

- **Windows SmartScreen will warn you.** The installer is not code-signed yet. Click
  **More info**, then **Run anyway**. The installer is per-user and asks for no admin rights.
- Quit any AI app that is connected to DeetsMusic before you install an update; it keeps a
  file open that the installer must replace.

## 0.2.1 — 2026-09-10

A fix for 0.2.0: the first speaker connect on an installed build now asks for the Windows
firewall permission it needs. (0.2.0 could skip the prompt and then fail with "Couldn't
reach".)

## 0.2.0 — 2026-09-10

**Play on a HomePod.** Click the AirPlay square next to the volume slider and pick a speaker.
The volume slider then controls the speaker, and the speaker starts at 20 % the first time.
The HomePod's touch surface and Siri control playback. The Home app on an iPhone shows the
song and its cover. The PC keeps playing too in this version.

**Control from an AI app or the command line.** Settings › Connections. Claude Desktop, Claude
Code, Cursor and any local MCP app can play, pause, search, queue and read what is playing.
"Copy setup for" gives you the exact text to paste. The guide is
[docs/integrations/AGENT-SETUP.md](../integrations/AGENT-SETUP.md). Turn it off with one switch.

**Start with Windows.** Settings › Window. Starts in the tray at sign-in.

### Installing

- **Windows SmartScreen will warn you.** The installer is not code-signed yet. Click
  **More info**, then **Run anyway**. The installer is per-user and asks for no admin rights.
- **One Windows permission prompt on the first speaker connect.** Speakers reply over the
  network on their own, and Windows blocks that until it has a rule. DeetsMusic asks once.
- Windows 11. An Apple Music subscription. Sign in from the title menu › Account.
- Quit any AI app that is connected to DeetsMusic before you install an update; it keeps a
  file open that the installer must replace.

## 0.1.3 — 2026-09-09

First installer line: one instance only, the tray flyout, the browser extension, the
`deetsmusic` CLI and MCP server.
