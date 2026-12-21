# Mondays Cafe order app: setup

Do this once, on a computer, signed in to the Google account that should own the orders.
Nobody else needs a Google or Claude account.

## 1. Make the Sheet

1. Open https://sheets.new and name it **Mondays Cafe**. Use a new blank Sheet.
2. Choose **Extensions > Apps Script**. A code page opens.

## 2. Paste the two files

1. Click `Code.gs` on the left. Delete everything in it and paste all of **Code.gs** from this folder.
2. Click **+** next to Files, choose **HTML**, and name it exactly `Index` (capital I, no ".html").
3. Delete everything in it and paste all of **Index.html** from this folder.
4. Click the **Save** icon.

## 3. Run the setup

1. Open `Code.gs`. In the bar at the top, pick **setup** in the function list and click **Run**.
2. Google asks for permission. Choose your account and allow it.
   If you see "Google hasn't verified this app", that is because it is your own private script:
   click **Advanced**, then **Go to (project name)**, then **Allow**.
3. Go back to the Sheet. It now has the tabs Orders, Items sold, Menu, Settings and Summary.
4. Open **Settings**. Your **PIN** is there. You can change it to any 6 or more digits.

## 4. Get the link

1. In Apps Script click **Deploy > New deployment**.
2. Click the gear and choose **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**.
   Do not pick "Anyone with Google account", because that asks her to sign in.
4. Click **Deploy** and copy the **Web app URL**. It ends in `/exec`.

## 5. Give it to her

Send her the link and, separately, the PIN. She enters the PIN once on each device.
On a phone she can use the browser menu and **Add to Home screen**.

## Good to know

- Do not share the Sheet itself with staff: the PIN is in the Settings tab.
- Anyone with the link and the PIN can take orders, see customers' names and phone numbers, and change the menu.
  To lock everyone out, change the PIN.
- You can edit the Menu tab by hand. Tick **Sold out** to stop a dish being ordered.
- To delete an order, delete its rows in Orders and Items sold. The app only cancels orders.
- The app shows the last 45 days. The Sheet keeps everything.
- The app needs internet. Google may show a small notice above the page saying a Google Apps Script user made it.
- If the code changes later: paste the new code, then **Deploy > Manage deployments > pencil > Version: New version > Deploy**.
  The link stays the same.
