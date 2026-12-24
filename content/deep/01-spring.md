## Inversion of control and dependency injection
### The problem
If `OrderService` writes `new PaymentClient()`, it decides which implementation to use, how to build it and when. You cannot swap it in a test, and every change to the client's constructor spreads.

### The idea
**Inversion of control** hands object creation to a container. **Dependency injection** is how it delivers what each object needs. The container is the `ApplicationContext`: it reads your configuration, creates beans, resolves their dependencies and manages their lifetime.

### Three styles
- **Constructor:** preferred. Fields can be final, missing dependencies fail at startup, tests use plain `new`. With one constructor no `@Autowired` is needed.
- **Setter:** for optional dependencies.
- **Field:** short but hides dependencies and needs reflection in tests.

### Smells
A constructor with eight parameters usually means the class does too much.

### Interview follow-up
- **BeanFactory or ApplicationContext?** ApplicationContext adds events, internationalisation, resource loading and eager creation of singletons; it is what you use.

## Beans, scopes and lifecycle
### What a bean is
Any object the container creates and manages, described by a bean definition: class, scope, dependencies and callbacks.

### Scopes
- `singleton`: one per context, the default.
- `prototype`: new on each request to the container; Spring does not destroy it.
- `request`, `session`, `application`: web scopes.

### Lifecycle in order
Instantiate → inject dependencies → `Aware` callbacks → `BeanPostProcessor` before → `@PostConstruct` → `afterPropertiesSet` → `BeanPostProcessor` after (proxies are usually created here) → ready → `@PreDestroy` at shutdown.

### The classic trap
A prototype injected into a singleton is created only once, at injection time. Use `ObjectProvider<T>` to ask for a fresh one each time.

```java
ReportJob(ObjectProvider<ReportBuilder> builders) { this.builders = builders; }
```

### Thread safety
A singleton is shared by all request threads, so keep request data in local variables, never in fields.

## Stereotypes, @Bean, @Qualifier and @Primary
### Component scanning
`@SpringBootApplication` scans its own package and below. A class outside that tree is silently not found, a common "no such bean" cause.

### Which annotation
- `@Component`: generic.
- `@Service`: business logic.
- `@Repository`: data access, plus exception translation.
- `@Controller` / `@RestController`: web.

### @Bean
Used inside `@Configuration` for third-party classes or when construction needs logic. In a full `@Configuration` class, calling one `@Bean` method from another returns the same container instance.

### Choosing between candidates
`@Primary` sets the default, `@Qualifier("name")` picks one. You can also inject all of them as `List<Sender>` or `Map<String, Sender>`, which is a neat way to implement the strategy pattern.

### Conditions
`@Profile` and `@ConditionalOnProperty` create beans only in certain environments.

## Circular dependencies
### Why it happens
Two services each call the other. With constructor injection neither can be created first, so startup fails with `BeanCurrentlyInCreationException`.

### Fixes, best first
- Extract the shared logic into a third bean.
- Publish an application event from one and let the other listen, removing the direct call.
- Depend on a small interface that only one side implements.
- As a last resort `@Lazy` on one parameter, which injects a proxy.

### Why not allow it
`spring.main.allow-circular-references=true` exists but keeps a design where neither class can be understood or tested alone.

## Auto-configuration and starters
### Starters
`spring-boot-starter-web` brings MVC, an embedded server, JSON support and logging with versions that work together. Boot's dependency management means you rarely specify versions.

### How auto-configuration works
Boot reads a list of auto-configuration classes from the jars. Each is guarded by conditions: `@ConditionalOnClass`, `@ConditionalOnMissingBean`, `@ConditionalOnProperty`. So it configures only what makes sense, and **backs off** when you define your own bean.

### Controlling it
```java
@SpringBootApplication(exclude = DataSourceAutoConfiguration.class)
```
Or set properties such as `server.port`.

### Running
The build makes an executable jar containing the server, so `java -jar app.jar` is the whole deployment.

### Follow-up
`@SpringBootApplication` combines `@SpringBootConfiguration`, `@EnableAutoConfiguration` and `@ComponentScan`.

## Configuration and profiles
### Sources, lowest to highest priority
Defaults in code → `application.yml` in the jar → profile-specific file → external files → environment variables → command line arguments.

### Profiles
`application-prod.yml` loads when `spring.profiles.active=prod`. Beans can be limited with `@Profile("prod")`.

### Reading values
`@Value("${shop.name}")` for one value. For groups prefer `@ConfigurationProperties`: typed, validated with `@Validated`, and discoverable.

### Relaxed binding
`SHOP_MAX_ITEMS` sets `shop.max-items`.

### Secrets
Never commit passwords. Inject them from the environment, a mounted file, or a secrets manager, and rotate them.

## Actuator
### What you get
`/actuator/health`, `info`, `metrics`, `loggers`, `env`, `threaddump`, `heapdump`, `prometheus` (with the registry dependency).

### Security matters
`env` and `heapdump` can leak secrets. Expose only what is needed, put a separate management port or require a role.

### Health checks
Custom checks implement `HealthIndicator`. Kubernetes uses **liveness** (restart me) and **readiness** (send traffic) groups. Do not make liveness depend on the database, or a database outage restarts every instance.

### Metrics
Micrometer records counters, timers and gauges and ships them to your monitoring system.

## Request flow and DispatcherServlet
### The full path
Filters → `DispatcherServlet` → `HandlerMapping` finds the controller method → interceptors' `preHandle` → `HandlerAdapter` calls it, resolving arguments → message converters turn the returned object into JSON → interceptors finish → filters on the way out.

### Argument annotations
`@PathVariable` from the URL path, `@RequestParam` from the query string, `@RequestBody` from the body, `@RequestHeader` from headers.

