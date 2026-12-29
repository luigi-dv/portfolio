//! Turns what the machine reports into lines the player reads.

use super::files::ACCESS_LOG;
use crate::domain::firewall::RuleError;
use crate::domain::host::{INTRUDER, PREVIEW_PORT};
use crate::domain::report::{Notice, Suggestion};
use crate::domain::traffic::{Access, BreakIn, LOGIN, Outcome};

pub fn notice(notice: &Notice) -> String {
    match notice {
        Notice::IntruderReturned { pid } => {
            format!("{INTRUDER} is running again, as process {pid}.")
        }
        Notice::AttackerMoved { address } => {
            format!("The password guessing is back, from {address}.")
        }
        Notice::CustomersTurnedAway => "Customers are being turned away.".to_owned(),
    }
}

/// The command that does it.
pub fn suggestion(suggestion: &Suggestion) -> String {
    match suggestion {
        Suggestion::OpenPort(port) => format!("open {port}"),
        Suggestion::StartService(name) => format!("start {name}"),
        Suggestion::Unblock(range) => format!("unblock {range}"),
        Suggestion::ReadAccessLog => format!("tail {ACCESS_LOG}"),
        Suggestion::LimitLogin => format!("limit {LOGIN} 5/min"),
        Suggestion::Block(address) => format!("block {address}"),
        Suggestion::ListProcesses => "ps".to_owned(),
        Suggestion::Stop { pid } => format!("kill {pid}"),
        Suggestion::ListPorts => "ports".to_owned(),
        Suggestion::ClosePort(port) => format!("close {port}"),
        Suggestion::GetHelp => "help".to_owned(),
        Suggestion::ListRules => "rules".to_owned(),
    }
}

pub fn access(entry: &Access) -> String {
    let status = match entry.outcome {
        Outcome::Blocked => "403 blocked",
        Outcome::Limited => "429 too many",
        Outcome::ShopDown => "502 shop is down",
        Outcome::WrongPassword => "401 wrong password",
        Outcome::Served => "200",
    };
    let method = if entry.path == LOGIN { "POST" } else { "GET" };
    let (time, address, path) = (clock(entry.time), entry.address, entry.path);
    format!("{time} {address} {method} {path} {status}")
}

pub fn break_in(entry: &BreakIn) -> String {
    format!(
        "{} port {PREVIEW_PORT}: 198.51.100.23 started /tmp/.cache/sync, no password asked",
        clock(entry.time)
    )
}

pub fn rule_error(error: &RuleError) -> String {
    match error {
        RuleError::Repeated => "That rule is already there.",
        RuleError::TooMany => "Twenty rules is plenty. Remove one first.",
    }
    .to_owned()
}

fn clock(time: u32) -> String {
    let (hours, minutes) = (time / 3600 % 24, time / 60 % 60);
    format!("{hours:02}:{minutes:02}:{:02}", time % 60)
}
