# Hosting Forge graph

How to run your own. People paste a Waypoint link, see what's wrong with the script, and fix it together. Nobody needs an
account.

## Host it

**Windows** 10 or 11, or Windows Server 2019 and later

1. Unpack `forge-graph-windows.zip` into a folder, such as `C:\forge-graph`. Don't run it from inside the zip.
2. Double-click `forge-graph.exe`. If Windows says it protected your PC, choose **More info**, then **Run anyway**: the program
   isn't signed.
3. If the firewall asks, allow it. Then open `http://localhost:8080`.

A window stays open while it runs. Closing the window stops the server. To start it when you sign in, press `Win`+`R`, enter
`shell:startup`, and put a shortcut to `forge-graph.exe` in the folder that opens.

**Docker**, on any system. On Windows, that's Docker Desktop. You need only `compose.yaml` from the download

```bash
docker compose up -d                                             # http://localhost:8080
DOMAIN=graph.example.com docker compose --profile https up -d    # https, with its certificate
```

It needs a processor with AVX2, which most made since 2015 have. A rented server may need it turned on.

**Linux** without Docker, with `curl` installed

```bash
./forge-graph                 # http://localhost:8080
PORT=9000 ./forge-graph
```

`forge-graph.service` keeps it running with systemd. Behind your own nginx or Caddy, pass it `Host` and
`X-Forwarded-Proto`, or set `URL`.

## Let people in

At first, only your own computer can open it. Open a project on the computer that runs the server and choose **Share**. There
are two kinds of link, and neither needs a domain or open ports.

