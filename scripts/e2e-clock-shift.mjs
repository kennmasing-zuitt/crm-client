// Preloaded (node --import) into every Node process of an e2e run when E2E_CLOCK_SHIFT_MS is set
// (playwright.config.ts, from E2E_FAKE_NOW): Date reads as real time plus that offset and keeps
// moving at real speed. Every process gets the same offset, so the seed, the server and the
// runner's authenticator codes agree on "now". Timers are untouched. Off when the offset is unset.
const shift = Number(process.env.E2E_CLOCK_SHIFT_MS ?? 0);
if (Number.isFinite(shift) && shift !== 0) {
  const RealDate = Date;
  const shifted = () => RealDate.now() + shift;
  // Named `Date` (the property key names the class): mongoose tells schema types by name.
  const ShiftedDate = {
    Date: class extends RealDate {
      constructor(...args) {
        if (args.length === 0) super(shifted());
        else super(...args);
      }
      static now() {
        return shifted();
      }
    },
  }.Date;
  globalThis.Date = ShiftedDate;
}
