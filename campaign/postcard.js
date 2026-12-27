const OrbitPostcard = {
  async send(pngDataURL, filename, title) {
    const prefix = 'data:image/png;base64,';
    if (typeof pngDataURL !== 'string' || !pngDataURL.startsWith(prefix)) return 'invalid';
    let binary;
    try {
      binary = atob(pngDataURL.slice(prefix.length));
    } catch {
      return 'invalid';
    }
    // A completed canvas export has both the PNG signature and the final IEND chunk.
    if (!binary.startsWith('\x89PNG\r\n\x1a\n') || !binary.endsWith('IEND\xae\x42\x60\x82')) return 'invalid';

    try {
      if (!globalThis.navigator?.share || !navigator.canShare || typeof File !== 'function')
        return 'download';
      // Keep the click's user activation until share() is called.
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const files = [new File([bytes], filename, { type: 'image/png' })];
      if (!navigator.canShare({ files })) return 'download';
      await navigator.share({ files, title });
      return 'shared';
    } catch (error) {
      return error?.name === 'AbortError' ? 'cancelled' : 'download';
    }
  },
};
