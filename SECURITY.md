# Security Policy

## Supported Versions

SBVC has no numbered releases. Only the latest version on the `main` branch is supported with security fixes.

| Version | Supported |
| --- | --- |
| Latest `main` | Yes |
| Older copies | No — please update |

## Reporting a Vulnerability

Please **do not** open a public issue for a security problem.

1. Report it privately with GitHub: [**Report a vulnerability**](https://github.com/Mejez6603/SBVC-NEW/security/advisories/new) (also on the repository's **Security** tab). You need a GitHub account, and only you and the maintainers see the report.
   - **No account, or the button is missing?** Use the **Report / Message** form on the [About page](https://sbvc-new.vercel.app/about). It is emailed to the maintainer through Web3Forms. Add your email if you want a reply.
2. Include what you found, the steps to reproduce it, the browser and Windows version, and the possible impact. Screenshots or a short video help.
3. We will acknowledge your report as soon as we can, keep you updated while we investigate, and credit you in the fix if you wish.

Please give us reasonable time to fix the problem before telling anyone else.

## What SBVC Already Does

- **No accounts.** Slides, notes and settings stay in your browser's `localStorage` on your own computer. Only a lesson you choose to **Save online** is sent to the shared Firebase database.
- **Online lesson rules.** [`firestore.rules`](firestore.rules) is enforced by the database itself: anyone can read and add lessons; changing one needs its edit code (only the code's fingerprint is compared, and nobody can read the key records from the website); each change must add a history entry that cannot be changed or deleted; the website cannot delete anything; sizes are limited. A downloaded lesson is treated as untrusted and goes through the same checks as an imported file.
- **Security headers on the online site.** `vercel.json` sends a Content-Security-Policy (only the site's own script files may run; the only outside web requests allowed by it go to the Live mode broker, the Web3Forms message service, the Metered relay service and the Firestore lesson database), plus X-Frame-Options, X-Content-Type-Options, Referrer-Policy and Permissions-Policy (camera, microphone, location, payment and USB are off). The local `START.bat` server does not send them.
- **Report / Message form.** Only what the visitor types (type, message, optional name and email) plus the browser type is sent, over HTTPS, to Web3Forms, which emails it to the maintainer. Slides and other saved data are not sent. The access key in `about.html` is meant to be public; someone who copies it could send unwanted messages.
- **Local libraries only.** PeerJS, PptxGenJS and JSZip are stored in `js/vendor/` with SHA-256 checksums; nothing is loaded from a CDN, so a compromised CDN cannot run code in the site.
- **Live mode safeguards.** Peer-to-peer (WebRTC) connections, host approval for every guest, view / control / edit roles, host controls (kick, block, change role), a restore point, an activity log, strict checking of every message received (allowed keys only, size limits, no scripts or outside web addresses, pictures limited to safe types) and rate limits.
- **Safe imports.** Imported `.sbvc.json` and `.pptx` files are checked first: SBVC slides only, limits on slide / element counts and file size, no scripts or outside web links, and only png / jpg / webp / gif pictures. A zip-bomb guard protects `.pptx` import.
- **Checked restores.** A backup file is checked before it is restored: only SBVC's own settings, no scripts or outside web links, only safe pictures and video / audio files. Live mode keys are never put in a backup. A backup is not encrypted, so keep it as private as your notes.
- **Safe chat files.** Only a short list of document types up to 1 MB, and pictures shrunk before sending.

## Known Limits

- Online lessons need no sign-in, so anyone (including a bot) can **add** lessons: spam, offensive content or using up the free daily limits is possible. The owner removes entries in the Firebase console. Firebase App Check or sign-in would reduce this and is not set up.
- Names and churches in online lessons are typed by users and not verified. Anyone who has a lesson's edit code can change it; older versions stay in its history. The latest code used is kept in the hidden key record, which the project owner can see in the console.
- The Firebase web API key and project ID are visible in `js/lessons.js`. This is normal for Firebase; the rules protect the data.
- Live mode uses the free PeerJS broker (`0.peerjs.com`) to introduce two computers. It never sees slides or chat, but it does see that a connection was requested.
- A Google STUN server (`stun.l.google.com`) helps each computer find a direct route; it sees the computer's IP address.
- If a relay is set up (`RELAY` in `js/live.js`, Metered TURN) and two computers cannot connect directly, their encrypted data passes through it. The relay sees IP addresses and the amount of data, not the contents. Its credential API key is visible in the site's code: the provider says it is safe for web pages, but someone who copies it could use up the relay allowance. The account's secret key must never be put in the site.
- Anyone who has the Live key can **ask** to join; the host decides. Keep keys private and end the session when finished.
- The local server (`tools/serve.ps1`) is meant for use on your own computer. Do not expose it to the internet.
- `.pptx` import is best effort and not a full PowerPoint parser.

## Safe Use Tips

- Use a new Live key for every session and never post it publicly.
- Give guests the lowest role they need (view or control, not edit).
- Download SBVC only from the official repository.
- Keep your browser up to date.
