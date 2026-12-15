# Design

The site looks like a hazard sign, because YEMU runs real malware. Keep to this when you add a page.

- **Colour:** hazard amber `#ffb020` (amber-alert in the brand kit), ink `#121212` and white. Amber is a fill with ink text on it: the header, the top of the homepage and safety warnings. It's never text on white. In dark mode the header and the top of the homepage are ink instead, with an amber emu and button, so the switch is easy to see.
- **Type:** Overpass, drawn after American road signs, for everything. JetBrains Mono only for code, file names and checksums.
- **Shapes:** flat and square. No shadows, gradients that show, or boxes inside boxes. Use a table or plain text before a row of cards.
- **Pictures:** real screens of the current version. The homepage's report, the script and the points under it are one real run of `tests/e2e/dropper.sh`. When you replace one, replace all three.
- **Words:** short and plain. Say what YEMU can't do as clearly as what it can. No small capital labels above headings, no arrows on links, no numbers that only decorate.
- **Tokens:** every colour and font comes from `src/styles/tokens.css`.
