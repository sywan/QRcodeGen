# QR Studio 1.3.1: Chrome Web Store Review Fields

The November 15, 2026 "Unable to publish" dialog identifies three missing permission justifications. These are **dashboard text fields**, not errors in the ZIP. Open the item's **Privacy practices** tab and paste the following English text into the matching fields.

## activeTab justification

> QR Studio uses activeTab only when the user opens its toolbar popup. It reads the active tab's URL and title to offer the visible "Create QR for this page" and recent-page actions. Access is temporary and limited to the user-invoked tab. The extension does not read page contents, monitor browsing in the background, or transmit the tab data to the developer.

## contextMenus justification

> QR Studio adds a "Create QR with QR Studio" command to the right-click menu for HTTP and HTTPS links. Only when the user selects that command does the extension use the clicked link's URL to open its own QR editor with the URL filled in. It does not inject scripts into webpages or read other page content.

## storage justification

> QR Studio uses chrome.storage.session to keep the last active page URL and title locally so the user can explicitly bring that page into a blank editor; the option is offered for up to 30 minutes. It uses chrome.storage.local only to remember an extension update notice or the user's choice to ignore it. No stored data is synchronized to a developer server.

## Verify before submitting

1. Check that the remote-code answer is **No, I am not using remote code**. The extension's JavaScript is packaged locally.
2. Keep the single-purpose description focused on creating and customizing QR codes from user-provided URLs, email details, and contact cards.
3. Review data-use disclosures against the actual local handling described at `https://sywan.github.io/QRcodeGen/privacy.html`. Chrome requires disclosure even when data stays on the user's device. Do not claim the extension never handles user data.
4. Put that privacy URL in the dedicated **Privacy policy** field if it is not already populated. This is separate from the store description.
5. Save Draft, open **Why can't I submit?** again, and submit only after the blocking list is empty. The publisher must personally confirm the accuracy of certifications and submit the update for review.

The three justifications do not require a new extension package. The uploaded 1.3.1 ZIP remains valid. Chrome Web Store publication is separate from the GitHub Pages deployment.

## Store listing refresh

Use the revised description and short description in `chrome-web-store-listing.md`. Upload the current RGB screenshots (1280 x 800, no alpha):

- `screenshot-0-real-app-1280x800.png` (Web link)
- `screenshot-1-email-1280x800.png` (Email)
- `screenshot-2-contact-card-1280x800.png` (Contact card)

Recommended Homepage URL: `https://sywan.github.io/QRcodeGen/`

Recommended Support URL: `https://github.com/sywan/QRcodeGen/issues`

The screenshots and listing update are recommended for accuracy, but the screenshot shown by the developer dashboard identifies only the three permission justifications as current submission blockers.
