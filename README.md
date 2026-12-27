# Dread Delvers

A dark fantasy idle action RPG in pixel art, played in the browser. One hero fights through three zones to a boss by rules you write, or you take over and fight by hand.

This is an early demo: Cinder Heath, Gallows Wood, the Flooded Crypt and the Bell Tower, two heroes, three mercenaries. Up to four players can share a room.

## Play
Open the game's page. On a phone, turn on "I fight" for a stick and buttons. On a computer, click to walk and attack, or use WASD, the number keys for skills, and Space to dodge.

The game saves in your browser, for this site only. Settings has **Copy save** and **Load a save** to keep a hero or move it to another device.

## Play together
Open a room with the button beside the map and send friends the code. The host's browser runs the monsters, and the browsers talk to each other directly, so players in a room can see each other's internet address. The free [PeerJS](https://peerjs.com) service only introduces them. The room lasts as long as the host keeps the game open.

## Run it yourself
There is no build step. Serve this folder with any web server, for example `python3 -m http.server`, and open the page.

- `numbers.js` has every number and `names.js` every text
- `sim.js` holds the rules of the game, `maps.js` builds the zones
- `draw.js`, `terrain.js` and `sprites.js` draw it, `ui.js` holds the menus

## Credits
- Interface icons (`icons.js`) are pixel versions of icons from [game-icons.net](https://game-icons.net) by Lorc, Delapouite and contributors, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- Fonts: Jersey 15 and Atkinson Hyperlegible Next, from Google Fonts, SIL Open Font License
- [PeerJS](https://github.com/peers/peerjs) 1.5.5 (`lib/`), MIT License
- Everything else, including the pixel art in `art/`, was made for this game
