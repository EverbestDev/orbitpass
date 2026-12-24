#![no_std]
use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, Address, Bytes,
    BytesN, ContractExecutable, Env, String,
};

const DAY_IN_LEDGERS: u32 = 17_280;
const TTL_THRESHOLD: u32 = 30 * DAY_IN_LEDGERS;
const TTL_EXTEND_TO: u32 = 120 * DAY_IN_LEDGERS;
const QR_MAX_AGE_SECS: u64 = 60;
const QR_CLOCK_SKEW_SECS: u64 = 30;
const MAX_NAME_BYTES: u32 = 240;
const MAX_VENUE_BYTES: u32 = 480;
const MAX_DETAILS_BYTES: u32 = 4_000;
const GATE_PREFIX: &[u8] = b"orbitpass-gate:";

#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub struct Event {
    pub organizer: Address,
    pub name: String,
    pub venue: String,
    pub details: String,
    pub price: i128,
    pub capacity: u32,
    pub sold: u32,
    pub starts_at: u64,
    pub active: bool,
}

#[contracttype]
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum TicketStatus {
    Valid = 0,
    Used = 1,
}

#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub struct Ticket {
    pub event_id: u32,
    pub owner: Address,
    pub face_price: i128,
    pub status: TicketStatus,
    pub resale_ask: Option<i128>,
}

#[contracttype]
pub enum DataKey {
    Admin,
    Usdc,
    EventCount,
    TicketCount,
    Event(u32),
    Ticket(u64),
    GateKey(u64),
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    EventNotFound = 1,
    TicketNotFound = 2,
    SoldOut = 3,
    EventStarted = 4,
    EventInactive = 5,
    NotOrganizer = 6,
    NotOwner = 7,
    AlreadyUsed = 8,
    AboveFaceValue = 9,
    NotListed = 10,
    InvalidPrice = 11,
    InvalidCapacity = 12,
    SignedQrRequired = 13,
    QrExpired = 14,
    TextTooLong = 15,
}

#[contractevent]
pub struct EventCreated {
    #[topic]
    pub event_id: u32,
    pub organizer: Address,
}

#[contractevent]
pub struct Bought {
    #[topic]
    pub event_id: u32,
    pub ticket_id: u64,
    pub buyer: Address,
}

#[contractevent]
pub struct CheckedIn {
    #[topic]
    pub event_id: u32,
    pub ticket_id: u64,
}

#[contractevent]
pub struct Listed {
    #[topic]
    pub ticket_id: u64,
    pub ask: i128,
}

#[contractevent]
pub struct SalesToggled {
    #[topic]
    pub event_id: u32,
    pub open: bool,
}

#[contractevent]
pub struct EventUpdated {
    #[topic]
    pub event_id: u32,
    pub capacity: u32,
    pub starts_at: u64,
}

#[contractevent]
pub struct Resold {
    #[topic]
    pub ticket_id: u64,
    pub from: Address,
    pub to: Address,
    pub price: i128,
}

#[contract]
pub struct OrbitPass;

