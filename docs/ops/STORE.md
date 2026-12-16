---
status: sop
desk_test: none
sources: [docs/ops/RELEASE.md]
updated: 2026-12-16
---
# The Microsoft Store page — listing, numbers, tools

> How Claude helps run the DeetsMusic Store page: the tools, what the listing says now, the
> numbers, and the changes made. The release rules for the Store (the Package URL, the
> resubmission) are [RELEASE.md](RELEASE.md) §4c. **His call (2026-12-02): Claude manages the page
> — updates, marketing, optimizing — and asks his approval before each submit.**

## 1. The IDs

| What | Value |
|---|---|
| Partner Center product ID | `1a44658c-00b8-493d-b65e-913630f6f73f` |
| Store ID (public page) | `XPDDW9QCFV78N7` — `https://apps.microsoft.com/detail/xpddw9qcfv78n7` |
| Publisher name | Deets Solutions |
| Listing type | Win32 (EXE), Package URL on R2 (RELEASE.md §4c) |
| Entra tenant | `DeetsSolutions.onmicrosoft.com`, ID `5ffefc4f-999a-4a8e-9913-ed028a0d8956` (made and linked to Partner Center 2026-12-02) |
| Seller ID | `96932850` (Account settings › Legal info) |
| CLI's Entra app | *DeetsMusic Store CLI*, client ID `85d8c873-9109-414a-8dfb-88f93bf5657a`, roles Manager (Windows) + Developer; key expires **2028-12-02** |

`9PL8WPH0QK9M` is **Cider**, a competitor, not us (a 2026-11-04 transcript held that link).

## 2. Rules (his, 2026-12-02)

1. **Never spend money.** No paid trial, ad campaign, promotion, Azure subscription, paid Entra
   feature, or anything with a price, in Partner Center or anywhere it links to. If a step asks
   for a payment method or shows a price, stop and tell him. (The Entra sign-up runs through a
   "billing account" form; that form is free, and he filled it.)
2. **Every submit is his yes.** Claude prepares a submission and stops before *Submit*.
3. **Listing text is his words.** No Claude-written (`[ph]`) lines in the listing; re-use his
   posts and the site's own lines, checked against the code.
4. **His details and passwords are his.** Forms with his name, address, phone or a password, and
   every sign-in, he fills. A secret (the CLI key) goes from his screen into his terminal; Claude
   never reads it.

## 3. The tools and what Claude can do with them

### 3.1 Chrome (Claude in Chrome, his signed-in browser)

Can do (done 2026-12-02): read every Insights report (Summary, Acquisitions, Usage, Health,
Reviews), the certification reports, the product overview and its history, the public Store
page and Store search; create an Entra app and assign its role. Microsoft documents MSI/EXE
analytics only in the dashboard (no API), so analytics stay in Chrome. Review replies too.

Gotchas found:
- **User management needs the Entra account.** Signed in with the personal Outlook account, the
  page shows only *Sign in with Microsoft Entra ID*.
- **Some product pages fail.** *Store listings* showed *Status: Incomplete* and an empty table;
  *Product setup* showed "Unexpected error" (both 2026-12-02, after the Entra sign-in). The
  `win32apps/<id>/packages` URL is blank. Use the CLI to read the submission instead.
- **A checkbox click can toggle twice** (the role picker). Zoom in with the pointer moved away
  before you go on.
- **The Identifiers page has no seller ID;** it is on Account settings › Legal info.
- **Charts are canvas:** page text gives the totals; a screenshot gives the days.

### 3.2 The `msstore` CLI

Microsoft Store Developer CLI, installed 2026-12-02 in HIS terminal
(`winget install --id 9P53PC5S0PHJ --source msstore`; version 0.4.4.3). Run it in a Terminal
panel tab (`run_in_terminal`), never in Claude's own shell: its sign-in lives in his profile.

