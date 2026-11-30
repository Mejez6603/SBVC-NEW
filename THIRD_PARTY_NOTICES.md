# Third-Party Notices

SBVC's [MIT License](LICENSE) covers SBVC's own code. **It does not give any rights to other people's work** that is included with SBVC, such as libraries, fonts, Bible translations and hymns. Those keep their own owners and terms.

This file records what the project knows. It is not permission and not legal advice. Last reviewed: **2026-11-30**. If you own something here and have a concern, please [contact us](SUPPORT.md).

**Contents:** [Bible translations](#bible-translations) · [Hymns](#hymns) · [Code libraries](#code-libraries) · [Fonts](#fonts) · [Online services](#online-services)

## Bible translations

| Name in SBVC | Files | Rights |
| --- | --- | --- |
| **KJV** (King James Version) | `data/bible/kjv/` | Public domain in most of the world. **In the United Kingdom** the Crown holds rights to it, and printing and publishing are licensed ([background](https://en.wikipedia.org/wiki/King_James_Version#Copyright_status)). |
| **ADB1905** (Ang Dating Biblia, 1905) | `data/bible/adb/` | [Bible Gateway lists it](https://www.biblegateway.com/versions/Ang-Dating-Biblia-1905-ADB1905/) as public domain. We have not confirmed this with another source. |
| **TCB2015** (Tagalog) | `data/bible/tcb/` | **Not public domain as far as we know. Permission: not confirmed.** See below. |

### About TCB2015

Genesis 1:1 in these files matches **Ang Salita ng Dios (Tagalog Contemporary Bible)** as shown on [Bible Gateway](https://www.biblegateway.com/passage/?search=Genesis%201&version=ASND), which gives this notice:

> Ang Salita ng Dios (Tagalog Contemporary Bible) Copyright © 2009, 2011, 2014, 2015 by Biblica, Inc.®

Bible Gateway shows it as **all rights reserved**. Some wording in SBVC's files (for example Genesis 1:2) differs from that page, so the exact edition has not been identified. This project has **no record of permission** to include or share this text. We found no openly licensed version of it, but our search could not read Biblica's own websites.

**Do not copy or reuse the TCB2015 files** unless you have permission from the rights holder.

## Hymns

| Collection | File |
| --- | --- |
| 308 English hymns | `data/hymns/hymns-english.js` |
| 79 Tagalog hymns | `data/hymns/hymns-tagalog.js` |

The files hold titles, numbers and lyrics only. **The project has no record of where the collections came from, who wrote or translated each hymn, or permission to share them.**

- Many older hymns are in the public domain, but **some may still be protected by copyright**, including newer songs.
- A Tagalog translation can have its own copyright, even when the original hymn is old.
- Showing songs in a church service and publishing their lyrics on a website can need different permission.

Check a hymn's rights before you copy or share it. Each hymn still needs to be checked.

## Code libraries

Stored in [`js/vendor/`](js/vendor/), with their sources and checksums in [`js/vendor/README.txt`](js/vendor/README.txt). The copyright lines below were read from each project's current license page.

| Library | Used for | License | Copyright |
| --- | --- | --- | --- |
| [PeerJS](https://github.com/peers/peerjs/blob/master/LICENSE) 1.5.4 | Live mode | MIT | Copyright (c) 2015 Michelle Bu and Eric Zhang, http://peerjs.com |
| [PptxGenJS](https://github.com/gitbrent/PptxGenJS/blob/master/LICENSE) 3.12.0 | `.pptx` export | MIT | Copyright (c) 2015-2022 Brent Ely |
| [JSZip](https://github.com/Stuk/jszip/blob/main/LICENSE.markdown) 3.10.1 | `.pptx` import and backups | MIT or GPLv3; **SBVC uses it under MIT** | Copyright (c) 2009-2016 Stuart Knightley, David Duponchel, Franz Buchinger, António Afonso |

These built files also contain code from other open-source packages, which keep their own licenses:

- The JSZip file uses [pako](https://github.com/nodeca/pako) (MIT, as stated in JSZip's file header).
- The PeerJS file includes helper packages, such as ones for events, data packing and browser WebRTC differences. See [PeerJS's package list](https://github.com/peers/peerjs/blob/master/package.json).
- The PptxGenJS bundle includes JSZip. See [PptxGenJS's package list](https://github.com/gitbrent/PptxGenJS/blob/master/package.json).

The licenses of those helper packages have not each been reviewed.

### MIT License text

This applies to the MIT-licensed libraries above, each with its own copyright line:

```
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Fonts

The font files in [`fonts/`](fonts/) came from [Google Fonts](https://fonts.google.com) (Latin and Latin-extended parts only). The license and copyright lines below were read from the [Google Fonts repository](https://github.com/google/fonts).

License texts: [SIL Open Font License 1.1](https://openfontlicense.org/) · [Ubuntu Font Licence 1.0](https://ubuntu.com/legal/font-licence) · [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Copies of these texts are not yet stored in `fonts/`.

| Font | License | Copyright |
| --- | --- | --- |
| Anton | OFL 1.1 | Copyright 2020 The Anton Project Authors |
| Arvo | OFL 1.1 | Copyright 2010 Anton Koovit |
| Barlow | OFL 1.1 | Copyright 2017 The Barlow Project Authors |
| Bebas Neue | OFL 1.1 | Copyright 2019 The Bebas Neue Project Authors |
| Bitter | OFL 1.1 | Copyright 2011 The Bitter Project Authors |
| Caveat | OFL 1.1 | Copyright 2014 The Caveat Project Authors |
| Cinzel | OFL 1.1 | Copyright 2020 The Cinzel Project Authors |
| Comfortaa | OFL 1.1 | Copyright 2011 The Comfortaa Project Authors, with Reserved Font Name "Comfortaa" |
| Cormorant Garamond | OFL 1.1 | Copyright 2015 The Cormorant Project Authors |
| Dancing Script | OFL 1.1 | Copyright 2016 The Dancing Script Project Authors, with Reserved Font Name 'Dancing Script' |
| EB Garamond | OFL 1.1 | Copyright 2017 The EB Garamond Project Authors |
| Fredoka | OFL 1.1 | Copyright 2016 The Fredoka Project Authors |
| Great Vibes | OFL 1.1 | Copyright 2010 The Great Vibes Pro Project Authors |
| Inter | OFL 1.1 | Copyright 2016 The Inter Project Authors |
| JetBrains Mono | OFL 1.1 | Copyright 2020 The JetBrains Mono Project Authors |
| Jost | OFL 1.1 | Copyright 2020 The Jost Project Authors |
| Lato | OFL 1.1 | Copyright (c) 2011-2015 by tyPoland Lukasz Dziedzic, with Reserved Font Name "Lato" |
| Libre Baskerville | OFL 1.1 | Copyright 2012 The Libre Baskerville Project Authors |
| Literata | OFL 1.1 | Copyright 2017 The Literata Project Authors |
| Merriweather | OFL 1.1 | Copyright 2024 The Merriweather Project Authors, with Reserved Font Name "Merriweather" |
| Montserrat | OFL 1.1 | Copyright 2011 The Montserrat Project Authors |
| Noto Sans | OFL 1.1 | Copyright 2022 The Noto Project Authors |
| Nunito | OFL 1.1 | Copyright 2014 The Nunito Project Authors |
| Open Sans | OFL 1.1 | Copyright 2020 The Open Sans Project Authors |
| Oswald | OFL 1.1 | Copyright 2016 The Oswald Project Authors |
| Pacifico | OFL 1.1 | Copyright 2018 The Pacifico Project Authors |
| Playfair Display | OFL 1.1 | Copyright 2017 The Playfair Display Project Authors, with Reserved Font Name "Playfair Display" |
| Poppins | OFL 1.1 | Copyright 2020 The Poppins Project Authors |
| Quicksand | OFL 1.1 | Copyright 2019 The Quicksand Project Authors, with Reserved Font Name "Quicksand" |
| Raleway | OFL 1.1 | Copyright 2010 The Raleway Project Authors, with Reserved Font Name "Raleway" |
| Roboto | OFL 1.1 | Copyright 2011 The Roboto Project Authors |
| Roboto Mono | OFL 1.1 | Copyright 2015 The Roboto Mono Project Authors |
| Roboto Slab | Apache 2.0 | Copyright 2018 The Roboto Slab Project Authors |
| Source Code Pro | OFL 1.1 | © 2010 - 2020 Adobe Systems Incorporated, with Reserved Font Name 'Source' |
| Source Sans 3 | OFL 1.1 | © 2023 Adobe, with Reserved Font Name 'Source' |
| Space Mono | OFL 1.1 | Copyright 2016 The Space Mono Project Authors |
| Ubuntu | Ubuntu Font Licence 1.0 | Copyright 2011 Canonical Ltd. |
| Work Sans | OFL 1.1 | Copyright 2019 The Work Sans Project Authors |
| Zilla Slab | OFL 1.1 | Copyright 2017, The Mozilla Foundation |

**Futura** is not included. SBVC uses a copy installed on the computer if there is one, and Jost otherwise.

## Online services

SBVC connects to these services for some features. They are not part of SBVC's code, and each has its own terms and privacy policy.

| Service | Used for |
| --- | --- |
| [Vercel](https://vercel.com) | Hosting the online site |
| [Firebase Cloud Firestore](https://firebase.google.com) | Online lessons |
| [PeerJS broker](https://peerjs.com) | Introducing two computers in Live mode |
| Google STUN server | Finding a direct connection in Live mode |
| [Metered](https://www.metered.ca) | Relay for Live mode |
| [Web3Forms](https://web3forms.com) | The Report / Message form |

Online lessons are written and uploaded by users, who are responsible for having the right to share what they upload.

## Adding or changing something

If you add or change a library, font, Bible translation or hymn collection, record its source, owner and license here, and make sure SBVC is allowed to share it. See [Contributing](CONTRIBUTING.md).
