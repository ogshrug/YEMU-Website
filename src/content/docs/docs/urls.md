---
title: Analyze a URL
description: Fetch a URL, follow its redirects and downloads, and run what it delivers.
matches: "0.9.74"
---

Give `yemu analyze` a URL instead of a file (`yemu analyze https://...`), or paste one under the drop zone on the **Analyze** page and press **Fetch**. YEMU downloads it **from this computer**, through `[url].proxy` when you set one, so use a proxy or VPN when the site shouldn't see your address. Names are still looked up with this computer's DNS, even with a proxy; use a VPN if the lookup must stay private too. A download may take at most 15 minutes. Then:

- It follows HTTP redirects, the `Refresh` header, and on a page a meta refresh, a script that sets `location`, or a download link (a file ending in `.exe`, `.zip`, `.js`, `.lnk` and so on). Up to `[url].max_redirects` steps; a loop stops it.
- The file at the end is analyzed like a dropped one: a zip or 7z is opened, and you pick the file to run. A page that leads to no download is analyzed itself: the HTML file is scanned and run like any sample, and its title, password fields and links to downloads are in the report.
- Every step is checked: a URL or redirect that points at a private or local address (`127.0.0.1`, `10.x`, `192.168.x`, a name that resolves to one) is refused, so a URL can't be used to reach the host or its network.
- The report shows where the sample came from in its header, and each step (address, HTTP status, how it was reached, the certificate, the page's title) on the Static tab and in the HTML and PDF reports. A page with a password field is noted as a possible phishing page. Every URL, domain and address in the chain is checked against the abuse.ch lists.
- The downloaded copy is deleted when the analysis ends (on the Analyze page, when you choose another sample).