For an EXE app it changes the Package URL (`submission get` → edit → `update` → `publish`), the
listing text (`submission updateMetadata`), and reads the status (`submission status` / `poll`).
`submission get` reads the whole submission without changing it. It cannot do the first publish,
and the rollout commands are MSIX only. Large JSON goes in a file, not on the command line
(msstore-cli issue #75).

### 3.3 How the CLI sign-in was set up (2026-12-02)

1. His Partner Center account signed in with a personal Microsoft account, so it had no Entra
   tenant. Account settings › Tenants › *Create Microsoft Entra ID*: **he filled the form** (his
   details, the password, the phone check). The PDF Microsoft gave holds the sign-in name and
   tenant ID (§1).
2. *Associate Microsoft Entra ID* linked the tenant to Partner Center; he signed in and confirmed.
3. He signed in to User management with the Entra account.
4. Claude: User management › Microsoft Entra applications › *Add Microsoft Entra application* ›
   *Create*: name **DeetsMusic Store CLI**, reply URL `https://deets.solutions` (required, not
   used by the CLI), role **Developer** only. Developer can upload packages and submit apps; it
   cannot manage users, roles or tenants, so a leaked key cannot take over the account. Raise it
   to Manager only if the CLI is refused, and only with his yes.
5. Claude: the app › *Add new key*. The key shows once. Claude does not read the page after that.
6. Claude started `msstore reconfigure --tenantId … --sellerId … --clientId …` in his terminal;
   **he answered `y` and pasted the key** at its prompt. A command typed with `--clientSecret`
   would keep the key in PowerShell's history, so the prompt is the way.

**Result (2026-12-02):** the sign-in works ("Awesome! It seems to be working!"; the first two
tries failed because the client ID was pasted at the secret prompt; the secret is the *Key
value*). But with the **Developer** role, `msstore submission get` fails: "authorizationfailed -
Insufficient Privileges to Perform the Operation". Microsoft's MSI/EXE submission API page says
the Entra app needs the **Manager** role. `msstore apps list` answers "no Managed apps": that list
is MSIX only, not a fault.

**Manager (his yes, 2026-12-02).** The app's panel has only its keys. To change the role: select
the app's row, then *Add Microsoft Entra application* opens an edit form for it (page 1: name,
tenant, client ID; page 2: the roles) › tick *Manager (Windows)* › *Update*. Same client ID and
key; no re-sign-in. After it, every read works:
- `msstore submission get <id>` — the package (Package URL, x64, `--silent`, the exit codes).
- `… -m listings` / `-m properties` / `-m availability` — the listing text, the properties
  (certification notes, category, declarations, hardware), the markets and price.
- `msstore submission getListingAssets <id>` — the logos and screenshots.
- `msstore submission status <id>` — `IsReady: true`, no submission in progress.

Run them in a Terminal panel tab with `> installers\store-<part>.json` (gitignored). PowerShell 5.1
writes the file as UTF-16; read it with `decode('utf-16')`.

### 3.4 A release submission with the CLI (first run 2026-12-02, 1.5.2)

1. Read the four parts (§3.3) into `installers/`.
2. Build the payloads from this doc: the script (kept in the 2026-12-02 session's scratchpad as
   `store_build.py`; copy it into `scripts/` if it is used again) takes §8.1–§8.4 as written,
   drops the source tags, checks the limits, and writes `installers/store-pay-packages.json` (the
   new versioned Setup.exe URL) and `installers/store-pay-metadata.json` (the listing plus the
   properties and availability as read).
3. `msstore submission update <id> --payload installers\store-pay-packages.json`, then
   `msstore submission updateMetadata <id> --payload installers\store-pay-metadata.json`. This makes
   a **draft**; the Store does not change.
4. Read the draft back and compare it with the payloads; check the certification notes are kept.
5. **Stop. His yes.** Then `msstore submission publish <id>`, then `submission status <id>`
   (`OngoingSubmissionId` set = in certification).

The first publish of 1.5.2 failed: "packageuploaderror … Unable to reach the URL", though the
Setup.exe answered 200 and 206 to every user agent tried (Firefox 19, Delivery Optimization,
none). A retry a minute later passed (HTTP 202). Retry once before you debug the URL.

Payload gotchas: `updateMetadata` wants `Listings` as **one object** (the `-m listings` read gives a
list). The listing's `Requirements` is a list of hardware rows (`MinimumRequirement`,
`RecommendedRequirement`, `HardwareItemType`), **not text**: a Windows version line has no field.

To make a new key later (they expire): repeat steps 5–6; delete the old key in the app's Keys
table.

## 4. The listing as it is (read 2026-12-02)

- **Short line:** "Light, elegant, and buttery smooth Windows-native Apple Music client"
- **Description:** two lines only. "Requires an active Apple Music subscription and an internet
  connection." and "Windows native Apple Music app: smooth, lightweight, and intuitive way to
  listen to your Apple Music library and collections on Windows! Deets style" (no full stop).
