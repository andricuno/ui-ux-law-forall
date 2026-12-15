# UX laws for all

Test the laws of UX on yourself. Each demo measures what you do. Then it shows your result next to what the law predicts. The examples come from fintech apps that people use today.

**Live site:** https://erlandsalim.github.io/ui-ux-law-forall/

Every page is in English and Bahasa Indonesia. Use the EN / ID switch, or add `?lang=id` to the URL.

## Laws

| Law | Demo | Status |
|---|---|---|
| Fitts's law | Tap test on a loan bill screen. Plots your taps against the law. | Ready |
| Hick's law | Pick a loan tenor from 2, 4 or 8 options. Plots your times against the law. | Ready |
| Jakob's law | Type a PIN on a phone keypad and a calculator keypad. Compares your times. | Ready |
| Miller's law | Remember a 12-digit virtual account number, in groups or as one block. | Ready |
| Von Restorff effect | Find a service on an e-wallet home screen, with and without a highlight. | Ready |
| Peak-end rule | Watch two progress bars and pick the one that felt shorter. | Ready |
| Doherty threshold | Rate how a balance check felt at 100, 400, 1000 and 2500 ms. | Ready |

## Run it

The site is plain HTML, CSS and JavaScript. It has no build step.

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

The live site uses GitHub Pages. It serves the `main` branch, root folder.

## Files

- `assets/tokens.css`: timing, easing and color tokens. They are the same as in [micro-interactions-library](https://github.com/erlandsalim/micro-interactions-library).
- `assets/site.css`: shared page styles.
- `assets/i18n.js`: the language switch. English text is in the HTML. Bahasa Indonesia text is in each page's `i18n.*.js` file.
- `laws/<law>/`: one folder for each law.

## Writing rules

- Write for people who are not designers. Use warm, plain words and stay to the point.
- Connect the sentences in a paragraph with real links such as "while", "so" and "because" (in Bahasa: "sebaliknya", "akibatnya", "walaupun"). Avoid short, choppy lines.
- Bahasa Indonesia uses "kamu", not "Anda".
- Give times in seconds ("0,6 detik") with an everyday comparison. Put formulas behind a "Show the formula" toggle.
- Write all text yourself. Do not copy text or figures from books or articles. Cite the source.
- Say what the law does not do. Each page has a "Limits" section.

## Privacy

The demos measure taps in the browser only. Nothing is sent or stored. The fonts are served from this site, so the pages make no requests to Google or any other third party.

## Sources

The selection of laws follows Jon Yablonski, *Laws of UX* (O'Reilly, 2020). Each page lists the research it uses.
