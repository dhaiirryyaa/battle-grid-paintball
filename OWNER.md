# Battle Grid owner dashboard

Open /admin on the same site as the booking form. The dashboard is separate from the public navigation.

## Local setup

Use Node 24 or newer. Run `npm ci`, then `npm run dev`. The server creates the SQLite database at ~/.battle-grid/arena.sqlite. The first password setup generates a random temporary password in ~/.battle-grid/temporary-password.txt. Share it privately with the owner. The old owner key no longer works. Sign in at /admin and open Password to change it. Enter the current password and a new password of at least 12 characters twice. Changing it removes the temporary file and signs out other sessions. Sessions expire after eight hours or a server restart. Each new installation has a separate password unless you migrate the same database. Keep the database private.

## Daily use

- Requests start as Pending. Search by phone, name or reference. Click a status count or select a visit date to filter the list. The dashboard refreshes every 30 seconds.
- In Pricing choose RR Nagar or Electronic City. Review package names, durations or rounds, paintball counts, player rates and pod prices. Set the address, Google Maps link, displayed hours and daily start times. Save drafts with online bookings off. Turn on Accept online bookings and save when ready. Electronic City opens with four Profield packages and an initial copy of RR Nagar’s hours and start times. Pre-existing bookings belong to RR Nagar.
- In Offers & events choose a venue. Add an offer, event or tournament, enter the announcement and inclusive display dates in Bengaluru time, and save. Include the event time in Details. Active posts appear after venue selection. Offers accept one code per order and discount the full quote including ammo, rounded to whole rupees. Pausing stops new claims. Saved quotes remain payable at the original amount.
- Walk-ins blocks one start time on one date at one venue. Click the blocked time again to release it. Each start time accepts one confirmed group. A pending request alone does not block a slot. Opening the UPI QR holds it for up to 15 minutes. Other guests cannot start payment during that hold. A saved QR can still be used outside that window.
- Confirmed bookings with guest opt-in have a WhatsApp link. Review the draft and send it manually. It includes the venue, slot, reference and verified payment details. Call guests who did not opt in.
- Group minimums are 4 standard, 8 birthday and 12 corporate. RR Nagar accepts up to 12 players and Electronic City up to 20, with four extra pods per player. Ask guests to arrive 15 minutes early.
- In Bookings, use Archive transaction on a paid booking to move it to Transaction archive. Restore to bookings reverses this. Archiving leaves payment and slot status unchanged.

## Hosting

Run `npm test` and `npm run build`. Serve with `NODE_ENV=production npm start` behind HTTPS with the original Host header preserved. Use one Node process with a private persistent volume for BATTLE_GRID_DATA, outside any web root. The default listener is 127.0.0.1 on port 3000. Set HOST and PORT to suit the host. Set per-client request limits at the proxy. Keep database backups access-controlled and agree on a retention period for guest data. Only the venue operator should receive the production password. Do not deploy the development server or the static dist directory alone.

## Media

Choose Media, then the venue. Add a JPEG, PNG or WebP up to 10 MB or an MP4 up to 60 MB. Use H.264 MP4 for browser playback. For videos, pause on the desired preview frame. Give the upload a title and category and publish it. The gallery supports 100 uploads per venue. Choose homepage and gallery background videos from the library. Removing a selected video restores the default background.

Uploaded files are public through the website once published. Only upload material you have permission to share. Original gallery entries can be hidden and restored. Deleting an upload removes its library entry and requests file deletion after the update commits. Cached files may remain visible for up to five minutes. The hosted app uses the existing private Blob store. Local uploads live in the media subdirectory of BATTLE_GRID_DATA.

## Direct UPI payments

The default recipient is BattleGridPaintball at whydhairya@fam. Verify the recipient in a UPI app before sharing the site. In Payments, edit the UPI ID and payee, verify the destination, enter the current owner password and save. Saved settings override server defaults for both venues. Existing payment windows keep their original details until expiry. Previously saved QR images still point to their original recipient.

