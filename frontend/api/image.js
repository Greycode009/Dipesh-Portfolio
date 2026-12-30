/**
 * Serves /images/:name, the pictures uploaded in the admin.
 *
 * They live in the database behind an API that sleeps when idle. Going through
 * here lets Vercel's CDN keep a copy, so visitors rarely wait on the API.
 */
const NAME = /^[0-9a-f]{32}\.(webp|jpg|png|gif)$/;

export default async function handler(request, response) {
  const name = String(request.query.name ?? '');
  const fail = (status) => {
    response.setHeader('Cache-Control', 'no-store');
    response.status(status).send('Picture not available');
  };

  if (!NAME.test(name)) return fail(404);

  try {
    // Long enough for the API to wake up; see maxDuration in vercel.json.
    const image = await fetch(`${process.env.VITE_API_URL}/api/images/${name}`, {
      signal: AbortSignal.timeout(55_000),
    });
    if (!image.ok) return fail(image.status === 404 ? 404 : 502);

    const body = Buffer.from(await image.arrayBuffer());
    response.setHeader('Content-Type', image.headers.get('content-type'));
    response.setHeader('X-Content-Type-Options', 'nosniff');
    // The name is a hash of the contents, so a copy never goes stale.
    response.setHeader(
      'Cache-Control',
      'public, max-age=31536000, s-maxage=31536000, immutable',
    );
    return response.status(200).send(body);
  } catch (error) {
    console.error(error);
    return fail(502);
  }
}
