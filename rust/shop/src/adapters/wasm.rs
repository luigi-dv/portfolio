//! The door between the page and the game. Text crosses it one byte at a
//! time: slower than sharing memory, but it needs no pointers, and a reply is
//! only a few kilobytes.
#![allow(unsafe_code)] // `no_mangle` counts as unsafe; nothing else here is

use std::cell::RefCell;

use serde::Serialize;

use crate::{Game, boot as start};

/// More than the longest line the shell accepts
const MAX_INPUT: usize = 1024;

thread_local! {
    static GAME: RefCell<Game> = RefCell::new(start(0));
    static INPUT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
    static OUTPUT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
}

/// Keeps a reply for the page to read, and returns its length.
fn reply(value: &impl Serialize) -> usize {
    let json = serde_json::to_vec(value).unwrap_or_default();
    OUTPUT.with_borrow_mut(|output| {
        *output = json;
        output.len()
    })
}

#[unsafe(no_mangle)]
pub extern "C" fn boot(seed: u32) -> usize {
    GAME.with_borrow_mut(|game| {
        *game = start(seed);
        reply(&game.status())
    })
}

#[unsafe(no_mangle)]
pub extern "C" fn next_tick() -> usize {
    GAME.with_borrow_mut(|game| reply(&game.tick()))
}

#[unsafe(no_mangle)]
pub extern "C" fn write_byte(byte: u8) {
    INPUT.with_borrow_mut(|input| {
        if input.len() < MAX_INPUT {
            input.push(byte);
        }
    });
}

/// Runs the line that was written.
#[unsafe(no_mangle)]
pub extern "C" fn run_line() -> usize {
    let line = INPUT.with_borrow_mut(std::mem::take);
    let line = String::from_utf8_lossy(&line);
    GAME.with_borrow_mut(|game| reply(&game.run(&line)))
}

#[unsafe(no_mangle)]
pub extern "C" fn read_byte(index: usize) -> u8 {
    OUTPUT.with_borrow(|output| output.get(index).copied().unwrap_or_default())
}
