//! What the page receives, as JSON. `machine.ts` mirrors these types.

use serde::Serialize;

use super::words;
use crate::domain::firewall::Rule;
use crate::domain::report;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Totals {
    pub served: u32,
    pub turned_away: u32,
    pub guesses_in: u32,
    pub guesses_stopped: u32,
    pub commands: u32,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Passage {
    pub is_attack: bool,
    pub is_let_in: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    pub passwords_safe: bool,
    pub server_clean: bool,
    pub shop_open: bool,
    pub is_over: bool,
    pub totals: Totals,
    pub rules: Vec<String>,
    /// Commands worth trying now
    pub suggestions: Vec<String>,
}

#[derive(Serialize)]
pub struct Tick {
    pub requests: Vec<Passage>,
    /// Lines the machine prints on its own
    pub notices: Vec<String>,
    pub status: Status,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Reply {
    pub lines: Vec<String>,
    pub is_error: bool,
    /// The screen should be emptied first
    pub is_clear: bool,
    pub folder: String,
    pub status: Status,
}

impl Status {
    pub fn new(status: &report::Status, commands: u32) -> Self {
        Self {
            passwords_safe: status.passwords_safe,
            server_clean: status.server_clean,
            shop_open: status.shop_open,
            is_over: status.is_over,
            totals: Totals {
                served: status.totals.served,
                turned_away: status.totals.turned_away,
                guesses_in: status.totals.guesses_in,
                guesses_stopped: status.totals.guesses_stopped,
                commands,
            },
            rules: status.rules.iter().map(Rule::to_string).collect(),
            suggestions: status.suggestions.iter().map(words::suggestion).collect(),
        }
    }
}

impl Tick {
    pub fn new(tick: &report::Tick, commands: u32) -> Self {
        Self {
            requests: tick
                .requests
                .iter()
                .map(|passage| Passage {
                    is_attack: passage.is_attack,
                    is_let_in: passage.is_let_in,
                })
                .collect(),
            notices: tick.notices.iter().map(words::notice).collect(),
            status: Status::new(&tick.status, commands),
        }
    }
}
