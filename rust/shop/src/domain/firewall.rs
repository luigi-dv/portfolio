//! The rules the player writes, applied to every request in order.

use std::collections::{BTreeMap, VecDeque};
use std::fmt;
use std::net::Ipv4Addr;

const MINUTE: u32 = 60;
const MAX_RULES: usize = 20;

/// One address, or a range such as `203.0.113.0/24`.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Range {
    base: u32,
    bits: u32,
}

impl Range {
    pub fn parse(text: &str) -> Option<Self> {
        let (address, bits) = match text.split_once('/') {
            Some((address, bits)) => (address, bits.parse().ok().filter(|bits| *bits <= 32)?),
            None => (text, 32),
        };
        let address = u32::from(address.parse::<Ipv4Addr>().ok()?);
        Some(Self {
            base: address & mask(bits),
            bits,
        })
    }

    pub fn contains(&self, address: Ipv4Addr) -> bool {
        u32::from(address) & mask(self.bits) == self.base
    }
}

fn mask(bits: u32) -> u32 {
    u32::MAX.checked_shl(32 - bits).unwrap_or(0)
}

impl fmt::Display for Range {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}", Ipv4Addr::from(self.base))?;
        if self.bits < 32 {
            write!(f, "/{}", self.bits)?;
        }
        Ok(())
    }
}

#[derive(Clone, Debug, PartialEq)]
pub enum Rule {
    Block(Range),
    /// Requests a minute to one path, counted for each address
    Limit {
        path: String,
        per_minute: u32,
    },
}

impl fmt::Display for Rule {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Block(range) => write!(f, "block {range}"),
            Self::Limit { path, per_minute } => write!(f, "limit {path} {per_minute}/min"),
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Verdict {
    Pass,
    Blocked,
    Limited,
}

#[derive(Debug, PartialEq)]
pub enum RuleError {
    Repeated,
    TooMany,
}

#[derive(Default)]
pub struct Firewall {
    rules: Vec<Rule>,
    /// When each address last got through to a limited path
    passed: BTreeMap<(String, Ipv4Addr), VecDeque<u32>>,
}

impl Firewall {
    pub fn rules(&self) -> &[Rule] {
        &self.rules
    }

    /// Adds a rule. A new limit replaces the old one for the same path.
    pub fn add(&mut self, rule: Rule) -> Result<(), RuleError> {
        if let Rule::Limit { path, .. } = &rule {
            self.remove_limit(path);
        }
        if self.rules.contains(&rule) {
            return Err(RuleError::Repeated);
        }
        if self.rules.len() >= MAX_RULES {
            return Err(RuleError::TooMany);
        }
        self.rules.push(rule);
        Ok(())
    }

    pub fn remove_block(&mut self, range: Range) -> bool {
        self.remove(|rule| *rule == Rule::Block(range))
    }

    pub fn remove_limit(&mut self, target: &str) -> bool {
        self.passed.retain(|(path, _), _| path != target);
        self.remove(|rule| matches!(rule, Rule::Limit { path, .. } if path == target))
    }

    fn remove(&mut self, matches: impl Fn(&Rule) -> bool) -> bool {
        let before = self.rules.len();
        self.rules.retain(|rule| !matches(rule));
        self.rules.len() < before
    }

    pub fn is_blocked(&self, address: Ipv4Addr) -> bool {
        self.rules
            .iter()
            .any(|rule| matches!(rule, Rule::Block(range) if range.contains(address)))
    }

    pub fn limit_for(&self, target: &str) -> Option<u32> {
        self.rules.iter().find_map(|rule| match rule {
            Rule::Limit { path, per_minute } if path == target => Some(*per_minute),
            _ => None,
        })
    }

    pub fn check(&mut self, now: u32, address: Ipv4Addr, path: &str) -> Verdict {
        if self.is_blocked(address) {
            return Verdict::Blocked;
        }
        let Some(per_minute) = self.limit_for(path) else {
            return Verdict::Pass;
        };
        let passed = self.passed.entry((path.to_owned(), address)).or_default();
        while passed.front().is_some_and(|time| time + MINUTE <= now) {
            passed.pop_front();
        }
        if passed.len() >= per_minute as usize {
            return Verdict::Limited;
        }
        passed.push_back(now);
        Verdict::Pass
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const ANNA: Ipv4Addr = Ipv4Addr::new(203, 0, 113, 7);

    #[test]
    fn a_range_covers_its_addresses_and_no_others() {
        let range = Range::parse("203.0.113.9/24").unwrap();
        assert_eq!(range.to_string(), "203.0.113.0/24");
        assert!(range.contains(ANNA));
        assert!(!range.contains(Ipv4Addr::new(203, 0, 114, 7)));
        assert!(Range::parse("0.0.0.0/0").unwrap().contains(ANNA));
        for bad in [
            "",
            "/",
            "203.0.113",
            "203.0.113.7/33",
            "203.0.113.7/-1",
            "a/b",
        ] {
            assert!(Range::parse(bad).is_none(), "{bad}");
        }
    }

    #[test]
    fn a_limit_counts_each_address_and_forgets_after_a_minute() {
        let mut firewall = Firewall::default();
        let path = "/login".to_owned();
        firewall
            .add(Rule::Limit {
                path,
                per_minute: 2,
            })
            .unwrap();
        assert_eq!(firewall.check(0, ANNA, "/login"), Verdict::Pass);
        assert_eq!(firewall.check(5, ANNA, "/login"), Verdict::Pass);
        assert_eq!(firewall.check(59, ANNA, "/login"), Verdict::Limited);
        assert_eq!(firewall.check(59, ANNA, "/cart"), Verdict::Pass);
        let other = Ipv4Addr::new(192, 0, 2, 10);
        assert_eq!(firewall.check(59, other, "/login"), Verdict::Pass);
        assert_eq!(firewall.check(60, ANNA, "/login"), Verdict::Pass);
    }
}
