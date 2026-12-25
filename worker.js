// ============================================================================
// Cloudflare Worker cho Form Yêu Cầu Journey
//  - /api    → gọi hộ sang Apps Script (trình duyệt nhân viên không gọi Google)
//  - còn lại → trả file tĩnh trong public/
// ============================================================================

// >>> DÁN LINK WEB APP APPS SCRIPT CỦA FORM JOURNEY VÀO ĐÂY (dạng https://script.google.com/macros/s/..../exec) <<<
const EXEC_URL = 'https://script.google.com/macros/s/AKfycbwzZT60pperle63gLu59D_6qrYuMn_CRujxeS44ksMqV6HICoj--swwjH59rsPqQs50fA/exec';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api') {
      if (!EXEC_URL.startsWith('https://script.google.com/')) {
        return json({ status: 'error', success: false, message: 'Chưa cấu hình link Apps Script trong worker.js (EXEC_URL).' }, 200);
      }
      try {
        if (request.method === 'GET') {
          const upstream = await fetch(EXEC_URL + url.search, { method: 'GET', redirect: 'follow' });
          return passthrough(upstream);
        }
        if (request.method === 'POST') {
          const bodyText = await request.text();
          const upstream = await fetch(EXEC_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: bodyText,
            redirect: 'follow'
          });
          return passthrough(upstream);
        }
        return json({ status: 'error', success: false, message: 'Method not allowed' }, 405);
      } catch (err) {
        return json({ status: 'error', success: false, message: 'Proxy error: ' + err.message }, 502);
      }
    }

    return env.ASSETS.fetch(request);
  }
};

async function passthrough(upstream) {
  const text = await upstream.text();
  return new Response(text, {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
  });
}
