# More Spring Boot

## Caching with Spring Cache
~ Write the answer on the board so nobody has to work it out again.
* @Cacheable returns a stored result for the same key.
* @CacheEvict removes it when data changes.
* The provider can be in memory or Redis.
@boxes Caller | Cache | Database
> The first call misses. :: *Caller: toy 7 ; *Database: toy 7
> The result is stored. :: *Cache: toy 7
> The next call never reaches the database. :: *Cache: hit ; Database:
```java
@EnableCaching // on a configuration class
@Cacheable(value = "toys", key = "#id")
Toy find(long id) { return repo.findById(id).orElseThrow(); }
@CacheEvict(value = "toys", key = "#toy.id()")
void update(Toy toy) { repo.save(toy); }
```
Q: Why might @Cacheable be ignored?
A: A call from the same class skips the proxy.
! Cache reads, evict on writes.

## Async and scheduling
~ Give the letter to a runner and carry on talking.
* @Async runs a method on another thread.
* @Scheduled runs a method on a timetable.
* Both need enabling.
@boxes Request | Executor | Mail
> The request places an order. :: *Request: order
> Sending mail is handed off. :: *Executor: send mail
> The reply returns at once. :: *Request: done ; *Mail: on its way
```java
@Async CompletableFuture<Void> sendMail(String to) { ... }
@Scheduled(cron = "0 0 2 * * *", zone = "Asia/Kolkata") void nightly() { ... }
```
Q: What happens to an exception in a void @Async method?
A: The caller never sees it; handle it or return a future.
! Hand off, but watch the result.

## Messaging and application events
~ Ring the school bell and whoever cares comes.
* publishEvent notifies listeners in the same app.
* Kafka or RabbitMQ carry messages between apps.
* Listeners can wait for the transaction to commit.
@boxes Order service | Broker | Mail service
> An order is saved. :: *Order service: placed
> A message is published. :: *Broker: OrderPlaced
> Another service consumes it. :: *Mail service: email
```java
@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
void on(OrderPlaced e) { mail.confirm(e.id()); }

@KafkaListener(topics = "orders", groupId = "mail")
void consume(OrderPlaced e) { mail.confirm(e.id()); }
```
Q: Are application events durable?
A: No, they are lost if the process stops.
! In process for decoupling, a broker for reliability.

## Database migrations and connection pool
~ A recipe book of changes, and a rack of ready bicycles.
* Flyway or Liquibase apply versioned schema changes.
* HikariCP keeps a pool of database connections.
* Never let Hibernate change production tables.
@boxes Scripts | History table | Pool
> Scripts wait in order. :: *Scripts: V1, V2
> Startup applies what is new. :: *History table: V1, V2 ; Scripts:
> Requests borrow connections. :: *Pool: ten connections
```properties
spring.jpa.hibernate.ddl-auto=validate
spring.datasource.hikari.maximum-pool-size=10
```
Q: May you edit an applied migration?
A: No, add a new one; the checksum would fail.
! Changes are versioned, connections are shared.

## Virtual threads and reactive WebFlux
~ Many light helpers who sleep while waiting, or one helper juggling many tasks.
* spring.threads.virtual.enabled turns on virtual threads.
* WebFlux uses Mono and Flux on event loops.
* Choose by the workload and team skill.
@boxes Requests | Threads | Database
> Many requests arrive. :: *Requests: 1000
> Each gets a cheap virtual thread. :: *Threads: 1000 virtual
> The database is still the limit. :: *Database: pool of 10
```properties
spring.threads.virtual.enabled=true
```
Q: Should you start a new project in WebFlux?
A: Only if you need streaming or back pressure; virtual threads make blocking code scale well.
! Waiting is cheap now, the database is not.

## Resilience and calling other services
~ Knock, wait a little, knock again, and then give up politely.
* RestClient and HTTP interface clients call APIs.
* Always set timeouts.
* Spring Framework 7 includes retry and concurrency limit annotations.
@boxes Client | Network | Other service
> A call is made. :: *Client: GET price
> It times out once. :: *Network: timeout
> A retry succeeds. :: *Other service: 200
```java
@HttpExchange("/prices")
interface PriceClient { @GetExchange("/{id}") Price get(@PathVariable long id); }

@Retryable(maxRetries = 2, delay = 200)   // needs @EnableResilientMethods
Price price(long id) { return client.get(id); }
```
Q: Which calls are safe to retry?
A: Idempotent ones, such as reads.
! Time out, retry gently, fail clearly.

