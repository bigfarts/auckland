//! Each visitor owns their slot until the task exits, even on cancellation.
//! The lock protects one small, in-memory table. Never hold it across I/O.
use serde::{Deserialize, Serialize};
use std::{
    collections::HashMap,
    sync::{Arc, Mutex},
};

const SIZE: usize = 16;
const COATS: [u32; SIZE] = [
    0x268e82, 0xe67047, 0x6b88dc, 0xe0af3d, 0xb86aa7, 0x94b64d, 0x389ccc, 0xcf535e, 0x9572d2,
    0x60835e, 0xc0885d, 0x6177a2, 0xe89297, 0x7c674d, 0x4aaebb, 0xb59cb8,
];

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Hello {
    v: u8,
    room: String,
    name: String,
}

impl Hello {
    pub fn parse(data: &[u8]) -> Option<Self> {
        let mut hello: Hello = serde_json::from_slice(data).ok()?;
        let valid = hello.v == 1
            && hello.room.len() == 32
            && hello
                .room
                .bytes()
                .all(|c| c.is_ascii_digit() || (b'a'..=b'f').contains(&c))
            && hello.name.chars().count() <= 20
            && hello.name.chars().all(|c| {
                c.is_alphanumeric() || matches!(c, '\u{0300}'..='\u{036f}') || " ._-'’".contains(c)
            });
        hello.name = hello.name.trim().to_owned();
        valid.then_some(hello)
    }
}

struct Sample {
    seq: u32,
    bytes: [u8; 28],
}

impl Sample {
    fn read(packet: &[u8]) -> Option<Self> {
        let bytes = <[u8; 28]>::try_from(packet).ok()?;
        if bytes[..3] != *b"AK\x01" || bytes[3] > 2 {
            return None;
        }
        // NZTM offsets in metres, height above datum, yaw and pitch.
        let bounds = [
            150_000.,
            1200.,
            150_000.,
            std::f32::consts::PI,
            std::f32::consts::FRAC_PI_2,
        ];
        for (field, limit) in bytes[8..].as_chunks::<4>().0.iter().zip(bounds) {
            let value = f32::from_le_bytes(*field);
            if !value.is_finite() || value.abs() > limit {
                return None;
            }
        }
        Some(Self {
            seq: u32::from_le_bytes(bytes[4..8].try_into().ok()?),
            bytes,
        })
    }
}

#[derive(Serialize)]
struct Walker {
    id: u32,
    name: String,
    colour: u32,
    #[serde(skip)]
    sample: Option<Sample>,
}

#[derive(Default)]
struct Room {
    seats: [Option<Walker>; SIZE],
    revision: u64,
    next: u32,
}

#[derive(Clone, Default)]
pub struct Rooms(Arc<Mutex<HashMap<String, Room>>>);

pub struct Membership {
    rooms: Rooms,
    key: String,
    slot: usize,
    revision: u64,
    sent: [Option<(u32, u32)>; SIZE],
}

impl Rooms {
    pub fn join(&self, hello: Hello) -> Option<Membership> {
        let mut rooms = self.0.lock().unwrap();
        let r = rooms.entry(hello.room.clone()).or_default();
        let slot = r.seats.iter().position(Option::is_none)?;
        r.next = r.next.checked_add(1)?;
        let name = if hello.name.is_empty() {
            format!("Walker {}", slot + 1)
        } else {
            hello.name
        };
        r.seats[slot] = Some(Walker {
            id: r.next,
            name,
            colour: COATS[slot],
            sample: None,
        });
        r.revision += 1;
        Some(Membership {
            rooms: self.clone(),
            key: hello.room,
            slot,
            sent: [None; SIZE],
            revision: 0,
        })
    }
}

impl Drop for Membership {
    fn drop(&mut self) {
        let mut rooms = self.rooms.0.lock().unwrap();
        if let Some(r) = rooms.get_mut(&self.key) {
            r.seats[self.slot] = None;
            r.revision += 1;
            if r.seats.iter().all(Option::is_none) {
                rooms.remove(&self.key);
            }
        }
    }
}

impl Membership {
    pub fn receive(&self, packet: &[u8]) -> bool {
        let Some(sample) = Sample::read(packet) else {
            return false;
        };
        let mut rooms = self.rooms.0.lock().unwrap();
        let r = rooms.get_mut(&self.key).unwrap();
        let person = r.seats[self.slot].as_mut().unwrap();
        // A delayed datagram cannot roll the pose back, even at u32 wrap.
        if person
            .sample
            .as_ref()
            .is_none_or(|old| sample.seq.wrapping_sub(old.seq) as i32 > 0)
        {
            person.sample = Some(sample);
        }
        true
    }

    /// One reliable roster per change. At most 15 samples fit in a single
    /// 480-byte datagram. A slow receiver only ever gets the latest pose.
    pub fn snapshot(&mut self, data: &mut Vec<u8>) -> Option<Vec<u8>> {
        let rooms = self.rooms.0.lock().unwrap();
        let r = &rooms[&self.key];
        let mut control = None;
        if self.revision != r.revision {
            #[derive(Serialize)]
            struct Roster<'a> {
                v: u8,
                #[serde(rename = "self")]
                id: u32,
                members: Vec<&'a Walker>,
            }
            let roster = Roster {
                v: 1,
                id: r.seats[self.slot].as_ref().unwrap().id,
                members: r.seats.iter().flatten().collect(),
            };
            let mut line = serde_json::to_vec(&roster).unwrap();
            line.push(b'\n');
            control = Some(line);
            self.revision = r.revision;
            self.sent.fill(None);
        }
        data.clear();
        for (i, seat) in r.seats.iter().enumerate() {
            if i == self.slot {
                continue;
            }
            let Some(person) = seat else { continue };
            let Some(pose) = &person.sample else { continue };
            let mark = Some((person.id, pose.seq));
            if self.sent[i] == mark {
                continue;
            }
            self.sent[i] = mark;
            data.extend_from_slice(&person.id.to_le_bytes());
            data.extend_from_slice(&pose.bytes);
        }
        control
    }
}

#[cfg(test)]
mod tests;
