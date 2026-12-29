#!/bin/sh
# Compiles the simulated server of the shop game for the browser. The result is
# committed, so building the site does not need Rust.
set -e
cd "$(dirname "$0")/.."
target=wasm32-unknown-unknown
# Without this the file would contain the folders of whoever built it
# (separated by \037, because a folder name can contain spaces)
CARGO_ENCODED_RUSTFLAGS=$(printf -- '--remap-path-prefix=%s=/home\037--remap-path-prefix=%s=/portfolio' "$HOME" "$PWD")
export CARGO_ENCODED_RUSTFLAGS
cargo build --release --locked --target "$target" --manifest-path rust/shop/Cargo.toml
cp "rust/shop/target/$target/release/shop.wasm" src/components/ShopGame/shop.wasm