**Get a permanent link** gives your computer an address that never changes. Links you post keep working after updates, after
restarts and after the computer was off, whenever Forge graph is running. It uses [Tailscale](https://tailscale.com/download),
which is free. You do this once:

1. Install Tailscale on that computer and sign in.
2. Choose **Get a permanent link**. Tailscale asks if the computer may have a public address. Choose **Open Tailscale** and agree.
3. The link appears in **Share**. It can take a few minutes before it opens for others the first time.

The address is your computer's name in Tailscale, such as `https://my-pc.tail1234.ts.net`. Change the name there first if you don't
want people to see it, and don't change it later. The people who open the link don't need Tailscale. On Linux, run
`sudo tailscale set --operator=$USER` once if it says it needs permission.

**Quick link** needs no account. It uses Cloudflare's free quick tunnels: the first time, it downloads their program, about 50 MB,
and keeps it in the `data` folder. The link stays the same through updates. It ends when Forge graph or the computer is turned
off, or if Cloudflare drops it, and the next one is different. Use it to show someone a script now, not for posts that should last.

Your own domain also works. **On Windows**, get [Caddy](https://caddyserver.com/download) for Windows, point the domain at your PC, open
ports 80 and 443, and run:

```bat
caddy reverse-proxy --from graph.example.com --to localhost:8080
```

With Docker, the `https` profile above does it for you. For a permanent link without a domain, install Tailscale on the computer
that runs Docker and run `tailscale funnel --bg 8080`. Put the address it prints in `.env` as `URL=https://…`, and run
`docker compose up -d` again.

## Settings

Without Docker, settings are lines in `settings.txt`, which the program makes beside itself the first time it starts. Environment
variables work too. With Docker, they are lines in
a file called `.env` beside `compose.yaml`.

| Setting | Is | Usual |
| --- | --- | --- |
| `PORT` | Where it listens | `8080` |
| `HOST` | The one address it listens on, like `127.0.0.1` behind a proxy | all of them |
| `DATA` | The folder projects are kept in. Copy it to back up | `data` beside the program |
| `PUBLIC_LINK` | `permanent` or `on` opens that link or a quick one when it starts. A permanent link you made opens again without this | off |
| `URL` | Its public address, when links come out wrong | what the browser asked for |
| `UPDATES` | `auto` updates by itself, `off` never looks | asks you |
| `BOT_KEY` | A secret bots must send. Set it if the server is public | none |
| `MAX_MB` | The most all projects may take | `2048` |
| `LLM_URL`, `LLM_MODEL`, `LLM_KEY` | Your model, below | none |
| `LLM_PER_HOUR` | How many questions it answers in an hour | `60` |

A project's link is its only key: whoever has it can read and change the project. Links can't be guessed.

**Pictures:** the game's icons and sounds aren't included. Put your own `icons` and `sounds` folders in `site`
to show them; without them there are dots.

## Update

**Windows, and Linux without Docker:** when a new version is out, the page says so on the computer that runs the server. Choose
**Update**. It downloads the release, checks it, and starts again in the same window, in a few seconds. Your projects, settings,
icons and sounds stay, and open pages ask to refresh. If anything is wrong with the download, nothing changes.
Public links stay open and keep their address. Only the update to 0.5 from an older version ends a quick link.

**Check for updates** in the menu looks right away. With `UPDATES=auto` in the settings it updates by itself when nobody is in a project, which suits a server you don't sit at.
`UPDATES=off` never looks for new versions.

**Docker:** in the folder with `compose.yaml`:

```bash
docker compose pull && docker compose up -d
```

## Your model

Two ways, and both can be used at once.

**It answers in the page.** Give the server any model with an OpenAI-style chat API (OpenAI, OpenRouter,
Ollama, LM Studio, vLLM…). **Ask** then gets an **Ask** button: the model looks through the graph with the
tools below and answers in a comment, and it can fix the graph if it's asked to. Everyone can undo that.

On Windows, put the same names in `settings.txt`, one a line.

```bash
LLM_URL=http://localhost:11434/v1 LLM_MODEL=qwen3:32b ./forge-graph
LLM_URL=https://openrouter.ai/api/v1 LLM_MODEL=… LLM_KEY=… ./forge-graph
```

**Yours joins from outside.** In the page, **Ask** has a line to paste to your AI. That line has all it needs, so anything that
can run a command works, with a local model too. It reads the script, comments and makes fixes while you watch.

- **Pi**, and other agents without MCP: paste the line, or send it as the prompt in RPC mode. To have the agent know Forge scripts
  before you ask, copy the folders in `skills`, beside the program, to `~/.agents/skills`.
- **Claude Code**, and others with MCP: use the second line. `/mcp/<project>` is one project, and `/mcp` is all of them, for a
  bot's model. `/mcp` also has `new_project`, which takes a Waypoint link. With `BOT_KEY` set, `/mcp` needs the header
  `Authorization: Bearer <key>`. One project's address doesn't.

## Your bot

Send the text of a post. If there's a Waypoint link in it, a project is made and the answer says what's wrong. When a post links a
map and its mode, both go in one project and are checked together.

```bash
curl https://graph.example.com/api/projects \
  -H 'Content-Type: application/json' -H 'Authorization: Bearer <BOT_KEY>' \
  -d '{"text": "https://www.halowaypoint.com/halo-infinite/ugc/modes/…", "question": "The hill never moves", "by": "Ann"}'
```

```json
{
  "id": "spj9ze9iffgyejjw",
  "url": "https://graph.example.com/p/spj9ze9iffgyejjw",
  "name": "Firefight:King of the Hill", "brains": 2, "nodes": 165, "errors": 1, "warnings": 0,
  "problems": [{"level": "error", "title": "Object input not connected", "text": "…", "node": "Set Player.lastPersonalScore", "brain": "Mode Brain 1", "url": "…#167"}],
  "post": "**Firefight:King of the Hill** · 2 brains, 165 nodes\n1 error…"
}
```

`post` is ready to send to Discord. `question` and `by` can be left out; the question is shown on the graph.
Something that can't be opened gives `{"error": "…"}`, which is also fit to show.

With discord.js, a thread for each script posted:

```js
client.on('messageCreate', async m => {
  if (m.author.bot || !m.content.includes('halowaypoint.com')) return;
  const r = await fetch(`${GRAPH}/api/projects`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Authorization: `Bearer ${BOT_KEY}`},
    body: JSON.stringify({text: m.content, by: m.author.displayName}),
  }).then(r => r.json());
  if (r.error) return m.reply(r.error);
  const thread = await m.startThread({name: r.name.slice(0, 100)});
  await thread.send(r.post);
});
```

| Call | Gives |
| --- | --- |
| `POST /api/projects` | A new project, as above |
| `GET /api/projects/<id>` | The same for one as it is now, with who has been in it (`people`) and how many are there (`here`) |
| `GET /p/<id>/ai` | A page that tells any AI how to work on the project. It needs no key |
| `POST /api/projects/<id>/tools/<tool>` | What a tool says: `{"text": "…"}`. Send its arguments as JSON |
| `GET /api/tools` | The tools, as `tools` for an OpenAI-style chat API: hand them to your bot's model and pass its calls to the address above |
| `GET /version` | That it's running |
