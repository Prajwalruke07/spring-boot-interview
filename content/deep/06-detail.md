## Caching with Spring Cache
### Keys and conditions
Without a key, all parameters form it. `condition` decides whether to try the cache, `unless` whether to store the result, for example to skip empty answers.
### Updating
`@CachePut` always runs the method and stores the result. `allEntries = true` clears a whole cache.
### Testing
Call twice and verify the repository was used once.

## Async and scheduling
### Return types
`CompletableFuture` lets the caller combine results and see errors. A void method needs an `AsyncUncaughtExceptionHandler`.
### Timing options
`fixedRate` measures from each start, `fixedDelay` from each finish. Cron in Spring has six fields, starting with seconds.
### Shutdown
Let running tasks finish with the executor's await-termination settings.

## Messaging and application events
### Why events
The order code need not know that mail, analytics and loyalty points exist; each listens for itself.
### Synchronous by default
A plain listener runs on the publisher's thread and inside its transaction, so its failure can roll the order back. Choose AFTER_COMMIT or @Async deliberately.
### Kafka settings to mention
Consumer group, partition key, acknowledgement mode, error handler with retries, dead-letter topic, and schema compatibility for the message format.

## Database migrations and connection pool
### Naming
Flyway runs `V<version>__<name>.sql` once and `R__<name>.sql` again whenever its contents change.
### Safe column rename
Add the new column, copy data, write to both, switch reads, then drop the old one in a later release.
### Pool symptoms
A timeout waiting for a connection means they are held too long: look for slow queries, remote calls inside transactions, or open-session-in-view.

## Virtual threads and reactive WebFlux
### How virtual threads work
When one blocks on I/O, the JVM parks it and frees the carrier thread for another. That is why thousands can wait cheaply.
### Mono and Flux
Mono gives zero or one item, Flux many. Nothing happens until subscription. Operators such as `map` and `flatMap` build a pipeline with back pressure.
### Choosing
Server-sent streams and very many slow connections suit WebFlux; ordinary CRUD services are simpler with MVC and virtual threads.

## Resilience and calling other services
### Deadlines
Give each user request a total time budget and keep the sum of downstream timeouts within it.
### Circuit breaker settings
Failure rate threshold, minimum calls, window size, how long to stay open and how many trial calls in half open.
### Errors to the caller
Translate downstream failures into your own clear status, such as 503 with a retry hint, instead of leaking them.
