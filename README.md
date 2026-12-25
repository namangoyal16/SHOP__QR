# Shop QR Counter

Makes a UPI QR for a chosen account and amount. Installable, works offline.

## Host on GitHub Pages
1. Create a new repository (Pages on a free account needs it to be public).
2. Upload everything in this folder, keeping the `icons/` and `images/` folders. `index.html` must be at the top level.
3. Settings > Pages > Source: "Deploy from a branch", branch `main`, folder `/ (root)`. Save.
4. Open `https://<username>.github.io/<repository>/` on your phone.
5. Chrome menu > "Add to Home screen" or "Install app" (Safari: Share > Add to Home Screen).
6. Log in as admin, add accounts, and send Re 1 to each as a test.

## Notes
- Do not write your UPI IDs into the code. Add them in the app; they stay on your device.
- Anyone opening your link gets their own empty copy and cannot see your accounts.
- The admin login is fixed in `app.js` (ID plus a salted password hash). It is a counter lock, not strong security: the code is public, so a password can be guessed offline.
- Credit cards cannot be blocked by the QR itself. Use a personal bank-linked UPI ID, or turn card acceptance off with your payment provider.
- After editing files, raise the number in `shop-qr-v19` in `sw.js`.
