//! How bad it still is, and when it is over.

use std::collections::VecDeque;

const TICKS_PER_MINUTE: usize = 12;
/// Guesses a minute that no longer worry anybody
pub const HARMLESS_GUESSES: u32 = 10;
/// A customer turned away stays on the screen for this long
pub const OPEN_WINDOW: usize = 8;
/// How long everything has to stay right before the incident is over. Longer
/// than guessing from a new address needs to become a problem again
const CALM_TICKS: u32 = 8;

#[derive(Clone, Copy, Default)]
pub struct Totals {
    pub served: u32,
    pub turned_away: u32,
    pub guesses_in: u32,
    pub guesses_stopped: u32,
}

/// What happened to the requests of one tick.
#[derive(Clone, Copy, Default)]
pub struct Count(Totals);

impl Count {
    pub fn add(&mut self, is_attack: bool, is_let_in: bool) {
        match (is_attack, is_let_in) {
            (true, true) => self.0.guesses_in += 1,
            (true, false) => self.0.guesses_stopped += 1,
            (false, true) => self.0.served += 1,
            (false, false) => self.0.turned_away += 1,
        }
    }
}

#[derive(Default)]
pub struct Incident {
    recent: VecDeque<Count>,
    calm: u32,
    is_over: bool,
    totals: Totals,
}

impl Incident {
    pub fn record(&mut self, count: Count) {
        self.totals.served += count.0.served;
        self.totals.turned_away += count.0.turned_away;
        self.totals.guesses_in += count.0.guesses_in;
        self.totals.guesses_stopped += count.0.guesses_stopped;
        self.recent.push_front(count);
        self.recent.truncate(TICKS_PER_MINUTE);
    }

    pub fn start_calm_again(&mut self) {
        self.calm = 0;
    }

    /// Counts a tick in which everything was right, or starts counting again.
    pub fn settle(&mut self, is_calm: bool) {
        self.calm = if is_calm { self.calm + 1 } else { 0 };
        self.is_over |= self.calm >= CALM_TICKS;
    }

    pub fn forget_totals(&mut self) {
        self.totals = Totals::default();
    }

    pub fn totals(&self) -> Totals {
        self.totals
    }

    pub fn is_over(&self) -> bool {
        self.is_over
    }

    pub fn are_passwords_safe(&self) -> bool {
        self.recent.iter().map(|c| c.0.guesses_in).sum::<u32>() <= HARMLESS_GUESSES
    }

    pub fn is_everyone_welcome(&self) -> bool {
        self.recent
            .iter()
            .take(OPEN_WINDOW)
            .all(|count| count.0.turned_away == 0)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_is_over_after_enough_calm_in_a_row_and_stays_over() {
        let mut incident = Incident::default();
        for _ in 1..CALM_TICKS {
            incident.settle(true);
        }
        incident.settle(false);
        incident.settle(true);
        assert!(!incident.is_over());
        for _ in 1..CALM_TICKS {
            incident.settle(true);
        }
        incident.settle(false);
        assert!(incident.is_over());
    }

    #[test]
    fn a_customer_turned_away_counts_for_a_while() {
        let mut incident = Incident::default();
        let mut count = Count::default();
        count.add(false, false);
        incident.record(count);
        for _ in 0..OPEN_WINDOW {
            assert!(!incident.is_everyone_welcome());
            incident.record(Count::default());
        }
        assert!(incident.is_everyone_welcome());
        assert_eq!(incident.totals().turned_away, 1);
    }
}
