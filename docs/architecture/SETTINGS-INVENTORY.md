---
status: guide
desk_test: none
sources: []
updated: 2026-11-04
---
# Every control in DeetsMusic

The full catalogue: every setting, menu item, group and folder, and what each one does.
**Bold** marks the default.

For how the settings are stored, which module owns each one, and how to add a new row, see
[SETTINGS.md](SETTINGS.md).

---

## Where a control lives

DeetsMusic puts each control in one place — unless a title-bar panel and the Settings card serve
two different moments. **Sound** and **Sleep** are the only such pair (2026-09-18): the panel has
every control because you set them while you listen, and the Settings card has the same
preferences because that is where you look when you are not listening. There is only ever one
stored value behind both.

| Place | What it holds |
|---|---|
| **The title menu** (click **DeetsMusic**) | The fast switches you use many times a day: the theme, the skin, the window size, your accounts |
| **The title bar buttons** | Live actions: the listening room, Sound, the sleep timer, the volume, AirPlay |
| **The Settings card** | Every preference |
| **A right-click menu** | Verbs that act on the row under the pointer: play it, add it, go to it |
| **A card header** | How that one card sorts and filters. It is the card's own state, not a preference |
| **The Compass** (Ctrl+Space) | A search bar that reaches all of the above |

---

## The title menu

Click **DeetsMusic** in the title bar.

### Theme
**Lilac** (light, purple and mint) · **Green** (light, green and fern) · **Sepia** (light,
parchment and terracotta) · **Moonlight** (dark, slate and moon white) · **Black & Yellow**
(dark) · **Black & Red** (dark).

### Skin
**Press** — a print shop: ink on paper, square corners. The cover can become a record.
**Ocean** — cards on rolling waves, with a serif.
**Glass** — frosted panels over a soft glow.
**Cyber** — lightning behind the cards, machined type.

### Surface
The window size and what it holds. The label's own size is the preview.

| Choice | What you get |
|---|---|
| **Mini** | A small window: Now Playing and one card |
| **Player** | The player alone: Now Playing only |
| **Midi** | The tall window: Now Playing and two cards |
| **Max** | The wide window: the stage, the queue, and four cards |

### Settings…
Summons the Settings card into a slot.

### Account
**Apple Music** — sign in or out. **Last.fm** — connect or disconnect.

---

## The title bar buttons

### Go anywhere (Ctrl+Space)
The Compass bar. Type to reach any card, any setting, a transport verb, or anything in your
library. See [COMPASS-TERMS.md](../features/COMPASS-TERMS.md) for every word it answers to.

### Listening room
Listen with friends over an 8-character code.

| Control | What it does |
|---|---|
| Your name | The name the other members see. Empty: you join as *Listener*, or *Host* for a room you start |
| Start a room | Makes a room and gives you its code |
| Join | Joins the room whose code you type |
| Copy code · Copy invite link | Shares the room |
| The member list | Everyone in the room. The host can **Remove** a member |
| **Guests may** | Five permissions, each **Everyone** or **Host only**: Play · Skip · Seek · Add songs · Reorder. Your last choice is the default for your next room |
| End room / Leave room | Ends it if you are the host, leaves it if you are a guest |

Pause is never taken away from a guest. Under **Host only** it stops that guest's own app instead.

### Sound
Two tabs. Every effect is **off** until you turn it on. Everything here is also in
Settings › Sound, except the curve, the presets and the two Clear actions.

**Equalizer tab**

| Control | What it does | Choices |
|---|---|---|
| Equalizer | Turns the equalizer on or off | on / **off** |
| The presets | A built-in curve, one you saved, or Custom | **Flat** |
| The curve | Ten bands, as **Sliders** or as dots on a curve | **Sliders** / Dots |
| Reset | Puts every band back to 0 dB. Undo is offered for a moment | — |
| Avoid distortion | How a boost is kept from clipping | **Limiter** / When needed / Always / By hand |
| Lower the song by | The amount for *By hand*, in dB | −24…+6, **0** |
| Remember each output | Headphones, speakers and AirPlay speakers each keep their own preset | **On** / Off |
| Match loudness | Under the Equalizer (SOUND.md § 11a-1). Plays every song at about the same loudness. A song is measured the first time you hear most of it | on / **off** |
| Play songs at | In *How Match loudness works*. How loud songs are made. Standard is Apple's Sound Check level | Standard / **Louder** / Quieter |
| Keep albums together | An album played in order moves by one amount, so a quiet song stays quiet | **On** / Off |

**Adaptive sound tab** — hidden since 2026-09-25 (SOUND.md §11a): only a DevTools flag shows it.

| Control | What it does | Choices |
|---|---|---|
| Adaptive sound | The switch over the two parts below | on / **off** |
| Fuller at low volume | Adds bass and a little treble as you turn down. Gentle adds half as much as Full | Off / **Gentle** / Full |
| Headphone crossfeed | Mixes a little of each side into the other, as speakers in a room do | **Auto** / Always / Off |
| Follow the volume of | What *Fuller at low volume* watches | **App + Windows** / App only |
| Blend amount | How much crossfeed | Light / **Medium** / Strong |
| The review question | When to ask whether the effects are worth keeping | **7 days** / 14 days / 3 days / Never |

Turning **Adaptive sound** on does not turn its parts on. Each part has its own switch.

### Sleep timer
Music pauses when the timer runs out. The last three rows are also in Settings › Sleep.

| Control | What it does | Choices |
|---|---|---|
| The dial | Turn it to set the minutes | — |
| Off | Turns the timer off | — |
| End of song | Pauses when this song ends | — |
| End of Queue | Pauses when the queue runs out | — |
| Wind down | Over these last minutes the volume sinks to nothing, then the music pauses | **5 min**, or 0 for a plain pause |
| Play out song | The time runs out mid-song: the song finishes first | on / **off** |
| Every day | A sleep time that arms itself daily. It pauses only if music is playing then | **Off** / Sunset / a set time (**10:00 PM**) |

### Volume
The slider, and **Mute**. Mini and Midi show it as a small pill; in Max, Settings › Window ›
*Shrink volume bar* makes it one.

