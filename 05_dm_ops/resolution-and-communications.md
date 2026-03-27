# Resolution and Communications

- Status: active
- Owner: dm
- Last Updated: 80 BEC, Prelude Week / 2026-03-22

Use this file when adjudicating a live day. It defines the scene-bucket workflow, the local-to-distant resolution order, and the source-logic used for player briefings.

## Daily Runtime Order
1. Build scene buckets.
2. Resolve rebels.
3. Resolve WTC / Wolgari.
4. Resolve CHH.
5. Resolve Iron Bash / Nivus.
6. Resolve Beccin.
7. Run NPC free action and rumor progression.
8. Apply tracker movement and crisis-pressure shifts.
9. Determine who learns what, on which band, and in what form.
10. Draft tailored briefings.

This order is local-to-distant, not absolute initiative. Closer actors establish local facts first unless a more distant actor invested ahead of time in access, cover, relay, or positioned assets.

## Scene Buckets
Resolve each day by scene bucket, not by whole-player narrative.

Each bucket should record:
- bucket ID
- touched districts, sites, and assets
- actors present directly
- actors present indirectly
- locality tier for each actor
- local support state
- route condition
- visibility / publicness
- active rumor pressure
- likely witnesses
- likely downstream audience
- final resolution result

Typical bucket shapes:
- same-site collision
- same-route interference
- same-district pressure without direct contact
- offstage support action affecting a visible bucket later in the day

## Locality and Hybrid Weighting
Use the following locality tiers when judging who can define local facts.

- `embedded`: actor owns the ground socially, institutionally, or physically
- `prepared`: actor is not native to the ground, but invested earlier in access, assets, or relay
- `projected`: actor is acting into the bucket from outside support, offshore pressure, or distant bureaucracy
- `remote`: actor is shaping the bucket only through delayed pressure, rumor, or broad strategy

Guidance:
- Embedded actors usually decide what happens first.
- Prepared actors can contest embedded actors on roughly even footing if their setup is specific and recent.
- Projected actors can redirect, complicate, or capitalize on a bucket, but should rarely define it from nothing.
- Remote actors should influence downstream consequences, narrative, or next-day tempo more often than immediate physical facts.

## Advantage Factors
Use these as a balanced rubric, not hard arithmetic.

- Position: who begins closest to the route, site, or witness pool that matters
- Cover: who has the stronger disguise, paperwork, institutional shield, or deniability
- Local support: who the district is more willing to hide, help, or excuse
- Tempo: who forced the scene instead of reacting to it
- Preparedness: who brought the right tools, assets, and fallback plan

Strong guidance:
- Clear lead in three or more factors usually means at least costly success.
- Evenly split factors usually mean mixed result unless one side overcommitted badly.
- A district hostile to an actor's methods should function as a standing disadvantage.
- If the scene is already decisively one-sided, skip the roll and mark it deterministic.

## Roll Families
Use the detailed tables in `05_dm_ops/roll-tables-and-source-engine.md`.

Primary roll families:
- Scene Outcome Roll
- Witness Quality Roll
- Collateral Heat Roll
- NPC Truthfulness Roll
- Rumor Stage Roll
- World-Chaos Roll

Roll only when uncertainty is real and the answer is interesting. The backend should feel consistent, not compulsory.

## Outcome Tiers
- Clean success: objective achieved cleanly; little or no exposure; information stays partial or delayed
- Costly success: objective achieved, but with collateral, stress, or exposure
- Mixed result: each side gets part of what it wanted, or the scene creates a new unstable condition
- Setback: objective fails; opponent gains position, tempo, or narrative clarity
- Blowback: objective fails loudly; exposure spikes; tracker movement becomes public or cascading

## Exposure Guidance
- `+1` exposure: witnesses, contradictory paperwork, a suspicious absence, or a scene that leaves too many dots
- `+2` exposure: public failure, burned asset, diplomatic notice, or a scene that forces formal explanation
- `-1` exposure: only if the actor also created a convincing alternate story, false lead, or dead-end culprit

## District Alignment Guidance
- `D1-D3` favor state paperwork, observation, and formal cover
- `D4` favors money, false fronts, rumor management, and document theft
- `D5` favors WTC lockdowns, insider access, and disciplined compartmentalization
- `D6` favors whoever can steer crowds, chokepoints, and panic faster
- `D7-D8` favor rebels, labor cover, sabotage, and street witness density
- `D9` favors maritime watchers, smugglers, deniable meetings, and covert arrivals

## Communication Bands
- `immediate`: same scene, direct line of sight, or live witness chain; arrives in minutes
- `same-day`: secure local runner, trusted courier, or controlled district messenger
- `next-day`: standard city courier or believable delayed report; default for many events
- `relay`: off-island, diplomatic, or slow hierarchical chain; usually one to two days
- `static`: unstable magical assist; may be faster, but sequence or tone can distort

## Message Shaping Rules
For every briefing item, determine:
- source type: firsthand, routed, political, rumor-based, or official
- source motive stack: personal motive, then relationship, then fear/glory
- communication band
- Static effect
- district narrative-control effect

Then label the item as one of:
- confirmed report
- probable interpretation
- unverified rumor
- official line
- delayed note
- contradictory account

Do not send identical summaries to two players unless their networks truly shared the same witnesses, chain, and motive filters.

## Interception Guidance
- Hostile districts can delay a message one band.
- `D4` increases document theft, press leakage, and financial rumor.
- `D6` increases checkpoint delay, crowd interruption, and panic distortion.
- `D9` increases smuggler leakage, watcher overreach, and maritime interception.

## Static Pressure
### Normal
- Apply ordinary uncertainty.
- Message quality is mostly intact.

### Haze
- Favors unrest ignition, crowd boldness, rumor spread, and rash public moves.
- Penalizes calm negotiation, patient crowd control, and disciplined public messaging.
- Distorts emotional read more often than bare facts.

### Shroud
- Favors missed timing, bad recognition, memory slips, and desynchronized covert action.
- Penalizes precise sabotage, courier handoffs, and delicate multi-step plans.
- Distorts sequence before content.

## Crisis-Braid Logic
The opening crisis is emergent, not fixed. At the end of each Prelude day, use the World-Chaos Roll to test the four flashpoint lanes:
- transit catastrophe
- dock/labor flashpoint
- corporate/archive breach
- foreign/maritime escalation

One lane can trigger another immediately if the triggered event naturally increases pressure elsewhere. The correct opening should feel like the board finally failing along the lines it was already straining under.
