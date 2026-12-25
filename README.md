# Sky of zmanim

https://garrywayland.github.io/sky-of-zmanim/

A 3D sky for learning the zmanim and kiddush hachodesh. Drag to look round, or point a phone at it. A home page with the live sky and the next zman opens onto the parts, and the colours follow the sun:

- The day: the twelve hours, then alos to chatzos halayla with the Gra and Magen Avraham side by side, clouds, height, how air bends sunlight, and the weather at netz.
- The month: the old moon, the molad, the new crescent, kiddush levana, the mazalos and more.
- Sugyos: bein hashmashos, forty mil, squaring the city, the date line, the poles, and the signal fires from Har HaZeisim.
- Court: a year in Beis Yaazek. Question two witnesses, with seven hours before nightfall, then declare the month or send them away. The rules are in `court.js`. The courtyard is modelled and rendered in Blender by `art/courtyard.py`.
- Rambam: every step of his sighting calculation (Kiddush HaChodesh 12-17) for any month from 4938 to 5900, a century of his verdicts against modern astronomy, and three misprints in 15:6.
- Quiz, and Look: a free view with real land at eight places, stars, planets, and your own camera or photo behind the sky.

Live weather comes from Open-Meteo (CC BY 4.0), with haze from Copernicus CAMS. It works wherever the page is hosted, except inside claude.ai, where pages can't call other sites and the reading has to be pasted in. Only a rounded location is sent.

Serve the whole folder; there is nothing to build. Checks: `node test.js` (the Rambam's own figures), `node zmanim-test.js`, `node weather-test.js`, `node court-test.js` (robots play the court, and careful play has to win), and `node page-test.js`, which clicks through the whole page and needs Playwright.

The Kotel plaza is modelled from its general layout, not surveyed: `art/kotel.py` renders it in Blender, `art/kotel-pack.py` turns that into `views/kotel.js`, and the page lights it by the hour. Star data is from d3-celestial (BSD licence, kept in `sky-data.js`). The land contains modified Copernicus Sentinel data (2024-2025), with heights from Mapzen terrain tiles (SRTM, courtesy of the U.S. Geological Survey). Coastlines are from Natural Earth. Time zones for typed places are from @photostructure/tz-lookup (CC0). For learning, not for practice.
