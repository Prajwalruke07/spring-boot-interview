# Web

## Request flow and DispatcherServlet
~ A school receptionist sends every visitor to the right classroom.
* DispatcherServlet receives all requests, finds the handler, and writes the response.
* Filters run before the servlet; interceptors run around the handler.
@flow Client | Filter | DispatcherServlet | Controller | Service
> A request arrives. :: *Client: GET /kids
> Filters check it first. :: Client: ; *Filter: GET /kids
> The receptionist looks up the classroom. :: Filter: ; *DispatcherServlet: GET /kids
> The controller handles it. :: DispatcherServlet: ; *Controller: kids()
> The service does the work. :: *Service: list
```java
@RestController
@RequestMapping("/kids")
class KidController {
    @GetMapping("/{id}") Kid one(@PathVariable long id) { return service.find(id); }
    @PostMapping Kid add(@Valid @RequestBody Kid kid) { return service.save(kid); }
}
```
Q: @Controller or @RestController?
A: @RestController adds @ResponseBody, so return values are written as data rather than view names.
! One front door for every request.

## Validation and exception handling
~ A guard at the door and one nurse for all the scraped knees.
* Jakarta Validation annotations with @Valid check input.
* @RestControllerAdvice handles errors in one place.
* ProblemDetail gives a standard error body.
@flow Input | @Valid | Advice | Client
> A kid with an empty name arrives. :: *Input: name is empty
> The guard rejects it. :: Input: ; *@Valid: invalid
> The nurse turns it into a tidy answer. :: *Advice: ProblemDetail
> The client gets a clear 400. :: *Client: 400
```java
record Kid(@NotBlank String name, @Min(1) int age) {}

@RestControllerAdvice
class Errors {
    @ExceptionHandler(NotFound.class)
    ProblemDetail notFound(NotFound e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
    }
}
```
Q: Which status for invalid input?
A: 400 Bad Request.
! Check at the door, explain kindly.

## REST design and HTTP methods
~ Library rules: look, add, replace, fix, throw away.
* Resources are nouns; methods are verbs.
* GET is safe. GET, PUT and DELETE are idempotent; POST is not.
* Status codes: 200, 201, 204, 400, 401, 403, 404, 409, 500.
@boxes GET | POST | PUT | DELETE
> Look at a book. :: *GET: 200
> Add a new book. :: *POST: 201
> Replace it, twice gives the same result. :: *PUT: 200
> Remove it. :: *DELETE: 204
```text
GET    /books/7     POST   /books
PUT    /books/7     DELETE /books/7
```
Q: PUT or PATCH?
A: PUT replaces the whole resource; PATCH changes part of it.
! Nouns in the URL, verbs in the method.

# Data

## Spring Data JPA and entity states
~ A helper who writes in the big register for you.
* Extend JpaRepository and get CRUD without code.
* Entity states: transient, managed, detached, removed.
* A managed entity's changes are saved at flush (dirty checking).
@flow Transient | Managed | Detached
> A new object is unknown to the register. :: *Transient: Kid
> save makes it managed. :: Transient: ; *Managed: Kid
> Change its name: it will be written automatically. :: *Managed: Kid renamed
> The transaction ends and it is detached. :: Managed: ; *Detached: Kid
```java
interface KidRepo extends JpaRepository<Kid, Long> {
    List<Kid> findByAgeGreaterThan(int age);   // query made from the name
}
```
Q: JPA or Hibernate?
A: JPA is the specification; Hibernate is an implementation; Spring Data sits on top.
! The register notices your edits.

## N+1 problem and lazy loading
~ Fetching 10 children and then making 10 more trips for their bags.
* One query for the list, then one per item.
* Fix with JOIN FETCH, @EntityGraph or batch fetching.
* LazyInitializationException: lazy data touched after the session closed.
@boxes App | Database queries
> Ask for 3 kids. :: *App: kids ; *Database queries: 1
> Touching each bag adds a trip. :: *Database queries: 1, 2, 3, 4
> JOIN FETCH brings everything in one go. :: *App: kids and bags ; *Database queries: 1
```java
@Query("select k from Kid k join fetch k.bags")
List<Kid> findAllWithBags();
```
Q: How do you detect it?
A: Turn on SQL logging in tests and count the queries.
! Bring the bags with the children.

## Transactions
~ Swapping cards: both move or neither does.
* @Transactional starts and commits around a method through a proxy.
* By default rolls back on unchecked exceptions and errors, not checked ones.
* Calling an annotated method from the same class skips the proxy.
* Propagation: REQUIRED (default), REQUIRES_NEW and others.
@boxes Asha | Ravi | Transaction
> A transaction begins. :: *Transaction: open ; *Asha: 100 ; *Ravi: 0
> Take 50 from Asha. :: *Asha: 50
> Something fails before Ravi receives it. :: *Transaction: error
> Roll back: Asha has 100 again. :: *Asha: 100 ; Transaction: rolled back
```java
@Transactional(rollbackFor = Exception.class)
void transfer(long from, long to, int amount) { ... }
```
Q: Why did @Transactional not work?
A: Usually a self-call, a private method, or the exception was caught inside.
! All or nothing, through the proxy.

# AOP, security and testing

## Aspect oriented programming
~ An invisible helper who notes the time before and after every chore.
* Cross-cutting work such as logging or transactions.
* Aspect, advice, pointcut, join point.
* Spring uses proxies, so only external calls are intercepted.
@flow Caller | Proxy | Real method
> Someone calls pay. :: *Caller: pay()
> The proxy notes the time. :: *Proxy: start clock
> The real method runs. :: *Real method: pay
> The proxy stops the clock. :: *Proxy: 12 ms
```java
@Aspect @Component
class Timer {
    @Around("@annotation(Timed)")
    Object time(ProceedingJoinPoint p) throws Throwable {
        long start = System.nanoTime();
        try { return p.proceed(); }
        finally { log(System.nanoTime() - start); }
    }
}
```
Q: Why are self-invocations missed?
A: They do not pass through the proxy.
! Wrap the chore, do not change it.

## Spring Security filter chain
~ Several guards stand in a line before the treasure room.
* A chain of servlet filters authenticates then authorises.
* The SecurityContext holds who you are.
@flow Request | Authentication | Authorisation | Controller
> A request with a token arrives. :: *Request: token
> Guard one asks who you are. :: Request: ; *Authentication: Asha
> Guard two asks what you may do. :: Authentication: ; *Authorisation: ADMIN ok
> You reach the room. :: Authorisation: ; *Controller: allowed
```java
@Bean
SecurityFilterChain chain(HttpSecurity http) throws Exception {
    return http.authorizeHttpRequests(a -> a
            .requestMatchers("/public/**").permitAll()
            .anyRequest().authenticated())
        .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))
        .build();
}
```
Q: 401 or 403?
A: 401: not authenticated. 403: authenticated but not allowed.
! Who are you, then what may you do.

## Testing
~ Test one brick, then a wall, then the whole house.
* Unit tests with JUnit and Mockito, no Spring.
* Slices: @WebMvcTest, @DataJpaTest.
* @SpringBootTest loads everything; Testcontainers gives a real database.
@boxes Unit | Slice | Full
> Many tiny fast tests. :: *Unit: 100
> Fewer layer tests. :: *Slice: 20
> A few whole-app tests. :: *Full: 5
```java
@WebMvcTest(KidController.class)
class KidControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean KidService service;
}
```
Q: @Mock or @MockitoBean?
A: @Mock is plain Mockito; @MockitoBean replaces a bean in the Spring context.
! Many small, few large.
