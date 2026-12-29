use super::outbound::SeedUnavailable;
use crate::domain::{Card, Decision, Score};

/// A round as it is handed out: the answers stay inside.
pub struct Hand {
    /// Rebuilds the same round when it is time to score it
    pub seed: u32,
    pub cards: Vec<Card>,
}

pub trait PlayFirewall {
    fn deal(&self) -> Result<Hand, SeedUnavailable>;

    /// `None` when there is not one decision for every request.
    fn score(&self, seed: u32, decisions: &[Decision]) -> Option<Score>;
}
