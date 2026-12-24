## Caching with Spring Cache
### Choosing a provider
The default is a simple in-memory map with no expiry. Use Caffeine for one instance or Redis when several instances must share values.
### Hard parts
Stale data, choosing keys, and a **stampede** when many requests miss at once (`sync = true` helps within one instance). Always set a time to live.
### What to cache
Data read often and changed rarely. Never cache per-user data under a shared key.

## Async and scheduling
### Executor
Configure a bounded pool and queue, or enable virtual threads. Unbounded work queues hide overload until memory runs out.
### Scheduling in a cluster
Every instance runs the schedule, so a job may run several times. Use a distributed lock such as ShedLock, or a single scheduler service.
### Context
Transactions and security context do not automatically follow to the new thread.

## Messaging and application events
### Error handling
Configure retries with back off and a dead-letter topic. Make consumers idempotent because messages can repeat.
### Publishing safely
Saving and publishing are two operations; the outbox pattern, or Spring Modulith's event publication log, closes the gap.

## Database migrations and connection pool
### Migrations
Keep them small and backward compatible so old and new code run together during a rollout.
### Pool sizing
A bigger pool is not faster: the database has limited cores. Total connections = pool size × instances. Watch for waiting threads and set leak detection while debugging.

## Virtual threads and reactive WebFlux
### Reactive rules
Never block an event loop thread, and use reactive drivers such as R2DBC all the way down. Debugging is harder because stack traces do not follow the flow.
### Virtual thread notes
They help I/O bound work, not CPU bound work. Do not pool them; limit access to scarce resources with a semaphore.

## Resilience and calling other services
### Layers
Timeout, retry with back off and jitter, circuit breaker (Resilience4j), bulkhead, fallback. Retrying at every layer multiplies traffic.
### Observability
Micrometer Observation adds metrics and traces to client and server calls.

