use super::*;
use serde_json::json;

fn login(name: &str) -> Hello {
    Hello {
        v: 1,
        name: name.into(),
        room: "c".repeat(32),
    }
}

fn sample(seq: u32) -> [u8; 28] {
    let mut packet = [0; 28];
    packet[..3].copy_from_slice(b"AK\x01");
    packet[4..8].copy_from_slice(&seq.to_le_bytes());
    for (b, f) in packet[8..].as_chunks_mut::<4>().0.iter_mut().zip([
        -572.5566_f32,
        43.,
        3091.25,
        -1.84672,
        -0.05418,
    ]) {
        b.copy_from_slice(&f.to_le_bytes());
    }
    packet
}

fn roster(m: &mut Membership, data: &mut Vec<u8>) -> serde_json::Value {
    let line = m.snapshot(data).unwrap();
    assert_eq!(line.last(), Some(&b'\n'));
    serde_json::from_slice(&line).unwrap()
}

#[test]
fn rooms_are_isolated_and_ephemeral() {
    let rooms = Rooms::default();
    let mut data = vec![];
    {
        let mut a = rooms.join(login("Tāmaki")).unwrap();
        let mut b = rooms.join(login("")).unwrap();
        let mut c = rooms
            .join(Hello {
                room: "a".repeat(32),
                ..login("Other")
            })
            .unwrap();
        assert!(a.receive(&sample(12)));
        assert!(a.receive(&sample(11)));
        let view = roster(&mut b, &mut data);
        assert_eq!(view["self"], 2);
        assert_eq!(
            view["members"],
            json!([
                {"name":"Tāmaki","id":1,"colour":COATS[0]},
                {"name":"Walker 2","id":2,"colour":COATS[1]}
            ])
        );
        assert_eq!(data.len(), 32);
        assert_eq!(&data[..4], &1u32.to_le_bytes());
        assert_eq!(&data[4..], &sample(12));
        assert!(b.snapshot(&mut data).is_none());
        assert!(data.is_empty());
        roster(&mut a, &mut data);
        assert!(data.is_empty());
        assert_eq!(
            roster(&mut c, &mut data)["members"]
                .as_array()
                .unwrap()
                .len(),
            1
        );
        assert!(data.is_empty());
        drop(a);
        assert_eq!(
            roster(&mut b, &mut data)["members"]
                .as_array()
                .unwrap()
                .len(),
            1
        );
        assert!(data.is_empty());
        let d = rooms.join(login("Rejoin")).unwrap();
        assert!(d.receive(&sample(u32::MAX)));
        assert!(d.receive(&sample(0)));
        assert!(d.receive(&sample(u32::MAX)));
        assert_eq!(roster(&mut b, &mut data)["members"][0]["id"], 3);
        assert_eq!(&data[4..], &sample(0));
    }
    assert!(rooms.0.lock().unwrap().is_empty());
}

#[test]
fn bounded_room_fits_one_datagram() {
    let rooms = Rooms::default();
    let mut group: Vec<_> = (0..SIZE)
        .map(|i| {
            let m = rooms.join(login(&i.to_string())).unwrap();
            assert!(m.receive(&sample(5)));
            m
        })
        .collect();
    assert!(rooms.join(login("Extra")).is_none());
    assert!(
        rooms
            .join(Hello {
                room: "a".repeat(32),
                ..login("Other")
            })
            .is_some()
    );
    let mut data = vec![];
    let view = roster(&mut group[0], &mut data);
    assert_eq!(view["members"].as_array().unwrap().len(), SIZE);
    assert_eq!(data.len(), 480);
    group.pop();
    assert!(rooms.join(login("New")).is_some());
}

#[test]
fn only_known_fields_and_valid_names() {
    let room = "1".repeat(32);
    let valid = json!({"v":1,"name":"  Pōhutukawa  ","room":room});
    assert_eq!(
        Hello::parse(valid.to_string().as_bytes()).unwrap().name,
        "Pōhutukawa"
    );
    for (key, bad) in [
        ("v", json!(0)),
        ("id", json!(1)),
        ("name", json!("a\nb")),
        ("name", json!("a\u{202e}b")),
        ("name", json!("ē".repeat(21))),
        ("name", json!("<bad>")),
        ("room", json!("oops")),
        ("room", json!("A".repeat(32))),
    ] {
        let mut packet = valid.clone();
        packet[key] = bad;
        assert!(Hello::parse(packet.to_string().as_bytes()).is_none());
    }
    assert!(Hello::parse(&[0xff]).is_none());
}

#[test]
fn invalid_datagrams_are_never_relayed() {
    for size in [0, 20, 27, 29, 1200] {
        assert!(Sample::read(&vec![0; size]).is_none());
    }
    for i in 0..4 {
        let mut packet = sample(0);
        packet[i] = 255;
        assert!(Sample::read(&packet).is_none());
    }
    for i in (8..28).step_by(4) {
        for val in [f32::INFINITY, f32::NEG_INFINITY, f32::NAN, -1e20] {
            let mut packet = sample(1);
            packet[i..i + 4].copy_from_slice(&val.to_le_bytes());
            assert!(Sample::read(&packet).is_none());
        }
    }
}

#[test]
fn concurrent_join_move_leave() {
    let rooms = Rooms::default();
    std::thread::scope(|scope| {
        for _ in 0..SIZE {
            scope.spawn(|| {
                for n in 0..50 {
                    let mut m = rooms.join(login("Mānuka")).unwrap();
                    assert!(m.receive(&sample(n)));
                    roster(&mut m, &mut vec![]);
                }
            });
        }
    });
    assert!(rooms.0.lock().unwrap().is_empty());
}
