//! A CPU-only, offline second pass over the selected WGSL. Rebuilds actual
//! uniform offsets from Naga 30's parser independently from the JS interface reader.
use naga::valid::{Capabilities, ValidationFlags, Validator};
use naga::{AddressSpace, ArraySize, Handle, Module, Type, TypeInner};
use std::{env, fs, process};

fn descend(m: &Module, handle: Handle<Type>, prefix: &str, offset: u32, count: u32, stride: u32) {
    match &m.types[handle].inner {
        TypeInner::Struct { members, .. } => {
            for member in members {
                let text = member.name.as_ref().unwrap();
                let field = if prefix.is_empty() {
                    text.to_string()
                } else {
                    format!("{prefix}.{text}")
                };
                descend(m, member.ty, &field, offset + member.offset, count, stride);
            }
        }
        TypeInner::Array {
            base,
            size: ArraySize::Constant(size),
            stride: inner,
        } => {
            descend(
                m,
                *base,
                &format!("{prefix}[0]"),
                offset,
                size.get(),
                *inner,
            );
        }
        _ => println!("F\t{prefix}\t{offset}\t{count}\t{stride}"),
    }
}

fn check(filename: &str) -> Result<(), String> {
    let source = fs::read_to_string(filename).map_err(|e| e.to_string())?;
    let m = naga::front::wgsl::parse_str(&source).map_err(|e| e.emit_to_string(&source))?;
    let mut v = Validator::new(ValidationFlags::all(), Capabilities::default());
    v.validate(&m).map_err(|e| e.emit_to_string(&source))?;
    println!("OK\t{filename}");
    for (_, g) in m.global_variables.iter() {
        if g.space == AddressSpace::Uniform {
            let TypeInner::Struct { span, .. } = &m.types[g.ty].inner else {
                return Err("unstructured uniform".into());
            };
            println!("B\t{span}");
            descend(&m, g.ty, "", 0, 1, 0);
        }
    }
    Ok(())
}
fn main() {
    let mut n = 0;
    for name in env::args().skip(1) {
        if let Err(err) = check(&name) {
            eprintln!("ERROR\t{name}\n{err}");
            n += 1;
        }
    }
    if n != 0 {
        process::exit(1);
    }
}
