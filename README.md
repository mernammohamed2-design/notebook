# Minnie Design – 2027 Notebook Experience

## 1. Email notifications (Google Apps Script)
1. Signed in to the Gmail you want to use, open https://script.google.com and click **New project**.
2. Delete the sample code and paste all of `backend/Code.gs`.
3. Replace `PUT-YOUR-EMAIL-HERE` with your email address. Save.
4. In the toolbar choose the function **setup** and click **Run**. Allow the permissions
   (Google warns that the app is unverified because it is your own: Advanced → Go to project).
   You should receive a "ready" email.
5. **Deploy → New deployment → Web app**. Execute as: **Me**. Who has access: **Anyone**. Deploy.
6. Copy the Web app URL (it ends in `/exec`).

If you edit the script later, use **Deploy → Manage deployments → Edit → New version**.

## 2. Website settings
Open `js/config.js` in any text editor:
- `BACKEND_URL`: the `/exec` URL from step 1

## 3. Publish
Open https://app.netlify.com/drop and drag the whole unzipped folder onto the page
(create a free account to keep the site). Any static host also works.
Opening `index.html` by double-click will **not** work; it must be served by a host.

## 4. Test before sharing
Create a notebook on your phone, press the final button,
and check that the emails arrive with the PDF.

## Good to know
- One email per design. If the visitor leaves without choosing, it arrives after about 20–30 minutes.
- Visitors' PDFs are kept in the Drive folder "Minnie Design Notebooks", private to you.
  Delete old ones when you no longer need them.
- The script accepts 60 designs a day (`DAILY_LIMIT`). Free Gmail accounts also have Google's own daily sending quota.
- The web app address is public, as any form endpoint is; the limit above caps abuse.
- If a visitor closes the page within a few seconds of creating the notebook, the upload may not finish.
- The interior pages are 150 dpi images, as in your PDF. For printing at 300 dpi, export the original
  from Photoshop at 300 dpi.
