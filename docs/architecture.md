# Architecture

## Ownership boundary

Birthday Care owns birthday records, solar/lunar resolution, annual cycles, care state, due selection, idempotency, offline catch-up, and portable persistence.

An adapter owns scheduling, queue insertion, delivery, logging, feature flags, and natural-language/persona behavior. A messaging channel owns transport.

## Delivery transaction

1. `getDueActions(now)` selects at most one useful action per friend and persists its deterministic pending identity.
2. The adapter inserts the event into a queue keyed by `action.id`.
3. After a successful insertion, the adapter calls `markActionDelivered(action.id)`.
4. A crash before step 3 returns the same pending ID after restart; queue deduplication prevents a duplicate message.
5. A delivered stage is not returned again.

## Calendar year meaning

`cycle.year` is the solar year of the resolved occurrence. This makes IDs and scheduling unambiguous even when lunar month 12 lands in January of the following Gregorian year.

## AGPL separation

The standalone engine is an original MIT implementation. It does not copy CyberBoss source. CyberBoss should consume this package through its public API and retain only adapter-specific scheduling, tool, queue, prompt, and failure-isolation code.

