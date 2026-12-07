/** Google Maps search link for an address (no API key needed). */
export function mapsUrl(address: string | null | undefined): string | null {
  const a = (address ?? '').trim();
  return a ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a)}` : null;
}

/**
 * Address of an embeddable Google Map (iframe). With an API key the official Maps Embed API is used,
 * without a key the key-less Google Maps embed is used. Returns null for a blank address.
 */
export function mapsEmbedUrl(address: string | null | undefined, apiKey = ''): string | null {
  const a = (address ?? '').trim();
  if (!a) return null;
  const q = encodeURIComponent(a);
  const key = apiKey.trim();
  return key
    ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(key)}&q=${q}`
    : `https://maps.google.com/maps?q=${q}&output=embed`;
}
