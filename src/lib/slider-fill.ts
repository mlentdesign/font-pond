// Where a range slider's filled track should end: the centre of the thumb.
// The thumb centre travels from half a thumb in to half a thumb short of the
// far edge, so a plain percentage drifts away from it. THUMB_PX matches the
// thumb size in globals.css.
const THUMB_PX = 16;

export function sliderFill(value: number, min: number, max: number): string {
  const ratio = Math.min(1, Math.max(0, (value - min) / (max - min)));
  return `calc(${THUMB_PX / 2}px + (100% - ${THUMB_PX}px) * ${ratio})`;
}
