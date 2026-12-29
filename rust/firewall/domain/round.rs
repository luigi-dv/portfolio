//! Which requests a round contains, and which of them deserved to be blocked.
//! Nothing is stored. A round is built from its seed, so the same seed always
//! gives the same requests and can be scored later without remembering who is
//! playing.

use super::shuffler::Shuffler;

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
#[derive(Debug, PartialEq)]
pub struct Card {
    pub request: &'static str,
    pub clue: &'static str,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Decision {
    Allow,
    Block,
    /// Ran out of time, so the request got through
    Missed,
}

#[derive(Debug)]
pub struct Verdict {
    pub is_attack: bool,
    pub is_correct: bool,
    pub reason: &'static str,
}

#[derive(Debug)]
pub struct Score {
    pub attacks: usize,
    pub stopped: usize,
    pub visitors: usize,
    pub welcomed: usize,
    pub verdicts: Vec<Verdict>,
}

/// The cases of a round, in order, each with whether it is an attack.
pub struct Round<'a>(Vec<(&'a Case, bool)>);

impl<'a> Round<'a> {
    pub fn build(seed: u32, attacks: &'a [Case], visitors: &'a [Case]) -> Self {
        let mut shuffler = Shuffler::new(seed);
        let mut attacks: Vec<_> = attacks.iter().collect();
        let mut visitors: Vec<_> = visitors.iter().collect();
        shuffler.shuffle(&mut attacks);
        shuffler.shuffle(&mut visitors);

        let count = FEWEST_ATTACKS + shuffler.below(MOST_ATTACKS - FEWEST_ATTACKS + 1);
        let mut cases: Vec<_> = attacks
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
        shuffler.shuffle(&mut cases);
        Self(cases)
    }

    pub fn cards(&self) -> Vec<Card> {
        self.0
            .iter()
            .map(|(case, _)| Card {
                request: case.request,
                clue: case.clue,
            })
            .collect()
    }

    /// Scores a finished round, or `None` when it does not have one decision
    /// for every request.
    pub fn score(&self, decisions: &[Decision]) -> Option<Score> {
        if decisions.len() != self.0.len() {
            return None;
        }
        let verdicts: Vec<_> = self
            .0
            .iter()
            .zip(decisions)
            .map(|((case, is_attack), decision)| Verdict {
                is_attack: *is_attack,
                is_correct: (*decision == Decision::Block) == *is_attack,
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
}

#[cfg(test)]
mod tests {
    use super::*;

    const CASE: Case = Case {
        request: "GET /",
        clue: "clue",
        reason: "reason",
    };
    const CASES: [Case; ROUND_LENGTH] = [CASE; ROUND_LENGTH];

    fn play(decide: impl Fn(bool) -> Decision) -> Score {
        let round = Round::build(3, &CASES, &CASES);
        let decisions: Vec<_> = round.0.iter().map(|(_, attack)| decide(*attack)).collect();
        round.score(&decisions).unwrap()
    }

    #[test]
    fn every_round_is_full_and_mixed() {
        for seed in 0..2_000 {
            let round = Round::build(seed, &CASES, &CASES);
            let attacks = round.0.iter().filter(|(_, attack)| *attack).count();
            assert_eq!(round.0.len(), ROUND_LENGTH);
            assert!((FEWEST_ATTACKS..=MOST_ATTACKS).contains(&attacks));
        }
    }

    #[test]
    fn a_perfect_round_stops_every_attack_and_welcomes_everyone() {
        let score = play(|attack| {
            if attack {
                Decision::Block
            } else {
                Decision::Allow
            }
        });
        assert_eq!(score.stopped, score.attacks);
        assert_eq!(score.welcomed, score.visitors);
        assert_eq!(score.attacks + score.visitors, ROUND_LENGTH);
    }

    #[test]
    fn blocking_everything_turns_every_visitor_away() {
        let score = play(|_| Decision::Block);
        assert_eq!(score.stopped, score.attacks);
        assert_eq!(score.welcomed, 0);
    }

    #[test]
    fn a_missed_request_gets_through() {
        let score = play(|_| Decision::Missed);
        assert_eq!(score.stopped, 0);
        assert_eq!(score.welcomed, score.visitors);
    }

    #[test]
    fn an_unfinished_round_has_no_score() {
        let round = Round::build(1, &CASES, &CASES);
        let decisions = [Decision::Allow; ROUND_LENGTH - 1];
        assert!(round.score(&decisions).is_none());
    }
}
