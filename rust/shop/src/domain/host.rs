//! The programs that run on the server, and its open doors.

pub const SHOP_PORT: u16 = 443;
pub const SSH_PORT: u16 = 22;
pub const PREVIEW_PORT: u16 = 8081;
pub const INTRUDER: &str = "sync";

#[derive(Clone, Copy)]
pub struct Process {
    pub pid: u32,
    pub user: &'static str,
    pub name: &'static str,
    pub detail: &'static str,
}

/// What the shop needs, in the order it starts
pub const SERVICES: [Process; 3] = [
    Process {
        pid: 212,
        user: "web",
        name: "web",
        detail: "receives every request",
    },
    Process {
        pid: 340,
        user: "shop",
        name: "shop",
        detail: "the online shop",
    },
    Process {
        pid: 355,
        user: "db",
        name: "database",
        detail: "orders and accounts",
    },
];

pub struct Port {
    pub number: u16,
    pub detail: &'static str,
    pub is_open: bool,
}

#[derive(Debug, PartialEq)]
pub enum StartError {
    AlreadyRunning,
    UnknownService,
}

#[derive(Debug, PartialEq)]
pub enum PortError {
    Unknown,
    /// Closing it would lock the player out
    OwnConnection,
    Unchanged,
}

pub struct Host {
    processes: Vec<Process>,
    ports: Vec<Port>,
    next_pid: u32,
}

impl Host {
    pub fn new() -> Self {
        Self {
            processes: Vec::from(SERVICES),
            ports: vec![
                Port {
                    number: SSH_PORT,
                    detail: "your own connection",
                    is_open: true,
                },
                Port {
                    number: SHOP_PORT,
                    detail: "the shop, open to everyone",
                    is_open: true,
                },
                Port {
                    number: PREVIEW_PORT,
                    detail: "old preview tool, open to everyone, no password",
                    is_open: true,
                },
            ],
            next_pid: 4127,
        }
    }

    pub fn processes(&self) -> &[Process] {
        &self.processes
    }

    pub fn ports(&self) -> &[Port] {
        &self.ports
    }

    pub fn start_intruder(&mut self) -> u32 {
        let pid = self.next_pid;
        self.next_pid += 61;
        self.processes.push(Process {
            pid,
            user: "web",
            name: INTRUDER,
            detail: "/tmp/.cache/sync, sending to 198.51.100.23",
        });
        pid
    }

    pub fn start(&mut self, name: &str) -> Result<(), StartError> {
        if self.is_running(name) {
            return Err(StartError::AlreadyRunning);
        }
        let service = SERVICES.iter().find(|service| service.name == name);
        self.processes
            .push(*service.ok_or(StartError::UnknownService)?);
        self.processes.sort_by_key(|process| process.pid);
        Ok(())
    }

    /// Stops a process by name or number, and returns its name.
    pub fn stop(&mut self, target: &str) -> Option<&'static str> {
        let name = self
            .processes
            .iter()
            .find(|process| process.name == target || process.pid.to_string() == target)?
            .name;
        self.processes.retain(|process| process.name != name);
        Some(name)
    }

    pub fn set_port(&mut self, number: u16, is_open: bool) -> Result<(), PortError> {
        let port = self
            .ports
            .iter_mut()
            .find(|port| port.number == number)
            .ok_or(PortError::Unknown)?;
        if number == SSH_PORT && !is_open {
            return Err(PortError::OwnConnection);
        }
        if port.is_open == is_open {
            return Err(PortError::Unchanged);
        }
        port.is_open = is_open;
        Ok(())
    }

    pub fn is_running(&self, name: &str) -> bool {
        self.processes.iter().any(|process| process.name == name)
    }

    pub fn is_port_open(&self, number: u16) -> bool {
        self.ports
            .iter()
            .any(|port| port.number == number && port.is_open)
    }

    pub fn are_services_up(&self) -> bool {
        SERVICES.iter().all(|service| self.is_running(service.name))
    }

    pub fn is_clean(&self) -> bool {
        !self.is_running(INTRUDER)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_process_stops_by_name_or_number_and_only_a_service_starts() {
        let mut host = Host::new();
        assert_eq!(host.start("web"), Err(StartError::AlreadyRunning));
        assert_eq!(host.stop("340"), Some("shop"));
        assert_eq!(host.stop("shop"), None);
        assert!(!host.are_services_up());
        assert_eq!(host.start("shop"), Ok(()));
        assert_eq!(host.start(INTRUDER), Err(StartError::UnknownService));
        assert!(host.are_services_up());
    }

    #[test]
    fn a_door_opens_and_closes_except_your_own() {
        let mut host = Host::new();
        assert_eq!(host.set_port(SHOP_PORT, true), Err(PortError::Unchanged));
        assert_eq!(host.set_port(SHOP_PORT, false), Ok(()));
        assert!(!host.is_port_open(SHOP_PORT));
        assert_eq!(
            host.set_port(SSH_PORT, false),
            Err(PortError::OwnConnection)
        );
        assert_eq!(host.set_port(1, false), Err(PortError::Unknown));
    }
}
