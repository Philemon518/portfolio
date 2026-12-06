type Closeable = { close: () => void };
type Options<T extends Closeable> = {
  getStream: () => Promise<MediaStream>;
  createTracker: () => Promise<T>;
  isCurrent: () => boolean;
  onStream: (stream: MediaStream) => void;
};

/** Acquire permission before downloading the tracker; release late results after exit. */
export async function acquireHandResources<T extends Closeable>({ getStream, createTracker, isCurrent, onStream }: Options<T>) {
  const stream = await getStream();
  const stop = () => stream.getTracks().forEach((track) => track.stop());
  if (!isCurrent()) { stop(); return null; }
  onStream(stream);
  let tracker: T | null = null;
  try {
    tracker = await createTracker();
    if (!isCurrent()) { tracker.close(); stop(); return null; }
    return { stream, tracker };
  } catch (error) {
    tracker?.close();
    stop();
    throw error;
  }
}

export function handErrorMessage(error: unknown) {
  const name = error && typeof error === 'object' && 'name' in error ? error.name : '';
  if (name === 'NotAllowedError') return 'Camera permission was declined. Use your cursor to explore the garage.';
  if (name === 'NotFoundError') return 'No webcam was found. Use your cursor to explore the garage.';
  return 'Hand tracking could not start. Use your cursor to explore the garage.';
}
