# SBVC – Show Bible Verse Controller

> Your Bible presentation assistant for church services and Bible studies — plain HTML, CSS and JavaScript. No build step, no Node.

**Open it online: <https://sbvc-new.vercel.app>**

**[User Guide (Wiki)](https://github.com/Mejez6603/SBVC-NEW/wiki)** · [Get Help](SUPPORT.md) · [Report a bug or share an idea](https://github.com/Mejez6603/SBVC-NEW/issues/new/choose)

> SBVC is still in **development and testing**. Try it before you rely on it in a service, and use **Backup** to keep a copy of your work.

![Bible controller with John 3:16 selected, English and Tagalog side by side](docs/images/bible.png)

## Contents

[Overview](#overview) · [Tour](#tour) · [Features](#features) · [Technologies](#technologies-used) · [Getting Started](#getting-started) · [Usage](#usage) · [Online Site](#online-site) · [Online Lessons](#online-lessons) · [Privacy and Security](#privacy-and-security) · [Project Structure](#project-structure) · [Changelog](#changelog) · [Troubleshooting](#troubleshooting) · [Help](#help-and-support) · [License](#license)

## Overview

SBVC lets an operator control what the congregation sees on a projector or second screen. The operator works in the **Controller** window; the audience sees only the clean **Presentation** window (`present.html`).

The two windows talk to each other through the browser's `localStorage` and `storage` events. Verses, hymns and slides are not uploaded to an SBVC server (there is no server code). Outside services are used by **Online lessons**, **Live mode** and the **Report / Message** form, when you use them. A tiny PowerShell web server (`tools/serve.ps1`) is included so the pages can be opened from `http://localhost`.

SBVC is the static (plain web files) version of an earlier Next.js project.

## Tour

### What the audience sees

Only the content: no menus and no buttons.

![Presentation window showing John 3:16](docs/images/present.png)

### Hymnals

Search the hymns, add them to the preset, then click the title or a verse to put it on the screen. Each card shows a small preview of how that part will look, and every hymn can have its own design. The **Video** tab plays video and audio files.

![Hymnals page with Amazing Grace, verse 1 selected](docs/images/hymnals.png)

### Preaching and PowerPoint

A slide editor with text, verse, shape and picture boxes, plus ready-made designs. The **PowerPoint** tab is the same editor with its own separate slides.

![Preaching slide editor with three sample slides](docs/images/preaching.png)

### Presenter View

Its own page in the top menu: a big view of what is **on the screen**, what comes **next**, and all your slides beside them. A switch picks **Preaching**, **PowerPoint** or **Hymnal**. The one on the screen is marked in red; click any slide or hymn verse to show it.

![Presenter View with slide 1 on the screen](docs/images/presenter.png)

### Fonts

43 font choices, in A–Z order, each shown in its own style.

<img src="docs/images/fonts.png" alt="Font menu showing each font name with a sample" width="350">

### Live mode

Share a key so a helper on another computer can join. The key in this picture is a placeholder.

![Local or Live panel](docs/images/live.png)

### About page

A short guide to the pages, steps, features and keys, with the Mission & Vision and the Report / Message form.

![About page](docs/images/about.png)

## Features

### Bible, hymns and slides

- **Bible controller** – book / chapter / verse lists, three translations (KJV, ADB1905, TCB2015); picking a verse scrolls the same verse into view in the other translation.
- **Bible search** – results are shown a page at a time (1 to 50 per page).
- **Hymnals** – search 313 English and 98 Tagalog hymns, build a preset of up to 15 and project them with their own styling. Each hymn can have its own design, colors, background and fonts, or all hymns can share one. Also plays video and audio files.
- **Preaching** – a PowerPoint-style editor: draggable slide thumbnails, text / verse / shape / picture boxes, text inside shapes, rich text (style only the words you select), picture cropping, undo / redo, copy / paste, multi-select. A Bible verse gets the largest text that fits its box (**Fit** does it again after changes), and **Enter** on a selected slide adds a new one.
- **PowerPoint tab** – a separate deck with the same editor, for introductions, announcements and other presentations.
- **Presenter View** – a page for the person presenting: what is on the screen, what is next and every slide (or the preset hymns), with Prev / Next, a slide size control and keyboard shortcuts. It also works when the editor page is closed.
- **Import / Export** – save a deck as an `.sbvc.json` file, or export / import a real **PowerPoint (`.pptx`)** file (best effort: text, shapes, pictures and backgrounds come across; animations, charts, SmartArt, videos and gradient-filled shapes do not).

### Look and style

- **30 designs and color schemes** – on the Bible, Hymnals, Preaching and PowerPoint pages, plus your own colors.
- **Customization** – fonts, sizes, colors, text alignment and positions, backgrounds (colors or your own pictures). Panel sections can be opened and closed.
- **43 font choices** – sans serif, slab serif, rounded, serif, headline, script / handwriting, monospaced and Futura style. *Futura* uses the copy installed on your computer; if there is none, the free lookalike Jost is shown.

### On the screen

- **Preview screen** – see what is on the projector at the top of the right-hand panel; the preview matches the projector's layout.
- **The screen stays put** – switching between the Bible, Hymnals, Preaching and PowerPoint pages does not change the projector; it changes only when you click a new verse, hymn line, video or slide (or press Clear).
- **Keyboard and clicker control** – arrow keys or Page Up / Page Down (what presentation clickers send) move to the next or previous Bible verse or hymn part, and Page Up / Down move the slide on the screen.
- **Smooth video** – while the Presentation window is open, it plays the video's sound, so changing controller pages does not pause the video. The **Now Playing** box (play / pause, position, volume, Stop) follows you between the controller pages. While the Presentation window plays, the small player hides its own picture to save work; watch the preview.
- **Safe projector screen** – text on the presentation window cannot be selected, dragged or right-clicked.

### Helping each other and keeping your work

- **Live mode** – share a session with a key so a helper can join remotely (peer-to-peer over WebRTC). Includes host approval, view / control / edit roles, host controls, a restore point, an activity log and a **live chat** (text, pictures and small files).
- **Remembers your work** – slides, notes and settings survive a refresh or closing the tab.
- **Backup and restore** – the **Backup** button saves everything (slides, pictures, styles, hymn list, notes and videos) to one file and brings it back.

### The website

- **Splash screen** – the Mejez Studio logo animation plays when the home page opens, then the **Open Control Panel** screen appears. Click or press a key to skip it.
- **Tab icon** – the white Mejez Studio signature on a clear background.
- **Link preview** – sending the site's address in apps that support previews (tested in Discord) shows a title, description and picture.
- **Report / Message** – a form on the About page for bugs, suggestions and messages.
- **Clean addresses** – the online site shows `/controller` instead of `/controller.html`.

## Technologies Used

| Area | Technology |
| --- | --- |
| Pages and styling | HTML5, CSS3 |
| Logic | Vanilla JavaScript (IIFE modules on `window.SBVC`) |
| Window-to-window sync | `localStorage` + `storage` events |
| Remote (Live) mode | [PeerJS](https://peerjs.com/) 1.5.4 (WebRTC) |
| `.pptx` export | [PptxGenJS](https://gitbrent.github.io/PptxGenJS/) 3.12.0 |
| `.pptx` import | [JSZip](https://stuk.github.io/jszip/) 3.10.1 |
| Online lessons database | [Firebase Cloud Firestore](https://firebase.google.com/docs/firestore) |
| Report / Message form | [Web3Forms](https://web3forms.com) |
| Live mode relay | [Metered](https://www.metered.ca/tools/openrelay/) TURN |
| Online hosting | [Vercel](https://vercel.com) |
| Local server | PowerShell `HttpListener` (`tools/serve.ps1`) |

The code libraries are stored in `js/vendor/` (with sizes and SHA-256 checksums in `js/vendor/README.txt`) and the fonts in `fonts/` — neither is loaded from a CDN.

## Getting Started

### Use it online

Go to <https://sbvc-new.vercel.app> and click **Open Control Panel**.

### Run it on your computer

You need:

- Windows with PowerShell (included with Windows 10 and later), **or** any other static web server
- A modern browser (Chrome, Edge or Firefox)

1. Download or clone the repository:
   ```powershell
   git clone https://github.com/Mejez6603/SBVC-NEW.git
   cd SBVC-NEW
   ```
2. Double-click **`START.bat`** (it starts the small server on port 8765).
3. Open <http://localhost:8765> in your browser and click **Open Control Panel**.

Not on Windows? Serve the folder with any static server instead, for example:

```bash
python -m http.server 8765
```

> The online site and the copy on your computer keep **separate** saved data. To move your work between them, use **Backup**.

## Usage

The [Wiki](https://github.com/Mejez6603/SBVC-NEW/wiki) has a page for each feature. The short version:

1. **Controller** (`controller.html`) – choose a book, chapter and verse.
2. **Presentation** (`present.html`) – click ▶ to open it, drag it to the projector or second monitor, then press <kbd>F</kbd> on that window for fullscreen.
3. **Hymnals** – search a hymn, click **Add**, pick it in the preset, then click the title or a verse.
4. **Preaching / PowerPoint** – build slides, then click **Present**. While presenting, you can use the **Presenter View** page (top menu, or the pop-out icon beside the Presenter View tab).
5. **Export / Import** – use the toolbar buttons; Export asks for an SBVC file or a PowerPoint file, Import asks *Add after my slides* or *Replace all my slides* (Ctrl+Z undoes a replace).
6. **Keys and clicker** – once something is on the screen, press → / ↓ / Page Down for the next verse or hymn part, ← / ↑ / Page Up for the previous one. It also works while the Presentation window is in front, as long as that page is open in the controller window. In Preaching and PowerPoint use Page Up / Down (the arrow keys edit slides there). In **Presenter View**: arrows, Page Up / Down or Space move, Home / End jump to the first or last, and F makes the Presentation window fullscreen.
7. **Backup** – click **Backup** (top right) before big changes or to move to another computer.
8. **Live mode** – click the **Local / Live** button at the top right. The host shares a key; the helper enters it to join. The host approves each person and chooses their role.

## Online Site

The online site is hosted on Vercel, which publishes it from this GitHub repository when changes are pushed.

| File | What it does |
| --- | --- |
| `vercel.json` | Security headers, and addresses without `.html` (`cleanUrls`) |
| `sitemap.xml`, `robots.txt` | Help search engines find the pages |
| `assets/preview.png` + tags at the top of each page | The link preview |

- **Live mode relay** (for computers on different networks): set up with a [Metered](https://www.metered.ca/tools/openrelay/) account in `RELAY` near the top of `js/live.js`; `vercel.json` allows that account's address.
  - The plan used now is a **500 MB trial** (see the Metered dashboard for usage and renewal). Metered says the relay stops until the next cycle when the limit is passed. Direct connections don't use it; pictures and files sent through the relay use it fastest.
  - To use another account, create a TURN credential and put your app name and that credential's **API key** in `RELAY`, then change the address in `vercel.json`. Never use the account's *secret key*. If someone misuses the key, replace the credential.
  - To check it, open **Local / Live** and click **Test connection**. It should say **Relay: working**.
- **If the web address changes,** update it in the preview tags of the pages, in `sitemap.xml` and in `robots.txt`.
- **Facebook / Messenger** can keep showing an old or empty preview. [Facebook's Sharing Debugger](https://developers.facebook.com/tools/debug/) can ask it to read the page again.
- **Report / Message setup:** the form is set up with a Web3Forms access key in `data-access-key` in `about.html`, so no email address is written in the site. To send the messages somewhere else, get a new key from Web3Forms with that address and replace it. It needs internet.

## Privacy and Security

- Your slides, notes and settings are saved in your own browser.
- **Live mode** uses the free PeerJS broker to introduce two computers. Slides and chat then go directly between them, or, when their networks do not allow that, through the Metered relay service (still encrypted). It also asks a Google server to help find the direct route. The other person may see your internet (IP) address, and these services see the addresses of the computers using them. Only share the key with people you trust.
- The **Report / Message** form sends what you type, with your browser type, through Web3Forms. Don't include passwords.
- **Online lessons** are public: anything saved online, including the preacher's and church's names, can be seen by anyone, and editors' names appear in the history. They are stored in Google's Firebase. Only share what you have permission to share.
- The online site sends security headers (including a Content-Security-Policy) that limit what the pages can load and connect to.

More in the [Security Policy](SECURITY.md).

## Online Lessons

On the Preaching page, **Save online** shares your lesson and **Online lessons** lists everyone's. You can search the list and sort it by recent changes, date saved, date preached, title, preacher or church; your choice is remembered.

- **Saving** asks for the title, preacher, full church name and church abbreviation (the date preached is optional). **Everyone who uses SBVC can see these and the slides.**
- **Edit code:** after the first save you get a code, shown only once. Anyone can open a lesson and save their own copy, but changing the original needs its code. Keep it safe, and give it only to people who may edit.
- **History:** each change records the editor's name and church, the time, what changed and an optional note. Older versions can be opened or restored. Names are typed by the editor and are not verified.
- **Edit notices:** the browser that first saved a lesson shows **Your lesson was edited** the next time SBVC is open and online. Press **Follow** to get notices for any lesson on another computer. There are no email alerts, and clearing browser data forgets what you follow.
- Saving and opening need the internet. Your slides still stay in your browser, so presenting does not.

### Database setup (site owner, once)

The lessons are in a Firebase **Cloud Firestore** database on the free Spark plan.

1. In the [Firebase console](https://console.firebase.google.com), open the project and **Firestore Database**.
2. Open the **Rules** tab, replace everything with the contents of [`firestore.rules`](firestore.rules), and press **Publish**. Until then the database refuses everything.
3. Do this again whenever `firestore.rules` changes: publishing the website does not update the rules.

The project ID and web API key are at the top of `js/lessons.js`.

**Looking after it:** only the console can delete. To remove a lesson, delete its document in `lessons` and in `lessonKeys`, plus the `history` entries under it. **Lost edit code:** in `lessonKeys`, open the lesson's document and set `hash` to the SHA-256 fingerprint (small letters) of a new code of 12 capital letters and numbers without dashes.

## Project Structure

```
SBVC-NEW/
├── index.html          Home page
├── controller.html     Bible controller
├── hymnals.html        Hymnals page
├── preaching.html      Preaching slide editor
├── powerpoint.html     PowerPoint slide editor (separate deck)
├── presenter.html      Presenter View page
├── present.html        Presentation window for the projector
├── about.html          About page and Report / Message form
├── START.bat           Starts the local server on port 8765
├── vercel.json         Security headers and clean addresses for the online site
├── firestore.rules     Security rules of the online lesson database
├── .github/            Issue forms and the pull request checklist
├── SUPPORT.md          Where to get help
├── THIRD_PARTY_NOTICES.md  Owners and licenses of libraries, fonts, Bible text and hymns
├── sitemap.xml         List of pages for search engines
├── robots.txt          Tells search engines where the sitemap is
├── UPDATE_LOG.txt      Change history and versions (plain text)
├── UPDATE_LOG.xlsx     The same history in Excel
├── css/
│   └── style.css
├── js/
│   ├── state.js        Shared state, the localStorage channel and the font list
│   ├── nav.js          Top menu, Backup and Live buttons
│   ├── backup.js       Back up everything / restore
│   ├── player.js       Video controls on every controller page
│   ├── controller.js   Bible controller logic
│   ├── hymnals.js      Hymnals logic
│   ├── preaching.js    Slide editor (used by Preaching and PowerPoint)
│   ├── slide.js, designs.js, designpanel.js, background.js, custompanel.js, preview.js
│   ├── present.js      Presentation window
│   ├── presenter.js    Presenter View page
│   ├── hymnlook.js     The design of each hymn
│   ├── live.js         Live mode, chat and security
│   ├── lessons.js      Online lessons: save, open, edit, history, notices
│   ├── pptx.js         .pptx export and import
│   ├── feedback.js     Report / Message form on the About page
│   ├── splash.js       Home page: splash screen and Open Control Panel
│   └── vendor/         PeerJS, PptxGenJS, JSZip (+ README with checksums)
├── fonts/              The fonts, saved locally (+ README)
├── assets/             Splash screen, browser tab icon and link preview picture
├── docs/images/        The pictures in this README
├── logs/               Bible text checking notes
├── data/
│   ├── bible/          kjv, adb, tcb (one file per book)
│   ├── hymns/          English and Tagalog hymns
│   └── books.js
└── tools/
    └── serve.ps1       Small local web server
```

**When changing the code:** put JavaScript in `js/` files, not inside the `.html` pages (no `<script>` blocks with code and no `onclick=` attributes). The online site's security policy in `vercel.json` blocks it, even though it would still work with `START.bat`. The same applies to loading anything from a new outside address: add it to the policy first. Keep the `.html` ending in links between pages, so they also work with `START.bat`.

## Packaging for Distribution

SBVC has no build step, so "packaging" is just copying the folder:

1. Make sure the folder contains the pages and the `css/`, `js/`, `data/`, `fonts/`, `assets/` and `tools/` folders.
2. Zip the **SBVC-NEW** folder (leave out the `.git` folder).
3. On the target computer, unzip it anywhere and double-click `START.bat`.

To host it online, upload the folder to a static host. `vercel.json` only works on Vercel; another host needs its own settings for the security headers and clean addresses. Browsers keep `localStorage` per address, so open the Controller and Presentation pages from the **same** address.

## Future Enhancements

Ideas, not built yet:

- Black screen and logo buttons.
- A warning when saving fails.
- Installing the online site and using it offline.
- Better `.pptx` import (gradient fills, tables as real tables, rotation values).
- More Bible translations and hymn collections.
- A launcher for macOS and Linux.
- More slide designs and transitions.

## Changelog

Current version: **v0.22.0** (2026-12-16). The full history, with a version for each day of work, is in [`UPDATE_LOG.txt`](UPDATE_LOG.txt) and, in Excel, [`UPDATE_LOG.xlsx`](UPDATE_LOG.xlsx). Highlights:

- **2026-12-13** – Hymn cards preview the design; each hymn can have its own design; Hymnal switch in Presenter View; Bible verses fit their box; Enter adds a new slide.
- **2026-12-08** – Presenter View became its own page in the top menu; the Bible chapter list no longer jumps.
- **2026-12-01 to 12-16** – More English and Tagalog hymns, Tagalog titles on two lines; KJV, Tagalog ADB and TCB text checks and fixes.
- **2026-11-30** – User guide wiki; issue forms and pull request checklist; support page; third-party notices.
- **2026-11-29** – Online lessons with edit codes, history and sorting; Hymnals Media Library shows loading status; fix for video pausing when changing pages.
- **2026-11-28** – Online addresses without `.html`; README updated with pictures.
- **2026-11-27** – More fonts, in A–Z menus with samples; fonts saved in the project; backup and restore; keyboard / clicker control; video controls on every page; video no longer pauses when changing pages; splash screen; new tab icon; link preview; security headers; sitemap; new About page with the Report / Message form; TCB Bible text updates.
- **2026-11-26** – The screen stays put when switching pages; Bible and Hymnals previews match the projector; KJV and TCB Bible text updates.
- **2026-11-25** – Designs on the Bible and Hymnals pages; paged Bible search; picture editing and text inside shapes; undo / redo; `.pptx` export and import; PowerPoint tab; Presenter View; Live mode with chat and security hardening; project documents; Bible text updates.
- **2026-11-24** – Preaching editor improvements, including styling part of a text; Bible text updates.

## System Requirements

- A recent version of Chrome, Edge or Firefox
- To run it on your own computer: Windows 10 or later (for `START.bat`), or any OS with a static web server
- Two displays (or a projector) recommended for the Presentation window
- **Run with `START.bat`:** internet is needed only for Online lessons, Live mode and the Report / Message form (fonts and libraries are included)
- **Online site:** needs internet

## Troubleshooting

| Problem | What to try |
| --- | --- |
| `START.bat` closes or the page does not open | Check that port 8765 is free, or run `tools\serve.ps1 -Port 9000` and open that port. |
| Presentation window does not update | Open the Controller and Presentation from the **same address** (both `localhost`, not one `127.0.0.1`). |
| Video sound breaks when changing pages | Open the Presentation window (the ▶ button). If it shows *Click here once...*, click that window once. The Now Playing box should say **Sound: Presentation window**. |
| A big or long video is slow to start | In the Media Library, a spinning circle with **Loading** or **Saving** means it is still working; **Ready** means it can play. A new file is first saved in the browser, so add large videos **before** the service and don't leave the page while it saves. After that it starts from the saved file. MP4 (H.264 video, AAC sound) at 1080p or lower is the easiest to play; 4K needs a much faster computer. |
| A file is marked in red, or only its sound can play | Red means this browser could not open it: it may be damaged or half copied, or in a format it doesn't support. Copy the file again or convert it to MP4 (H.264 video, AAC sound). |
| No video sound | Check the volume and speaker button in the Now Playing box. If there is a **Click to turn the sound back on** button, click it. |
| Clicker or arrow keys do nothing | Put a verse, hymn line or slide on the screen first, and keep that page open in the controller window. |
| Live mode cannot connect | Check both computers are online, the key is typed exactly, and the host has the Live panel open. Click **Test connection** on both. If it does not say **Relay: working**, the relay allowance may be used up (see *Online Site*). Some strict networks block it too. |
| **The online library refused this** | The database rules are not published (see *Online Lessons*), or the free daily limit or a lesson size limit was reached. |
| The edit code is not accepted | Check each character. Dashes and capital letters don't matter. A lost code can only be reset by the site owner. |
| A `.pptx` looks different after import | Import is best effort; fonts, animations, charts and gradient shapes may change. |
| The report message does not send | Check your internet, wait a little and try again. Your text stays in the box. |
| Everything looks reset | Check you are using the same browser and address as before. If browser data was cleared, restore from your **Backup** file. |

## Help and Support

- **How to use SBVC:** the [Wiki](https://github.com/Mejez6603/SBVC-NEW/wiki)
- **Where to ask:** [Support](SUPPORT.md)
- **Bugs, text corrections and ideas:** [open an issue](https://github.com/Mejez6603/SBVC-NEW/issues/new/choose), or use the form on the [About page](https://sbvc-new.vercel.app/about)
- **Security problems:** follow the [Security Policy](SECURITY.md), not a public issue

## Acknowledgment
- GOD
- [PeerJS](https://peerjs.com/), [PptxGenJS](https://gitbrent.github.io/PptxGenJS/) and [JSZip](https://stuk.github.io/jszip/) — the open-source libraries SBVC builds on.
- The developers of the many open-source libraries that made this project possible.
- The communities providing access to the digital Bible texts.
- Pastor Alberto M Mejes
- SBBC
- Mejez (Owner of SBVC and Current Main Developer of WEB SBVC version)
- Dean (First Creator of SBVC)
- Firelink
- Benz
- Ronigan
- Clod
- The original Next.js SBVC project this static version was converted from.
- The churches and volunteers who use and test SBVC.
- To my Dog and Cat 

## Contributing and Policies

- [How to Contribute](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security Policy](SECURITY.md)
- [Support](SUPPORT.md)

## License

SBVC's own code is released under the [MIT License](LICENSE).

**The MIT License does not cover other people's work** included with SBVC. Libraries, fonts, Bible translations and hymns have their own owners and terms, and permission for some of them is not yet confirmed. See [Third-Party Notices](THIRD_PARTY_NOTICES.md).

---

Mejez Studio