### AirPlay ("Play on")
**This computer** · each speaker found · **Last used** · **Scan for speakers** ·
**Windows permission** when Windows is blocking the scan.

---

## The Settings card

Twenty-six sections (read 2026-10-14). **Tips** and **About** start open; the rest start folded.
Hold a section header to move it (Settings › Reset › *Row order* puts them back).
Open one at a row with the Compass, or from the **[Settings]** button on a notice.

**The quick panel.** The cog in the title bar opens a smaller panel with the common sections
behind nine squares: Apple Music (with AirPlay and the sign-in), Discord, Window (with Cards),
the look (Look schedule, Skin settings, Motion), help (Menus, hints and notices, Playback),
Connections, the fun things (Song of the Day, Friends), Updates and Bugs, and Reset. The rows
there are the same controls as here. The cog square opens all of Settings
([QUICK-SETTINGS.md](../features/QUICK-SETTINGS.md)).

Two sections name their groups with a sub-heading instead of splitting: **Window** (*Window* ·
*Window sizes* · *Growing and drilling*) and **Sound** (*Equalizer* · *Adaptive sound*).
A section shows nothing at all while every one of its rows is gated off — **Skin settings**
under the Cyber skin, which sets nothing of its own.

### Tips
Six short notes on the habits the app rewards — hover anything · right-click anything · drag
anything · click your way in · the title menu · close is not quit. Then **Show the tour again**,
which restarts the first-run walk.

### Window

**Window**

| Control | What it does | Choices |
|---|---|---|
| Close to tray | × hides the window. The tray icon opens it again | on / off |
| Tray icon opens | What a click on the tray icon pops | **Mini** / Player |
| Start with Windows | Starts in the tray when you sign in | on / off |
| Resize changes surface | A window made narrow or short becomes the surface that fits it. Off: it resizes inside the current surface | **on** / off |
| Shrink volume bar | The title bar volume is a small pill that grows when you click it. Max only: Mini and Midi always use the pill (since 2026-10-11) | on / **off** |
| Keep on top | The window stays above other windows. The title bar's pin keeps it on top for now and leaves this row as it is | Always / Player / **Off** |

**Window sizes**

| Control | What it does | Choices |
|---|---|---|
| Mini opens at | The window size Mini opens at. **Set current** saves the size it has now | **385 × 550** |
| Player opens at | The size for the player alone | **405 × 675** |
| Cover opens at | The size for the pin's Cover view, the album cover alone | **320 × 320** |
| Midi opens at | The size for Midi | **495 × 670** |
| Max opens at | The size for Max | **1100 × 950** |
| Max window when short | A Max window dragged shorter than the stage column can hold | **Becomes Midi** / Stops at floor |
| Layout for Max | How many content cards Max shows beside Now Playing and the Queue. 4 cards is the 2×2; 2 columns puts two tall cards side by side; 2 rows stacks two wide cards; 1 card shows one. Each count keeps its own cards; 2 columns and 2 rows share theirs | **4 cards** / 2 columns / 2 rows / 1 card |
| Now Playing and Queue in Max | Which side of the content cards Now Playing and the Queue sit on in Max. The cards keep their order on screen; the stage and the cards slide to their new places | **Left** / Right |
| Queue in the full player | In Max with the player full: which side of the cover the Queue sits on. The strip on the Queue's edge, and Queue in the side column's card picker, change this row too | **Left** / Right |
| Shade behind the title | In the full player with the controls under the cover: Text only puts a soft dark shade behind the title, artist and album, and the rest of the cover stays clear; Band puts a dark band across the cover's width. When the controls sit over the cover (a near-square card), the band shows with both | **Text only** / Band |
| Title under the cover | In the full player: On puts the title, artist and album in a row under the cover, the controls under them, and the close button above the cover's top-right corner (or beside it when the cover touches the top). The cover gets smaller by that row. The Shade row hides while it is on. Off: as before | On / **Off** |

**Growing and drilling**

| Control | What it does | Choices |
|---|---|---|
| Grow cards from edges | Click the gap beside a card to open it over its neighbor | **on** / off |
| Collapse on outside click | A click outside a grown card collapses it. Pin holds it open | on / **off** (since 2026-10-01) |
| Grown card on a new pick | Pick another card in a grown card's title | **Keeps size** / Collapses |
| Keep view when grown | A grow or collapse keeps the view you are in, or takes that size's own | **Keep** / Per size |
| Grow on album or artist | An album or artist that opens grows its card: over the card below in Max (*Vertical*) or over the whole window (*Full*); wider in Midi with either. Back off that level returns it. A grow already on screen is left alone | **Vertical** / Full / Off |
| Card on drill | Go to Album, a shelf tile, a playlist: where the new card opens | **In place** (Back returns) / Summon |
| Bring a card already open | The drilled card is already on screen: bring it to you, or leave it where it sits | on / **off** |
| Keep card places on restart | Each card comes back where you left it, also after a restart | on / **off** |

### Cards

Added 2026-10-10 ([HIDE-CARDS.md](../features/HIDE-CARDS.md)). Under the sub-heading *Cards in
the picker* (until 2026-10-17 *Enable / Disable these Cards:*), one toggle per card: on = the
card's name is in every slot's picker. A hidden card still opens from Ctrl+Space, its Ctrl
shortcut, a rule or a link. The quick panel shows this section under the Window icon.

| Control | What it does | Choices |
|---|---|---|
| Home · Library · Playlists · Search · History · Radio · Album Reviews · Rulez | Offer this card in the card picker. The last three everyday cards lock (*Keep three cards in the picker*). Rulez is offered in Max only | **on** / off |
| Rewind | The same. Your listening, ranked; it turns itself on once, at 50 plays | on / **off** (until 50 plays) |

Under the sub-heading *Cover load animations* (2026-10-17,
[UX-COVERUPS.md §7.12](UX-COVERUPS.md)), one toggle per card:

