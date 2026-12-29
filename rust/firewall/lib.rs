//! "Be the firewall", in ports and adapters. Dependencies point inwards:
//!
//! ```text
//! adapters ──▶ ports ──▶ domain
//!              ▲           ▲
//!              └ application
//! ```
//!
//! `domain` holds the rules, `application` plays the game through the traits
//! in `ports`, and `adapters` connect those traits to HTTP, the system's
//! random numbers and the list of cases. `api/firewall.rs` puts them together.

pub mod adapters;
pub mod application;
pub mod domain;
pub mod ports;
