//! A small simulated server for "The shop is under attack": a few files,
//! processes and ports, traffic that keeps arriving, and the rules the player
//! writes. Nothing here is real, and nothing leaves the visitor's browser.
//! Every address comes from the ranges reserved for documentation.
//!
//! It is built in ports and adapters, and dependencies point inwards:
//!
//! ```text
//! page ─▶ adapters::wasm ─▶ adapters::shell ─▶ ports::inbound::Server
//!                                                      ▲
//!                                            application::Machine ─▶ domain
//!                                                      │
//!              adapters::split_mix ─▶ ports::outbound::Chance
//! ```
//!
//! The machine answers with facts. Every word the player reads is written by
//! the shell.

mod adapters;
mod application;
mod domain;
mod ports;

use adapters::shell::Shell;
use adapters::split_mix::SplitMix;
use application::Machine;

type Game = Shell<Machine<SplitMix>>;

/// Puts the pieces together. The same seed always gives the same traffic.
fn boot(seed: u32) -> Game {
    Shell::new(Machine::new(SplitMix::new(seed)))
}
