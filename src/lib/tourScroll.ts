export type TourSectionBounds = { top: number; height: number };
const readingHold = 0.18;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/** Read the complete chapter before using the last viewport of its scroll for travel. */
export function sampleTourScroll(scrollTop: number, sections: TourSectionBounds[], viewportHeight: number) {
  if (!sections.length) return 0;
  const viewport = Math.max(1, viewportHeight);
  let index = 0;
  while (index + 1 < sections.length && sections[index + 1].top <= scrollTop) index++;
  const section = sections[index];
  const reading = Math.max(0, section.height - viewport);
  const offset = Math.max(0, scrollTop - section.top);
  if (index === sections.length - 1 || (reading > 0 && offset <= reading)) {
    return index + (reading ? clamp(offset / reading, 0, 1) * readingHold : 0);
  }
  return index + readingHold + (1 - readingHold) * clamp((offset - reading) / viewport, 0, 1);
}

/** Inverse mapping preserves reading position when returning from Hand Control or resizing. */
export function tourProgressToScroll(progress: number, sections: TourSectionBounds[], viewportHeight: number) {
  if (!sections.length) return 0;
  const safe = clamp(Number.isFinite(progress) ? progress : 0, 0, sections.length - 1 + readingHold);
  const index = Math.min(Math.floor(safe), sections.length - 1);
  const fraction = safe - index;
  const section = sections[index];
  const reading = Math.max(0, section.height - Math.max(1, viewportHeight));
  if (fraction <= readingHold) return section.top + reading * fraction / readingHold;
  if (index === sections.length - 1) return section.top + reading;
  return section.top + reading + Math.max(1, viewportHeight) * (fraction - readingHold) / (1 - readingHold);
}
