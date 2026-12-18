# Bridge Span Photo Index

Organize bridge survey photo records by measured span and flag missing requested views or photos recorded outside the span ranges.

![Sample run from Bridge Span Photo Index](docs/demo.webp)

## Run

Install Node.js 22 or newer. Run these commands from the repository root.

```sh
node app.mjs sample.json
```

Replace `sample.json` with a JSON file following the same structure. The app prints a JSON report to standard output.

Give the spans and photo stations in meters from the same origin. Each span includes its start and excludes its end. The final span also includes its end. A photo on a shared boundary belongs to the span that starts there. The index uses the supplied filename and view labels as metadata and reports per-span checklist coverage.

## Verify

Run `python check.py` with Python 3.11 or newer after the build step when applicable. The check verifies the bundled scenario and confirms that an invalid input returns an error.

## Report field `retake_list`

Generate a field checklist with one entry per missing span and view. JSON input supports UTF-8 with or without a byte order mark.
