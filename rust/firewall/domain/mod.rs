//! The rules of the game. Nothing here knows about HTTP, JSON or Vercel.

mod round;
mod shuffler;

pub use round::{Card, Case, Decision, ROUND_LENGTH, Round, Score, Verdict};