- **Features (6):** Apple Music, MCP, CLI, Fullscreen Music Player, Customization, Airplay.
- **Search terms:** none. **Copyright:** none. **Developed by:** Deets.
- **Additional license terms:** "DeetsMusic is open-source software under the MIT License: …".
- **Screenshots:** 6 (the page shows 3 at a time: Press, a Now Playing cover, the Cyber "V1"
  view). **Store logos:** 2 (2160×2160, 1440×2160).
- **Properties:** category Music; privacy `deets.solutions/privacy/`; website
  `deets.solutions/deetsmusic/`; mouse required, touch and keyboard recommended; memory 300 MB
  recommended; *Depends on drivers or NT services*: no; accessibility: yes.
- **Availability:** every market, free, discoverable, future markets on.
- **System requirements:** "Windows 10 version 0.0 or higher" — the minimum version is not set.
- **Languages:** English only. **Rating:** ESRB Everyone. **Reviews:** none.
- **Search:** "DeetsMusic" finds it first. "apple music" does not show it in the first 12.
- In Partner Center, the *Store listings* page shows *Status: Incomplete* and an empty language
  table (2026-12-02). Not yet understood; check before the next submission.

## 5. The numbers

### 5.1 Last month (read 2026-12-02; the data ends about 27 Nov)

| Measure | Value |
|---|---|
| Page views | 5 (20, 22, 23 ×2, 27 Nov) |
| Install attempts | 2 |
| Successful installs | 2 (20 and 23 Nov) |
| First-time launches | 1 |
| Conversion (installs ÷ page views) | 40 % |
| Install failures / user aborts | 0 / none |
| Countries | Spain 1, United States 1, Bulgaria (a view, no install) |
| Custom campaigns | none |
| Usage, health, ratings | no data (too few devices) |

The Store's own Setup.exe count is also on our admin page (`store`, USAGE-COUNTS.md §12.3).

## 6. Certification history

| Date | Result | Why |
|---|---|---|
| 2026-10-28 | Attention needed | 10.2.4.2 Security – Software Dependencies: "contains drivers that have not been provided by Microsoft" (Surface Laptop) |
| 2026-10-29 | Attention needed | The same 10.2.4.2 (Lenovo Explorer HMD) |
| 2026-11-05 | Attention needed | 10.1.2.10 Functionality: "Failed to login with Apple Account" (ASUS ExpertBook). Fixed by the Demo login (WEB-DEMO.md §17) |
| 2026-11-18 | Passed | Published 2026-11-19, 1.5.0 |
| 2026-12-02 | Submitted | 1.5.2 + the new listing (§8), with the CLI; submission `1152921505702577755` |

The 10.2.4.2 reports name no driver. The submission that passed has *DependsOnDriversOrNT: false*
and certification notes that say the installer "adds no service, driver, certificate or scheduled
task" and that the sparse MSIX is only for package identity. Most likely that is what passed it:
**keep those notes in every submission.**

## 7. Open

- **1.5.2 in certification** (published 2026-12-02 on his yes, submission
  `1152921505702577755`). Check `msstore submission status`; on a pass, read the public page and
  add the numbers row to §9.
- **The Windows 11 line (§8.6):** no text field for it; his call where it goes.
- **The listing drafts (§8)** wait for his edit.
- **Traffic — built 2026-12-02 (his calls), not yet live:**
  - **The website, his layout:** deets.solutions/deetsmusic's install box has one row: the
    Windows mark, a colon, then **Download Directly** and **Windows Store** side by side (his
    words; the page bar is unchanged). The Store link is
    `https://apps.microsoft.com/detail/xpddw9qcfv78n7?mode=direct&cid=site-install`
    (`mode=direct` opens the Store app on Windows; the `cid` shows in Insights › Acquisitions ›
    *Custom campaign performance*). Live when DeetsSolutions is pushed (his call).
  - **Rate DeetsMusic in the app:** Settings › About › *Rate DeetsMusic* › **Microsoft Store**,
    and the same row at the bottom of the updates panel. It opens
    `ms-windows-store://review/?ProductId=XPDDW9QCFV78N7` (the opener may open only that one
    non-web URL: `src-tauri/capabilities/default.json`). New mark `since: "1.5.3"`. Ships with the
    next release; the web demo opens the Store's web page instead.
- **Screenshots:** next, with him.

## 8. Listing drafts (2026-12-02, for his edit)

> **Part:** draft · 2026-12-02

His ask: re-use his own words, no `[ph]` (Claude-written) lines, nothing that reads as running
down another app. Each line names its source:
- **(post)** — the Reddit intro post, last version pasted 2026-10-24 (DeetsLogs › DeetsMusic ›
  `2026-10-24_8ab7d030`).
