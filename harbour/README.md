# Harbour

A visual password shelf built with Next.js, React, and JavaScript.

The save, show, copy, edit, and delete flow follows the React password manager tutorial. The layout is different: each login is a card, and you can pin a reference photo so a Facebook login, a work app, or anything else is easy to spot.

## What you can do

- Create a master password and unlock the shelf
- Add, edit, and remove logins
- Attach a reference photo, which is resized before it is saved
- Search, and filter by Social, Apps, Work, Finance, or Other
- Show, hide, and copy a username or password
- Suggest a random password while filling the form

## Privacy

Logins stay in this browser. They are encrypted with AES-GCM before they are written to localStorage. The master password is never stored. If you forget it, the shelf cannot be opened. Clearing this site’s data deletes the vault.

This is a portfolio project for one browser on your own machine. It is not a replacement for a production password manager.

## Run

```bash
cd harbour
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
