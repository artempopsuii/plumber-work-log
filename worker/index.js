export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const url = new URL(request.url);

    // Always revalidate the app shell and service worker, so updates reach the phone.
    if (url.pathname === '/' || url.pathname === '/sw.js' || url.pathname === '/index.html' || url.pathname === '/manifest.webmanifest') {
      const headers = new Headers(response.headers);
      headers.set('Cache-Control', 'no-cache');
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers
      });
    }

    return response;
  }
};
