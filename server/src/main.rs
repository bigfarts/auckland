//! WebTransport only. Vite or GitHub Pages serves the static viewer.
mod config;
mod rooms;

use config::Config;
use rooms::{Hello, Rooms};
use std::{
    env,
    sync::Arc,
    time::{Duration, Instant},
};
use tokio::{
    signal,
    sync::Semaphore,
    time::{MissedTickBehavior, interval, timeout},
};
use wtransport::{
    Connection, Endpoint, SendStream, ServerConfig, VarInt, endpoint::IncomingSession,
    quinn::TransportConfig,
};

type Result<T> = std::result::Result<T, Box<dyn std::error::Error + Send + Sync>>;
const DEADLINE: Duration = Duration::from_secs(8);
const CAPACITY: usize = 256;

async fn connect(incoming: IncomingSession, origins: &[String]) -> Result<Connection> {
    let request = incoming.await?;
    if request.path() != "/walk" {
        request.not_found().await;
        return Err("Unknown path".into());
    }
    if !origins.iter().any(|s| Some(s.as_str()) == request.origin()) {
        request.forbidden().await;
        return Err("Origin denied".into());
    }
    Ok(request.accept().await?)
}

// The client half-closes exactly one bidirectional stream after its hello.
// Its receive direction stays open for ordered membership changes.
async fn introduction(conn: &Connection) -> Result<(SendStream, Hello)> {
    let (send, mut stream) = conn.accept_bi().await?;
    let mut buf = [0; 513];
    let mut n = 0;
    while let Some(count) = stream.read(&mut buf[n..]).await? {
        n += count;
        if n == buf.len() {
            return Err("Oversized hello".into());
        }
    }
    let hello = Hello::parse(&buf[..n]).ok_or("Invalid hello")?;
    Ok((send, hello))
}

async fn walk(conn: &Connection, rooms: Rooms) -> Result<()> {
    let (mut send, hello) = timeout(DEADLINE, introduction(conn)).await??;
    let Some(mut visitor) = rooms.join(hello) else {
        timeout(DEADLINE, async {
            send.write_all(b"{\"error\":\"full\"}\n").await?;
            send.finish().await
        })
        .await??;
        return Ok(());
    };
    let mut timer = interval(Duration::from_millis(50));
    timer.set_missed_tick_behavior(MissedTickBehavior::Skip);
    let mut packet = Vec::with_capacity(480);
    let mut budget = 100.0_f32;
    let mut last = Instant::now();
    loop {
        tokio::select! {
            pose = conn.receive_datagram() => {
                let now = Instant::now();
                budget = (budget + (now-last).as_secs_f32()*60.0).min(100.)-1.;
                last = now;
                if budget < 0. || !visitor.receive(&pose?) { return Err("Invalid motion".into()); }
            }
            _ = timer.tick() => {
                if last.elapsed() > Duration::from_secs(40) {return Err("Inactive".into());}
                if let Some(line) = visitor.snapshot(&mut packet) {
                    timeout(DEADLINE, send.write_all(&line)).await??;
                }
                if !packet.is_empty() { conn.send_datagram(&packet)?; }
            }
            // No other application streams are part of the protocol.
            _ = conn.accept_bi() => return Err("Extra stream".into()),
            _ = conn.accept_uni() => return Err("Extra stream".into()),
        }
    }
}

async fn shutdown() -> std::io::Result<()> {
    #[cfg(unix)]
    {
        let mut term = signal::unix::signal(signal::unix::SignalKind::terminate())?;
        tokio::select! {
            stop = signal::ctrl_c() => stop,
            _ = term.recv() => Ok(()),
        }
    }
    #[cfg(not(unix))]
    signal::ctrl_c().await
}

#[tokio::main]
async fn main() -> Result<()> {
    if env::args().any(|arg| arg == "--help" || arg == "-h") {
        println!("{}", config::HELP);
        return Ok(());
    }
    let cfg = Config::parse(env::args().skip(1))?;
    let (identity, pin) = cfg.identity().await?;
    let mut transport = TransportConfig::default();
    // Leave room for the HTTP/3 control streams and CONNECT itself.
    transport
        .max_concurrent_bidi_streams(6u32.into())
        .max_concurrent_uni_streams(6u32.into())
        .stream_receive_window(16_384u32.into())
        .receive_window(65_536u32.into())
        .send_window(65_536)
        .datagram_receive_buffer_size(Some(8192))
        .datagram_send_buffer_size(4096);
    let server = Endpoint::server(
        ServerConfig::builder()
            .with_bind_address(cfg.listen)
            .with_custom_transport(identity, transport)
            .max_idle_timeout(Some(Duration::from_secs(45)))?
            .build(),
    )?;
    let addr = server.local_addr()?;
    let _discovery = pin.map(|p| p.publish(addr)).transpose()?;
    let origins = Arc::new(cfg.origins);
    let rooms = Rooms::default();
    let slots = Arc::new(Semaphore::new(CAPACITY));
    let stop = shutdown();
    tokio::pin!(stop);
    println!("Auckland walks listening on UDP {addr}");
    loop {
        let incoming = tokio::select! {
            incoming = server.accept() => incoming,
            result = &mut stop => { result?; break; }
        };
        let Ok(permit) = slots.clone().try_acquire_owned() else {
            incoming.refuse();
            continue;
        };
        let (origins, rooms) = (origins.clone(), rooms.clone());
        tokio::spawn(async move {
            let _permit = permit;
            if let Ok(Ok(conn)) = timeout(DEADLINE, connect(incoming, &origins)).await {
                let result = walk(&conn, rooms).await;
                conn.close(VarInt::from_u32(u32::from(result.is_err())), b"Walk ended");
            }
        });
    }
    server.close(VarInt::from_u32(0), b"Server stopped");
    let _ = timeout(Duration::from_secs(2), server.wait_idle()).await;
    Ok(())
}
