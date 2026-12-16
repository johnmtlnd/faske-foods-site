# Editing your website

Hi Brandon. This is everything you need to keep the site fresh yourself. No code required.

## Signing in

The first time only: GitHub emails you an invitation to the website's project, and it also shows up at github.com/notifications. Click **Accept invitation**. The editor won't let you save until you do.

1. Go to **faskefoods.com/admin** (bookmark it).
2. Click **Sign in with GitHub** and approve the first time it asks.

That's it. You'll see your pages, services, questions and photos down the left side.

## Making a change

1. Click what you want to change, for example **Pages > Home page**.
2. Edit the text or swap a photo. The preview alongside shows it in the site's fonts and colours. Longer sections fold up into a one-line summary; click one to open it.
3. Click **Save**. Saving keeps your work but doesn't put it on the website yet, so save as often as you like.
4. When you're done with all your changes, click **Publish Changes** at the top of the editor.

Your changes are live a few minutes later. If you don't see them, refresh the page. If you forget to publish, the site publishes your saved changes overnight anyway.

For a single urgent fix, the arrow next to **Save** has **Save and Publish**, which does both in one go.

Why the extra button: each publish rebuilds the whole site, and the hosting plan allows a limited number of those a month. One Publish for a batch of edits keeps you well inside it. (Deleting something is the exception: that goes live right away.)

If a box turns red when you save, the editor is catching something that would break the site, like a link without `https://` or a photo description that's too short. Fix it and save again.

Every save is kept, so nothing is ever truly lost. If you change something by mistake, tell your developer and it can be rolled back.

## Changing something you see on the site

The quickest way to find the right box:

1. Go to **faskefoods.com/?edit** (bookmark it). Dotted outlines appear around everything you can change, and a bar at the bottom says **Edit mode**.
2. Click (or tap) the thing you want to change. The editor opens in its own tab with the cursor already in that box.
3. Change it, **Save** and **Publish Changes** as usual. The site shows the change once it's published.

Edit mode stays on in that browser, so you can keep moving around the site and clicking things. Links and menus without an outline work as normal. Click **Done** in the bar to switch it off. Visitors never see any of this.

Not everything is on the page to click: the thank-you message and the "How did you hear about me?" choices live under **Pages > Home page > Inquiry form**. A few words are part of the design rather than content, like "I'll handle the cooking.", "Kind words" and the "Inquire" buttons; ask your developer if you'd like those changed.

## What you can change

| In the editor | What it controls |
| --- | --- |
| **Pages > Home page** | The top collage photos (three or four), the "Good food, for you" text, the photo in "I'll handle the cooking", the inquiry form wording, and the "What happens next" steps people see after they send it. |
| **Pages > Story page** | Your portrait, your story, and the Join the Table section. |
| **Pages > Services page** | The headline, banner photo and overview text. |
| **Pages > Gallery** | Add, remove and drag photos into order. The layout arranges itself. |
| **Services** | Each service's name, description, photos and button. These also appear on the Home page and in the inquiry form. |
| **Questions & answers** | The FAQ on the Services page. |
| **Kind words** | Client testimonials. |
| **Settings** | Your Instagram, Substack and Partiful links, the areas you serve, search keywords, and the announcement strip. |

**Changing the order** of services, questions or testimonials: open the list, click **Reorder**, use the arrows (or drag), then click **Done**. Like a save, it goes live when you publish. Anything marked "(hidden)" or "(not published yet)" in a list isn't on the site; **Filter** shows just those.

## Photos

- Upload straight from your phone. Photos are resized automatically, so big files are fine.
- **Always describe the photo** in the box underneath, like "Roast chicken with lemons on a blue platter". It helps people who use screen readers, and it helps Google show your food in image search.
- Gallery: the first photo shows largest, so pick a wide one.
- **Swapped a photo? Update its description too**, so it describes the new one.
- Gallery: photos 2, 4, 6 and 15 also appear in the collage at the top of the Gallery page.
- **To replace a photo, swap it on the page first**, then delete the old one from the photo library if you like. The editor won't delete a photo a page still uses; under **Assets**, the photo's info shows where it's used.

## Testimonials

When a client says something lovely, ask if you can share it. Add it under **Kind words** and only tick **Client said OK to publish** once they've agreed. Nothing appears on the site until that box is ticked. First name and last initial is plenty.

## The announcement strip

Got news? "Booking holiday parties now" or "New spring menus"? Go to **Settings**, open **Announcement strip**, tick **Show it**, write a line, and save. Untick it to hide it again.

## Getting found on Google and AI assistants

- **Questions & answers are your secret weapon.** When someone asks ChatGPT or Google "Is there a private chef in Brooklyn who does postpartum meals?", clear answers on your site are what gets quoted. Add questions clients actually ask you, answered in two to four sentences, leading with the direct answer.
- Each page has a **Search & sharing** section with its title, description and keywords. Titles under 60 characters and descriptions under 160 work best.
- Mention neighborhoods you love cooking in. Real place names help local search.

## New inquiries

Every inquiry arrives as its own email, from "Name via Faske Foods", so you can see who it is right in your inbox. Inside:

- What they'd love, with the key facts up top: the party date and how far away it is, the number of guests, household size, due date, and neighborhood.
- Their message, in their own words.
- **Reply to [name]**: opens an email to them that's already drafted in your voice for that service. Change anything you like and send. Or just hit Reply on the email itself; it goes straight to them.
- **Call** and **Text** buttons when they've left a phone number (tap them on your phone).
- How they found you: their answer to "How did you hear about me?", plus where they came from (Instagram, Google, ChatGPT and so on), so you can see what's working.

**One-time Gmail setup** (on a computer, takes a minute) so inquiries never land in spam and are easy to find:

1. In Gmail's search box, type `from:hello@faskefoods.com`, then click the sliders icon at the right end of the box.
2. Click **Create filter**.
3. Tick **Never send it to Spam**, **Star it**, and **Apply the label**, choosing **New label** and naming it "Inquiries".
4. Click **Create filter**.

The person who wrote in also gets a warm email from you right away, saying their note arrived, with your "What happens next" steps. You can change those steps under **Pages > Home page**, in the inquiry form section.

Every inquiry is also saved in your developer's Netlify dashboard, so nothing gets lost if an email goes astray.

Tip: when you share your site, add a tag to the link so you know where people came from, for example
`yourdomain.com/?utm_source=instagram` in your Instagram bio, or `?utm_source=partiful` on your Partiful page.

## If something looks wrong

Don't worry, you can't break anything permanently. Message your developer with what you changed and roughly when.