- **(site)** — `DeetsSolutions/deetsmusic/strings.js`, his lines only (no `[ph]`).
- **(store)** — the live listing now.

Changes to his words: spelling and capitals only ("Windows", "Last.fm", "AirPlay"), "AM" spelled
out, and Reddit-only parts cut ("DM me here", the job search, the bio).
The public picker offers **6 skins × 6 themes** (checked 2026-12-16 in `index.html` and
`src/look-schedule.ts`). Vanilla is the hidden reference skin. This corrects the draft below.
The other facts checked on 2026-12-02 include whole-PC AirPlay (AIRPLAY.md, `capture.rs`), the web's reach 1–3
degrees (PLAYLIST-WEB.md), no lossless on the web player (AUDIO-QUALITY.md), updates download in
the background by default (RELEASE.md §4c).

Limits (Microsoft's MSI/EXE listing doc): description 10,000 characters; short description
1,000 (keep it under 270); features 20, 200 characters each, no bullets typed; search terms 7, up
to 40 characters each (the API page says 30, so keep each under 30); what's new 1,500.

### 8.1 Short description

> Free. Lightweight. Uniquely Deets. An Apple Music player for Windows. **(site)**

The current one, "Light, elegant, and buttery smooth Windows-native Apple Music client"
**(store)**, can stay; the site's tagline is the one his site and link previews already use.

### 8.2 Description

> Requires an active Apple Music subscription and an internet connection. **(store)**
>
> The Windows Apple Music app freezes up when you change audio outputs and sometimes just breaks
> without telling you, so I'm hoping to make DeetsMusic a smoother experience all around.
> **(post, "kinda stinks" cut)**
>
> Using the Apple Music developer API, I built a Windows client from the ground up. Given the
> chance to rebuild it all, I kinda took my shot at rethinking how I'd want a music app to look,
> with dedicated mini-sized, mid-sized, and max-sized app views and a panel system where every
> panel is a card that can be switched out. **(post)**
>
> I've come to realize folks listen to music in all sorts of ways. I'm more of a listen to New
> Music Mix / Discovery Station -> Add to Library -> listen to my library until I get bored or need
> a mood change type of person myself, but I know folks highly value their playlists and Apple's
> live stations. However you do you, I gotchu: you can set your default setup to 4 cards side by
> side, just 2 stacked vertically or horizontally, or just 1 jumbo card. **(post)**
>
> Once you've got your music rolling and don't need to see more options, open the player up to
> fullscreen! The app has (currently) 7 different "skins", each a different vibe. In the "Press"
> skin your album cover can be a vinyl and gently (or aggressively if you're into that sort of
> thing) spin, which is a delight in fullscreen (and my daytime go-to). The "Ocean" skin ties your
> album cover's primary color to the glow of the waves in the back for a fun neon aesthetic (and
> my nighttime go-to). "Glass" gives you a more familiar view of glass panes over the album cover,
> and "Metal" takes a crack at Cover Flow with a brushed metal aesthetic. **(post)**
>
> The UI should feel buttery smooth. If you have a graphics card / modern-ish computer it should
> be delightful, and if you don't, I did my best to make sure it stays lightweight, smooth and
> functional. **(post)**
>
> So UI aside, what's special about DeetsMusic (other than the Deets touch of course)? **(post)**
>
> SPEED: DeetsMusic launches in about a second or two every time, and updates download in the
> background. **(post)**
>
> ALGORHYTHM: I call it the web. Right click any artist, song, or album to start a web of related
> artists within the selected genre. It starts at the artist's top songs, finds features and
> collabs from there, then hops to the next artist's top songs. You can set how many artists to
> jump (6 degrees of Kevin Bacon, but it's now 1-3 degrees of Kevin Parker), what genre to stick
> to (just alt, just dance, or all of the above), and your preference for songs you've favorited
> or songs not in your library (yet). **(post)**
>
> BONUS: AirPlay (I route everything to my HomePod lol), an easy-access sleep timer, shared
> listening rooms, Last.fm scrobbles, listening stats for every album and song from Last.fm, a
> 10-band EQ, a Discord status of what you're listening to, Song of the Day tracking, album
> reviews, and easy app navigation with a quick Ctrl+Space. **(post)**
>
> Pretty much everything is configurable. Turn off every integration, card, feature, and piece you
> don't like or need. There's a rules engine built in (if Jazz -> set EQ, if 9 PM -> 10 minute
> sleep timer, etc). **(post)**
>
> The app also has a CLI / MCP feature if you want to connect whatever AI you use on your
> computer, but it's not on by default. It can make playlists, start webs, queue up songs, etc. if
> you are so inclined. **(post)**
>
> I want DeetsMusic to be a community-led project. It's free and requires your Apple Music
> subscription, but that's about it. If the app doesn't have something you need or want, drop a
> suggestion in the app itself. **(post)** Bugs and ideas on deets.solutions/deetsmusic, not GitHub.
> GitHub issues feels too formal lol. **(site)**
>
> Known limits: Apple's official API doesn't let you upload playlist images, remove songs from your
> library once they're in, or play lossless audio. **(post)**
>
> Free and open source under the MIT license. You can mod and mess w it as you like. Code-signed by
> Aditya Sundaram. **(site)**

Cut from the post: the install time (Store installs run through the Store), the Kanye rule
example (an artist's name in a listing), "229 picks" (out of date), the testing-harness line.
Dropped on his word (no `[ph]`): the sign-in and "not affiliated with Apple" line.

### 8.3 Product features (one per line, no bullets typed)

1. Last.fm scrobbling: live logging your listening history to Last.fm so you can make your own rewinds and get better recs. **(site)**
2. Mini, Midi and Max: different UI layouts for different app sizes. Mini and Midi don't take a lot of space and hold a panel or two if that's all you need. **(site)**
3. 6 skins × 6 themes: themes are color schemes on top of the skins' skeleton (unique animations, style, etc). **(site, numbers updated)**
4. The web: right click any artist, song, or album to start a web of related artists within the selected genre. **(post)**
5. AirPlay: link up w any AirPlay speaker and stream just DeetsMusic audio or your entire PC audio. **(site)**
6. Equalizer: tune the bass, treble, and more with a 10 band EQ. Set your own presets. **(site)**
7. Listening rooms: add friends in app & start a room where you and your friends can listen to music, queue up songs, and vibe together. **(site)**
8. Discord status: optionally have what you're listening to live update as a Discord status. **(site)**
9. Rules engine: if Jazz -> set EQ, if 9 PM -> 10 minute sleep timer, etc. **(post)**
10. Easy app navigation with a quick Ctrl+Space. **(post)**
11. Song of the Day tracking and album reviews. **(post)**
12. MCP & CLI [For Nerds]: an MCP and CLI allow your preferred AI system to make a playlist, queue up songs, and operate the app for you. Disabled by default. **(site)**

Today's six features (Apple Music, MCP, CLI, Fullscreen Music Player, Customization, Airplay)
**(store)** are tags, not features; the list replaces them.

### 8.4 Search terms (7)

Words from his post and site, picked for what people type: `Apple Music` · `Apple Music player`
**(site tagline)** · `Last.fm scrobbles` · `AirPlay` · `vinyl` · `equalizer` **(post)** ·
`listening rooms` **(site)**. Each under 30 characters; 10 unique words (limit 21).

### 8.5 Screenshots

His own captions **(post)** name the views to show: Press fullscreen ("my daytime go-to"), Ocean
fullscreen ("my nighttime go-to"), the 4-card Max layout, Mini, the web. Today: Press, a Now
Playing cover, the Cyber "V1" view. Which pictures to use is his call.

### 8.6 System requirements

The listing shows "Windows 10 version 0.0 or higher". He submitted Windows 10 as the minimum
(his word, 2026-12-02), so Windows 10 stays; only the "0.0" looks unset. The submission API has
no minimum-version field for an EXE app (checked 2026-12-02: the package, listings, properties
and availability modules). So the Store most likely shows "Windows 10 version 0.0" for every EXE
app, and Partner Center cannot change it.

**Decided (his call, 2026-12-02):** the listing's *Requirements* field (empty now) gets his line
**(site)**:

> Windows 11 (x64) [untested on W10 but it'd probably mostly work? Let me know, happy to fix it up]

**Blocked (2026-12-02):** the *Requirements* field takes hardware rows only, not text (§3.4), so
the line is not in the 1.5.2 draft. Where it goes instead is his call.

## 9. Change log

One row per change to the listing, with the numbers before and after.

| Date | Change | Before | After |
|---|---|---|---|
| 2026-12-02 (submitted) | 1.5.2; new short description, description, 12 features, 7 search terms (§8) | 5 page views, 2 installs, 40 % (month to ~27 Nov, §5.1) | read a month after it goes live |
