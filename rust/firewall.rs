//! Rules of "Be the firewall": which requests a round contains, and which of
//! them deserved to be blocked. Nothing is stored. A round is built from its
//! seed, so the same seed always gives the same requests and can be scored
//! later without remembering who is playing.

use serde::{Deserialize, Serialize};

#[path = "firewall/pool.rs"]
mod pool;

pub const ROUND_LENGTH: usize = 12;
const FEWEST_ATTACKS: usize = 5;
const MOST_ATTACKS: usize = 7;

/// One request the player can meet, with its answer.
pub struct Case {
    pub request: &'static str,
    pub clue: &'static str,
    /// Shown only after the round
    pub reason: &'static str,
}

/// What the player sees while deciding. It never says which side is right.
#[derive(Debug, PartialEq, Serialize)]
pub struct Card {
    pub request: &'static str,
    pub clue: &'static str,
}

#[derive(Serialize)]
pub struct Round {
    pub seed: u32,
    pub cards: Vec<Card>,
}

#[derive(Clone, Copy, Debug, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Decision {
    Allow,
    Block,
    /// Ran out of time, so the request got through
    Missed,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Answers {
    pub seed: u32,
    pub decisions: Vec<Decision>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Verdict {
    pub is_attack: bool,
    pub is_correct: bool,
    pub reason: &'static str,
}

#[derive(Debug, Serialize)]
pub struct Score {
    pub attacks: usize,
    pub stopped: usize,
    pub visitors: usize,
    pub welcomed: usize,
    pub verdicts: Vec<Verdict>,
}

/// SplitMix64: small, and the same on every machine. It only shuffles cards,
/// so it does not need to be unpredictable.
struct Shuffler(u64);

impl Shuffler {
    fn next(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^ (z >> 31)
    }

    fn below(&mut self, limit: usize) -> usize {
        (self.next() % limit as u64) as usize
    }

    fn shuffle<T>(&mut self, items: &mut [T]) {
        for i in (1..items.len()).rev() {
            items.swap(i, self.below(i + 1));
        }
    }
}

/// The cases of a round, in order, each with whether it is an attack.
fn cases(seed: u32) -> Vec<(&'static Case, bool)> {
    let mut shuffler = Shuffler(u64::from(seed));
    let mut attacks: Vec<_> = pool::ATTACKS.iter().collect();
    let mut visitors: Vec<_> = pool::VISITORS.iter().collect();
    shuffler.shuffle(&mut attacks);
    shuffler.shuffle(&mut visitors);

    let count = FEWEST_ATTACKS + shuffler.below(MOST_ATTACKS - FEWEST_ATTACKS + 1);
    let mut round: Vec<_> = attacks
        .into_iter()
        .take(count)
        .map(|case| (case, true))
        .chain(
            visitors
                .into_iter()
                .take(ROUND_LENGTH - count)
                .map(|case| (case, false)),
        )
        .collect();
    shuffler.shuffle(&mut round);
    round
}

pub fn round(seed: u32) -> Round {
    let cards = cases(seed)
        .into_iter()
        .map(|(case, _)| Card {
            request: case.request,
            clue: case.clue,
        })
        .collect();
    Round { seed, cards }
}

/// Scores a finished round, or `None` when it does not have one decision for
/// every request.
pub fn score(answers: &Answers) -> Option<Score> {
    if answers.decisions.len() != ROUND_LENGTH {
        return None;
    }
    let verdicts: Vec<_> = cases(answers.seed)
        .into_iter()
        .zip(&answers.decisions)
        .map(|((case, is_attack), decision)| Verdict {
            is_attack,
            is_correct: (*decision == Decision::Block) == is_attack,
            reason: case.reason,
        })
        .collect();
    let count = |is_attack: bool, only_correct: bool| {
        verdicts
            .iter()
            .filter(|v| v.is_attack == is_attack && (v.is_correct || !only_correct))
            .count()
    };
    Some(Score {
        attacks: count(true, false),
        stopped: count(true, true),
        visitors: count(false, false),
        welcomed: count(false, true),
        verdicts,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashSet;

    fn answers(seed: u32, decide: impl Fn(bool) -> Decision) -> Answers {
        Answers {
            decisions: cases(seed).iter().map(|(_, a)| decide(*a)).collect(),
            seed,
        }
    }

    #[test]
    fn a_seed_always_gives_the_same_round() {
        assert_eq!(round(7).cards, round(7).cards);
        assert_ne!(round(7).cards, round(8).cards);
    }

    #[test]
    fn every_round_is_full_mixed_and_without_repeats() {
        for seed in 0..2_000 {
            let cases = cases(seed);
            let attacks = cases.iter().filter(|(_, attack)| *attack).count();
            let unique: HashSet<_> = cases.iter().map(|(case, _)| case.clue).collect();
            assert_eq!(cases.len(), ROUND_LENGTH);
            assert_eq!(unique.len(), ROUND_LENGTH);
            assert!((FEWEST_ATTACKS..=MOST_ATTACKS).contains(&attacks));
        }
    }

    #[test]
    fn a_card_does_not_give_the_answer_away() {
        let json = serde_json::to_string(&round(1)).unwrap();
        assert!(!json.contains("reason") && !json.contains("ttack"));
    }

    #[test]
    fn a_perfect_round_stops_every_attack_and_welcomes_everyone() {
        let perfect = |attack| {
            if attack {
                Decision::Block
            } else {
                Decision::Allow
            }
        };
        let score = score(&answers(3, perfect)).unwrap();
        assert_eq!(score.stopped, score.attacks);
        assert_eq!(score.welcomed, score.visitors);
        assert_eq!(score.attacks + score.visitors, ROUND_LENGTH);
    }

    #[test]
    fn blocking_everything_turns_every_visitor_away() {
        let score = score(&answers(3, |_| Decision::Block)).unwrap();
        assert_eq!(score.stopped, score.attacks);
        assert_eq!(score.welcomed, 0);
    }

    #[test]
    fn a_missed_request_gets_through() {
        let score = score(&answers(3, |_| Decision::Missed)).unwrap();
        assert_eq!(score.stopped, 0);
        assert_eq!(score.welcomed, score.visitors);
    }

    #[test]
    fn an_unfinished_round_has_no_score() {
        let decisions = vec![Decision::Allow; ROUND_LENGTH - 1];
        assert!(score(&Answers { seed: 1, decisions }).is_none());
    }
}
