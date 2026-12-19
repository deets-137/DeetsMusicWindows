# DeetsMusic

**A lightweight, highly customizable Apple Music player for Windows 11.**

Personalize your listening experience with dynamic themes, animated skins, flexible
layouts and rules that adapt to how you listen. Discover music, explore your listening
history and listen together with friends.

Built with Rust, Tauri v2, WebView2 and framework-free TypeScript. [Under the hood](#under-the-hood),
DeetsMusic combines a custom card-based interface, a local SQLite library, real-time
playback synchronization and native Windows integration.

![Windows 11](https://img.shields.io/badge/Windows_11-0078D4?style=flat-square)
![Rust](https://img.shields.io/badge/Rust-CE422B?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square)
![Tauri v2](https://img.shields.io/badge/Tauri_v2-24C8DB?style=flat-square)
![MIT License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

**[Download](https://deets.solutions/deetsmusic/) · [Microsoft Store](https://apps.microsoft.com/detail/xpddw9qcfv78n7) · [Try the demo](https://deets.solutions/deetsmusic/demo/) · [Release notes](docs/ops/RELEASE-NOTES.md)**

![DeetsMusic in Max with the Ocean skin and Moonlight theme. Now Playing and Queue sit beside a single Home card.](docs/assets/readme/ocean-home.png)

| Press × Sepia | Metal × Moonlight | Happy × Lilac |
|:---:|:---:|:---:|
| ![Press with a vinyl record playing Under the Magnolia Tree](docs/assets/readme/press.png) | ![Metal with brushed steel panels playing Veridis Quo](docs/assets/readme/metal.png) | ![Happy with a sunny sky and pixel art playing Sunflower](docs/assets/readme/happy.png) |

**One player, six skins, six themes.** Each skin has its own typography, textures, animations and interactions, built on a shared design system.

## Get started

For full playback, you need Windows 11 (x64), an internet connection and an active Apple Music subscription.
[Download the signed installer](https://deets.solutions/deetsmusic/) or get DeetsMusic from the
[Microsoft Store](https://apps.microsoft.com/detail/xpddw9qcfv78n7). Open the app and sign in to Apple Music in your browser.

Curious how it feels? [Try the web demo](https://deets.solutions/deetsmusic/demo/). It uses the same interface with Songs of the Day and Apple Music previews.

## What you can do

### Make it yours

Switch between **Mini, Midi and Max** as you work. In Max, keep Now Playing and the Queue beside
one, two or four cards. Pick a skin (Press, Ocean, Glass, Cyber, Metal or Happy), then choose a color theme.
Use [Rulez](docs/features/RULEZ.md) to switch [equalizer presets](docs/features/SOUND.md) when your
headphones become the active output. [Schedule a different look](docs/features/LOOK-SCHEDULE.md)
for sunset.

### Discover music

Start a [playlist web](docs/features/PLAYLIST-WEB.md) with a song, album or artist.
DeetsMusic follows shared song credits to find collaborators. Choose how far to follow those
connections and narrow the results by genre. Save a find with **Listen Later** or start an Apple Music station.

### Know your music

[Rewind](docs/features/DEETS-REWIND.md) shows what you played and how long you listened.
Open **Album Reviews** to write about an album and score individual tracks.
Explore song credits, album notes and Last.fm listener counts as you listen.

### Listen together

See what friends are playing, share your activity on Discord or start a
[listening room](docs/integrations/ROOMS.md). Everyone in the room can follow the same queue
while each listener plays the music through their own Apple Music subscription.
At home, use **Play on** to send audio to an [AirPlay speaker](docs/integrations/AIRPLAY.md).

### Take control

Drag songs into the Queue and reorder them while the current track plays. Press **Ctrl+Space**
to open [Compass](docs/features/COMPASS.md), search Apple Music, jump to a setting or switch cards.
Use the [`deetsmusic` command-line interface (CLI) or Model Context Protocol (MCP) server](docs/integrations/AGENT-SETUP.md)
to control playback from a terminal or an AI app. Try asking an AI app to “start a station from this song.”

<details>
<summary>See the expanded player in Ocean × Moonlight</summary>

![Expanded album cover for La Source_Valentines Day with the Queue on the left](docs/assets/readme/ocean-expanded.png)

</details>

## Under the hood

DeetsMusic runs **MusicKit JS v3** in **WebView2** for DRM-protected playback. **Tauri v2**
connects the TypeScript interface to Rust, which handles Apple Music requests, SQLite storage
and Windows integration.

### How a queue edit keeps the music playing

Drag the tenth song in **Up Next** into second place. The [queue model](src/queue.ts) records the
new order. The [player](src/player.ts) leaves the current song and the first upcoming song alone.
It replaces the upcoming tracks from the first difference onward.

DeetsMusic keeps the entire queue in memory. For a long playlist, the player normally gives
MusicKit up to 200 upcoming tracks and refills that list when fewer than 50 remain.
It serializes queue repairs and refills so they don't both append the same songs.

[Queue design](docs/features/QUEUE.md) · [Sync algorithm](src/queue-sync.ts) · [Regression tests](tests/queue-sync.test.ts)

### Other engineering decisions

| Challenge | Implementation |
| --- | --- |
| A library sync stops halfway through | The [Rust sync code](src-tauri/src/library.rs) saves songs from successful pages. It removes missing songs only after a complete refresh accounts for Apple's reported total. |
| Playback drifts across devices | A Cloudflare Durable Object holds the [room](docs/integrations/ROOMS.md) and its WebSocket connections. Each [client](src/room.ts) streams from Apple, checks its position against the room clock and limits how often it seeks to correct drift. |
| A listener skips before the cover loads | The [Windows media controls](src-tauri/src/smtc.rs) get the title immediately. Rust fetches artwork asynchronously and checks the track again under a lock before publishing the image. |
| Six skins share one set of controls | [CSS tokens](docs/architecture/UI-ARCHITECTURE.md) separate theme colors from skin geometry, typography and motion. [Cards](docs/architecture/SURFACES-AND-CARDS.md) share keyboard navigation, menus and drag-and-drop behavior. |
| An animation looks smooth on one display and stutters on another | The [shots runner](scripts/shots.mjs) captures repeatable interactions frame by frame. [In-app telemetry](src/frames.ts) measures frame gaps against the display's refresh period and logs slow input-to-paint times. |

### Sign-in and updates

The installed app caches a developer token from `music-api.deets.solutions`. Your account uses
a separate Music User Token. The [browser sign-in flow](docs/architecture/DATA-ARCHITECTURE.md)
normally starts on a hosted page and returns to the app through a deep link. A local sign-in page
is available if the hosted page is unreachable.

The Windows installer is Authenticode-signed by Aditya Sundaram. DeetsMusic uses Velopack for
automatic updates and [verifies the update feed](src-tauri/src/velo.rs) with a public key built into the app.

## Development

Install Git, Node.js 24 with npm, Rust for `x86_64-pc-windows-msvc`, WebView2 and Visual Studio 2022
Build Tools with **Desktop development with C++**. For Apple Music playback in an independent
development build, [configure your own MusicKit key](src-tauri/secrets/README.md).
The official token service checks for a build key that a fresh clone does not include.

### Run the desktop app

Open PowerShell in the repository root.

```powershell
npm install
npm run dev:app
```

`dev:app` selects a free port and uses a separate app identity, data directory and WebView2 profile.

### Verify a change

```powershell
npm run check   # TypeScript, unit tests, documentation checks, Rust checks and tests
npx vite build  # Front-end production bundle
```

### Repository map

| Where to look | What lives there |
| --- | --- |
| [src/](src/) and [index.html](index.html) | TypeScript cards, player, styles and the window layout |
| [src-tauri/](src-tauri/) | Rust commands, Apple Music integration, database, tray and local control bridge |
| [cli/](cli/) | CLI and MCP server |
| [demo/](demo/) | Browser demo with a sample library and audio previews |
| [tests/](tests/) and [scripts/](scripts/) | Automated tests, diagnostics, screenshots and release tools |

See the [project handoff](docs/HANDOFF.md) for current work and known issues.
The [release guide](docs/ops/RELEASE.md) covers the additional packaging tools and signing
credentials needed to build an installer. [Feature ideas](docs/ideas/) are proposals.

The Windows app shares no code with [DeetsMusic for iOS](https://github.com/deets-137/DeetsMusic), the separate SwiftUI app.

## Support and requests

Use **Settings › Bugs** to file a report and follow its status, or visit
[DeetsMusic support](https://deets.solutions/deetsmusic/) for help and feature requests.

This repository is published for inspection and auditing. GitHub Issues and Discussions are off.
Pull requests are not reviewed or merged. Forks are welcome under the [MIT license](LICENSE).
Forks need their own [developer token service, update channel and report intake](docs/ops/RELEASE.md).

## Privacy

**Apple Music.** Apple handles account authorization, library and catalog requests, and playback.
DeetsMusic stores your Music User Token on your PC. The separate developer token request to
`music-api.deets.solutions/token` includes the app version and a build key shared by official builds.
The service counts tokens issued per day. It does not store your IP address or the issued token.

**Local playlists.** Playlists you make in DeetsMusic stay on this PC by default. Before moving
to another PC or reinstalling Windows, use **Apple Music › Export to Apple Music** on the playlist
to keep a copy in Apple Music.

**Last.fm lookups.** Play counts and artist, album and song information are on by default.
To retrieve missing or expired information, DeetsMusic can send artist names, album names and
song titles to Last.fm, including the current song. You do not need a Last.fm account for
these lookups. [Last.fm requires Pro](https://support.last.fm/t/api-update-pro-will-not-be-required-to-use-scrobbling-methods/121188)
on the account that owns the app’s API key. If that subscription lapses, cached counts
and facts may still appear, but they cannot refresh. Scrobbling still works without Pro.
You can turn off play counts and each information panel separately in **Settings › Playback**.

**Optional sharing.** Scrobbling records plays in your Last.fm account when you enable it.
*Share activity on DeetsMusic* lets friends see the song, artist and cover while you listen.
*Share activity on Discord* shows the song on your profile. Both activity switches are off by
default. Joining a room shares its queue and playback state with participants.

**Usage counts** are on by default. Open **Settings › About** to manage them.
Choose **What is sent** to inspect the reports, or turn off **Send usage counts** to stop them.
Reports include listening time in minutes and omit song titles and listening times of day.

<details>
<summary>What usage reports contain and how long they are kept</summary>

DeetsMusic sends reports to `support.deets.solutions` at separate, randomized times.

- **Daily** — app version, first use of the app or a feature that week or month, first-ever use
  of the app, total minutes played on the previous reporting day and counts of feature use.
  New builds also count days with input or playback, repeat use, playback starts and
  failures, start delays in ranges, stalls and recoveries. A first reporting date measures
  returns within 30 days. Public announcement IDs count toast displays, View clicks and
  panel views. No keys you pressed or message text are included.
- **Weekly** — command counts by type for the CLI and AI apps, and selected on/off and choice
  settings. These exclude text you entered, names, times and slider values.
- **Weekly health reports** — error counts and types, Apple response counts and library sync
  durations, grouped by app version. The last report includes library size rounded up to the next 100 songs.
- **Updates** — the two versions when an update downloads and when it applies. The latter
  includes the rounded library size.

Each report carries a day and a random key for duplicate detection. The server keeps the key
for two days. Reports contain no persistent user ID. The service stores no IP address, song
list or location in these counts and deletes usage data after 13 months. Installer downloads
from the website and the Microsoft Store are counted separately by day and version.

See [Usage counts](docs/features/USAGE-COUNTS.md) for the reporting rules.

</details>

<details>
<summary>Bug reports, local logs and reply notifications</summary>

**Settings › Bugs › App log** shows the local log. DeetsMusic redacts tokens and uses catalog
IDs for songs. Turn on **Attach log** to include the log in a bug report. You can review the
text before the app sends it to `support.deets.solutions` with the app version. Suggestions
never include the log.

For an open report, the app checks for replies at most once a day. The service records the
last check, when you first saw and opened each reply, and whether you used the app or website.
These records contain no user ID or IP address. Choose **Don't show again** on the reply
notice to stop the checks.

</details>

## Trademarks

Apple Music is a trademark of Apple Inc., registered in the U.S. and other countries.
DeetsMusic is an independent project. It is not affiliated with, sponsored by, or
endorsed by Apple.

## License

[MIT](LICENSE)
