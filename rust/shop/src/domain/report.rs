//! What the machine tells whoever is watching, as facts and not as text.

use std::net::Ipv4Addr;

use super::firewall::{Range, Rule};
use super::incident::Totals;

/// One request, as the road draws it.
pub struct Passage {
    pub is_attack: bool,
    pub is_let_in: bool,
}

pub enum Notice {
    IntruderReturned { pid: u32 },
    AttackerMoved { address: Ipv4Addr },
    CustomersTurnedAway,
}

/// Something worth doing now.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Suggestion {
    OpenPort(u16),
    StartService(&'static str),
    Unblock(Range),
    ReadAccessLog,
    LimitLogin,
    Block(Ipv4Addr),
    ListProcesses,
    Stop { pid: u32 },
    ListPorts,
    ClosePort(u16),
    GetHelp,
    ListRules,
}

pub struct Status {
    pub passwords_safe: bool,
    pub server_clean: bool,
    pub shop_open: bool,
    pub is_over: bool,
    pub totals: Totals,
    pub rules: Vec<Rule>,
    /// Most useful first
    pub suggestions: Vec<Suggestion>,
}

pub struct Tick {
    pub requests: Vec<Passage>,
    pub notices: Vec<Notice>,
    pub status: Status,
}
