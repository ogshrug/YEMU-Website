---
title: Archives
description: Analyze a sample from a password-protected zip or 7z without unpacking it yourself.
matches: "0.9.78"
---

Malware is usually passed around in password-protected archives. Give YEMU the zip or 7z as it is, so you never have to unpack the sample on your own computer.

YEMU tries the usual passwords first: `infected`, `malware` and `virus` (you can change the list in `[analysis].archive_passwords`). If none of them works, the app asks you for one. On the command line, pass it with `--password`.

If there's more than one file inside, you choose which one to run. The app lists them with the largest first, and the command line takes `--member`.

Zip files with WinZip AES encryption work, which is what MalwareBazaar uses. So do 7z files that hide their file names.

## What happens to the file

Only the file you chose is unpacked, and only when the analysis starts. This happens in the same locked-down process that reads every sample. The file goes in a private folder under `<data>/unpacked/`, can be as big as `max_sample_mb` allows (1 GB by default), and is deleted when the analysis ends. Its name is cleaned up, but the extension stays because Windows needs it.

The report says which archive the sample came from, with the archive's SHA-256.

## Files that are secretly zips

Office documents, JARs and APKs are zip files too. YEMU leaves those alone and runs them as they are. It only opens a zip whose name ends in `.zip`, and any 7z. To run an archive itself, use `yemu analyze --no-unpack`.
