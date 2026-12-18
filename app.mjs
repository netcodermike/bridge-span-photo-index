import { readFileSync } from 'node:fs'

function label(value) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Labels must be nonempty strings.');
  return value.trim();
}

function analyze(data) {
  if (!Array.isArray(data?.spans) || !data.spans.length || !Array.isArray(data.photos)) {
    throw new Error('Supply at least one span and a photo list.');
  }
  const seenSpans = new Set();
  const spans = data.spans.map(item => {
    const span = label(item?.span);
    const { start_m, end_m, required_views } = item;
    if (seenSpans.has(span) || !Number.isFinite(start_m) || !Number.isFinite(end_m) ||
        end_m <= start_m || !Array.isArray(required_views)) {
      throw new Error('Invalid or repeated span: ' + span);
    }
    seenSpans.add(span);
    return { span, start_m, end_m, required: [...new Set(required_views.map(label))], photos: [] };
  }).sort((a, b) => a.start_m - b.start_m);
  for (let index = 1; index < spans.length; index++) {
    if (spans[index].start_m < spans[index - 1].end_m) throw new Error('Span station ranges overlap.');
  }

  function spanAt(station) {
    // Find the span with the latest start at or before the photo station.
    let lower = 0;
    let upper = spans.length;
    while (lower < upper) {
      const middle = Math.floor((lower + upper) / 2);
      if (spans[middle].start_m <= station) lower = middle + 1;
      else upper = middle;
    }
    const index = lower - 1;
    const span = spans[index];
    if (span && (station < span.end_m || (index === spans.length - 1 && station === span.end_m))) {
      return span;
    }
    return null;
  }

  const outside = [];
  const seenPhotos = new Set();
  for (const item of data.photos) {
    const file = label(item?.file);
    const view = label(item?.view);
    const station = item.station_m;
    if (seenPhotos.has(file) || !Number.isFinite(station)) {
      throw new Error('Invalid station or repeated photo: ' + file);
    }
    seenPhotos.add(file);
    const photo = { file, station_m: station, view };
    const span = spanAt(station);
    if (span) span.photos.push(photo);
    else outside.push(photo);
  }

  const binder = spans.map(span => {
    const views = new Set(span.photos.map(photo => photo.view));
    return {
      span: span.span, stations_m: [span.start_m, span.end_m],
      missing_views: span.required.filter(view => !views.has(view)),
      photos: span.photos.sort((a, b) => a.station_m - b.station_m),
    };
  });
  return {
    retake_list: binder.flatMap(({span, missing_views}) => missing_views.map(view => ({span, view}))),
    indexed_photos: data.photos.length - outside.length,
    spans_missing_views: binder.filter(span => span.missing_views.length).length,
    outside_span: outside,
    binder,
  };
}

try {
  if (process.argv.length !== 3) throw new Error('Usage: node app.mjs input.json')
  console.log(JSON.stringify(analyze(JSON.parse(readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, '')))))
} catch (error) {
  console.error(error.message)
  process.exitCode = 2
}
