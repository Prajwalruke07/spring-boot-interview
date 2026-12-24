# Spring core

## Inversion of control and dependency injection
~ You do not build your own lunch; the kitchen hands you a ready tray.
* IoC: the container creates and wires objects instead of your code.
* DI: what a class needs is passed in from outside.
* Constructor injection is preferred: fields can be final and tests are easy.
@boxes Container | OrderService | PaymentClient
> The container starts with nothing built. :: *Container: empty
> It builds the helper first. :: *Container: PaymentClient
> Then it builds OrderService and hands the helper in. :: Container: OrderService ; *OrderService: PaymentClient ; PaymentClient: ready
```java
@Service
class OrderService {
    private final PaymentClient payments;
    OrderService(PaymentClient payments) { this.payments = payments; } // injected
}
```
Q: Why is constructor injection better than field injection?
A: Dependencies are explicit, can be final, and the class can be tested with plain new.
! Ask for it, do not build it.

## Beans, scopes and lifecycle
~ A bean is a toy the nursery looks after from unpacking to putting away.
* A bean is an object managed by the container.
* Scopes: singleton (default), prototype, request, session, application.
* Lifecycle: create, inject, Aware callbacks, post-processors, @PostConstruct, in use, @PreDestroy.
@flow Create | Inject | Init | Use | Destroy
> The toy is unpacked. :: *Create: bean
> Its parts are attached. :: Create: ; *Inject: bean
> It gets a warm-up. :: Inject: ; *Init: @PostConstruct
> Everyone plays with it. :: Init: ; *Use: bean
> At closing time it is put away. :: Use: ; *Destroy: @PreDestroy
```java
@Component
@Scope("prototype")          // a new object every time it is asked for
class ReportBuilder {
    @PostConstruct void warmUp() { }
    @PreDestroy void cleanUp() { }   // not called for prototypes
}
```
Q: Is a singleton bean thread safe?
A: Not automatically. Keep it stateless or protect its state.
! One per container unless you say otherwise.

## Stereotypes, @Bean, @Qualifier and @Primary
~ Name badges tell the nursery who is who, and which twin you want.
* @Component, @Service, @Repository, @Controller mark classes to scan.
* @Bean in a @Configuration class builds objects you cannot annotate.
* With two candidates use @Primary or @Qualifier.
@boxes Need | Candidates | Chosen
> You need a Sender. :: *Need: Sender
> Two beans fit. :: *Candidates: Email, Sms
> @Primary marks the usual one. :: *Chosen: Email
> @Qualifier asks for the other by name. :: *Chosen: Sms
```java
@Bean @Primary Sender email() { return new EmailSender(); }
@Bean Sender sms() { return new SmsSender(); }

Alerts(@Qualifier("sms") Sender sender) { }
```
Q: What does @Repository add?
A: Translation of persistence exceptions into Spring's DataAccessException.
! Two twins need a name.

## Circular dependencies
~ Two children each wait for the other to open the door.
* A needs B and B needs A cannot be built with constructors.
* Spring Boot rejects cycles by default.
* Fix the design: move the shared part into a third class.
@boxes A | B | C
> A asks for B. :: *A: needs B
> B asks for A, so neither can start. :: *B: needs A
> Move the shared work into C. :: *C: shared work ; A: needs C ; B: needs C
```java
// Instead of A <-> B, both depend on C
record A(C c) {}
record B(C c) {}
```
Q: Is @Lazy a good fix?
A: It works but hides a design problem.
! Break the circle with a third friend.

# Spring Boot

## Auto-configuration and starters
~ You bring flour into the kitchen and the oven switches itself on.
* A starter is a bundle of matching dependencies.
* Auto-configuration creates beans when its conditions match, such as a class on the classpath.
* Your own bean makes the default back off.
@flow Classpath | Conditions | Beans
> You add the web starter. :: *Classpath: web starter
> Boot checks its conditions. :: *Conditions: web classes present
> It creates the server and MVC beans. :: *Beans: server, DispatcherServlet
```java
@SpringBootApplication   // configuration + component scan + auto-configuration
class App {
    public static void main(String[] args) { SpringApplication.run(App.class, args); }
}
```
Q: How do you see why something was or was not configured?
A: Start with --debug to print the condition evaluation report.
! Sensible defaults that step aside.

## Configuration and profiles
~ Different clothes for school, play and sleep: same child.
* application.yml holds settings; environment variables and arguments override it.
* Profiles switch settings per environment.
* @ConfigurationProperties binds a group of settings to a typed object.
@boxes Default file | Profile file | Environment | Final value
> The default says port 8080. :: *Default file: 8080 ; *Final value: 8080
> The prod profile says 80. :: *Profile file: 80 ; *Final value: 80
> An environment variable wins over both. :: *Environment: 9000 ; *Final value: 9000
```java
@ConfigurationProperties(prefix = "shop")
record ShopProps(String name, int maxItems) {}
```
Q: Where should secrets go?
A: Environment variables or a secrets manager, never committed files.
! Outside settings beat inside ones.

## Actuator
~ A doctor's window into your running app.
* Endpoints for health, metrics, info and more.
* Expose only what you need and protect it.
@boxes App | /health | /metrics
> The app is running. :: *App: running
> A check asks if it is healthy. :: */health: UP
> Another asks for numbers. :: */metrics: memory, requests
```yaml
management:
  endpoints:
    web:
      exposure:
        include: health,metrics
```
Q: Liveness or readiness?
A: Liveness: should it be restarted. Readiness: should it receive traffic.
! Watch it, but lock the window.