An optional reusable HTTPS link appears alongside direct UPI. Use only your provider's public checkout URL, never a secret key. If the provider supports them, {amount} and {ref} insert the full rupee amount and booking reference. Verify the final amount and reference manually. An external link does not report a successful payment to the site. Clear the URL and save to remove the option.

After submitting a request, guests select Show UPI QR. Returning guests can use Pay for booking with their reference and phone number. The QR and mobile link include the full saved quote in INR. The receiving app or bank can impose its own limits. No payment is verified automatically.

Check the actual incoming credit and transaction ID against the guest and full quote. Only then select Mark received under Bookings. Enter the 12-digit UPI reference. This records the payment, hides the QR on future requests and confirms the slot if available. If another group has taken the slot or the request was cancelled, it stays cancelled and needs a refund. If a paid slot is unavailable, issue a full refund manually through the original payment method. Cancelling a booking does not move money or invalidate a QR already saved.

## Optional Razorpay fallback

If the dashboard has no saved payment override, set BATTLE_GRID_UPI_ID to an empty string to use Razorpay for new requests instead. Existing Razorpay links stay on their previous payment flow.

Use the arena owner’s Razorpay account. Start with test keys. Set these server environment variables or create a private file named razorpay.env inside BATTLE_GRID_DATA (default ~/.battle-grid). Restrict file permissions to the server user with chmod 600. Keep keys outside the repository, browser and chat.

```dotenv
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```

Restart the Node server after changes. Test and live links are tracked separately. Test payments do not collect money. Use a separate database for staging. Before enabling live mode, verify the whole flow in test mode, then set the owner’s live API keys and a separate live webhook secret.

In the Razorpay dashboard, point a webhook at https://YOUR-DOMAIN/api/razorpay/webhook and use a unique random secret matching RAZORPAY_WEBHOOK_SECRET. Subscribe to payment_link.paid, payment_link.cancelled and payment_link.expired. On localhost or without a webhook, use Sync payment manually.

1. Guests can pay while a request is pending. For a manually confirmed booking, select Create link to collect the full saved quote in INR. Links expire at the visit or after 20 minutes, whichever comes first. Create them more than 16 minutes before play.
2. Copy the hosted link and share privately with the guest. Check the amount and mode before sharing. No messages are sent automatically.
3. Use Sync payment to check status or recover a link after a timeout. Verify payment in Razorpay if there is any discrepancy. Cancel an unpaid link before cancelling the booking. A cancelled or expired link cannot be reused. A new booking is needed to create another link.
4. Handle refunds and disputes in Razorpay. Paid records show the original payment and do not track subsequent refunds. Booking cancellation never triggers a refund.


## Booking notifications

While signed in, the dashboard receives new requests through a live event stream and refreshes every 30 seconds as a fallback. The unread count survives sign-out and server restarts. Review bookings opens the newest requests, clears filters and marks those alerts read across the owner’s devices. This does not confirm the slots.

Select Enable browser alerts and allow notifications on each supported browser. Keep the signed-in dashboard open, including in a background tab. Browser alerts require HTTPS or localhost and depend on browser and device settings. If the dashboard is closed, unread alerts appear on the next sign-in.

## Vercel production

The production domain uses api/[...path].js and a project-specific private Vercel Blob store. Keep BLOB_READ_WRITE_TOKEN in the production environment only. The setup script server/init-cloud.js initializes an empty store once and refuses to overwrite an existing database. Do not run it again when redeploying. A fresh deployment uses the same store.

The initial production password is kept locally at ~/.battle-grid/production/temporary-password.txt on the computer that initialized the store. Change it in the dashboard after signing in. The local copy becomes invalid and can be discarded after the change. Local development has a different database and password.

Hosted dashboards poll every 30 seconds and on focus. The Node server also supports live streams. The hosted API reads the private SQLite snapshot per request, and saves changes with an ETag check before confirming success. This is for low-volume use. Monitor Blob usage and migrate to a transactional database if traffic or booking volume grows. Keep backups private. Limit request rates at the edge because application counters are per function instance.
