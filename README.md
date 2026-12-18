# IDOL PINGUIN — Babylon.js 3D Title Menu Demo

This branch contains a new, menu-only build. It is not copied from the master game UI or a starter template.

## Start

Requirements: Node.js 22+ and npm.

```bash
npm install
npm start
```

Open http://127.0.0.1:8000/.

## Included

- Babylon.js 5.19.0 WebGL campus scene built for this menu: Komputek School facade, clock tower, courtyard, sakura trees, lighting and drifting petals.
- An original title-screen layout based on the supplied reference: title mark, seven left-side menu actions, Chapter 01 card, story panel, five character cards, keyboard guide and runtime status strip.
- Real .vrm import through babylon-vrm-loader 2.0.0. Select LOAD VRM on a character card to load its local model into the 3D stage.
- No Three.js, no CDN, no generated humanoid primitives and no fake avatar fallback.

## Character models

The five canonical character identities are not assigned generic models automatically. Each slot starts empty until a local VRM 0.x file is selected on its card. The file is loaded in your browser and is not uploaded to a server. Verify each model's identity and license before treating it as a canonical character.

The selected Babylon VRM loader supports VRM 0.x. VRM 1.0 files are not claimed to be supported.

## Scope

This branch is intentionally limited to the title menu and its 3D campus stage. Buttons demonstrate menu selection; story gameplay, save data, gallery, settings panels, credits pages and exit handling are not implemented here.
