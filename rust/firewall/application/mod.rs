//! Plays the game: the inbound port, built on the outbound ones.

use crate::domain::{Decision, Round, Score};
use crate::ports::inbound::{Hand, PlayFirewall};
use crate::ports::outbound::{CaseLibrary, SeedSource, SeedUnavailable};

pub struct Game<S, L> {
    seeds: S,
    library: L,
}

impl<S: SeedSource, L: CaseLibrary> Game<S, L> {
    pub fn new(seeds: S, library: L) -> Self {
        Self { seeds, library }
    }

    fn round(&self, seed: u32) -> Round<'_> {
        Round::build(seed, self.library.attacks(), self.library.visitors())
    }
}

impl<S: SeedSource, L: CaseLibrary> PlayFirewall for Game<S, L> {
    fn deal(&self) -> Result<Hand, SeedUnavailable> {
        let seed = self.seeds.seed()?;
        let cards = self.round(seed).cards();
        Ok(Hand { seed, cards })
    }

    fn score(&self, seed: u32, decisions: &[Decision]) -> Option<Score> {
        self.round(seed).score(decisions)
    }
}

#[cfg(test)]
mod tests {
    use std::collections::HashSet;

    use super::*;
    use crate::adapters::built_in_cases::BuiltInCases;
    use crate::domain::ROUND_LENGTH;

    struct Fixed(u32);

    impl SeedSource for Fixed {
        fn seed(&self) -> Result<u32, SeedUnavailable> {
            Ok(self.0)
        }
    }

    struct Broken;

    impl SeedSource for Broken {
        fn seed(&self) -> Result<u32, SeedUnavailable> {
            Err(SeedUnavailable("empty".into()))
        }
    }

    fn deal(seed: u32) -> Hand {
        Game::new(Fixed(seed), BuiltInCases).deal().unwrap()
    }

    #[test]
    fn a_seed_always_gives_the_same_round() {
        assert_eq!(deal(7).seed, 7);
        assert_eq!(deal(7).cards, deal(7).cards);
        assert_ne!(deal(7).cards, deal(8).cards);
    }

    #[test]
    fn no_request_is_dealt_twice_in_a_round() {
        for seed in 0..2_000 {
            let cards = deal(seed).cards;
            let unique: HashSet<_> = cards.iter().map(|card| card.clue).collect();
            assert_eq!(unique.len(), ROUND_LENGTH);
        }
    }

    #[test]
    fn without_a_seed_there_is_no_round() {
        assert!(Game::new(Broken, BuiltInCases).deal().is_err());
    }
}
