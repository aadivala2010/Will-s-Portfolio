# Adding or editing projects

Projects on the site come from one file: **`projects.xlsx`**, in the root of this repo.
One row = one project. Edit it, save it back to GitHub, and the live site updates itself in
about a minute — no developer needed.

## The columns

| Column | What to put there |
| --- | --- |
| `Title` | Project name (required) |
| `Category` | e.g. "Geopolitical Documentary" |
| `Drive Link` | The Google Drive share link to the video. Make sure the file's sharing is set to **Anyone with the link** (required) |
| `Description` | One paragraph about the project |
| `Countries` | Country codes involved, separated by commas, e.g. `CN, TW, JP, US` |
| `Editing Breakdown` | One bullet point per line (press Alt+Enter for a new line inside the cell) |
| `Visual Elements` | Same — one bullet per line |
| `Editing Techniques` | Same — one bullet per line |

Only `Title` and `Drive Link` are required — leave anything else blank if it doesn't apply.
The cover image is always auto-generated from the Drive video, so there's no column for it.

## How to edit it

`projects.xlsx` is a real Excel file, so it can't be edited in GitHub's browser view directly —
you edit it locally, then upload the new version:

1. Go to the repo on GitHub and open `projects.xlsx`.
2. Click **Download** (or use the "..." menu) to save it to your computer.
3. Edit it in Excel (or Google Sheets, then re-export/download as `.xlsx`) and save.
4. Back on GitHub, open `projects.xlsx` again, click the pencil/upload icon, and upload your
   edited file in its place, then **Commit changes**. That commit is what pushes the update.

**Or, if you're comfortable with git:** clone the repo, edit `projects.xlsx` locally in Excel,
then commit and push.

## What happens next

Saving the change to GitHub kicks off an automated step that rebuilds the site's project list
and redeploys — usually done within a minute or two. You don't need to do anything else.

To check it worked: open the **Actions** tab on GitHub and look for a green checkmark next to
your commit. If it's red instead, something in the sheet couldn't be read (usually a missing
Title or Drive Link) — the site keeps showing the last working version until it's fixed, so a
mistake here can't break the live site.
