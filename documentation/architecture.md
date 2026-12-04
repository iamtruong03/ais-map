# AIS-MAP Core v0.1 architecture

## Runtime
Windows 11 -> FastAPI -> API routers -> Device Gateway -> Simulator / Windows iOS adapter.

## Key boundary
The API layer does not know how a device is controlled. It selects a gateway using device ID.
`SIM-*` is routed to the simulator; other IDs are routed to the physical Windows adapter.

## Current limitations
- In-memory state only; restart clears tasks and action history.
- Simulator is a logical test fixture, not Apple's iOS Simulator.
- Physical Windows iPhone discovery is not implemented.
- No native iOS UI automation is implemented.
- No authentication; bind to 127.0.0.1 only.

## Next versions
v0.2: PostgreSQL persistence, device metadata, USB discovery PoC and audit events.
v0.3: Redis-backed queue, cancellation, retries and worker process.
v0.4: Dashboard and authentication/roles.
v0.5: Mac execution node with XCTest/XCUITest and device-session isolation.
