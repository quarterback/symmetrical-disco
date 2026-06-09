# TTB Alcohol Label Verification Prototype

I built this as a small static prototype for the alcohol label review workflow described in the take home prompt. The work here starts from a simple belief: label compliance still needs reviewer judgment, and software can make the routine parts easier to see.

The app runs in the browser. A reviewer enters the application data, adds one label or a batch of labels, then gets a queue of field checks for brand, class or type, alcohol content, net contents, producer, origin, and the required government warning. There is also a text box for pasted label text, because image quality and locked down networks are real parts of public sector work.

## Why this shape

The prompt made speed, clarity, and trust feel like the actual product requirements. A tool like this has to be legible to someone with a long queue and very little patience for cleverness. I used the U.S. Web Design System because this is a government context and the interface should feel familiar before it feels novel.

The prototype uses Tesseract.js for browser OCR. Files are processed locally in the page. Uploads and extracted text stay in the browser session.

## Approach, tools, assumptions

Approach: I treated the first version as a reviewer aid. The app compares expected application fields against text found on the label, then gives the reviewer a clear queue of passes and review flags. The comparison normalizes casing and punctuation so obvious formatting differences create less noise.

Tools used: HTML, CSS, JavaScript, USWDS, and Tesseract.js. The site has a static file structure with browser side OCR.

Assumptions made: Reviewers need fast feedback, plain language, and a way to handle more than one label at a time. OCR will be imperfect, especially with glare or small type, so pasted label text remains part of the workflow. The prototype focuses on the common distilled spirits fields from the prompt and leaves deeper beverage specific rule handling for a fuller version.

## What to try

1. Open the app.
2. Choose Bevi Bianco Veneto or Del Maguey Vida from the sample label menu.
3. Select Load sample.
4. Select Review labels.
5. Edit one of the expected fields and run it again to see the review state change.
6. Add one or more label images to test the batch queue.

## Real label testing

For real examples, I would use the TTB Public COLA Registry before pulling images from general search. The registry exists for public access to label approvals and TTB says recent approval images are available for viewing and printing. That gives the prototype better test material than invented labels, while keeping the source tied to the actual review context.

The included samples are transcriptions from real Bevi Bianco Veneto and Del Maguey Vida labels. A better live test uses both the front and back images together, since the brand often appears more clearly on the front while the warning, importer, net contents, alcohol content, and origin appear on the back.

Search a few approved whiskey, wine, and beer labels, save the label images locally, then upload them through the batch control. This gives a more honest OCR test because the labels arrive with the ordinary problems of real submissions: small type, curved bottles, busy layouts, glare, and uneven image quality.

## Run it locally

This is a static site. From this folder, run:

```bash
npx serve .
```

Then open:

```text
http://localhost:3000
```

Opening `index.html` directly may work for the form and pasted text path. The local server is more reliable for OCR because browsers have stricter rules for local files.

## Deploy it

Any static host should work. GitHub Pages can publish the root of the main branch. Netlify and Vercel can also serve the repository with no build command and the repository root as the publish directory.

## What is intentionally limited

OCR quality depends on glare, angle, type size, and contrast. The government warning check can confirm text and capitalization, although it cannot verify bold styling from plain OCR text. A production version would need a stronger review model, tested OCR infrastructure, audit trails, retention rules, accessibility testing, and a deeper rule set for beer, wine, and spirits.

This version is meant to make the workflow inspectable. It shows what the reviewer saw, what the app checked, and where a human should still look closely.