#[contractimpl]
impl OrbitPass {
    pub fn __constructor(env: Env, admin: Address, usdc: Address) {
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Usdc, &usdc);
    }

    pub fn upgrade(env: Env, new_wasm_hash: BytesN<32>) {
        let admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        admin.require_auth();
        env.deployer().update_current_contract(ContractExecutable::Wasm(new_wasm_hash));
    }

    pub fn set_sales_open(env: Env, organizer: Address, event_id: u32, open: bool) -> Result<(), Error> {
        organizer.require_auth();
        let mut event = load_event(&env, event_id)?;
        if event.organizer != organizer {
            return Err(Error::NotOrganizer);
        }
        event.active = open;
        save_event(&env, event_id, &event);
        SalesToggled { event_id, open }.publish(&env);
        Ok(())
    }

    // Price is fixed once tickets exist so earlier buyers and the resale cap stay fair.
    pub fn update_event(
        env: Env,
        organizer: Address,
        event_id: u32,
        name: String,
        venue: String,
        details: String,
        capacity: u32,
        starts_at: u64,
    ) -> Result<(), Error> {
        organizer.require_auth();
        let mut event = load_event(&env, event_id)?;
        if event.organizer != organizer {
            return Err(Error::NotOrganizer);
        }
        if capacity == 0 || capacity < event.sold {
            return Err(Error::InvalidCapacity);
        }
        check_text(&name, &venue, &details)?;
        event.name = name;
        event.venue = venue;
        event.details = details;
        event.capacity = capacity;
        event.starts_at = starts_at;
        save_event(&env, event_id, &event);
        EventUpdated { event_id, capacity, starts_at }.publish(&env);
        Ok(())
    }

    pub fn create_event(
        env: Env,
        organizer: Address,
        name: String,
        venue: String,
        details: String,
        price: i128,
        capacity: u32,
        starts_at: u64,
    ) -> Result<u32, Error> {
        organizer.require_auth();
        if price <= 0 {
            return Err(Error::InvalidPrice);
        }
        if capacity == 0 {
            return Err(Error::InvalidCapacity);
        }
        check_text(&name, &venue, &details)?;

        let event_id: u32 = env.storage().instance().get(&DataKey::EventCount).unwrap_or(0) + 1;
        let event = Event {
            organizer: organizer.clone(),
            name,
            venue,
            details,
            price,
            capacity,
            sold: 0,
            starts_at,
            active: true,
        };
        save_event(&env, event_id, &event);
        env.storage().instance().set(&DataKey::EventCount, &event_id);
        bump_instance(&env);

        EventCreated { event_id, organizer }.publish(&env);
        Ok(event_id)
    }

    pub fn buy(env: Env, buyer: Address, event_id: u32) -> Result<u64, Error> {
        buyer.require_auth();
        let mut event = load_event(&env, event_id)?;
        if !event.active {
            return Err(Error::EventInactive);
        }
        if env.ledger().timestamp() >= event.starts_at {
            return Err(Error::EventStarted);
        }
        if event.sold >= event.capacity {
            return Err(Error::SoldOut);
        }

        usdc(&env).transfer(&buyer, &event.organizer, &event.price);

        event.sold += 1;
        save_event(&env, event_id, &event);

        let ticket_id: u64 = env.storage().instance().get(&DataKey::TicketCount).unwrap_or(0) + 1;
        let ticket = Ticket {
            event_id,
            owner: buyer.clone(),
            face_price: event.price,
            status: TicketStatus::Valid,
            resale_ask: None,
        };
        save_ticket(&env, ticket_id, &ticket);
        env.storage().instance().set(&DataKey::TicketCount, &ticket_id);
        bump_instance(&env);

        Bought { event_id, ticket_id, buyer }.publish(&env);
        Ok(ticket_id)
    }

    pub fn check_in(env: Env, organizer: Address, ticket_id: u64) -> Result<(), Error> {
        organizer.require_auth();
        if env.storage().persistent().has(&DataKey::GateKey(ticket_id)) {
            return Err(Error::SignedQrRequired);
        }
        mark_used(&env, &organizer, ticket_id)
    }

    /// Checks in a ticket from a rotating QR signed by the holder's device key.
    pub fn check_in_signed(
        env: Env,
        organizer: Address,
        ticket_id: u64,
        issued_at: u64,
        signature: BytesN<64>,
    ) -> Result<(), Error> {
        organizer.require_auth();
        let key: BytesN<32> = env
            .storage()
            .persistent()
            .get(&DataKey::GateKey(ticket_id))
            .ok_or(Error::SignedQrRequired)?;
        let now = env.ledger().timestamp();
        if issued_at > now + QR_CLOCK_SKEW_SECS || now.saturating_sub(issued_at) > QR_MAX_AGE_SECS {
            return Err(Error::QrExpired);
        }
        env.crypto().ed25519_verify(&key, &gate_message(&env, ticket_id, issued_at), &signature);
        mark_used(&env, &organizer, ticket_id)
    }

    pub fn set_gate_key(env: Env, owner: Address, ticket_id: u64, key: BytesN<32>) -> Result<(), Error> {
        owner.require_auth();
        let ticket = load_ticket(&env, ticket_id)?;
        if ticket.owner != owner {
            return Err(Error::NotOwner);
        }
        if ticket.status == TicketStatus::Used {
            return Err(Error::AlreadyUsed);
        }
        let storage_key = DataKey::GateKey(ticket_id);
        env.storage().persistent().set(&storage_key, &key);
        env.storage().persistent().extend_ttl(&storage_key, TTL_THRESHOLD, TTL_EXTEND_TO);
        Ok(())
    }

    pub fn get_gate_key(env: Env, ticket_id: u64) -> Option<BytesN<32>> {
        env.storage().persistent().get(&DataKey::GateKey(ticket_id))
    }

    pub fn list_resale(env: Env, owner: Address, ticket_id: u64, ask: i128) -> Result<(), Error> {
        owner.require_auth();
        let mut ticket = load_ticket(&env, ticket_id)?;
        if ticket.owner != owner {
            return Err(Error::NotOwner);
        }
        if ticket.status == TicketStatus::Used {
            return Err(Error::AlreadyUsed);
        }
        if ask <= 0 {
            return Err(Error::InvalidPrice);
        }
        // Anti-tout rule: a resale can never cost more than the original ticket.
        if ask > ticket.face_price {
            return Err(Error::AboveFaceValue);
        }
        ensure_not_started(&env, ticket.event_id)?;

        ticket.resale_ask = Some(ask);
        save_ticket(&env, ticket_id, &ticket);

        Listed { ticket_id, ask }.publish(&env);
        Ok(())
    }

    pub fn cancel_resale(env: Env, owner: Address, ticket_id: u64) -> Result<(), Error> {
        owner.require_auth();
        let mut ticket = load_ticket(&env, ticket_id)?;
        if ticket.owner != owner {
            return Err(Error::NotOwner);
        }
        if ticket.resale_ask.is_none() {
            return Err(Error::NotListed);
        }

        ticket.resale_ask = None;
        save_ticket(&env, ticket_id, &ticket);
        Ok(())
    }

    pub fn buy_resale(env: Env, buyer: Address, ticket_id: u64) -> Result<(), Error> {
        buyer.require_auth();
        let mut ticket = load_ticket(&env, ticket_id)?;
        let ask = ticket.resale_ask.ok_or(Error::NotListed)?;
        if ticket.status == TicketStatus::Used {
            return Err(Error::AlreadyUsed);
        }
        ensure_not_started(&env, ticket.event_id)?;

        let seller = ticket.owner.clone();
        usdc(&env).transfer(&buyer, &seller, &ask);

        ticket.owner = buyer.clone();
        ticket.resale_ask = None;
        save_ticket(&env, ticket_id, &ticket);
        // The seller's phone must not keep producing valid gate codes.
        env.storage().persistent().remove(&DataKey::GateKey(ticket_id));

        Resold { ticket_id, from: seller, to: buyer, price: ask }.publish(&env);
        Ok(())
    }

    pub fn get_event(env: Env, event_id: u32) -> Result<Event, Error> {
        load_event(&env, event_id)
    }

    pub fn get_ticket(env: Env, ticket_id: u64) -> Result<Ticket, Error> {
        load_ticket(&env, ticket_id)
    }

    pub fn event_count(env: Env) -> u32 {
        env.storage().instance().get(&DataKey::EventCount).unwrap_or(0)
    }

    pub fn ticket_count(env: Env) -> u64 {
        env.storage().instance().get(&DataKey::TicketCount).unwrap_or(0)
    }
}

