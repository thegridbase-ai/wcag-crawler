# Run your own copy

The website and the scanner run together on one address. You do not need an account or a key.

To check a site from your terminal you do not need any of this. Use [`npx accesspulse`](../packages/cli/README.md).

## With Docker

```bash
git clone https://github.com/thegridbase-ai/wcag-crawler.git
cd wcag-crawler
docker compose -f docker/docker-compose.yml up -d
```

Open http://localhost:3001. Your scans stay in a Docker volume when you update.

## Without Docker

You need Node.js 20.9 or newer and [pnpm](https://pnpm.io) 9.

```bash
git clone https://github.com/thegridbase-ai/wcag-crawler.git
cd wcag-crawler
pnpm install
pnpm --filter server exec playwright install chromium
pnpm build
pnpm start
```

Open http://localhost:3001.

## Limits

Visitors can check 10 pages per scan and start 3 scans per hour. The server also refuses private addresses such as `localhost`, because a public server must not open pages inside your network. To raise the limits, sign in as an admin.

| Who | Pages | Link depth | Sites behind a sign-in |
|---|---|---|---|
| Visitor | 10 | 2 | No |
| Signed in with Google | 50 | 3 | No |
| Admin | No limit | 5 | Yes |

Sign-in is off until you set `GOOGLE_CLIENT_ID` and `ADMIN_EMAILS`. Create the ID in the [Google Cloud console](https://console.cloud.google.com/apis/credentials) and add the address of your copy to its allowed origins.

## Settings

All of them are optional environment variables.

| Name | What it does |
|---|---|
| `PORT` | Port of the server, 3001 by default |
| `DATABASE_PATH` | Where scans are stored (SQLite) |
| `GOOGLE_CLIENT_ID` | Turns on sign-in with Google. Needs `ADMIN_EMAILS` too |
| `ADMIN_EMAILS` | Google accounts with admin access, separated by commas. Needs `GOOGLE_CLIENT_ID` too |
| `MAX_BROWSER_CONCURRENCY` | Pages tested at the same time |
| `MEMORY_LIMIT_MB` | Memory the scanner should stay under |
| `CLIENT_URL` | Addresses that may use this server when the website runs somewhere else, separated by commas |
| `VITE_API_URL`, `VITE_SOCKET_URL` | Address of the server when the website runs somewhere else. Set them when you build the website |

The public site runs this way: the website on Vercel ([`vercel.json`](../vercel.json)) and the server on Render ([`render.yaml`](../render.yaml)).

## Memory

Plan for 1 GB or more. With 512 MB the scanner works, but it may skip the keyboard and zoom tests on heavy pages. The report says when that happens.

## API

| Request | What it does |
|---|---|
| `POST /api/scans` | Start a scan: `{ "url": "https://example.com", "config": { "maxPages": 5 }, "capabilityProtocol": 1 }` |
| `GET /api/scans/:id` | Status and progress |
| `POST /api/scans/:id/cancel` | Stop a scan |
| `DELETE /api/scans/:id` | Delete a scan |
| `GET /api/reports/:id` | The full report |
| `GET /api/reports/:id/export?format=` | `html`, `pdf`, `vpat`, `vpat-pdf` or `json` |

Starting a scan returns an `accessToken`. Send it as the `X-Scan-Token` header in the other requests.
