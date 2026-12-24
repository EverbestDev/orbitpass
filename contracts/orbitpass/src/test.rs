#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::{StellarAssetClient, TokenClient},
    Address, BytesN, Env, String,
};

const USDC: i128 = 10_000_000;
const PRICE: i128 = 25 * USDC;
const STARTS_AT: u64 = 1_000_000;
const VENUE: &str = "Town Hall, Ijebu Ode";

struct Setup<'a> {
    env: Env,
    client: OrbitPassClient<'a>,
    usdc: TokenClient<'a>,
    organizer: Address,
    fan: Address,
}

fn setup() -> Setup<'static> {
    let env = Env::default();
    env.mock_all_auths();

    let issuer = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(issuer);
    let usdc_id = sac.address();

    let organizer = Address::generate(&env);
    let fan = Address::generate(&env);
    StellarAssetClient::new(&env, &usdc_id).mint(&fan, &(1_000 * USDC));

    let admin = Address::generate(&env);
    let contract_id = env.register(OrbitPass, (admin, usdc_id.clone()));
    let client = OrbitPassClient::new(&env, &contract_id);
    let usdc = TokenClient::new(&env, &usdc_id);

    Setup { env, client, usdc, organizer, fan }
}

fn create_event(s: &Setup, capacity: u32) -> u32 {
    s.client.create_event(
        &s.organizer,
        &String::from_str(&s.env, "Ijebu Tech Meetup"),
        &String::from_str(&s.env, VENUE),
        &String::from_str(&s.env, "Talks and demos."),
        &PRICE,
        &capacity,
        &STARTS_AT,
    )
}

#[test]
fn buy_pays_organizer_and_issues_ticket() {
    let s = setup();
    let event_id = create_event(&s, 100);

    let ticket_id = s.client.buy(&s.fan, &event_id);

    assert_eq!(s.usdc.balance(&s.organizer), PRICE);
    assert_eq!(s.usdc.balance(&s.fan), 1_000 * USDC - PRICE);
    assert_eq!(s.client.get_event(&event_id).sold, 1);

    let ticket = s.client.get_ticket(&ticket_id);
    assert_eq!(ticket.owner, s.fan);
    assert_eq!(ticket.status, TicketStatus::Valid);
    assert_eq!(ticket.face_price, PRICE);
}

#[test]
fn buy_fails_when_sold_out() {
    let s = setup();
    let event_id = create_event(&s, 1);
    s.client.buy(&s.fan, &event_id);

    let fan2 = Address::generate(&s.env);
    assert_eq!(s.client.try_buy(&fan2, &event_id), Err(Ok(Error::SoldOut)));
}

#[test]
fn buy_fails_after_event_starts() {
    let s = setup();
    let event_id = create_event(&s, 10);
    s.env.ledger().set_timestamp(STARTS_AT);

    assert_eq!(s.client.try_buy(&s.fan, &event_id), Err(Ok(Error::EventStarted)));
}

#[test]
fn check_in_works_once() {
    let s = setup();
    let event_id = create_event(&s, 10);
    let ticket_id = s.client.buy(&s.fan, &event_id);

    s.client.check_in(&s.organizer, &ticket_id);
    assert_eq!(s.client.get_ticket(&ticket_id).status, TicketStatus::Used);
    assert_eq!(
        s.client.try_check_in(&s.organizer, &ticket_id),
        Err(Ok(Error::AlreadyUsed))
    );
}

#[test]
fn check_in_rejects_other_organizers() {
    let s = setup();
    let event_id = create_event(&s, 10);
    let ticket_id = s.client.buy(&s.fan, &event_id);

    let stranger = Address::generate(&s.env);
    assert_eq!(
        s.client.try_check_in(&stranger, &ticket_id),
        Err(Ok(Error::NotOrganizer))
    );
}

#[test]
fn resale_above_face_value_is_rejected() {
    let s = setup();
    let event_id = create_event(&s, 10);
    let ticket_id = s.client.buy(&s.fan, &event_id);

    assert_eq!(
        s.client.try_list_resale(&s.fan, &ticket_id, &(PRICE + 1)),
        Err(Ok(Error::AboveFaceValue))
    );
}

