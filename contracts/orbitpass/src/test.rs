#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::{StellarAssetClient, TokenClient},
    Address, Env, String,
};

const USDC: i128 = 10_000_000;
const PRICE: i128 = 25 * USDC;
const STARTS_AT: u64 = 1_000_000;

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
        s.client.try_create_event(&s.organizer, &name, &0, &10, &STARTS_AT),
        Err(Ok(Error::InvalidPrice))
    );
    assert_eq!(
        s.client.try_create_event(&s.organizer, &name, &PRICE, &0, &STARTS_AT),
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
        s.client.try_update_event(&stranger, &event_id, &name, &10, &STARTS_AT),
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
        s.client.try_update_event(&s.organizer, &event_id, &name, &1, &STARTS_AT),
        Err(Ok(Error::InvalidCapacity))
    );

    s.client.update_event(&s.organizer, &event_id, &name, &50, &(STARTS_AT + 3600));
    let event = s.client.get_event(&event_id);
    assert_eq!(event.name, name);
    assert_eq!(event.capacity, 50);
    assert_eq!(event.starts_at, STARTS_AT + 3600);
    assert_eq!(event.price, PRICE);
}
