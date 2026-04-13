# dd-trace-php Explorer — Tutorial App Plan

## Audience

The primary reader has **low familiarity with PHP internals**
(Zend engine, opcodes, `execute_data`, module globals, etc.).
Every section that references a Zend concept must introduce it
with a plain-English analogy first. Use callout boxes such as:

> **Zend Concept: `execute_data`**
> Think of `execute_data` as a stack frame — the same idea as
> a call-stack entry in any language. It holds the function
> being called, its arguments, local variables, and a pointer
> to the caller's frame.

Key Zend terms that need this treatment throughout the app:
- `zend_execute_ex` / `zend_execute_internal` — the engine's
  "call a function" entry points (like a virtual dispatch table)
- `execute_data` — a stack frame
- `zend_op_array` / opcodes — PHP's compiled bytecode (like JVM
  bytecode)
- `zval` — PHP's universal value container (like a tagged union)
- `MINIT` / `RINIT` / `RSHUTDOWN` / `MSHUTDOWN` — lifecycle
  hooks (like `DllMain` or Python's `atexit`)
- `EG()` / `PG()` / `CG()` — per-request / per-process /
  per-compile global structs (like thread-local storage)
- `zend_class_entry` — the runtime representation of a PHP class
- Observer API — PHP 8's official mechanism for extensions to
  watch function calls (like Java's `-javaagent` instrumentation)
- `zend_extension` vs `zend_module_entry` — two extension
  registration APIs with different capabilities

The tutorial should feel accessible to someone who has used PHP
as a language but has never looked at PHP's C source code.

## Part 1: Codebase Architecture Summary

### Project Structure

```
dd-trace-php/
├── ext/                    # C extension source — the core tracing engine
│   ├── ddtrace.c/h         #   Extension entry point (MINIT/RINIT/RSHUTDOWN)
│   ├── engine_hooks.c/h    #   Hooks into zend_compile_file, zend_error_cb
│   ├── span.c/h            #   Span creation, lifecycle, refcounting
│   ├── serializer.c/h      #   Msgpack serialization of spans
│   ├── coms.c/h            #   Background sender thread (ring buffer → agent)
│   ├── configuration.c/h   #   X-macro config system (100+ DD_TRACE_* vars)
│   ├── distributed_tracing_headers.c/h  # W3C/Datadog/B3 header propagation
│   ├── hook/               #   User-hook C helpers (uhook_legacy.c)
│   ├── integrations/       #   C-level integration registry + deferred loader
│   ├── handlers_*.c        #   Internal function handlers (curl, pcntl, etc.)
│   ├── priority_sampling/  #   Sampling decision engine
│   └── ...                 #   ~100 more .c/.h files
│
├── src/                    # PHP userland code
│   ├── DDTrace/
│   │   ├── Tracer.php            # PHP Tracer implementation
│   │   ├── Span.php              # PHP Span wrapper
│   │   ├── SpanContext.php       # Trace/span ID context
│   │   ├── Integrations/         # 44 built-in integrations (PHP classes)
│   │   │   ├── Integration.php   #   Abstract base class
│   │   │   ├── Laravel/          #   LaravelIntegration.php
│   │   │   ├── Curl/             #   CurlIntegration.php
│   │   │   ├── PDO/              #   PDOIntegration.php
│   │   │   └── ... (40+ more)
│   │   ├── OpenTelemetry/        # OTel compatibility layer
│   │   ├── Propagators/          # TextMap header propagator
│   │   └── Transport/            # Internal transport (C ↔ PHP bridge)
│   ├── api/                      # DDTrace contracts (Span, Tracer, etc.)
│   └── bridge/                   # File lists for autoloading
│
├── zend_abstract_interface/  # ZAI — PHP-engine abstraction layer
│   ├── hook/               #   Hook table management + resolution
│   ├── interceptor/        #   Observer API integration (PHP 8+)
│   ├── sandbox/            #   Isolated execution for user callbacks
│   ├── config/             #   Portable configuration framework
│   └── ...                 #   JSON, URI normalization, JIT, etc.
│
├── components/             # PHP-agnostic C components
│   ├── string_view/        #   Lightweight string reference
│   ├── container_id/       #   Docker/k8s container ID detection
│   ├── log/                #   Logging abstraction
│   └── ...
│
├── components-rs/          # Rust FFI bridge
│   ├── sidecar.rs/h        #   Sidecar trace sender (replaces coms)
│   ├── telemetry.rs/h      #   Instrumentation telemetry
│   ├── remote_config.rs    #   Dynamic configuration from Datadog backend
│   └── ...
│
├── loader/                 # Extension loader (bootstraps ddtrace.so)
├── profiling/              # CPU/memory profiler (separate Rust extension)
├── appsec/                 # Application security (WAF via libddwaf)
├── tea/                    # Test helpers and abstractions
└── tests/                  # .phpt test suite
```

### Instrumentation Lifecycle

The tracer works by hooking into PHP's execution engine at multiple
levels. Here is the full lifecycle:

**1. Module Initialization (MINIT) — once per process**

- Register the `ddtrace` PHP extension and a companion
  `zend_extension` (dual registration gives access to both
  `zend_module_entry` callbacks and `zend_extension` callbacks
  like `startup`/`activate`).
- `zai_hook_minit()` — create persistent hook tables.
- `zai_interceptor_minit()` — set up PHP 8+ Observer API
  integration.
- `ddtrace_integrations_minit()` — register deferred-loading
  trigger hooks for all 44 built-in integrations. Each trigger
  watches a specific function/method (e.g.,
  `Illuminate\Foundation\Application::__construct` for Laravel).
- Replace `zend_compile_file` to measure compile time.
- Register classes: `SpanData`, `RootSpanData`, `SpanStack`,
  `SpanLink`, `Integration`, etc.
- Initialize the configuration system (x-macro expansion of 100+
  `DD_TRACE_*` entries).

**2. Request Initialization (RINIT) — once per request**

- `zai_interceptor_rinit()` + `zai_hook_activate()` — copy
  static hooks to request-local tables.
- `ddtrace_init_root_span_stack()` — create the primary span
  stack for this request.
- `dd_initialize_request()`:
  - Parse distributed tracing headers (Datadog, W3C
    traceparent/tracestate, B3).
  - If `DD_TRACE_GENERATE_ROOT_SPAN` is true (default), create
    the root span immediately.
  - Initialize remote config state.

**3. User Code Execution**

For each function call:
1. The Observer API (PHP 8+) fires
   `zai_interceptor_observer_begin_handler()`.
2. Check `zai_hook_resolved` hash table (keyed by function
   pointer address) for registered hooks.
3. If hooks exist, call `zai_hook_continue()`:
   - Allocate per-invocation dynamic memory.
   - Iterate all hooks and call each `begin` callback.
   - For tracing hooks (`dd_uhook_begin`): create a span via
     `ddtrace_alloc_execute_data_span()`, collect arguments,
     call user prehook (inside sandbox).
4. Original function executes.
5. Observer fires `zai_interceptor_observer_end_handler()`.
6. Call `zai_hook_finish()`:
   - Iterate hooks in LIFO order.
   - For tracing hooks (`dd_uhook_end`): populate span with
     return value / exception, call user posthook (inside
     sandbox), close the span.

**4. Request Shutdown (RSHUTDOWN)**

- Force-close all open spans.
- `ddtrace_flush_tracer()` — serialize all closed spans to
  msgpack via the Rust `ddog_TraceBytes` API and hand them to
  the background sender (or sidecar).
- `zai_hook_clean()` + `zai_hook_rshutdown()` — destroy
  request-local hook tables.
- Release span stacks, global tags, sidecar state.

**5. Module Shutdown (MSHUTDOWN) — once per process**

- Restore original `zend_compile_file` and `zend_error_cb`.
- Destroy persistent hook tables.
- Shutdown integrations, serializer, logger, remote config.

### The Hook Mechanism in Detail

Three PHP-facing APIs map to one underlying C mechanism:

| PHP API | Creates Span? | Callback Signature |
|---|---|---|
| `DDTrace\trace_function()` | Yes | `(SpanData, args, retval, exception)` |
| `DDTrace\trace_method()` | Yes | `(SpanData, args, retval, exception)` |
| `DDTrace\hook_function()` | No | `(HookData)` pre/post |
| `DDTrace\hook_method()` | No | `(HookData)` pre/post |
| `DDTrace\install_hook()` | No | `(HookData)` pre/post |

All of these call `zai_hook_install()` (or
`zai_hook_install_generator()` for generator support) at the C
level, which:

1. Creates a `zai_hook_t` struct with begin/end callbacks.
2. Stores it in `request_functions` or `request_classes`
   (pending resolution).
3. When the target function/class is loaded by PHP, the
   interceptor resolves the hook: moves it from the pending
   table into `zai_hook_resolved` (keyed by the function's
   memory address).
4. On each call to that function, the Observer API invokes the
   callbacks.

**The Sandbox**: User-provided closures run inside
`zai_sandbox_open()` / `zai_sandbox_close()`, which backs up
and restores:
- `EG(exception)` / `EG(prev_exception)` — exception state
- `PG(last_error_*)` — error state
- Error reporting mode (switches to `EH_THROW`)

This means if a tracing closure throws an exception or triggers
an error, the original function is unaffected.

### The Integration System

**44 built-in integrations** follow a consistent pattern:

1. **C-level trigger** (in `integrations.c` at MINIT):
   ```c
   DD_SET_UP_DEFERRED_LOADING_BY_METHOD(
       LARAVEL,
       "Illuminate\\Foundation\\Application",
       "__construct",
       "DDTrace\\Integrations\\Laravel\\LaravelIntegration"
   );
   ```
   This installs a lightweight hook on the trigger method.

2. **When the trigger fires** (first call to that
   method/function):
   - Check `DD_TRACE_LARAVEL_ENABLED` config.
   - Look up the PHP integration class via `zend_lookup_class()`.
   - Call `IntegrationClass::init()`.
   - Remove the trigger hook (one-shot).

3. **PHP integration class** (e.g., `LaravelIntegration`):
   ```php
   class LaravelIntegration extends Integration {
       const NAME = 'laravel';

       public static function init(): int {
           \DDTrace\trace_method(
               'Illuminate\Routing\Route', 'run',
               function (SpanData $span, $args, $retval) {
                   $span->name = 'laravel.action';
                   $span->type = Type::WEB_SERVLET;
                   $span->resource = /* route name */;
               }
           );
           // ... more trace_method / trace_function calls
           return Integration::LOADED;
       }
   }
   ```

**Integration categories:**
- **Web frameworks**: Laravel, Symfony, CakePHP, Slim, Lumen,
  WordPress, Drupal, Magento, Yii, Nette, Laminas, CodeIgniter,
  ZendFramework
- **HTTP clients**: Curl, Guzzle, PSR-18
- **Databases**: PDO, MySQLi, Eloquent, MongoDB, Predis,
  PHPRedis, Memcache/d, Elasticsearch, Google Spanner, SQLSRV
- **Message queues**: AMQP, Kafka, Laravel Queue, Symfony
  Messenger
- **Other**: Exec, Filesystem, PCNTL, Roadrunner, FrankenPHP,
  Swoole, OpenAI, Stripe, Ratchet, Logs

### Span Lifecycle

```
ddtrace_open_span()
  │
  ├─ Allocate SpanData object (PHP object with embedded C struct)
  ├─ Generate 64-bit random span_id
  ├─ Record start time (realtime + monotonic hrtime)
  ├─ If root: inherit/generate trace_id, set parent_id from
  │   distributed headers
  ├─ If child: link to parent span, inherit service/env/version
  └─ Push onto active span stack
       │
       ▼
  [User code runs, integration callbacks populate span tags]
       │
       ▼
ddtrace_close_span()
  │
  ├─ Compute duration = hrtime_now - duration_start
  ├─ Move from active → stack's closed_ring (circular linked list)
  ├─ Decrement parent's active_child_count
  ├─ When stack's entry span closes:
  │   └─ Move closed_ring → closed_ring_flush (ready to send)
  └─ Trigger sampling decision (priority_sampling)
       │
       ▼
ddtrace_serialize_closed_spans()
  │
  ├─ Walk all flushable span stacks
  ├─ For each span: serialize to Rust ddog_TraceBytes
  │   (span_id, trace_id, parent_id, name, resource, service,
  │    type, start, duration, meta{}, metrics{})
  └─ Release PHP span objects
       │
       ▼
Background Sender / Sidecar
  │
  ├─ [Legacy] coms.c: ring buffer → pthread → CURL → agent
  └─ [Modern] components-rs/sidecar: Rust async → agent
       │
       ▼
  Datadog Agent (:8126/v0.4/traces)
```

### Configuration System

Uses an **x-macro pattern** — a single `DD_CONFIGURATION` macro
definition is expanded differently in multiple contexts to
generate:
- An `enum` of config IDs
- Inline getter functions (`get_DD_TRACE_AGENT_PORT()`)
- An array of `zai_config_entry` structs for INI registration
- Integration-specific config entries

**Value resolution priority** (highest wins):
1. Fleet stable config (remote from Datadog backend)
2. Local stable config (file on disk)
3. Runtime `ini_set()` / `.htaccess`
4. System environment variables (cached at startup)
5. php.ini / Apache SetEnv
6. OTel fallback env vars (e.g., `OTEL_SERVICE_NAME` →
   `DD_SERVICE`)
7. Hardcoded defaults

**Naming convention**: `DD_TRACE_AGENT_PORT` env var maps to
`datadog.trace.agent_port` INI name.

Each of the 44 integrations generates three config entries:
- `DD_TRACE_<NAME>_ENABLED` (bool, default: true)
- `DD_TRACE_<NAME>_ANALYTICS_ENABLED` (bool)
- `DD_TRACE_<NAME>_ANALYTICS_SAMPLE_RATE` (double)

---

## Part 2: Tutorial App Design

### Technical Decisions

| Concern | Choice | Rationale |
|---|---|---|
| Build tool | **Vite 6** | Fast HMR, native ESM, zero-config React |
| Framework | **React 18** | Familiar, component model fits sections |
| Styling | **Tailwind CSS 4** | Utility-first, dark theme support built-in |
| Routing | **Single-page scroll** | One-page app with sticky nav + smooth scroll anchors |
| Diagrams | **Mermaid** (via `mermaid` npm package) | Well-known, renders sequence/flowchart/class diagrams |
| Animations | **Framer Motion** | Declarative, works well for step-by-step reveals |
| Code highlighting | **Shiki** | Accurate grammars for C, PHP, Rust; theme support |
| Icons | **Lucide React** | Lightweight, MIT, good coverage |
| State | **React context + useState** | No external state lib needed for a tutorial |
| Search | **Fuse.js** | Client-side fuzzy search for glossary + config |

### Component Structure

```
src/
├── App.tsx                       # Root: nav + section scroll
├── main.tsx                      # Vite entry point
├── index.css                     # Tailwind directives + custom styles
│
├── components/
│   ├── layout/
│   │   ├── Navbar.tsx            # Sticky top nav with section links
│   │   ├── SectionWrapper.tsx    # Scroll-anchor wrapper + fade-in
│   │   ├── Sidebar.tsx           # Left sidebar table of contents
│   │   └── ScrollProgress.tsx    # Top progress bar
│   │
│   ├── shared/
│   │   ├── CodeBlock.tsx         # Shiki-highlighted code with lang badge
│   │   ├── CalloutBox.tsx        # "Zend Concept" / "Why?" / "Key Insight" box
│   │   ├── CollapsibleCard.tsx   # Expandable detail card
│   │   ├── MermaidDiagram.tsx    # Mermaid renderer with dark mode
│   │   ├── StepStepper.tsx       # Numbered step-by-step component
│   │   ├── Tooltip.tsx           # Inline glossary tooltip
│   │   ├── SearchInput.tsx       # Fuse.js-powered search bar
│   │   ├── Badge.tsx             # Category / type badge
│   │   └── AnimatedArrow.tsx     # Animated flow arrow for diagrams
│   │
│   └── sections/
│       ├── 01-Overview.tsx           # Section 1
│       ├── 02-ProjectAnatomy.tsx     # Section 2
│       ├── 03-ExtensionLifecycle.tsx # Section 3
│       ├── 04-HookDeepDive.tsx       # Section 4
│       ├── 05-SpanLifecycle.tsx      # Section 5
│       ├── 06-IntegrationCatalog.tsx # Section 6
│       ├── 07-DistributedTracing.tsx # Section 7
│       ├── 08-ConfigExplorer.tsx     # Section 8
│       └── 09-Glossary.tsx           # Section 9
│
├── data/
│   ├── integrations.ts     # Structured data for all 44 integrations
│   ├── config-options.ts   # All DD_TRACE_* config vars with metadata
│   ├── glossary-terms.ts   # Tracing terminology definitions
│   └── code-snippets.ts    # Real code from the repo, annotated
│
└── hooks/
    ├── useScrollSpy.ts     # Track which section is in viewport
    ├── useSearch.ts        # Fuse.js wrapper
    └── useDarkMode.ts      # Theme toggle
```

### Content Outline by Section

#### Section 1: Overview

**Goal**: Explain what dd-trace-php is and orient the reader.

Content:
- What is distributed tracing? (3 sentences + diagram)
- What dd-trace-php does: a PHP extension that automatically
  instruments popular libraries to produce trace data sent to
  the Datadog Agent.
- **"What is a PHP extension?" callout**: PHP extensions are
  shared libraries (`.so` / `.dll`) written in C that plug
  into the PHP runtime. They can define new functions, classes,
  and hook into the engine's internals. dd-trace-php is one
  such extension — it runs inside the PHP process itself, not
  as a separate sidecar or proxy.
- High-level architecture diagram (Mermaid):
  ```
  PHP App → [ddtrace.so C Extension] → Background Sender
    → Datadog Agent → Datadog Backend
  ```
- Key stats: 44 integrations, 100+ config options, supports
  PHP 7.0–8.4, C + PHP + Rust.
- The three layers: C extension (engine hooks) → ZAI (abstract
  interface) → PHP userland (integrations + API).
- **"Why C?" callout**: The tracer needs to intercept every
  instrumented function call with minimal overhead. C lets it
  hook directly into PHP's execution engine — something that
  pure PHP code cannot do. The PHP layer on top provides
  ergonomic integration logic that doesn't need C-level access.

Components: `MermaidDiagram`, static text, `Badge` for stats,
`CalloutBox` for Zend concept explainers.

#### Section 2: Project Anatomy

**Goal**: Interactive file tree showing the project structure.

Content:
- Expandable directory tree (rendered as a React tree component)
  with icons per file type (C, PHP, Rust, config).
- Clicking a directory shows a description panel on the right
  explaining its purpose.
- Key directories highlighted with color-coded badges:
  - Green: "Core Engine" (ext/)
  - Blue: "PHP Integrations" (src/)
  - Purple: "Abstraction Layer" (zend_abstract_interface/)
  - Orange: "Rust Bridge" (components-rs/)
  - Gray: "Infrastructure" (tests/, .gitlab/, loader/)
- Collapsible detail cards for each major directory.

Components: Custom `FileTree` component, `CollapsibleCard`,
`Badge`.

#### Section 3: Extension Lifecycle

**Goal**: Animated step-by-step walkthrough of MINIT → RINIT →
Execution → RSHUTDOWN → MSHUTDOWN.

Content:
- **"PHP's Request Model" callout** (essential context for the
  whole section): Unlike a long-running Node.js or Go server,
  PHP traditionally handles each web request in isolation.
  The engine has lifecycle hooks that fire at different scopes:
  - **MINIT** (Module Init) — once when the PHP process starts
    (like a constructor for the extension).
  - **RINIT** (Request Init) — once per incoming HTTP request
    (like a "new request" event).
  - **RSHUTDOWN** (Request Shutdown) — after the request is
    handled (like a "request complete" event).
  - **MSHUTDOWN** (Module Shutdown) — when the PHP process
    exits (like a destructor).
  This is why the tracer has process-level setup (MINIT) and
  per-request setup (RINIT) — different things happen at each
  scope.
- A horizontal timeline/stepper showing the five lifecycle
  phases, with the process vs request scoping visually clear.
- Clicking a phase expands an animated panel showing:
  - What functions are called (with links to code).
  - What data structures are initialized.
  - A Mermaid sequence diagram for that phase.
- **MINIT detail**:
  - Hook table creation, interceptor setup, integration
    trigger registration, class registration, config init.
  - Code snippet: the `PHP_MINIT_FUNCTION(ddtrace)` excerpt.
  - **Callout**: "Process-scoped data structures use persistent
    memory (survives across requests). Request-scoped data
    uses per-request allocation (freed at RSHUTDOWN)."
- **RINIT detail**:
  - Hook activation, root span stack init, distributed header
    parsing, root span creation.
  - Code snippet: `dd_initialize_request()`.
  - **Callout**: explain `EG()` (Executor Globals) — "PHP
    keeps per-request state in a global struct accessed via
    `EG()`. Think of it as the request's scratchpad."
- **Execution detail**:
  - Observer begin → hook continue → user code → observer
    end → hook finish.
  - **"Observer API" callout**: "Since PHP 8.0, extensions can
    register observer callbacks that fire before and after any
    function call — like AOP (aspect-oriented programming)
    built into the engine. dd-trace-php uses this API to know
    when an instrumented function is being called, without
    replacing the function itself."
  - Animated sequence diagram showing the call flow.
- **RSHUTDOWN detail**:
  - Span closure, serialization, flush, hook cleanup.
- **MSHUTDOWN detail**:
  - Persistent structure teardown.

Components: `StepStepper`, `MermaidDiagram`, `CodeBlock`,
Framer Motion `AnimatePresence`, `CalloutBox`.

#### Section 4: Hook Deep Dive

**Goal**: Explain what happens at the C level when a traced
function is invoked.

Content:
- **"What is function hooking?" intro callout**: In most
  languages, you can't intercept calls to someone else's
  function. PHP extensions can do this because they operate at
  the engine level — they can register callbacks that fire
  before/after any function call, like a middleware layer
  around the entire language runtime. dd-trace-php uses this
  to automatically create timing spans around library calls
  without modifying the library's code.
- **Registration flow** (animated 4-step sequence):
  1. PHP: `DDTrace\trace_method('PDO', 'query', $fn)`
  2. C: `zai_hook_install("PDO", "query", begin, end, aux)`
  3. Stored in `request_classes["pdo"]["query"]` (pending).
     **Callout**: "Why pending? The PDO class might not be
     loaded yet. Hooks are registered by name and resolved
     later when the class actually appears."
  4. When PDO class is loaded: resolved to
     `zai_hook_resolved[func_ptr]`.
     **Callout**: "`func_ptr` is a pointer to the function's
     internal representation in memory — like a function
     address in C. Using it as a hash key makes lookups O(1)
     during execution."
- **Execution flow** (animated 6-step sequence):
  1. PHP calls `$pdo->query("SELECT ...")`.
  2. Observer API fires `begin_handler`.
  3. `zai_hook_continue()` allocates dynamic memory, calls
     `dd_uhook_begin()`.
  4. `dd_uhook_begin()` creates span, calls user prehook
     inside sandbox.
  5. Original `PDO::query()` executes.
  6. Observer fires `end_handler` → `dd_uhook_end()` closes
     span, calls posthook in sandbox.
- **Sandbox explainer**: Visual showing error/exception state
  backup and restore around user callback execution.
  **Callout**: "The sandbox is like a try/catch at the engine
  level. Before running your tracing closure, dd-trace-php
  saves the current error and exception state. If your closure
  throws or triggers an error, the sandbox restores the
  original state so the actual application code is unaffected.
  Your tracing bug can't crash the user's app."
- **Hook types comparison table**: trace_function vs
  hook_function vs install_hook — differences in span creation,
  callback signatures.
- Code snippets from `uhook_legacy.c` showing the actual begin
  and end handlers.

Components: `StepStepper` with animated transitions,
`MermaidDiagram` (sequence diagram), `CodeBlock`,
`CollapsibleCard`, `CalloutBox`.

#### Section 5: Span Lifecycle

**Goal**: Visual trace of a span from creation to agent delivery.

Content:
- **Span data structure visual**: Interactive card showing the
  fields of `ddtrace_span_data` and `ddtrace_root_span_data`
  with tooltips explaining each field.
- **Lifecycle animation** (5 phases, progressed by click/scroll):
  1. **Create**: `ddtrace_open_span()` — ID generation, timing,
     parent linking, stack push.
  2. **Populate**: Integration callback sets name, resource,
     service, type, meta tags, metrics.
  3. **Close**: `ddtrace_close_span()` — duration computation,
     move to `closed_ring`, sampling decision.
  4. **Serialize**: `ddtrace_serialize_closed_spans()` — walk
     flushable stacks, encode to msgpack via Rust FFI.
  5. **Send**: Background sender thread (or sidecar) ships to
     agent at `:8126/v0.4/traces`.
- **Span Stack visual**: Nested boxes showing parent/child
  relationships, active span pointer, closed_ring buffer.
- **Priority Sampling explainer**: Decision tree showing manual
  override → user rules → agent rate → Knuth hash.

Components: Custom `SpanCard` component, `StepStepper`,
`MermaidDiagram`, `CodeBlock`, animated SVG for ring buffer.

#### Section 6: Integration Catalog

**Goal**: Browsable, searchable list of all 44 integrations.

Content:
- **Search + filter bar** at top:
  - Text search (fuzzy match on name, description).
  - Category filter pills: Web Frameworks, HTTP Clients,
    Databases, Message Queues, Other.
- **Integration cards** (grid layout):
  - Name, icon, category badge.
  - What it traces (1-2 sentences).
  - Trigger point (class/method that activates it).
  - Key config vars (e.g., `DD_TRACE_LARAVEL_ENABLED`).
- **Expanded view** (click a card):
  - Full description of what gets instrumented.
  - Code snippet from the actual integration PHP file showing
    the `init()` method pattern.
  - List of spans created by the integration.
  - Related config options.

Data source: `data/integrations.ts` with structured records
for all 44 integrations.

Components: `SearchInput`, `Badge`, `CollapsibleCard`,
`CodeBlock`, grid layout.

#### Section 7: Distributed Tracing

**Goal**: Visualize how trace context propagates across services.

Content:
- **Multi-service diagram** (Mermaid sequence):
  Service A → HTTP request with headers → Service B → DB call.
  Show trace_id and parent_id flowing through.
- **Header format explorer**:
  - Tab panel with three tabs: Datadog, W3C Trace Context, B3.
  - Each tab shows the header names, format, and an example
    value with annotations.
  - Datadog: `X-Datadog-Trace-Id`, `X-Datadog-Parent-Id`,
    `X-Datadog-Sampling-Priority`, `X-Datadog-Tags`.
  - W3C: `traceparent` (version-trace_id-span_id-flags),
    `tracestate` (dd=p:..;s:..;o:..).
  - B3: single-header and multi-header variants.
- **Injection/Extraction flow**: Animated diagram showing
  how outgoing HTTP requests (curl/guzzle) inject headers,
  and how incoming requests extract them.
- **Config**: `DD_TRACE_PROPAGATION_STYLE`,
  `DD_TRACE_PROPAGATION_STYLE_INJECT`,
  `DD_TRACE_PROPAGATION_STYLE_EXTRACT`.

Components: `MermaidDiagram`, tab panel, `CodeBlock`,
`AnimatedArrow`.

#### Section 8: Configuration Explorer

**Goal**: Interactive, searchable table of all DD_TRACE_*
environment variables.

Content:
- **Search bar** with fuzzy matching.
- **Category filter tabs**: Core, Agent Communication, Service
  Identity, Sampling, Distributed Tracing, Integrations,
  Debugging, Performance.
- **Table columns**: Name, Type, Default, Description, INI Name.
- **Row expansion**: Click a row to see:
  - Full description.
  - Example usage.
  - OTel fallback (if any).
  - Related config options.
  - Whether it supports runtime modification via `ini_set()`.
- **Integration sub-section**: Auto-generated table of all
  per-integration enable/analytics config vars.

Data source: `data/config-options.ts` with structured records
for all major config options (~80+ entries).

Components: `SearchInput`, filterable `Table`, expandable rows,
`Badge` for type, `CodeBlock` for examples.

#### Section 9: Glossary

**Goal**: Searchable reference of tracing terminology mapped to
the dd-trace-php implementation.

Content:
- **Search bar** at top.
- **Alphabetical term list** with:
  - Term name (bold).
  - General definition (what it means in distributed tracing).
  - dd-trace-php specifics (where it's implemented, how it
    works in this codebase).
  - Cross-references to other terms.

Terms to include (non-exhaustive):
- Active Span, Background Sender, Baggage, B3 Headers,
  Closed Ring, Deferred Loading, Distributed Tracing,
  Dynamic Memory (per-hook), Flush, Generator Hooks,
  Hook Resolution, Inferred Span, Integration, Interceptor,
  Knuth Hashing, MINIT/RINIT/RSHUTDOWN/MSHUTDOWN,
  Observer API, Peer Service, Priority Sampling, Root Span,
  Sandbox, Sidecar, Span, SpanData, SpanStack, Trace,
  Trace ID, Trace Context (W3C), X-Macros,
  Zend Abstract Interface (ZAI).

Data source: `data/glossary-terms.ts`.

Components: `SearchInput`, definition list with anchors,
`Tooltip` for inline cross-references.

### Visual Design Principles

- **Dark default theme** with a light toggle — tracing tools
  are developer-facing; dark mode reduces eye strain.
- **Datadog purple (#632CA6) as accent color**, used for
  highlights, active states, and the progress bar.
- **Progressive disclosure** everywhere — start with a
  summary, let the user expand to see code/details.
- **Monospace for all code**, proportional for prose.
- **Muted color palette** for backgrounds (gray-900/800/700),
  with colored accents only for interactive elements and
  badges.
- **Sticky left sidebar** for section navigation with active
  indicator.
- **Smooth scroll + scroll-spy** so the nav always reflects
  current position.
- **Mobile-friendly**: sidebar collapses to hamburger,
  diagrams scroll horizontally, cards stack vertically.

### Implementation Order

Build in this order, each step producing a working app:

**Phase A — Scaffold (day 1)**
1. `npm create vite@latest` with React + TypeScript template.
2. Install dependencies: tailwindcss, framer-motion, mermaid,
   shiki, fuse.js, lucide-react.
3. Set up Tailwind config (dark mode, Datadog colors).
4. Build `Navbar`, `Sidebar`, `SectionWrapper`,
   `ScrollProgress`.
5. Create empty section components, wire up scroll-spy.

**Phase B — Static Content Sections (days 2–3)**
6. Section 1 (Overview) — text + static Mermaid diagram.
7. Section 2 (Project Anatomy) — file tree component + data.
8. Section 9 (Glossary) — term data + search.
9. Section 8 (Config Explorer) — config data + table.

**Phase C — Animated Sections (days 3–4)**
10. Section 3 (Extension Lifecycle) — stepper + Mermaid +
    code blocks.
11. Section 5 (Span Lifecycle) — animated phases.
12. Section 4 (Hook Deep Dive) — step-by-step animation +
    sequence diagrams.

**Phase D — Rich Content (days 4–5)**
13. Section 6 (Integration Catalog) — full data set + search
    + expanded views with real code snippets.
14. Section 7 (Distributed Tracing) — header explorer +
    multi-service diagram.

**Phase E — Polish (day 5)**
15. Dark/light theme toggle.
16. Mobile responsive pass.
17. Smooth scroll behavior tuning.
18. Performance audit (lazy-load Mermaid/Shiki).
19. Favicon, meta tags, title.

### Data Files

Each data file exports typed arrays used by section components.

**`data/integrations.ts`** — 44 entries:
```ts
interface IntegrationInfo {
  id: string;                  // "laravel"
  name: string;                // "Laravel"
  category: Category;          // "web-framework"
  description: string;         // What it traces
  triggerClass?: string;       // Trigger class name
  triggerMethod?: string;      // Trigger method name
  triggerFunction?: string;    // Or trigger function
  configVar: string;           // "DD_TRACE_LARAVEL_ENABLED"
  spansCreated: string[];      // ["laravel.request", "laravel.action", ...]
  codeSnippet: string;         // Excerpt from init() method
  sourceFile: string;          // Relative path in repo
}
```

**`data/config-options.ts`** — ~80 entries:
```ts
interface ConfigOption {
  name: string;                // "DD_TRACE_AGENT_PORT"
  iniName: string;             // "datadog.trace.agent_port"
  type: "bool"|"int"|"double"|"string"|"map"|"set"|"json";
  default: string;             // "8126"
  category: ConfigCategory;
  description: string;
  otelFallback?: string;       // "OTEL_EXPORTER_OTLP_ENDPOINT"
  runtimeModifiable: boolean;
  example?: string;
}
```

**`data/glossary-terms.ts`** — ~35 entries:
```ts
interface GlossaryTerm {
  term: string;
  definition: string;          // General tracing definition
  ddtraceSpecifics: string;    // How it works in this codebase
  relatedTerms: string[];      // Cross-references
  codeLocation?: string;       // e.g., "ext/span.c"
}
```

**`data/code-snippets.ts`** — annotated excerpts:
```ts
interface AnnotatedSnippet {
  id: string;
  title: string;
  language: "c" | "php" | "rust";
  code: string;
  annotations: {               // Line-range annotations
    startLine: number;
    endLine: number;
    text: string;
  }[];
  sourceFile: string;          // Where it comes from
}
```
