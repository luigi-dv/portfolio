//! Starts the game API: picks the adapters and hands them to the game. The
//! rest is in `rust/firewall`.

use firewall_game::adapters::built_in_cases::BuiltInCases;
use firewall_game::adapters::http;
use firewall_game::adapters::system_seeds::SystemSeeds;
use firewall_game::application::Game;
use vercel_runtime::{Error, Request, Response, ResponseBody, run, service_fn};

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(service_fn(handler)).await
}

async fn handler(request: Request) -> Result<Response<ResponseBody>, Error> {
    let game = Game::new(SystemSeeds, BuiltInCases);
    http::handle(&game, request).await
}
