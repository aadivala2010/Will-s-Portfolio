# Adding a project to your website

Your projects live in a Google Sheet. Add a row to the sheet, and the project appears on the
site. You never need to touch the website itself, and you cannot break it from here.

**Your sheet:** _(paste the link to your sheet here)_

---

## Adding a new documentary

### 1. Put the video on Google Drive

Upload it to Drive as usual. Then — this part matters — right-click the file, choose **Share**,
and under *General access* pick **Anyone with the link**.

If you skip this, the video appears on your site as a grey box that will not play, because
visitors are not signed in to your Google account. Everything else still works, so if a video
won't play, this is almost always why.

Copy the share link. It looks like:

```
https://drive.google.com/file/d/1cw54wt97YvFwSL2WFehiDBD2R6hZ7hhl/view?usp=sharing
```

### 2. Add a row to the sheet

Open the sheet and fill in one new row at the bottom. Only two columns are required:

| Column | Required? | What to put |
| --- | --- | --- |
| **Title** | Yes | The documentary's name, as you want it shown |
| **Drive link** | Yes | Paste the whole share link from step 1 |
| **Category** | No | e.g. *Geopolitical Documentary*. Shown under the title |
| **Cover image** | No | A still from the film, shown on the case-file folder in the 3D archive. See below |
| **Description** | No | A paragraph or two. This is the main text when someone opens the project |
| **Countries** | No | Country codes separated by commas — see the list below. These light up on the map graphic |
| **Editing breakdown** | No | How you cut it. Separate each point with a semicolon `;` |
| **Visual elements** | No | What's on screen. Semicolons between points |
| **Editing techniques** | No | Skills used. Semicolons between points |

Leave any optional column blank and that section simply doesn't appear for that project — it
won't look unfinished.

**Example of a semicolon list**, typed into a single cell:

```
Cold open built on archival news beats;Map animations timed to narration;Long holds on evidence
```

### 3. Pick a cover frame (optional, but worth 30 seconds)

Each project sits on the desk in the 3D archive as a paper case file, and that folder shows a
still from your film. If you leave **Cover image** blank, the site grabs a frame from the start
of the video automatically — which for a documentary is usually the black of a cold open. When
that happens the site quietly falls back to a map graphic rather than showing a black rectangle.

To choose the frame yourself, export a still you like, upload it to Drive, share it with
**Anyone with the link** the same way, and paste that link into **Cover image**. Any public
image link works — it does not have to be Drive.

You are the editor. Your pick will beat the automatic one every time.

### 4. Wait a few minutes, then refresh

Google takes up to about 5 minutes to publish a change. Refresh the site and your project is
there. If it hasn't appeared, wait a little longer and refresh again.

---

## Country codes

Only these are drawn on the map. Anything else is quietly ignored — it won't cause an error,
the country just won't get a marker.

| Code | Country | | Code | Country |
| --- | --- | --- | --- | --- |
| `US` | United States | | `IN` | India |
| `CN` | China | | `BR` | Brazil |
| `TW` | Taiwan | | `ZA` | South Africa |
| `JP` | Japan | | `EU` | Europe |
| `RU` | Russia | | | |

The map draws a line from each country to the next in the order you list them, so
`CN, TW, JP` draws China → Taiwan → Japan.

---

## Other things you can do

**Change the order.** The site shows projects top to bottom, in sheet order. Drag a row up to
move a project up. The case numbers (001, 002…) renumber themselves.

**Remove a project.** Delete the row, or just clear its Drive link — a row without a link is
skipped.

**Edit anything.** Change any cell and the site updates on the next refresh.

**Fix a typo in an old project.** Same thing — edit the cell, wait a few minutes, refresh.

**Send someone one specific film.** Every project has its own link. Open a project on the site
and the address bar changes to something ending in `#case-002` — copy that and whoever opens it
lands straight on that documentary, already open.

---

## If something looks wrong

The site is built so a mistake in the sheet cannot take it down. If the sheet is unreachable,
empty, or missing its heading row, the site quietly shows the original three projects instead
of an error page. So a bad edit means "my new project didn't show up", never "my website is
gone".

Common causes, in the order worth checking:

1. **The project doesn't appear.** The row is missing a Title or a Drive link — both are
   required. Or Google hasn't published the change yet; wait 5 minutes.
2. **The video shows but won't play.** The Drive file isn't shared. Go back to step 1 and set
   it to *Anyone with the link*.
3. **Nothing you add ever appears.** The sheet may have been un-published. Ask your developer to
   check *File → Share → Publish to web* — this is the only setting that needs a one-time fix.

**Don't rename or delete the heading row** (the first row, with *Title*, *Category* and so on).
That's how the site knows which column is which. Everything below it is yours to change.
