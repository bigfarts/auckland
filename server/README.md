# Auckland shared walks

The Rust relay uses [wtransport](https://docs.rs/wtransport/) and Tokio. The browser connects directly over WebTransport on HTTP/3. The [viewer](https://bigfarts.github.io/auckland/) still runs on GitHub Pages. Walking alone needs no server, account or network connection to the relay. There is no WebSocket or TCP fallback.

## Try two tabs

Use Rust 1.88 or newer. From the repository root, start the viewer in one terminal and the relay in another.

```sh
python3 -m http.server 5196 --bind 127.0.0.1
```

```sh
cd server
cargo run --locked -- --dev
```

With Node installed, `npm run multiplayer` in the project root runs the same Rust command. If the viewer is already running on port 5196, keep it open.

1. Open [the local viewer](http://127.0.0.1:5196/) in a browser with WebGPU and WebTransport. Press **U** or open **Menu → Together**.
2. Enter an optional display name, choose **Start a walk**, then **Copy invite**.
3. Open that link in another tab on this computer. Press **Join walk**. Following a link only previews the invitation. Confirm the server before joining.
4. Walk with **W A S D**. Look for the other walker on the minimap. Press **U** and choose **Meet**, or tap the marker on the full map and choose **Walk nearby**. **Leave walk** returns to solo mode.

Local mode binds UDP `127.0.0.1:4433`. It generates a temporary TLS identity in memory and writes its public fingerprint to `server/walk.local.json`. Only a loopback viewer reads it. The invitation cannot supply a certificate. Restart the relay to refresh its 13-day certificate. Run it from this directory so the viewer can find the file. A standalone `file:` copy of the viewer works for solo walks.

For a different local viewer port, run `cargo run --locked -- --dev --origins http://127.0.0.1:5197,http://localhost:5197`. Add `--listen 127.0.0.1:4443` if UDP 4433 is busy. Use the exact browser origin, including the port. A local invitation works on the same machine only.

## Host a walk for friends

[GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) publishes the static viewer. Run one copy of the relay on a host with an Internet-facing UDP socket. For example, [Amazon Lightsail in Sydney](https://docs.aws.amazon.com/lightsail/latest/userguide/understanding-regions-and-availability-zones-in-amazon-lightsail.html) supports a [custom UDP firewall rule](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-editing-firewall-rules.html). Check [current plan prices](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-bundles.html) before provisioning.

1. Point a DNS name such as `walk.example.org` at the host's public IPv4 address. Allow inbound **UDP 4433** in both the provider firewall and the host firewall. Use the host directly. An ordinary HTTP reverse proxy will not forward this service.
2. Obtain a publicly trusted certificate and key for that name. A [DNS challenge](https://letsencrypt.org/docs/challenge-types/#dns-01-challenge) works without an HTTP listener. Keep the private key outside the repository. The example assumes the usual Let's Encrypt paths.
3. Build from `server/` on Linux with Rust and a C toolchain. If memory is tight, build on another Linux machine with the same architecture and compatible system libraries, then copy just the release binary and the unit file.

```sh
cargo build --locked --release
sudo install -m 0755 target/release/auckland-relay /usr/local/bin/auckland-relay
```

4. On a modern Linux host with [systemd credentials](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html#Credentials), replace `walk.example.org` in both paths in [the sample service](auckland-relay.service). Set `--origins` to the exact origins hosting the viewer. The Pages origin is `https://bigfarts.github.io`, with no path or trailing slash. Separate multiple origins with commas.

```sh
sudo install -m 0644 auckland-relay.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now auckland-relay
sudo systemctl status auckland-relay
```

5. Open [Auckland](https://bigfarts.github.io/auckland/), press **U**, paste `https://walk.example.org:4433/walk` with your own hostname, and start a walk. Send the **Copy invite** link to a friend. Both players should appear in the list. The endpoint speaks WebTransport, so opening it as a web page will not test the connection.
6. Restart the service after renewing its certificate. For example, run `systemctl restart auckland-relay` from the certificate manager's successful deployment hook. Active participants will need to rejoin.

To run without systemd, start the installed binary as a user with permission to read the certificate files.

```sh
auckland-relay --listen 0.0.0.0:4433 --origins https://bigfarts.github.io \
  --cert /path/to/fullchain.pem --key /path/to/privkey.pem
```

A shared server is optional. To prefill the field for a deployment, put the endpoint URL in the `content` of `<meta name="walk-server">` in `index.html`. The viewer only connects after the person chooses to start or join a walk.

## What a walk shares

- A walk holds up to 16 people. The relay admits up to 256 connections, including handshakes. It keeps room membership and the latest movement samples in memory. The last departure removes the room. A restart ends active walks.
- Treat the entire invitation as private. It contains an initial simulation view and a random 128-bit room ID in the fragment. Anyone with the link can join or reopen the room. Display names are unverified. Origin checks limit browser clients and do not authenticate people.
- The relay sees network addresses, display names and simulated poses. Other walkers receive names, coat colours, simulated positions and view directions. No GPS, microphone or camera access is needed. There is no built-in account system or persistent movement log.
- Each person controls their own time, weather and vehicle simulation. Riders show up on maps. Nearby walkers and flyers have animated figures. A distant player stays on the map until you get closer.
- A single bidirectional stream carries a small introduction and reliable roster changes. Unreliable datagrams carry 28-byte motion samples. The relay attaches player IDs, skips stale updates and batches the latest changes at 20 Hz. The map uses the most recent sample. For smoother motion on screen, the viewer buffers about 100 ms of movement for nearby visitors. It stops at the last known position during a network interruption. Idle clients send a heartbeat. The server disconnects inactive clients after 40 seconds.

## Verify changes

Run `cargo test --locked` and `cargo clippy --locked --all-targets -- -D warnings` here. For the browser checks, install the repository's development dependencies and Chrome and run both local processes above. From the repository root, run these checks.

```sh
node test/visitor.mjs
node test/visitor-map.mjs
node test/visitor-grade.mjs
node test/visitor-motion.mjs
URL=http://127.0.0.1:5196/ node test/walk-transport.mjs
URL=http://127.0.0.1:5196/ node test/walk-multiplayer.mjs
```

The transport test exercises two rooms, capacity, departure and re-entry. The scene test checks two independent WebGPU sessions, including movement, map selection and the phone layout. If connection attempts time out, verify the exact viewer origin, UDP path, hostname and certificate. For local sessions check that the viewer serves `/server/walk.local.json`.
