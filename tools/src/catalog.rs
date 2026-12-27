//! Verify each allowlisted recording and its offline representation against local bytes.
use base64::{Engine, engine::general_purpose::STANDARD};
use serde::de::DeserializeOwned;
use std::{
    collections::{BTreeMap, BTreeSet},
    env, fs,
    path::{Path, PathBuf},
};
type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;
fn read_bank<T: DeserializeOwned>(path: &str) -> Result<T> {
    let s = fs::read_to_string(path)?;
    let (_, tail) = s
        .split_once("Object.freeze(")
        .ok_or("missing bank declaration")?;
    let payload = tail
        .trim()
        .strip_suffix(");")
        .ok_or("missing bank terminator")?;
    Ok(serde_json::from_str(payload)?)
}
fn scan(root: &Path, out: &mut BTreeSet<String>) -> Result<()> {
    for item in fs::read_dir(root)? {
        let path = item?.path();
        if path.is_dir() {
            scan(&path, out)?;
        } else if matches!(
            path.extension().and_then(|e| e.to_str()),
            Some("mp3" | "wav" | "m4a" | "ogg")
        ) {
            out.insert(path.to_string_lossy().replace('\\', "/"));
        }
    }
    Ok(())
}
fn run() -> Result<()> {
    if env::args().skip(1).any(|s| s != "--check") {
        return Err("Use md-audio-catalog [--check]".into());
    }
    let catalog: BTreeMap<String, Vec<String>> = read_bank("media/sfx/sfx-cozy.js")?;
    let bank: BTreeMap<String, String> = read_bank("media/sfx/sfx-offline.js")?;
    if catalog.is_empty() || catalog.values().any(Vec::is_empty) {
        return Err("empty sound group".into());
    }
    let expected: BTreeSet<_> = catalog.values().flatten().cloned().collect();
    if expected != bank.keys().cloned().collect() {
        return Err("offline file coverage differs".into());
    }
    let mut disk = BTreeSet::new();
    scan(Path::new("media/sfx"), &mut disk)?;
    if disk != expected {
        return Err("orphaned or missing sound file".into());
    }
    let mut total = 0;
    for name in expected.iter() {
        let path = PathBuf::from(name);
        if !name.starts_with("media/sfx/")
            || path
                .components()
                .any(|c| !matches!(c, std::path::Component::Normal(_)))
        {
            return Err("invalid sound path".into());
        }
        let (_, data) = bank[name]
            .split_once(";base64,")
            .ok_or("invalid data URI")?;
        let orig = fs::read(path)?;
        if orig.is_empty() || STANDARD.decode(data)? != orig {
            return Err(format!("byte mismatch: {name}").into());
        }
        total += orig.len();
    }
    println!(
        "PASS: {} effects, {} exact local/offline recordings, {} audio bytes.",
        catalog.len(),
        expected.len(),
        total
    );
    Ok(())
}
fn main() {
    if let Err(err) = run() {
        eprintln!("{err}");
        std::process::exit(1);
    }
}
