---
status: idea
desk_test: none
sources: []
updated: 2026-12-17
---
# Ideas and research

These notes describe possible work. They do not set a release schedule.
Some include experiments or parts that already exist. Check each part before
describing a feature to a listener. See [Open now](../HANDOFF.md) for active work.

## Appearance and Max

- [Appearance colors](appearance-colors.md) — independent color edits, protected indicators and shared defaults for new skins.
- [Customization ideas](customization-widget.md) — sharing, Album theme and per-skin effects. See [Appearance in Max](../features/APPEARANCE.md) for the editor.
- [Downloadable mods](mods.md) — install skins and themes. Happy already demonstrates the shared styling controls.
- [Shelf density](density.md) — switch between Compact and Spacious.
- [Glass text](glass-text.md) — keep lettering sharp while Glass moves.
- [Classic skins](ClassicSkins.md) — use Winamp skin files in a small player.
- [At Records](AtRecords.md) — reveal a record player when Max fills an ultrawide screen.
- [Weather skin](WeatherSkin.md) — change the appearance with local conditions.
- [Synth grid](synth-grid.md) — layer drum and piano loops in a Max widget.

## Discovery and listening

[Next build](../HANDOFF.md#open-now) · Last.fm Artist first, then Tags and Web Vibe together.

All three plans need [Pro for the API key owner](../integrations/LASTFM.md#api-access-since-2026-12-01) for fresh data.

- [Last.fm artist view](LastfmArtist.md) — show top tracks and similar artists.
- [Last.fm tags](LastfmTags.md) — search by tag and explore the results.
- [Playlist web](WebVibe.md) — use Last.fm tags to match the feel of the music.
- [DeetsRecommends](DeetsRecommends.md) — discover music through shared credits.
- [Artist support](SupportArtist.md) — link to artists’ sites, stores and crowdfunding pages.

## Devices and platforms

- [Output devices](OutputDevices.md) — choose speakers and play through several at once.
- [Profiles](PROFILES.md) — separate listeners on a shared PC.
- [DeetsPod](DeetsPod.md) — carry a pocket device while the home PC plays the music.
- [Matter lights](MatterLights.md) — control lights from the player.
- [Linux and macOS](LinuxPort.md) — investigate playback and platform requirements.
- [Live Ocean](SiteOceanLive.md) — color the website from the current song.
- [White label](whitelabel.md) — adapt the player to another brand or service.

## Engineering and research

- [Apple data](AppleData.md) — inventory of potential data sources. Check current use before adding calls.
- [Apple calls](apple-calls.md) — call savings and measurements. Some changes are built.
- [Rust workers](WORKERS.md) — queues and background work. The database thread exists.
- [Worker deployment](WorkerDeploy.md) — keep room and friend connections through a deployment.
- [Secrets at rest](SECRETS-AND-CSP.md) — protect stored credentials. The [CSP document](../architecture/CSP.md) supersedes the webview policy proposal.
- [App comparisons](music-app-comp.md) — measurement tools, experiments and proposed release comparisons.

## Project and community

- [Owner polls](owner-polls.md) — let listeners vote in Updates to help shape the next release.
- [Engineering stories](EngineeringStories.md) — publish selected engineering decisions and later explore project history.
- [Donations](donations.md) — funding questions. The [donation panel](../features/donate.md) already exists.

## Related designs outside this folder

[Second Search](../features/SECOND-SEARCH.md), [artist layout](../features/LAYOUT.md),
[Backup](../features/BACKUP.md), [local radio](../features/LOCAL-RADIO.md) and
[Threads](../integrations/THREADS.md) have separate design documents.

When one of these is built, move its doc to its area folder with
`node scripts/docs-move.mjs NAME=features` (or another area), set its status, and link it
from [HANDOFF.md](../HANDOFF.md). An idea that is dropped goes to `docs/archive/` (DOCS-ORG.md §5.3).
