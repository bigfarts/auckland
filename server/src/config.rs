use crate::Result;
use std::{
    fmt::Write,
    fs,
    net::{IpAddr, Ipv4Addr, Ipv6Addr, SocketAddr},
};
use time::{OffsetDateTime, format_description::well_known::Rfc3339};
use url::Url;
use wtransport::Identity;

pub const HELP: &str = "auckland-relay --dev [--listen 127.0.0.1:4433] [--origins http://127.0.0.1:5196,http://localhost:5196]
auckland-relay --listen 0.0.0.0:4433 --origins https://bigfarts.github.io --cert chain.pem --key key.pem";

pub struct Config {
    pub listen: SocketAddr,
    pub origins: Vec<String>,
    tls: Option<(String, String)>,
}

fn exact_origin(raw: &str, dev: bool) -> bool {
    let Ok(url) = Url::parse(raw) else {
        return false;
    };
    let local = matches!(url.host_str(), Some("localhost" | "127.0.0.1" | "[::1]"));
    !raw.contains('*')
        && url.origin().ascii_serialization() == raw
        && (!dev || local)
        && (url.scheme() == "https" || (local && url.scheme() == "http"))
}

impl Config {
    pub fn parse(mut args: impl Iterator<Item = String>) -> Result<Self> {
        let mut dev = false;
        let mut listen = "127.0.0.1:4433".parse::<SocketAddr>()?;
        let (mut origins, mut chain, mut key) = (None, None, None);
        while let Some(flag) = args.next() {
            let mut value = || {
                args.next()
                    .filter(|s| !s.is_empty() && !s.starts_with("--"))
                    .ok_or_else(|| format!("Missing value for {flag}"))
            };
            match flag.as_str() {
                "--dev" => dev = true,
                "--listen" => listen = value()?.parse()?,
                "--origins" => origins = Some(value()?),
                "--cert" => chain = Some(value()?),
                "--key" => key = Some(value()?),
                _ => return Err(format!("Unknown option {flag}\n{HELP}").into()),
            }
        }

        let tls = match (dev, chain, key) {
            (true, None, None)
                if listen.ip() == IpAddr::V4(Ipv4Addr::LOCALHOST)
                    || listen.ip() == IpAddr::V6(Ipv6Addr::LOCALHOST) =>
            {
                None
            }
            (true, _, _) => {
                return Err(
                    "--dev requires 127.0.0.1 or ::1 and generates its own certificate".into(),
                );
            }
            (false, Some(c), Some(k)) if origins.is_some() => Some((c, k)),
            _ => return Err(HELP.into()),
        };
        let list = origins.unwrap_or_else(|| "http://127.0.0.1:5196,http://localhost:5196".into());
        let origins = list
            .split(',')
            .map(str::trim)
            .map(String::from)
            .collect::<Vec<_>>();
        for raw in &origins {
            if !exact_origin(raw, dev) {
                return Err(format!("Expected an exact viewer origin, got {raw:?}").into());
            }
        }
        Ok(Self {
            listen,
            origins,
            tls,
        })
    }

    pub async fn identity(&self) -> Result<(Identity, Option<LocalPin>)> {
        if let Some((chain, key)) = &self.tls {
            return Ok((Identity::load_pemfiles(chain, key).await?, None));
        }
        // WebTransport accepts a pinned, short-lived P-256 certificate on
        // loopback. Its private key only exists in this process.
        let start = OffsetDateTime::now_utc() - time::Duration::minutes(1);
        let end = start + time::Duration::days(13);
        let id = Identity::self_signed_builder()
            .subject_alt_names(["localhost", "127.0.0.1", "::1"])
            .validity_period(start, end)
            .build()?;
        let hash = id.certificate_chain().as_slice()[0].hash();
        let mut pin = String::with_capacity(64);
        for byte in hash.as_ref() {
            write!(&mut pin, "{byte:02x}")?;
        }
        Ok((
            id,
            Some(LocalPin {
                pin,
                expires: end.format(&Rfc3339)?,
            }),
        ))
    }
}

pub struct LocalPin {
    pin: String,
    expires: String,
}

const DISCOVERY: &str = "walk.local.json";
pub struct Discovery(String);

impl LocalPin {
    pub fn publish(self, addr: SocketAddr) -> Result<Discovery> {
        let info = serde_json::json!({
            "url": format!("https://{addr}/walk"), "pin":self.pin, "expires":self.expires
        })
        .to_string();
        fs::write(DISCOVERY, &info)?;
        Ok(Discovery(info))
    }
}

impl Drop for Discovery {
    fn drop(&mut self) {
        if fs::read_to_string(DISCOVERY).is_ok_and(|s| s == self.0) {
            let _ = fs::remove_file(DISCOVERY);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn parse(args: &str) -> Result<Config> {
        Config::parse(args.split_whitespace().map(String::from))
    }

    #[test]
    fn origins_must_be_exact() {
        assert!(exact_origin("https://bigfarts.github.io", false));
        assert!(exact_origin("http://localhost:5196", true));
        assert!(exact_origin("http://[::1]:5196", true));
        for origin in [
            "*",
            "https://*.example.org",
            "https://prod.example/walk",
            "https://prod.example/",
            "http://localhost.evil",
            "null",
            "file://",
            "https://login@localhost",
        ] {
            assert!(!exact_origin(origin, true));
            assert!(!exact_origin(origin, false));
        }
        assert!(!exact_origin("https://prod.example", true));
    }

    #[test]
    fn production_requires_tls_and_the_viewer_origin() {
        for bad in [
            "",
            "--dev --listen 0.0.0.0:4433",
            "--dev --cert chain.pem",
            "--dev --origins https://example.org",
            "--listen 0.0.0.0:4433",
            "--cert a --key b",
            "--origins --cert a --key b",
            "--dev --other",
        ] {
            assert!(parse(bad).is_err(), "{bad}");
        }
        assert!(parse("--listen 0.0.0.0:4433 --origins https://bigfarts.github.io --cert chain.pem --key key.pem").is_ok());
    }

    #[tokio::test]
    async fn dev_fingerprint_belongs_to_the_active_certificate() {
        let cfg = parse("--dev").unwrap();
        let (identity, pin) = cfg.identity().await.unwrap();
        let pin = pin.unwrap();
        let hash = identity.certificate_chain().as_slice()[0].hash();
        assert_eq!(pin.pin.len(), 64);
        for (i, byte) in hash.as_ref().iter().enumerate() {
            assert_eq!(
                u8::from_str_radix(&pin.pin[i * 2..i * 2 + 2], 16).unwrap(),
                *byte
            );
        }
        assert!(!pin.expires.is_empty());
        let (_, next) = cfg.identity().await.unwrap();
        assert_ne!(next.unwrap().pin, pin.pin);
    }
}
