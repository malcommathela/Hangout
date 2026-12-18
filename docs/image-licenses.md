# Image sources and licences

Photography used by Holiday Hangout. No AI-generated imagery is used anywhere in the app.

## Method

Discovery started from Pinterest-indexed pins for themes such as cosy London cafés, friends playing board games, winter walks and gallery visits. A Pinterest pin is a reference, not a licence, so each selected photograph was **traced to its original creator page** and downloaded from that original source. Where the original source offers a licence permitting reuse (Pexels License: free to use, including commercially, no attribution required), the image is bundled locally (optimised to 1200px wide JPEGs in `frontend/public/images/seed/`). No Pinterest pages were scraped and no access controls were bypassed; if a pin couldn't be traced to a permissively licensed original, it was not used.

## Seed photography (`frontend/public/images/seed/`)

| File | Creator | Original source | Licence |
| --- | --- | --- | --- |
| `board-games.jpg` | Pavel Danilyuk | https://www.pexels.com/photo/a-group-of-people-playing-board-game-8111367/ | Pexels License (free to use) |
| `dinner.jpg` | Monstera Production | https://www.pexels.com/photo/cheerful-people-having-dinner-together-5876510/ | Pexels License (free to use) |
| `winter-walk.jpg` | Vitaly Gorbachev | https://www.pexels.com/photo/group-of-people-walking-across-a-snow-covered-park-15974628/ | Pexels License (free to use) |
| `gallery.jpg` | Fran Augusto | https://www.pexels.com/photo/visitors-observing-art-in-a-gallery-setting-33714764/ | Pexels License (free to use) |
| `photography.jpg` | Patrick Cristobal | https://www.pexels.com/photo/man-holding-camera-3045886/ | Pexels License (free to use) |
| `london-cafe.jpg` | Sergio Mendes | https://www.pexels.com/photo/cozy-london-cafe-with-coffee-in-blue-cup-28543481/ | Pexels License (free to use) |

Attribution is not required by the Pexels License, but is recorded here for provenance. Pexels License summary: https://www.pexels.com/license/

## Figma design assets (`frontend/public/images/*.png`, `brand.svg`)

The remaining photography (supper, coffee, walk, books, sketch, landing hero) and portraits/avators come from the supplied **Holiday Hangout Figma design file** itself (`frontend/public/images/`), i.e. the design assets provided with the project, used exactly as positioned in the design. They are not presented as independently licensed stock photography; if this project is ever published, confirm the Figma assets' rights with the design owner.

## Adding images

For each new image: record creator, original source URL, and licence here **before** adding the file; prefer original-creator sources with permissive licences (Pexels, Unsplash, Pixabay, Wikimedia Commons with a compatible CC licence); never bundle an image whose rights you can't verify.
