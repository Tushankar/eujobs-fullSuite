# API nginx: compression and HTTP/2

Recommended for the final VPS. Nothing here has been applied to any server.

Lighthouse on the landing page (2026-12-07) found the API at `www.eu-jobs.kyptronix.net`:

- sends JSON uncompressed: `/landing` 14 KiB, `/meta/config` 11 KiB, `/meta/sectors` 1 KiB that gzip would cut to a fraction;
- answers over HTTP/1.1, so the landing page's ~12 API requests queue on up to 6 connections instead of sharing one.

## Why the current server lacks gzip

`setup-vps.sh` has had the gzip block since 2026-11-24, but it writes `/etc/nginx/conf.d/eujobs-api.conf` only when
the file does not exist. A server set up before that date keeps its old file. On a fresh VPS the script writes it.

## 1. Compression

Inside the API's `server { … }` block (the HTTPS one certbot created, or both blocks):

```nginx
gzip on;
gzip_vary on;
gzip_proxied any;
gzip_min_length 1024;
gzip_comp_level 5;
gzip_types application/json text/css application/javascript image/svg+xml;
```

`gzip_types` must list `application/json`: Ubuntu's http-level `gzip on` compresses only `text/html`.

## 2. HTTP/2

Certbot writes `listen 443 ssl;`. Add HTTP/2:

| nginx version | Change |
| --- | --- |
| 1.24 (Ubuntu 24.04, the current server) | `listen 443 ssl http2;` and `listen [::]:443 ssl http2;` |
| 1.25.1 or newer | keep `listen 443 ssl;`, add `http2 on;` in the server block |

Check the version with `nginx -v`.

Before you enable it, check these two things:

- **Shared IP and port.** In nginx 1.24 the `http2` flag belongs to the `IP:443` socket, so it switches on HTTP/2 for every
  site on that address, including other apps on the same VPS. Check them with `grep -rn "listen.*443" /etc/nginx/`.
- **WebSocket calls keep working.** Browsers still open the interview signaling WebSocket over HTTP/1.1 (nginx
  negotiates per connection), and the `Upgrade` and `Connection` headers above are unchanged.

## 3. Apply and verify

```sh
sudo nginx -t && sudo systemctl reload nginx

# gzip: expect "content-encoding: gzip"
curl -sI -H 'Accept-Encoding: gzip' https://<api-domain>/api/v1/meta/config | grep -i content-encoding

# HTTP/2: expect "2"
curl -s -o /dev/null -w '%{http_version}\n' https://<api-domain>/api/v1/health
```

## Frontend side (already in the code)

The client build adds `<link rel="preconnect" href="<VITE_API_URL origin>" crossorigin>` to `index.html`, so the browser
opens the API connection while the app's JavaScript downloads. It follows `VITE_API_URL`, so the new API domain is
picked up on the next Vercel build, with no code change.