#[test]
fn resale_at_or_below_face_value_moves_ticket_and_pays_seller() {
    let s = setup();
    let event_id = create_event(&s, 10);
    let ticket_id = s.client.buy(&s.fan, &event_id);

    let ask = 20 * USDC;
    s.client.list_resale(&s.fan, &ticket_id, &ask);

    let fan2 = Address::generate(&s.env);
    StellarAssetClient::new(&s.env, &s.usdc.address).mint(&fan2, &(100 * USDC));
    let seller_before = s.usdc.balance(&s.fan);

    s.client.buy_resale(&fan2, &ticket_id);

    let ticket = s.client.get_ticket(&ticket_id);
    assert_eq!(ticket.owner, fan2);
    assert_eq!(ticket.resale_ask, None);
    assert_eq!(s.usdc.balance(&s.fan), seller_before + ask);
    assert_eq!(s.usdc.balance(&fan2), 100 * USDC - ask);
}

#[test]
fn only_owner_can_list_and_unlisted_ticket_cannot_be_bought() {
    let s = setup();
    let event_id = create_event(&s, 10);
    let ticket_id = s.client.buy(&s.fan, &event_id);
    let stranger = Address::generate(&s.env);

    assert_eq!(
        s.client.try_list_resale(&stranger, &ticket_id, &PRICE),
        Err(Ok(Error::NotOwner))
    );
    assert_eq!(
        s.client.try_buy_resale(&stranger, &ticket_id),
        Err(Ok(Error::NotListed))
    );
}

#[test]
fn used_ticket_cannot_be_resold() {
    let s = setup();
    let event_id = create_event(&s, 10);
    let ticket_id = s.client.buy(&s.fan, &event_id);
    s.client.check_in(&s.organizer, &ticket_id);

    assert_eq!(
        s.client.try_list_resale(&s.fan, &ticket_id, &PRICE),
        Err(Ok(Error::AlreadyUsed))
    );
}

#[test]
fn create_event_validates_input() {
    let s = setup();
    let name = String::from_str(&s.env, "Bad");
    assert_eq!(
        s.client.try_create_event(&s.organizer, &name, &name, &name, &0, &10, &STARTS_AT),
        Err(Ok(Error::InvalidPrice))
    );
    assert_eq!(
        s.client.try_create_event(&s.organizer, &name, &name, &name, &PRICE, &0, &STARTS_AT),
        Err(Ok(Error::InvalidCapacity))
    );
}

#[test]
fn closed_sales_block_purchases_until_reopened() {
    let s = setup();
    let event_id = create_event(&s, 10);

    s.client.set_sales_open(&s.organizer, &event_id, &false);
    assert_eq!(s.client.try_buy(&s.fan, &event_id), Err(Ok(Error::EventInactive)));

    s.client.set_sales_open(&s.organizer, &event_id, &true);
    s.client.buy(&s.fan, &event_id);
    assert_eq!(s.client.get_event(&event_id).sold, 1);
}

#[test]
fn only_organizer_can_manage_event() {
    let s = setup();
    let event_id = create_event(&s, 10);
    let stranger = Address::generate(&s.env);
    let name = String::from_str(&s.env, "Hijacked");

    assert_eq!(s.client.try_set_sales_open(&stranger, &event_id, &false), Err(Ok(Error::NotOrganizer)));
    assert_eq!(
        s.client.try_update_event(&stranger, &event_id, &name, &name, &name, &10, &STARTS_AT),
        Err(Ok(Error::NotOrganizer))
    );
}

#[test]
fn update_event_keeps_price_and_respects_sold_count() {
    let s = setup();
    let event_id = create_event(&s, 10);
    s.client.buy(&s.fan, &event_id);
    s.client.buy(&s.fan, &event_id);

    let name = String::from_str(&s.env, "Ijebu Tech Meetup: Day 2");
    assert_eq!(
        s.client.try_update_event(&s.organizer, &event_id, &name, &name, &name, &1, &STARTS_AT),
        Err(Ok(Error::InvalidCapacity))
    );

    s.client.update_event(&s.organizer, &event_id, &name, &name, &name, &50, &(STARTS_AT + 3600));
    let event = s.client.get_event(&event_id);
    assert_eq!(event.name, name);
    assert_eq!(event.capacity, 50);
    assert_eq!(event.starts_at, STARTS_AT + 3600);
    assert_eq!(event.price, PRICE);
}