fn gate_message(env: &Env, ticket_id: u64, issued_at: u64) -> Bytes {
    let mut message = Bytes::from_slice(env, GATE_PREFIX);
    message.extend_from_array(&ticket_id.to_be_bytes());
    message.extend_from_array(&issued_at.to_be_bytes());
    message
}

fn check_text(name: &String, venue: &String, details: &String) -> Result<(), Error> {
    if name.len() > MAX_NAME_BYTES || venue.len() > MAX_VENUE_BYTES || details.len() > MAX_DETAILS_BYTES {
        return Err(Error::TextTooLong);
    }
    Ok(())
}

fn mark_used(env: &Env, organizer: &Address, ticket_id: u64) -> Result<(), Error> {
    let mut ticket = load_ticket(env, ticket_id)?;
    let event = load_event(env, ticket.event_id)?;
    if &event.organizer != organizer {
        return Err(Error::NotOrganizer);
    }
    if ticket.status == TicketStatus::Used {
        return Err(Error::AlreadyUsed);
    }

    ticket.status = TicketStatus::Used;
    ticket.resale_ask = None;
    save_ticket(env, ticket_id, &ticket);

    CheckedIn { event_id: ticket.event_id, ticket_id }.publish(env);
    Ok(())
}

fn usdc(env: &Env) -> token::Client<'_> {
    let address: Address = env.storage().instance().get(&DataKey::Usdc).unwrap();
    token::Client::new(env, &address)
}

fn load_event(env: &Env, event_id: u32) -> Result<Event, Error> {
    env.storage()
        .persistent()
        .get(&DataKey::Event(event_id))
        .ok_or(Error::EventNotFound)
}

fn load_ticket(env: &Env, ticket_id: u64) -> Result<Ticket, Error> {
    env.storage()
        .persistent()
        .get(&DataKey::Ticket(ticket_id))
        .ok_or(Error::TicketNotFound)
}

fn save_event(env: &Env, event_id: u32, event: &Event) {
    let key = DataKey::Event(event_id);
    env.storage().persistent().set(&key, event);
    env.storage().persistent().extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND_TO);
}

fn save_ticket(env: &Env, ticket_id: u64, ticket: &Ticket) {
    let key = DataKey::Ticket(ticket_id);
    env.storage().persistent().set(&key, ticket);
    env.storage().persistent().extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND_TO);
}

fn bump_instance(env: &Env) {
    env.storage().instance().extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
}

fn ensure_not_started(env: &Env, event_id: u32) -> Result<(), Error> {
    let event = load_event(env, event_id)?;
    if env.ledger().timestamp() >= event.starts_at {
        return Err(Error::EventStarted);
    }
    Ok(())
}

mod test;
