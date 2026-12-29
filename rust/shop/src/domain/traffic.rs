//! The requests that reach the server, and what the logs keep of them.

use std::collections::VecDeque;
use std::net::Ipv4Addr;

pub const LOGIN: &str = "/login";
/// Where customers go
pub const PATHS: [&str; 5] = ["/", "/products", "/products/boots", "/cart", "/checkout"];

/// Many people behind one address, all of them real
pub const OFFICE: Ipv4Addr = Ipv4Addr::new(192, 0, 2, 10);
/// A customer who shares a provider with the attacker
pub const NEIGHBOUR: Ipv4Addr = Ipv4Addr::new(203, 0, 113, 200);

const LOG_LINES: usize = 200;

pub struct Request {
    pub address: Ipv4Addr,
    pub path: &'static str,
    pub is_attack: bool,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Outcome {
    Blocked,
    Limited,
    ShopDown,
    WrongPassword,
    Served,
}

impl Outcome {
    /// Whether the request reached the shop
    pub fn is_let_in(self) -> bool {
        matches!(self, Self::WrongPassword | Self::Served)
    }
}

pub struct Access {
    /// Seconds since midnight
    pub time: u32,
    pub address: Ipv4Addr,
    pub path: &'static str,
    pub outcome: Outcome,
}

/// The intruder came in through the preview port.
pub struct BreakIn {
    pub time: u32,
}

/// Keeps the newest entries.
pub struct Log<T>(VecDeque<T>);

impl<T> Log<T> {
    pub fn new() -> Self {
        Self(VecDeque::new())
    }

    pub fn add(&mut self, entry: T) {
        if self.0.len() == LOG_LINES {
            self.0.pop_front();
        }
        self.0.push_back(entry);
    }

    pub fn iter(&self) -> impl Iterator<Item = &T> {
        self.0.iter()
    }
}