fn gate_signature(env: &Env, key: &ed25519_dalek::SigningKey, ticket_id: u64, issued_at: u64) -> BytesN<64> {
    use ed25519_dalek::Signer;
    let mut message = b"orbitpass-gate:".to_vec();
    message.extend_from_slice(&ticket_id.to_be_bytes());
    message.extend_from_slice(&issued_at.to_be_bytes());
    BytesN::from_array(env, &key.sign(&message).to_bytes())
}

fn with_gate_key(s: &Setup) -> (u64, ed25519_dalek::SigningKey) {
    let event_id = create_event(s, 10);
    let ticket_id = s.client.buy(&s.fan, &event_id);
    let device = ed25519_dalek::SigningKey::from_bytes(&[7u8; 32]);
    let public = BytesN::from_array(&s.env, &device.verifying_key().to_bytes());
    s.client.set_gate_key(&s.fan, &ticket_id, &public);
    (ticket_id, device)
}

#[test]
fn signed_qr_checks_in_and_plain_scan_is_refused() {
    let s = setup();
    let (ticket_id, device) = with_gate_key(&s);
    s.env.ledger().set_timestamp(500);

    assert_eq!(s.client.try_check_in(&s.organizer, &ticket_id), Err(Ok(Error::SignedQrRequired)));

    let sig = gate_signature(&s.env, &device, ticket_id, 495);
    s.client.check_in_signed(&s.organizer, &ticket_id, &495, &sig);
    assert_eq!(s.client.get_ticket(&ticket_id).status, TicketStatus::Used);
}

#[test]
fn old_screenshot_of_qr_is_rejected() {
    let s = setup();
    let (ticket_id, device) = with_gate_key(&s);
    s.env.ledger().set_timestamp(500);

    let sig = gate_signature(&s.env, &device, ticket_id, 400);
    assert_eq!(
        s.client.try_check_in_signed(&s.organizer, &ticket_id, &400, &sig),
        Err(Ok(Error::QrExpired))
    );
}

#[test]
fn qr_signed_by_another_device_is_rejected() {
    let s = setup();
    let (ticket_id, _) = with_gate_key(&s);
    s.env.ledger().set_timestamp(500);

    let impostor = ed25519_dalek::SigningKey::from_bytes(&[9u8; 32]);
    let sig = gate_signature(&s.env, &impostor, ticket_id, 495);
    assert!(s.client.try_check_in_signed(&s.organizer, &ticket_id, &495, &sig).is_err());
}

#[test]
fn resale_clears_the_sellers_gate_key() {
    let s = setup();
    let (ticket_id, _) = with_gate_key(&s);
    s.client.list_resale(&s.fan, &ticket_id, &PRICE);

    let fan2 = Address::generate(&s.env);
    StellarAssetClient::new(&s.env, &s.usdc.address).mint(&fan2, &(100 * USDC));
    s.client.buy_resale(&fan2, &ticket_id);

    assert_eq!(s.client.get_gate_key(&ticket_id), None);
}

#[test]
fn venue_and_details_are_saved_and_editable() {
    let s = setup();
    let event_id = create_event(&s, 10);
    assert_eq!(s.client.get_event(&event_id).venue, String::from_str(&s.env, VENUE));

    let name = s.client.get_event(&event_id).name;
    let venue = String::from_str(&s.env, "Moved to the library");
    let details = String::from_str(&s.env, "Bring a laptop.");
    s.client.update_event(&s.organizer, &event_id, &name, &venue, &details, &10, &STARTS_AT);

    let event = s.client.get_event(&event_id);
    assert_eq!(event.venue, venue);
    assert_eq!(event.details, details);
}

#[test]
fn oversized_details_are_rejected() {
    let s = setup();
    let short = String::from_str(&s.env, "ok");
    let long = String::from_bytes(&s.env, &[b'a'; 4_001]);
    assert_eq!(
        s.client.try_create_event(&s.organizer, &short, &short, &long, &PRICE, &10, &STARTS_AT),
        Err(Ok(Error::TextTooLong))
    );
}
