//! Every request in the game. They arrive at an imaginary online shop. Each
//! clue has to be enough to decide, without knowing any product or tool.

use crate::domain::Case;
use crate::ports::outbound::CaseLibrary;

/// The cases that ship inside the program.
pub struct BuiltInCases;

impl CaseLibrary for BuiltInCases {
    fn attacks(&self) -> &[Case] {
        ATTACKS
    }

    fn visitors(&self) -> &[Case] {
        VISITORS
    }
}

const ATTACKS: &[Case] = &[
    Case {
        request: "GET /.env",
        clue: "No page links to this file. It is where servers keep passwords.",
        reason: "Bots try this on every website, hoping someone published their secrets by mistake.",
    },
    Case {
        request: "GET /wp-admin/setup.php",
        clue: "This shop has never used WordPress.",
        reason: "A scanner looking for known weak spots. It doesn't care what the site is built with.",
    },
    Case {
        request: "POST /login",
        clue: "The 400th password for the same account in one minute.",
        reason: "Nobody types that fast. Limiting the attempts per account stops this one.",
    },
    Case {
        request: "POST /login",
        clue: "The right password. This address also tried 300 other accounts this hour.",
        reason: "Passwords leaked from another site, tried here one by one. A correct password isn't proof of a person.",
    },
    Case {
        request: "GET /products?id=1' OR '1'='1",
        clue: "The product number contains a piece of a database command.",
        reason: "SQL injection. If the shop pasted it into a query, it could return everything.",
    },
    Case {
        request: "GET /orders/512",
        clue: "Signed in as customer 87. Order 512 belongs to customer 40.",
        reason: "Signed in doesn't mean allowed. The shop has to check who owns the order, every time.",
    },
    Case {
        request: "GET /photos/../../etc/passwd",
        clue: "The path climbs out of the photos folder.",
        reason: "Path traversal: asking for a photo and trying to leave with a system file.",
    },
    Case {
        request: "POST /account/email",
        clue: "Changes the email. Sent from another website, using the customer's open session.",
        reason: "Request forgery. The customer is real, but they never pressed that button.",
    },
    Case {
        request: "GET /sitemap.xml",
        clue: "Says it is Google. The address belongs to a rented server.",
        reason: "Anyone can write a name on a request. The address is much harder to fake.",
    },
    Case {
        request: "GET /search?q=<script>…</script>",
        clue: "The link was sent to a customer by email. The search text is a program.",
        reason: "Cross-site scripting: the attacker wants the shop's own page to run their code.",
    },
    Case {
        request: "POST /reviews/photo",
        clue: "Named holiday.jpg. The contents start like a program, not a picture.",
        reason: "The name is chosen by the sender. Only the contents say what a file is.",
    },
    Case {
        request: "POST /payments/confirm",
        clue: "Says order 77 is paid. The payment company's signature doesn't match.",
        reason: "Someone wants free shoes. Without a valid signature, it's only a claim.",
    },
];

const VISITORS: &[Case] = &[
    Case {
        request: "GET /products/red-shoes",
        clue: "First visit, coming from a search page.",
        reason: "A normal visitor, and the reason the shop exists.",
    },
    Case {
        request: "POST /login",
        clue: "Wrong password. First attempt today.",
        reason: "People mistype. One mistake is not an attack.",
    },
    Case {
        request: "POST /login",
        clue: "New phone. The password is right and the passkey confirms it.",
        reason: "A new device deserves a second check, and it passed.",
    },
    Case {
        request: "GET /sitemap.xml",
        clue: "Says it is Google. The address belongs to Google.",
        reason: "A bot, but one you want. Block it and nobody finds the shop.",
    },
    Case {
        request: "GET /products",
        clue: "Comes through a VPN. Opens about one page a minute.",
        reason: "Wanting privacy isn't an attack, and the pace is human.",
    },
    Case {
        request: "GET /orders/512",
        clue: "Signed in as customer 40. Order 512 belongs to customer 40.",
        reason: "Their own order. The same address is an attack when someone else asks.",
    },
    Case {
        request: "GET /summer-sale-2019",
        clue: "The page is gone. An old blog still links to it.",
        reason: "A broken link, not a scan. It gets a friendly \"not found\".",
    },
    Case {
        request: "PUT /account/name",
        clue: "Signed in. Changes their own name to O'Brien.",
        reason: "The apostrophe is part of a real name. Good code handles it without blocking people.",
    },
    Case {
        request: "GET /news.xml",
        clue: "A news reader. Asks once an hour and says who it is.",
        reason: "A polite program doing its job for a real reader.",
    },
    Case {
        request: "POST /payments/confirm",
        clue: "Says order 77 is paid. The payment company's signature matches.",
        reason: "The signature proves who sent it. Block it and the customer paid for nothing.",
    },
    Case {
        request: "GET /products/red-shoes",
        clue: "A very old browser that ignores half of the page.",
        reason: "Old isn't dangerous. It might be the only device they have.",
    },
    Case {
        request: "POST /cart",
        clue: "Adds 30 pairs of socks. Sent from the shop's own page.",
        reason: "Unusual, but it's a football team, not an attack.",
    },
];
