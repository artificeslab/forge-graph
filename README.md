# Forge graph

Find out why your Halo Infinite Forge script doesn't work, in a browser, with other people.

Paste the Waypoint link of a map, mode or prefab. Its node graphs open, and a list says what's wrong with them and how to
fix it. Add the mode a map is played with, and both are checked together. A map with your mode's prefab on it brings the mode too, with
the names of its brains. Send the page's link to someone and they're in the same graph with you. Nobody makes an account.

![A script open in Forge graph, with a problem explained beside it](docs/screenshot.png)

One small program runs it. It's made for scripting communities to host for their members, and it can answer Waypoint links
posted in your Discord.

## For scripters

- **See what's wrong.** The rules come from Halo Infinite's own scripts, so they catch what Forge doesn't tell you: a variable
  declared in the wrong scope, an event nothing triggers, a value that's empty when it's read. Some problems have a Fix button: it
  shows the graph before and after, with the steps to make the same change in Forge.
- **See what changed.** **Changes** shows the script as it was opened beside how it is now, and lists every change as a step
  to make in Forge. Anyone with the link can see it, so the script's owner knows what to do.
- **Follow the script.** Trace what runs before and after a node. See everywhere a variable, custom event or stopwatch is
  used, in every brain. Search all of them at once.
- **Check a map with its mode.** They share variables and events, so a project can hold several maps and modes. With only one of
  them open, it tells you what it can't check.
- **Work on it together.** Move nodes, change them, draw, and leave comments. Changes show for everyone as you make them, and
  you can undo yours. Pick a name and the project remembers who was there.
- **Ask an AI.** If the host has set one up, it reads the graph and answers in a comment. You can also connect your own.

It also opens `.mvar` files, and projects you saved from it.

It can't put a script back into Halo. When you've found the fix, make it in Forge.

## Host it

It runs on Windows, Linux or Docker. The program is 3 MB, has no database, and uses about 5 MB of memory. A project takes about
20 KB of disk. Download it from the [latest release](../../releases/latest).

**Windows**

1. Get `forge-graph-windows.zip` and unpack it into a folder.
2. Double-click `forge-graph.exe`. If Windows says it protected your PC, choose **More info**, then **Run anyway**.
3. Open `http://localhost:8080`.

**Linux**, with `x86_64` for most machines or `aarch64` for ARM

```bash
tar xzf forge-graph-x86_64.tar.gz
cd forge-graph
./forge-graph
```

**Docker**, with [compose.yaml](host/compose.yaml) in a folder. This one also sets up https for your domain:

```bash
DOMAIN=graph.example.com docker compose --profile https up -d
```

Without a domain, `docker compose up -d` is enough.

**To update**, choose **Update** when the page says a new version is out. It takes a few seconds and keeps your projects and
settings. With Docker, run `docker compose pull && docker compose up -d`.

**To let people in**, choose **Share**, then **Get a permanent link**. Its address never changes, so links posted in your
Discord keep working after updates and restarts. It needs no domain or open ports, only a free Tailscale account for whoever hosts.
**Quick link** needs no account, and lasts until you turn Forge graph off.

The [hosting guide](host/README.md) has the settings, your own domain, updates and backups.

A project's link is its only key. Anyone who has it can read and change the project, so share it as you would a password.

## Add it to your Discord

Your bot sends the text of a post to the server. If there's a Waypoint link in it, the server makes a project and answers with
its link, the problems it found, and a message that's ready to post.

```bash
curl https://graph.example.com/api/projects \
  -H 'Content-Type: application/json' \
  -d '{"text": "https://www.halowaypoint.com/halo-infinite/ugc/modes/...", "question": "The hill never moves"}'
```

The hosting guide has a [discord.js example](host/README.md#your-bot) that starts a thread for each script people post.

## Add your AI

- **In the page.** Give the server any model with an OpenAI-style API, such as OpenAI, OpenRouter or Ollama. People can then
  ask it about their script.
- **From your own tools.** Paste one line to any AI that can run a command, such as Pi with a local model, or connect Claude Code
  over MCP. It reads the project, comments on it and fixes it.

Both are in the [hosting guide](host/README.md#your-model). The [skills](skills) teach an AI how Forge scripts work and how to use
the tools, so point yours at them.

## Help make it better

If it reports a problem that isn't one, or misses one, open an issue with the Waypoint link and what happens in game.

## Licence

Forge graph is free to use, host and change under the [MIT licence](LICENSE). [THIRD-PARTY.txt](THIRD-PARTY.txt) has the licences
of what it includes. Neither covers Halo's own names and data.

Forge graph is made by fans. It isn't connected to Microsoft or Halo Studios. Halo is a trademark of Microsoft.
