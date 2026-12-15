---
title: Archives
description: Analyze a sample from a password-protected zip or 7z without unpacking it yourself.
matches: "0.9.62"
---

Malware is usually shared in password-protected archives, so you never have to unpack a sample on your own machine. Give YEMU the zip or 7z as it is:

- The passwords in `[analysis].archive_passwords` (`infected`, `malware`, `virus`) are tried in order. If none fits, the Analyze page asks for the password, and the CLI takes `--password`.
- Zip (including WinZip AES, which MalwareBazaar uses) and 7z (including encrypted file names) are supported.
- You pick the file to run: the Analyze page lists what's inside, largest first, and the CLI needs `--member` when there's more than one file.
- Only that file is unpacked, when the analysis starts. Listing and unpacking run in the locked-down parser process, like every other parser of the sample. The file goes into a private folder under `<data>/unpacked/` with a cleaned-up name (its extension kept, since Windows needs it), at most 256 MB, and it's deleted when the analysis ends.
- The report says where the sample came from: "Unpacked from: payload.exe from sample.zip (zip, SHA-256 ...)", in the header, the Static tab, and the HTML and PDF reports.

Office documents, JARs and APKs are zip files too. YEMU only unpacks a zip whose name ends in `.zip` (and any 7z), so those run as they are. `yemu analyze --no-unpack` runs an archive itself.
