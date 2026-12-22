---
title: Analyze a URL
description: Fetch a URL, follow its redirects and downloads, and run what it delivers.
matches: "0.9.75"
---

Give `yemu analyze` a link instead of a file, or paste one under the drop zone on the **Analyze** page and press **Fetch**.

**The download comes from your computer**, so the site sees your address. If you don't want that, set `[url].proxy` or use a VPN. A proxy hides your address from the site, but your computer's DNS still looks up the name. Use a VPN if that has to stay private too.

## What YEMU does with the link

It follows redirects the way a browser does, including pages that send you on with a refresh or a script, and pages with a download link to something like an `.exe`, `.zip`, `.js` or `.lnk`. It stops after `[url].max_redirects` steps, or 15 minutes.

Whatever is at the end gets analyzed like a file you dropped in. If it's a zip or 7z, you pick the file to run. If the page doesn't lead to a download, YEMU runs the page itself, and the report has its title, password fields and download links.

Links to private or local addresses such as `127.0.0.1` or `192.168.x` are refused, and so are redirects and names that lead to one. That way a link can't be used to reach your computer or your network.

## In the report

The Static tab shows each step: the address, the HTTP status, the certificate and the page's title. A page with a password field is marked as possible phishing. Every address along the way is checked against the abuse.ch lists.

YEMU deletes the downloaded file when the analysis ends. On the Analyze page it's kept until you choose another sample.
