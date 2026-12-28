//! `/api/firewall`: GET deals a round, POST scores one. It keeps no data, so
//! there is nothing here to steal; the limits below are about not wasting
//! time on requests that cannot be a game.

use firewall_game::{Answers, round, score};
use http_body_util::{BodyExt, Limited};
use serde::Serialize;
use serde_json::json;
use vercel_runtime::{Error, Request, Response, ResponseBody, run, service_fn};

/// A finished round is about 150 bytes
const MAX_BODY_BYTES: usize = 1024;

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(service_fn(handler)).await
}

async fn handler(request: Request) -> Result<Response<ResponseBody>, Error> {
    match request.method().as_str() {
        "GET" => reply(200, &round(getrandom::u32()?)),
        "POST" => score_round(request).await,
        _ => refuse(405, "Use GET for a new round and POST to score it."),
    }
}

async fn score_round(request: Request) -> Result<Response<ResponseBody>, Error> {
    let is_json = request
        .headers()
        .get("content-type")
        .and_then(|value| value.to_str().ok())
        .is_some_and(|value| value.starts_with("application/json"));
    if !is_json {
        return refuse(415, "Send JSON.");
    }
    let Ok(body) = Limited::new(request.into_body(), MAX_BODY_BYTES)
        .collect()
        .await
    else {
        return refuse(413, "That is too long to be a round.");
    };
    // What was wrong stays vague on purpose: the game never sends a bad round
    match serde_json::from_slice::<Answers>(&body.to_bytes())
        .ok()
        .and_then(|answers| score(&answers))
    {
        Some(score) => reply(200, &score),
        None => refuse(400, "That is not a finished round."),
    }
}

fn refuse(status: u16, message: &str) -> Result<Response<ResponseBody>, Error> {
    reply(status, &json!({ "error": message }))
}

fn reply(status: u16, body: &impl Serialize) -> Result<Response<ResponseBody>, Error> {
    let mut response = Response::builder()
        .status(status)
        .header("content-type", "application/json; charset=utf-8")
        .header("cache-control", "no-store")
        .header("x-content-type-options", "nosniff");
    if status == 405 {
        response = response.header("allow", "GET, POST");
    }
    Ok(response.body(ResponseBody::from(serde_json::to_string(body)?))?)
}