| Control | What it does | Choices |
|---|---|---|
| Library · Playlists · Home · Search · Queue · History · Rewind · Radio · Album Reviews | On: the card shows once its covers are in, in one smooth wave (at most 1.5 s; Search shows its words at once and fades each section's covers in). Off: it shows at once, and covers pop in as they load. The artist view and a drill follow the card they open in | **on** / off |

### Look schedule

| Control | What it does | Choices |
|---|---|---|
| Change look at | What moves the look between day and night | Sunrise and sunset / Set times / Windows mode / **Off** |
| Day look · Night look | The theme and skin for each half | **Lilac + Press** · **Black & Red + Ocean** |
| Day runs | The set times, when *Set times* is chosen | **07:00 → 19:00** |
| Offset Sunset/Sunrise | Minutes added to sunrise and sunset | **None**, ± minutes |
| Manual pick lasts | A theme or skin picked by hand | **Until next change** / For good |

### Motion

| Control | What it does | Choices |
|---|---|---|
| Reduce motion (2026-10-20) | Every transition becomes a fade or a cut; Fancy Glass, the three Animate rows, Fancy scrubber and Metal's cover change hold off (the rows keep your values). Always on, and locked, while Windows reduces motion | on / **off** |
| Animate look changes | Theme and skin changes play the launch animation | **on** / off |
| Animate card swaps | Cards move to their new places in the skin's own motion | **on** / off |
| Fancy scrubber | Each skin's own playhead: the Press nib, the Ocean float, the Glass lens, the charged bolt | **on** / off |
| Animate backgrounds | The moving backgrounds: the Ocean swell, the Glass aurora, the Cyber storm | **On** / Reduced / Off |
| If graphics fail | When the graphics card stops and the window draws in software. Save + tell: Reduce motion goes on and a Covers or Picture canvas shows Aurora until the card is back. When the card works again, the app restarts by itself while its window is hidden (between two songs if music plays), or a notice offers a restart. Tell only: no effects change; the restarts and notices only. Off: nothing | **Save + tell** / Tell only / Off |

Your Windows reduced-motion preference always wins over these.

### Skin settings

Each group shows only while its skin is the one you are using.

**Ocean only**

| Control | What it does | Choices |
|---|---|---|
| Card opacity | How solid the sunken cards are. Lower lets the swell show through | 0–100%, **80** |
| Album light | How strongly the album's color lights the sea. 0 is the plain sea; high lights the wave crests as neon and raises the glow from the deep | 0–100%, **80** |
| Draw card edges | The card edges break into grains of sand, or a soft glow | Sand / **Soft** |
| Sand width | How far the sand reaches into a card | 0–100%, **15** |

**Glass only**

| Control | What it does | Choices |
|---|---|---|
| Canvas | What shows behind the cards: the theme's aurora, the playing album's cover with the queue's next albums around it, or one picture you choose (COVER-WALLPAPER.md) | Aurora / **Covers** / Picture |
| Tiles | With Covers: how many covers sit around the playing one. One cover: it fills the window alone | **One cover** / Few (6) / Some (12) / Many (20) |
| Picture | With Picture: a menu of the pictures you chose before (by name), and Choose for a new one; a file dropped on the row works too. Right-click renames or deletes the picture in use (a rule that shows it stops) | a menu + an action (2026-09-27) |
| Diffusion | With Covers or Picture: softens the picture behind the cards. 0: sharp | 0–100%, **30** |
| Aurora color | With Covers or Picture: the aurora takes the colors of the picture under it, or keeps the theme's | **Cover** / Theme |
| Fancy Glass | A real blur behind each card, and the aurora drifts. Off: the frost is painted in, and it costs nothing to redraw | on / **off** |
| Canvas glow | How brightly the aurora glows | 0–100%, **40** |
| Dim canvas | Darkens the space between the cards | 0–100%, **10** |
| Backlight | The light behind each card, under its tint | 0–100%, **85** |
| Tint cards | How much theme color fills a card | 0–100%, **65** |

**Press and Cyber**

| Control | What it does | Choices |
|---|---|---|
| Album light | Press: how strongly the album's color lights the plate and the card edges. Cyber: how strongly its colors light the card edges and the lightning. 0 is the theme's own color. Each skin keeps its own value | 0–100%, **80** |
| Spin in new colors | A new album's color turns in around each card, clockwise. Off: it changes at once | **On** / Off |

**Press only**

| Control | What it does | Choices |
|---|---|---|
| Record player | The cover becomes a record that turns while music plays | **Spin** / Still / Off |
| Show record on | Where the record shows | Stage / Stage + card / **Everywhere** |
| Spin speed | Turns each minute — the four real record speeds | **16⅔** / 33⅓ / 45 / 78 |
| Show record plate | The ink shadow behind the record | on / **off** |

### Menus, hints and notices

| Control | What it does | Choices |
|---|---|---|
| Open menus on hover | Every dropdown opens on hover instead of click | on / **off** |
| Show hover hints | The themed box every hover hint appears in | **on** / off |
| Hints appear after | How long the pointer rests first. A song row waits longer | A moment / **A pause** / A while |
| Name songs on hover | The name box on a song row | **Always** / only when Cut off / Never |
| Show notices | Everything adds confirmations. Failures: only when an action could not do what it said. A failure always shows | **Everything** / Failures |
| Announcement toasts | Show a timed notice for new announcements when Show notices is Everything | **On** / Off |
| Go to opens | Where Go to Artist and Go to Album open. Where it fits: in place in the Library, in Search from the other cards. Library: the Library card, drilled, for a song or album you have (else Search). Search: the Search card, also from the Library | **Where it fits** / Search / Library |
| Compass closes on outside click | A click elsewhere closes the Ctrl+Space bar. It is an outside-click rule, which is why it sits here and not under Window | **on** / off |

### Home

| Control | What it does | Choices |
|---|---|---|
| Click a Home tile | What one click does on an album, playlist, artist or song tile | **Play** / Shuffle / Open |
| Double-click a Home tile | What a double-click does on the same tiles. An Open happens at once, and a second press then does this | **Play** / Shuffle / Open |
| Double-click wait | How long a click that plays or shuffles waits for a second press, when the double-click does something else. An Open never waits | 150 ms / **250 ms** / 350 ms / 500 ms |
| Hiding lasts | Right-click a Home tile › Hide takes it off the card | **Until cleared** / This session |
| Hidden tiles | **Clear** puts every hidden tile back. Playing one again also brings it back | — |

### Playback

| Control | What it does | Choices |
|---|---|---|
| Stream quality | Auto follows your network live | **Auto** / High / Low |
| Right Click > Play Now behavior | What right-click › Play Now starts | Song only / **Song and rest of list** |
| Dragging a Song into Now Playing behavior | Dragging a song onto Now Playing | **Keep Queue** / Replace it |
| Right Click > Add to Queue behavior | Where the right-click Add to Queue puts songs | **End of queue** (an existing install) / After added songs (a new install): below your added songs, above the rest of the list |
| Show where added songs land | The notice after a right-click Add to Queue, with the songs' positions in Up Next | **On** / Off |
| Play/Pause on Space | On: Space always plays or pauses, also after you click a button. Off: Space presses the button or row that has the focus. A text field always keeps Space | On / **Off** |
| Scroll over the Player for volume | The mouse wheel anywhere on Now Playing turns the volume up or down (a trackpad rises at most 40 % a second). Off: the wheel passes through. The title bar volume bar always takes the wheel | **On** / Off |
| Previous behavior for mid-list songs | What Previous may go back into | **The list** / only Played songs |
| Restore on launch | What comes back when the app opens | **Last song** (paused, with its queue) / Up Next only / Nothing |
| Clear the queue on launch | Up Next starts empty each time the app opens. The last song still comes back as Restore on launch says | On / **Off** |
| Let go of Apple after a pause | After a pause this long, other devices on your Apple ID can play. The next Play takes a moment longer. It lets go sooner when Apple's license would renew first | 5 min / **10 min** / 30 min / Never |
| Play a web when a list ends | A list that ends with Repeat off: a temporary web (1 day) from the album, or from the last song of any other list, plays next. Off: the list is loaded again at its first song, paused. Nothing in a room, after a station break-out, or while the sleep timer waits for an end | **On** / Off |
| Shuffle button stays on | The Shuffle button turns shuffle on until you press it again. Off: it shuffles Up Next once | **on** / off |
| Shuffle off plays | Press Shuffle off: the list goes on in its own order from the song playing. As shuffled: Up Next stays as it is | **In order** / As shuffled |
| Shuffle keeps picks | Where songs you queued by hand land | **First** / In place / Mixed |
| Shuffle with nothing currently playing behavior | Shuffle with nothing playing | **Library** / Nothing |
| Show the day in History | Each History row says Today, Yesterday or the date | on / **off** |
| Show play counts from Last.FM | Now Playing wears a badge with the song's Last.fm plays and listeners: both in the full player, plays on the Max card. A click opens the song's Last.fm page. The song rows of albums and playlists wear a pill with the plays. Off: Last.fm is not asked | **on** / off |
| Count a song's plays by | Last.fm counts each version of a title apart. Shown while the row above is on | **Largest version** / Exact title |
| Show artist info on the artist's page | An artist's page shows a box beside the photo: Last.fm's tags, the artist's plays and listeners, On tour, and a Last.fm link. On a narrow card the box folds under an *Artist Info* line. Off: Last.fm is not asked | **on** / off |
| Remember Artist filters | The pill on a Full artist page's Albums shelf shows all releases, or only albums, singles and EPs, live albums or compilations. On: the pick stays the same on the next artist (an artist with none of that kind shows All). Off: every artist page opens on All | **on** / off |
| Show album info on the album's page | An album's page shows a box beside the cover: Last.fm's tags, the album's plays and listeners, an About (Apple Music's short note on the album, else the first two sentences of its Last.fm wiki, by *Notes from*), and a Last.fm link. When Apple has a full note, a click on the About opens it. On a narrow card the box folds under an *Album Info* line. A right-click on the box can turn this off. Off: neither Last.fm nor Apple's notes are asked | **on** / off |
| Show song info on the song's page | Song Credits (a song's page) shows a box beside the cover: Last.fm's tags, the song's plays and listeners, About, and a Last.fm link. On a narrow card the box folds under a *Song Info* line. In Max a click on the plays shows them large. A right-click on the box can turn this off. Off: no box | **on** / off |
| Notes from | Where an About cell's words come from, on a song's or an album's page. *Apple and Last.fm*: the song's own note first, then its album's, Apple before Last.fm. *Apple only* / *Last.fm only*: that source alone, in the same order. *None*: no About | **Apple and Last.fm** / Apple only / Last.fm only / None |

### Sound

**The same controls are in the Sound panel in the title bar.** One stored value behind both, so
turning one moves the other. They are here as well because the card is where you look when you
are not listening — and because Ctrl+Space can only reach a setting the card has a row for.

**Equalizer**

| Control | What it does | Choices |
|---|---|---|
| Avoid distortion | How a boost is kept from clipping | **Limiter only** / When needed / Always / By hand |
| Lower the song by | The amount for *By hand*. A slider in half-decibel steps | −24…+6 dB, **0** |
| Remember each output | Headphones, speakers and AirPlay speakers each keep their own preset | **On** / Off |

**Match loudness** — back on its own since 2026-11-04 (SOUND.md § 11a-1).

| Control | What it does | Choices |
|---|---|---|
| Match loudness | Plays every song at about the same loudness. A song is measured the first time you hear most of it | on / **off** |
| Play songs at | How loud songs are made. Standard is Apple's Sound Check level | Standard / **Louder** / Quieter |
| Keep albums together | An album played in order moves by one amount, so a quiet song stays quiet | **On** / Off |

**Adaptive sound** — hidden since 2026-09-25 (SOUND.md §11a): only a DevTools flag shows these rows.

| Control | What it does | Choices |
|---|---|---|
| Follow the volume of | What *Fuller at low volume* watches | **App + Windows** / App only |
| Blend amount | How much crossfeed | Light / **Medium** / Strong |
| Ask to keep after | When to ask whether the effects are worth keeping | 3 days / **7 days** / 14 days / Never |

### Sleep

**The same controls are in the sleep panel in the title bar**, beside the dial. One stored value
behind both. The dial and the three live ends are only in the panel.

| Control | What it does | Choices |
|---|---|---|
| Sleep every day | A sleep time that arms itself daily. It pauses only if music is playing then | **Off** / Sunset / At a time |
| Sleep at | The time, when *At a time* is chosen. Quarter-hour steps | **10:00 PM** |
| Wind down | Over these last minutes the volume sinks to nothing, then the music pauses | **5 min**, or Off for a plain pause |
| Play out song | The time runs out mid-song: the song finishes first | on / **off** |

### AirPlay

| Control | What it does | Choices |
|---|---|---|
| Send to speaker | **DeetsMusic only**: the speaker plays your music and this PC goes quiet. **All PC sound**: every app's sound, and this PC keeps playing | **DeetsMusic only** / All PC sound |

### Apple Music

| Control | What it does | Choices |
|---|---|---|
| Add to Library and ♥ | Lets DeetsMusic write to your Apple Music library. It can never remove from it | on / off |
| Show ✓ on songs you have | The + on a song row becomes a ✓ when you already have the song | on / **off** |
| Export playlists | Offers **Export ▸ Apple Music** on playlists made here. DeetsMusic cannot rename, reorder or delete on Apple Music | **on** / off |
| Get songs from Apple copy | What **Apple Music ▸ Get New Songs** and the refresh offer bring into a playlist made here. **All missing**: every song the Apple copy has and the playlist lacks, so a song you removed comes back. **Only new**: only the songs added to the Apple copy since the last sync; a song you removed stays out | **All missing** / Only new |

### Last.fm

| Control | What it does | Choices |
|---|---|---|
| Scrobble plays | Sends each song to your Last.fm profile once you hear half of it, or 4 minutes | on / off |
| Show now playing | Your Last.fm profile shows the song while it plays | on / off |

### Sharing
Who can see what you play. A status line under the rows says what is shared now.

| Control | What it does | Choices |
|---|---|---|
| Share activity on DeetsMusic | The friends you added see the song, the artist and the cover while you listen. Only people whose code you added, and who added yours | **on** / off |
| Share activity on Discord | Your Discord profile reads "Listening to DeetsMusic" with the song under it. Needs the Discord app open on this PC, and its Activity Privacy switch on | on / **off** |
| Pause sharing for an hour | Stops every sharing row above at once, then turns them back on by itself. Your settings are kept. The row counts down; the button becomes **Resume** | Pause / Resume |

### Friends

| Control | What it does | Choices |
|---|---|---|
| Let friends listen along | A friend presses your box and hears what you hear, in a room only they can listen in; they cannot skip, seek or change the queue. You get one notice when somebody joins | **on** / off |
| Put my room code on my box | While you host a room, your friends' boxes carry its code so they can join it. The code is the only gate on a room | on / **off** |
| Your key | The key behind your friend code. Copy it to keep the same code on another PC. Anybody who has it can be you | **Copy my key** · **Paste a key** |

### Discord

| Control | What it does | Choices |
|---|---|---|
| Connect a Discord SOTD channel | One channel's webhook, used by Song of the Day. Anyone who has the link can post there. Paste the webhook link, then **Check**; then *Post as*, the name the posts carry | not connected |
| Let my profile invite people to my room | While you host a listening room, your Discord card carries a Listen Along button. The button holds the room code, so anyone who sees your profile can join | on / **off** |

### Playlists

| Control | What it does | Choices |
|---|---|---|
| Click a collection | What one click does on an album, playlist or artist in the Library, Playlists, Search and artist pages. For one type only, make a rule in Rulez | **Open** / Play / Shuffle |
| Double-click a collection | What a double-click does on the same items. An Open happens at once, and a second press then does this | **Play** / Shuffle / Open |
| Pinned Item double-click behavior | The verb a new album, playlist or artist pin starts with on a double-click | **Play** / Shuffle / Open |
| Pinned Item click behavior | The verb a new pin starts with. Change any pin with its own On Click row. Songs and stations are played on click | **Open** / Play / Shuffle |
| Show playlist counts | Fills in the song count on the overview. One small request per playlist, once | **on** / off |
| Refresh playlists by themselves | Re-reads a playlist when you open it, and once a day. Each playlist keeps its own setting | **on** / off |
| New playlist opens Search | Puts the Search card beside the new playlist, so adding songs is one card away | **On** / Never |
| Also when Playlists is the only card | Shows under *On*. In Mini, in Max with one card, and when Playlists fills the window, Search takes its place | on / **off** |
| Remove from Later list automatically | After a full play (as Rewind › Count a play at sets it) or a skip, the song leaves the Later list (Listen Later's playlist). A skip shows a toast with Undo. Played from List counts only plays started from that list | **Off** / Played from List / Played Anywhere |
| Cover while playing | For a song played from a playlist: the cover shown in Now Playing, in mini and in the tray panel | **Album** / Playlist |
| New cover | How a new playlist's cover starts. Letters and Note keep the theme you made it in | **Letters** / Mosaic / Note |
| Web reach | How far a playlist web goes. 1 reaches the artist's collaborators; each step reaches one circle further | 1 / **2** / 3 |
| Web size | Songs in a new web playlist | 25 / **50** / 100 |
| Web prefers songs | Familiar puts your songs first; Discover puts songs you don't have first | Familiar / Discover / **Mix** |
| Web genre chips filter | What a picked genre chip does to the seed artist's own songs | **All songs** / Keep 5 / Web only |
| Play a web from the song playing | A web whose seed is the song now playing plays when it is made, from any start. It replaces the queue (a rule can change how) | **On** / Off |
| Skip the song you just heard | Shown while the row above is on. Past 75% of the song (a rule can change the point), the web starts at its second song; below it, the song plays again from the start | **On** / Off |
| Web panel closes | How the web panel leaves when you press Make playlist | **Shrink to chip** / Pop out |

### Rewind

| Control | What it does | Choices |
|---|---|---|
| Count a play at | When a play counts as listened through | **90%** / End / Half or 4 min |
| Weekly Replay | A playlist of the past week's most-played songs, made on this weekday | **on**, **Mon** |
| Keep every Replay | Each week gets its own dated playlist in a Replay folder. Off: one playlist, replaced weekly | on / **off** |
| Today's time in | How the Rewind panel in the title bar shows the time you listened today: "134 mins" or "2 hrs 14 mins" | **Minutes** / Hours and minutes |

### Album Reviews

(The section was *Diary* until 2026-10-17.)

| Control | What it does | Choices |
|---|---|---|
| Rescale scores | When you change an album's scale, whether the scores on it move too. 7/10 becomes 3.5/5. **Ask** shows a notice with Rescale and Keep numbers | **Ask** / Always / Never |
| Grow on open | Album Reviews grows over the card beside it when an album opens: taller in Max, wider in Midi. Back collapses it | **New reviews** / Every review / Never |

### Song of the Day
Mark one song a day ([DeetsOTD.md](../integrations/DeetsOTD.md)).

| Control | What it does | Choices |
|---|---|---|
| Song of the Day | Mark one song a day. With no outlet set up it stays on this PC and posts nothing | **on** / Off |
| Suggest today's pick | Puts the song you played most today at the head of the Home shelf. You still choose | on / **off** |
| Day starts at | A song marked before this hour counts for the day before | Midnight / **5 AM** |
| Picks per day | At the limit, Mark becomes Replace Today's Pick | **1** / 2 / No limit |
| Post my picks | When a marked song goes out to the outlets you turned on | **Ask each time** / Right away / At a set time |
| Post at | Shown on *At a set time*. The time the day's picks go out; it always falls inside the day they belong to | **8 PM** |
| Where picks go | The one outlet a pick goes to. Set it up in Settings › Discord | the outlet |
| What has left this PC | Every post, newest first, with a Copy square | — |

### Connections

| Control | What it does | Choices |
|---|---|---|
| Agent control | Lets a command line or an AI app drive DeetsMusic on this PC. **Guide** opens the setup page | on / off |
| Agent changes settings | An agent changing these settings. Agents can never change this row itself | Allow / **Ask** / Off |
| Agents read play history | Lets a connected agent see what you played, when, and what you skipped | on / off |
| Agents use Album Reviews | Lets a connected agent read your album reviews and write notes, scores and dates in them. Only you can turn it on | on / **off** |
| Set up the DeetsMusic MCP (2026-10-11) | One line per AI app found on this PC with its state and *last used*; its button connects, disconnects, repairs, replaces a hand-made entry, or (Claude Desktop) opens the extension. **Refresh** looks again. No setting: the state is in each app's own file (MCP-INSTALL.md) | Connect / Disconnect / Repair / Replace / Install |
| Copy setup info | Copies the exact setup text for an AI app the list above does not connect | Claude Desktop / **Claude Code** / Cursor / Other (Full) / Other (Small) |
| The agent status line | Whether the bridge and the agent are running, and the port (the browser extension's line left v1, 2026-10-23) | — |

### Updates

| Control | What it does | Choices |
|---|---|---|
| Get updates | **Automatic** downloads in the background, then asks to restart. **Ask** asks before the download | **Automatic** / Ask / Off |
| After an update, show | **What's New card**: the update card opens on the first start after an update. **Updates panel**: the panel opens with What's new unfolded. **Nothing**: nothing opens. Either opens after a 1.X update that brings a new setting, or after a release the owner marked substantial (UPDATE-CARD.md §3.17). The same row sits in the Updates panel's What's new | **What's New card** / Updates panel / Nothing |
| Check for updates | **Check now** | — |
| Roll back | Pick an older version and **Install** it | — |

### Reset
One **Reset** button for each group. Each one asks first, and offers Undo after.

Look and feel › (Theme and skin · Look schedule · Motion · Skin settings) · Menus, hints and
notices · Window · Playback · Playlists · Sound · Sleep · Home · Rewind · Album Reviews · **Everything**.

The four Look and feel groups now match four real sections of the card (2026-09-18); the Reset
row keeps them together because you usually want the whole look back at once.

A group already at its defaults flashes *Default* instead. Not reset: Close to tray, Start with
Windows, the Apple Music and Last.fm consents, Agent changes settings, and Updates.

### Bugs
The version and **Copy** · **What went wrong** (Playback / Sign-in / Library or playlists /
AirPlay / Updates / Something else) · **Attach log** · **Send**: *Bug* or *Suggestion* ·
**App log**: Open folder, Copy · **My reports**, one row per report you sent (Open · Copy link ·
Close · Clear).

A suggestion never carries the log.

### About
The version, the Apple trademark notice, and what the app contacts.
- **Rate DeetsMusic** — **Microsoft Store** opens the Store's review box for DeetsMusic
  (`ms-windows-store://review/?ProductId=XPDDW9QCFV78N7`). The updates panel shows the same row
  at its bottom ([STORE.md](../ops/STORE.md) §7). Built 2026-12-02, for the release after 1.5.2.
- **Send usage counts** — **On** · Off. Sends anonymous counts once a day and once a week: how
  many installs are active, the version, the settings picked, and the errors. No ID, no songs,
  no place. A notice tells a user before the first report. *What is sent* › **Show** shows each
  report exactly ([USAGE-COUNTS.md](../features/USAGE-COUNTS.md)). Built, in the release after 0.27.0.

---

## Right-click menus

Right-click any row, tile or cover.

| Where | Items |
|---|---|
| **A song** (Library, Search, History, Rewind, Now Playing) | Play Now · Play Next · Add to Queue · Add to Playlist · Go to Artist · Go to Album · Song Credits · Start Station · Copy Link |
| **An album, artist or genre** | Play Now · Add to Queue · Add to Playlist · Go to Artist · Start Station · Copy Link |
| **A song in the Queue** | Play Now · Move to Top · Move to Bottom · Remove · Add to Playlist · Go to Artist · Go to Album · Start Station · Stop Station · Don't resume |
| **A playlist** | Play Now · Play Next · Add to Queue · Move to Folder · Remove from Folder · Generate Cover (Note / Mosaic) · Remove Cover · Import to Edit · Keep Playlist · Delete Playlist |
| **A song in a playlist** | The song items, and Remove from Playlist |
| **A folder** | Delete Folder |
| **A Home tile** | Play Now · Add to Queue · Open in Playlists · Hide (with Undo) |
| **A station** (Radio) | Play Now · Add to Queue · Copy Link |
| **The tray panel** | Add to Library · ♥ · Copy Link |
| **A card's title** | Grow · Fill · Collapse, and the card picker |
| **A text field** | Cut · Copy · Paste · Select All |

---

## The cards

| Card | What it is |
|---|---|
| **Now Playing** | The song, the cover, the transport. Always on screen |
| **Queue** | Up Next, and what played before |
| **Library** | Everything in your Apple Music library |
| **Search** | Your library and the Apple Music catalogue |
| **Playlists** | Your playlists and folders |
| **Home** | Three shelves of what to play next |
| **History** | What you played, newest first |
| **Radio** | Apple's stations |
| **Rewind** | Your listening, ranked. Off until you have 50 plays |
| **Settings** | This card |

### Card headers

**Library** — tabs **Songs** · **Albums** · **Artists** · **Genres**.

| Tab | Sort by |
|---|---|
| Songs | A–Z · Artist · Album · Release Date · Added Date · Length · Genre · Plays |
| Albums | Track Order · A–Z · Release Date · Added Date |
| Artists | A–Z · Song Count |
| Genres | A–Z · Song Count · Artist Count |

Song columns: # · Title · Artist · Album · Length · ♥ · Genre · Year · Plays.

**Playlists** — Playlists | Folders · A–Z | Added Date.
Inside a playlist: Playlist Order | A–Z | Artist | Songs.

**Radio** — Stations | Featured · A–Z.

**Search** — Artists · Songs · Albums · Playlists · Stations; Library | Apple Music.

---

## Playlist groups and folders

The Playlists card sorts everything into five fixed groups, in this order. Each one folds.

| Group | What is in it |
|---|---|
| **DeetsMusic Lists** | The playlists the app makes for you: Replay, Saved for the Right Day and Rulez Playlists, then, after a line, the webs (from 2026-11-01) |
| **Created Here** | Playlists you made in DeetsMusic. They stay on this PC until you export one |
| **Your Apple Playlists** | Your own playlists on Apple Music |
| **Apple Mixes** | Apple's personalised mixes — New Music Mix, Favourites Mix, and the rest |
| **Apple Replays** | Apple's yearly Replay playlists |
| **Saved from Apple Music** | Apple Music playlists you saved |

Below them are **your own folders**. Make one with **New… ▸ Folder**. A right-click gives
**Move to Folder**, **Remove from Folder** and **Delete Folder**.

A temporary web playlist carries **Temp | N days** and deletes itself that long after its last
play. Right-click › **Keep Playlist** makes it permanent.

---

## Glossary

Every word the app uses that is not plain English: what it means, and where you meet it.
Words in *italics* have their own entry.

| Term | What it means | Where it is |
|---|---|---|
| **Adaptive sound** | Three effects that follow what you are doing: *match loudness*, fuller at low volume, and *crossfeed*. One switch sits over all three | Sound panel › Adaptive sound |
| **AirPlay** | Apple's way of sending sound to a speaker over your network | The title bar; Settings › AirPlay |
| **Apple Mixes** | Apple's personalised mixes. Their names all end in "Mix" | Playlists card, a group in the *rail* |
| **Apple Replays** | Apple's yearly Replay playlists. Not the *weekly Replay* this app makes | Playlists card, a group in the *rail* |
| **Backlight** | The light behind a *Glass* card, under its *tint* | Settings › Skin settings (Glass only) |
| **Canvas** | The background behind the cards | Settings › Skin settings (Glass only) |
| **Card** | One panel of the app: Now Playing, Queue, Library, Search, Playlists, Home, History, Radio, Rewind, Settings. A *surface* holds one to four of them | Everywhere |
| **Chip** | A small button that carries a value, such as a genre in a *web* | The web panel; the Sound panel |
| **Collapse** | Put a *grown* card back to its normal size | A card's title menu, or a click outside it |
| **Compass** | The search bar under the title bar. It reaches every card, setting, verb and library item | Ctrl+Space, or the Go anywhere button |
| **Crossfeed** | Mixes a little of each stereo side into the other, as speakers in a room do. It makes headphones less tiring | Sound panel › Headphone crossfeed |
| **Drill** | Following a link deeper: Go to Album, a *shelf* tile, a playlist. Back returns you | Right-click menus; Settings › Window › Card on drill |
| **Equalizer** | Ten sliders that raise or lower parts of the sound | The Sound button in the title bar |
| **Fancy Glass** | The *Glass* skin's live blur. Off, the *frost* is painted in, which costs nothing to redraw | Settings › Skin settings (Glass only) |
| **Fill** | Grow a card over all four *slots* in *Max* | A card's title menu, or the gaps |
| **Folder** | A group of playlists you make yourself. Not one of the five fixed groups | Playlists card › New… ▸ Folder |
| **Frost** | The blurred or painted layer that makes a *Glass* card readable | The Glass skin |
| **Grow** | Open a card over its neighbor, from the gap beside it | The gaps; a card's title; Settings › Window |
| **Half** (split) | One pill cut in two. Each half is its own button | Settings rows; the Surface menu |
| **Hint** (hover hint) | The small themed box that appears when the pointer rests on a control | Everywhere; Settings › Menus, hints and notices |
| **Home** | A card with three shelves of what to play next. It makes no requests to Apple | The card picker |
| **Host** | The person who started a *room*. Only the host can end it, or set what guests may do | The Room panel |
| **LUFS** | The unit loudness is measured in. Apple's *Sound Check* level is −16 LUFS | Sound panel › Play songs at |
| **Created Here** | Playlists you made in DeetsMusic. They stay on this PC until you export one | Playlists card, under DeetsMusic Lists |
| **DeetsMusic Lists** | The playlists the app makes for you: Replay, Saved for the Right Day, Rulez Playlists and the webs | Playlists card, the first group |
| **Match loudness** | Plays every song at about the same loudness, so you do not reach for the volume | Sound panel › Adaptive sound |
| **Max** | The wide *surface*: the *stage*, the queue, and four cards | The Surface menu |
| **Midi** | The tall *surface*: Now Playing and two cards | The Surface menu |
| **Mini** | The small *surface*: Now Playing and one card | The Surface menu |
| **Mosaic** | A playlist cover built from the covers of its songs. It is never saved to disk | Right-click a playlist › Generate Cover |
| **Notice** | A short message that slides in, then leaves. A failure always shows one. Called a *toast* in the code and in TOASTS.md, never in the app | Everywhere; Settings › Menus, hints and notices › Show notices |
| **NP** | The old name for the **Player** *surface*, used until 2026-09-18. Typing it in the *Compass* still finds Player | — |
| **Pill** | A small rounded control that shows its current value. Click it for the next one | Settings rows; the panels |
| **Pin** | Hold a *grown* card open against an outside click | A grown card's header |
| **Player** | The *surface* that shows Now Playing alone, with no card beside it | The Surface menu |
| **Preset** | A saved *equalizer* curve: a built-in one, or one you saved | The Sound panel |
| **Rail** | The list of groups and folders down the side of the Playlists card | Playlists card |
| **Record player** | The *Press* skin's cover as a turning record | Settings › Skin settings (Press only) |
| **Replay** (weekly) | A playlist of the past week's most-played songs, made by this app. Not Apple's yearly *Apple Replays* | Settings › Rewind |
| **Rewind** | A card that ranks your listening. It offers itself once you have 50 plays | The card picker |
| **Room** (listening room) | Listening in step with other people, over an 8-character code | The title bar |
| **Sand** | The *Ocean* skin's card edges broken into grains | Settings › Skin settings (Ocean only) |
| **Scrobble** | Sending a song you heard to your Last.fm profile | Settings › Last.fm |
| **Scrubber** | The playhead you drag to move through a song | Now Playing; Settings › Motion |
| **Seed** | The artist, song or album a *web* is built from | The web panel |
| **Shelf** | A row of tiles that scrolls sideways | The Home card; artist views |
| **Skin** | The form of the app: type, corners, motion, texture. Press, Ocean, Glass or Cyber. A *theme* is the color; a skin is the shape | The title menu |
| **Slot** | A place on a *surface* where one card sits | Every surface |
| **Sound Check** | Apple's name for playing every song at one loudness. Our *match loudness* targets its level | Sound panel |
| **Stage** | The tall left column in *Max*: the big cover, Now Playing, and the queue | Max |
| **Station** | An endless stream of songs around a *seed*. Apple builds it | The Radio card; right-click › Start Station |
| **Summon** | Bring a card into a *slot* | The card pickers; Settings › Window › Card on drill |
| **Surface** | The window size and what it holds: *Mini*, *Player*, *Midi* or *Max* | The title menu |
| **Temp playlist** | A *web* playlist that deletes itself a set number of days after its last play. **Keep Playlist** makes it permanent | The web panel; right-click a playlist |
| **Theme** | The colors: Lilac, Green, Sepia, Moonlight, Black & Yellow, Black & Red. A *skin* is the shape; a theme is the color | The title menu |
| **Tile** | One cover-sized item on a *shelf* | Home; artist views |
| **Tint** | How much theme color fills a *Glass* card | Settings › Skin settings (Glass only) |
| **Toast** | The internal name for a *notice*. The app never shows this word | Code and docs only |
| **Tray** | The Windows notification area, by the clock. DeetsMusic can live there | Settings › Window |
| **Up Next** | The songs the queue will play after this one | The Queue card |
| **Web** (playlist web) | A playlist built from an artist and the people they work with, reaching out in steps | Playlists card › the web button |
| **Wind down** | The last minutes of the sleep timer, over which the volume sinks to nothing | The sleep panel |

---

## Index — find it by what you want to do

| I want to… | Go to |
|---|---|
| Change the colors | Title menu › Theme |
| Change the shape and texture | Title menu › Skin |
| Change the window size | Title menu › Surface, or drag the window edge |
| Set the size each view opens at | Settings › Window › *… opens at* |
| Keep the window above other windows | Settings › Window › Keep on top |
| Stop the app quitting when I close it | Settings › Window › Close to tray |
| Start the app with Windows | Settings › Window › Start with Windows |
| Make the app dark at night | Settings › Look schedule › Change look at |
| Turn the animation down | Settings › Motion › its four rows |
| Stop the hover boxes | Settings › Menus, hints and notices › Show hover hints |
| See fewer notices | Settings › Menus, hints and notices › Show notices |
| Open a card over its neighbor | Settings › Window › Grow cards from edges, then click a gap |
| Keep my cards where I left them | Settings › Window › Keep card places on restart |
| Change the sound | The Sound button in the title bar |
| Play to a speaker | The AirPlay button; Settings › AirPlay sets which sound it sends |
| Stop the music at bedtime | The sleep timer button |
| Listen with a friend | The listening room button |
| Change what Play Now plays | Settings › Playback › Right Click > Play Now behavior |
| Make Shuffle a mode that stays on | Settings › Playback › Shuffle button stays on |
| Bring back my last song at launch | Settings › Playback › Restore on launch |
| Let the app write to my Apple Music library | Settings › Apple Music › Add to Library and ♥ |
| Send my plays to Last.fm | Settings › Last.fm |
| Build a playlist from an artist's circle | Playlists card › the web button |
| Change how a new playlist's cover looks | Settings › Playlists › New cover |
| Save a song or album to hear another day | Right-click it › Listen Later |
| Take songs out of the Later list once I've heard them | Settings › Playlists › Remove from Later list automatically |
| Get a weekly playlist of what I played | Settings › Rewind › Weekly Replay |
| See my listening ranked | Settings › Cards › Rewind |
| Take a card out of the card picker | Settings › Cards, or right-click its name in the picker › Hide from picker |
| Let an AI app control the player | Settings › Connections › Agent control |
| Control when updates arrive | Settings › Updates › Get updates |
| Go back to an older version | Settings › Updates › Roll back |
| Put a setting back to its default | Settings › Reset |
| Report a problem | Settings › Bugs |
| Find any of the above by typing | Ctrl+Space, the *Compass* |