### Filter or interceptor
A filter is servlet level and sees every request. An interceptor knows which handler was chosen.

### Returning status
```java
return ResponseEntity.created(URI.create("/kids/" + id)).body(kid);
```

### Threads
Each request runs on its own thread from the server pool (or a virtual thread if enabled).

## Validation and exception handling
### Validation
Add the validation starter, annotate the record or class, and put `@Valid` on the parameter. Common constraints: `@NotNull`, `@NotBlank`, `@Size`, `@Min`, `@Email`, `@Pattern`. Write a custom `ConstraintValidator` for business formats.

### Central handling
`@RestControllerAdvice` with `@ExceptionHandler` methods keeps controllers clean. Map your domain exceptions to statuses, and add a last catch-all that logs the error and returns 500 without internal details.

### ProblemDetail
A standard JSON shape (type, title, status, detail, instance), so every error from your API looks the same to clients.

### Do not
Return stack traces, SQL messages or class names to callers.

## REST design and HTTP methods
### Principles
Resources have nouns and stable URLs; HTTP methods express the action; the server keeps no client session between calls (stateless).

### Design choices
- Plural collections: `/orders`, `/orders/7/items`.
- Filtering and paging by query: `?status=open&page=0&size=20`. Always page large lists.
- Version deliberately (`/v1` or a header); Spring Framework 7 added built-in API versioning support.
- Idempotency keys let clients safely retry a POST payment.

### Status codes to know
200 OK, 201 Created, 202 Accepted, 204 No Content, 400 bad input, 401 not authenticated, 403 forbidden, 404 missing, 409 conflict, 422 unprocessable, 429 too many, 500 server error, 503 unavailable.

### Calling others
Use `RestClient` or declarative HTTP interface clients, with timeouts.

## Spring Data JPA and entity states
### Layers
JPA is the standard, Hibernate implements it, Spring Data writes the repository for you from the interface.

### The persistence context
A per-transaction cache of managed entities. It guarantees one object per row, and at flush time compares entities with their loaded snapshot and issues updates (**dirty checking**). So you often need no explicit `save` for changes.

### Queries
Derived names (`findByNameAndAgeGreaterThan`), `@Query` with JPQL or native SQL, projections to fetch only needed columns, and `Pageable`.

### Mapping advice
Prefer lazy relationships, set the owning side of associations, and do not expose entities directly in the API: map to DTOs.

### Optimistic locking
Add `@Version`; a stale update throws instead of silently overwriting.

## N+1 problem and lazy loading
### Seeing it
`findAll()` runs one query; touching `kid.getBags()` for each of 100 kids runs 100 more. It works in development with 3 rows and crawls in production.

### Fixes
- `join fetch` in JPQL for this use case.
- `@EntityGraph(attributePaths = "bags")` on the method.
- `hibernate.default_batch_fetch_size` to load related rows in groups.
- A DTO projection that selects exactly what the screen needs.

### Cautions
Fetch-joining two collections multiplies rows, and fetch join with paging makes Hibernate page in memory.

### LazyInitializationException
Load what you need inside the transaction; do not "fix" it by making everything eager or keeping the session open for the view.

## Transactions
### How @Transactional works
Spring wraps the bean in a proxy. Entering the method gets a connection and begins; returning commits; an unchecked exception rolls back.

### Propagation
- `REQUIRED`: join or start one (default).
- `REQUIRES_NEW`: suspend and start another, for example an audit record that must survive.
- `SUPPORTS`, `MANDATORY`, `NEVER`, `NOT_SUPPORTED`, `NESTED`.

### Settings
`isolation`, `timeout`, `readOnly = true` for queries, `rollbackFor` for checked exceptions.

### Pitfalls
Self-invocation, private methods, swallowing the exception, and doing slow remote calls inside a transaction while holding locks and a pooled connection.

## Aspect oriented programming
### Vocabulary
**Aspect:** the module of cross-cutting logic. **Join point:** a method execution. **Pointcut:** which join points. **Advice:** what runs (`@Before`, `@After`, `@AfterReturning`, `@AfterThrowing`, `@Around`).

### Proxies
Spring creates a JDK proxy (interfaces) or a CGLIB subclass proxy. Boot uses class proxies by default. Final methods cannot be intercepted.

### Where Spring already uses it
`@Transactional`, `@Cacheable`, `@Async`, `@PreAuthorize`, `@Retryable`.

### Advice
Keep aspects small and predictable; hidden behaviour is hard to debug. For web-only concerns a filter or interceptor may be clearer.

## Spring Security filter chain
### Flow
A request passes through ordered filters. An authentication filter extracts credentials, an `AuthenticationManager` verifies them, the result is stored in the `SecurityContext`, and authorisation rules decide.

### Users and passwords
`UserDetailsService` loads users; `PasswordEncoder` (BCrypt or Argon2) verifies hashes.

### Stateless APIs
Validate a JWT on every request (`oauth2ResourceServer`), with no server session; CSRF protection is then usually unnecessary for header tokens.

### Method security
```java
@PreAuthorize("hasRole('ADMIN') or #id == authentication.name")
User find(String id) { ... }
```

### Defaults
Adding the starter secures every endpoint. Open only what you must, and remember that URL rules are matched in order.

## Testing
### The pyramid
Many unit tests, fewer integration tests, very few end-to-end tests.

### Tools
JUnit, AssertJ, Mockito; `@WebMvcTest` for controllers with `MockMvc`; `@DataJpaTest` for repositories; `@SpringBootTest` for the whole app; Testcontainers to run a real database in Docker, which catches problems an in-memory database hides.

### Good tests
Test behaviour, not private methods. Arrange, act, assert. Make them independent and fast. Do not mock types you do not own more than necessary.

### Context caching
Spring reuses a context between test classes with identical configuration; many different mock setups make the suite slow.
