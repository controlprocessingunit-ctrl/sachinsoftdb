export default {
  async fetch(request) {
    const incomingUrl = new URL(request.url);
    const targetUrl = new URL(request.url);
    targetUrl.hostname = 'sachinsoftdb.onrender.com';
    targetUrl.protocol = 'https:';

    const headers = new Headers(request.headers);
    headers.set('Host', 'sachinsoftdb.onrender.com');
    headers.set('X-Forwarded-Host', incomingUrl.hostname);
    headers.set('X-Forwarded-Proto', 'https');

    const init = {
      method: request.method,
      headers,
      redirect: 'manual'
    };

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      init.body = request.body;
    }

    const upstreamRes = await fetch(targetUrl.toString(), init);

    const resHeaders = new Headers(upstreamRes.headers);
    const loc = resHeaders.get('location');
    if (loc && loc.includes('sachinsoftdb.onrender.com')) {
      resHeaders.set(
        'location',
        loc.replace('https://sachinsoftdb.onrender.com', `https://${incomingUrl.hostname}`)
      );
    }

    return new Response(upstreamRes.body, {
      status: upstreamRes.status,
      statusText: upstreamRes.statusText,
      headers: resHeaders
    });
  }
};
