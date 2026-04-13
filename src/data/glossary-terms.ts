export interface GlossaryTerm {
  term: string;
  definition: string;
  ddtraceSpecifics: string;
  relatedTerms: string[];
  codeLocation?: string;
}

export const glossaryTerms: GlossaryTerm[] = [
  {
    term: "Active Span",
    definition:
      "The span currently being recorded in the trace, representing the in-flight operation. Child spans are parented to the active span.",
    ddtraceSpecifics:
      "Tracked via DDTRACE_G(active_stack)->active. The ddtrace_active_span() function returns the topmost span on the current stack. Switching stacks changes which span is considered active.",
    relatedTerms: ["Span", "SpanStack", "Root Span"],
    codeLocation: "ext/span.c",
  },
  {
    term: "Background Sender",
    definition:
      "A mechanism that transmits completed traces to the collector asynchronously, outside the request-response lifecycle.",
    ddtraceSpecifics:
      "dd-trace-php uses a background sender thread (or the libdatadog sidecar) that serializes and POSTs traces to the agent via msgpack. Controlled by DD_TRACE_AGENT_FLUSH_INTERVAL and DD_TRACE_SIDECAR_TRACE_SENDER.",
    relatedTerms: ["Flush", "Sidecar"],
    codeLocation: "ext/serializer.c",
  },
  {
    term: "Baggage",
    definition:
      "Key-value pairs propagated across service boundaries alongside the trace context, used for cross-service metadata sharing.",
    ddtraceSpecifics:
      "Supported via the W3C baggage header. dd-trace-php can inject and extract baggage items, which are accessible on the root span's propagated tags.",
    relatedTerms: ["Distributed Tracing", "Trace Context (W3C)"],
  },
  {
    term: "B3 Headers",
    definition:
      "A distributed tracing propagation format originating from Zipkin, using X-B3-TraceId, X-B3-SpanId, X-B3-ParentSpanId, and X-B3-Sampled headers.",
    ddtraceSpecifics:
      "Configured via DD_TRACE_PROPAGATION_STYLE with values 'b3' (single-header) or 'b3multi' (multi-header). Both injection and extraction are supported.",
    relatedTerms: ["Distributed Tracing", "Trace Context (W3C)"],
  },
  {
    term: "Closed Ring",
    definition:
      "An internal linked-list structure connecting all spans within a trace for efficient serialization and cleanup.",
    ddtraceSpecifics:
      "When a span closes, it is appended to the closed ring of its root span via ddtrace_close_top_span_without_stack_swap(). At flush time the serializer walks this ring to serialize all closed spans in the trace.",
    relatedTerms: ["Span", "Flush", "Root Span"],
    codeLocation: "ext/span.c",
  },
  {
    term: "Deferred Loading",
    definition:
      "A technique where integration code is loaded only when the traced library is actually used, avoiding overhead when the library is not present.",
    ddtraceSpecifics:
      "Registered via DD_SET_UP_DEFERRED_LOADING_BY_METHOD/BY_FUNCTION macros in integrations.c. A lightweight pre-hook on the trigger class/function autoloads the integration PHP file only when that trigger fires.",
    relatedTerms: ["Integration", "Hook Resolution"],
    codeLocation: "ext/integrations/integrations.c",
  },
  {
    term: "Distributed Tracing",
    definition:
      "The practice of propagating trace context (trace ID, parent span ID, sampling decision) across process and service boundaries via HTTP headers.",
    ddtraceSpecifics:
      "dd-trace-php injects distributed headers into outbound curl/Guzzle/PSR-18 requests and extracts them from inbound $_SERVER superglobals. Supports Datadog, W3C tracecontext, B3, and B3multi formats.",
    relatedTerms: [
      "B3 Headers",
      "Trace Context (W3C)",
      "Trace ID",
      "Priority Sampling",
    ],
  },
  {
    term: "Dynamic Memory (per-hook)",
    definition:
      "Memory allocated per hook invocation to store hook-specific state that persists between the begin and end callbacks.",
    ddtraceSpecifics:
      "Each zai_hook installation can request a dynamic allocation size. At hook begin, this memory is allocated and passed to both begin/end callbacks. Freed automatically after the end callback completes.",
    relatedTerms: ["Hook Resolution", "Interceptor"],
    codeLocation: "zend_abstract_interface/hook/hook.c",
  },
  {
    term: "execute_data",
    definition:
      "The Zend Engine structure representing the current call frame, containing function arguments, local variables, opcode pointer, and return value slot.",
    ddtraceSpecifics:
      "dd-trace-php hooks read execute_data to extract the called function name, class scope, and arguments. The sandbox saves/restores execute_data state around hook callbacks to prevent corruption.",
    relatedTerms: ["Sandbox", "zval", "Interceptor"],
  },
  {
    term: "Flush",
    definition:
      "The action of serializing and sending completed traces from the in-process buffer to the Datadog Agent.",
    ddtraceSpecifics:
      "Occurs at RSHUTDOWN (end of request) or triggered by auto-flush when all spans close. The serializer walks the closed ring, encodes spans as msgpack, and sends via background sender or sidecar.",
    relatedTerms: ["Background Sender", "RSHUTDOWN", "Closed Ring"],
    codeLocation: "ext/serializer.c",
  },
  {
    term: "Generator Hooks",
    definition:
      "Special hook handling for PHP generator functions where execution suspends and resumes across multiple yield points.",
    ddtraceSpecifics:
      "dd-trace-php intercepts generator resume/close to correctly time spans that wrap generator functions. The span remains open across yields and is closed when the generator completes or is garbage collected.",
    relatedTerms: ["Hook Resolution", "Span"],
    codeLocation: "ext/hook/uhook.c",
  },
  {
    term: "Hook Resolution",
    definition:
      "The process of matching installed hooks to concrete function/method implementations at call time, resolving inheritance and interfaces.",
    ddtraceSpecifics:
      "Uses the ZAI interceptor layer which hooks into the Zend Engine's function resolution. On PHP 8.0+ this uses the observer API; on older versions it replaces zend_execute_ex/zend_execute_internal.",
    relatedTerms: ["Interceptor", "Observer API", "Deferred Loading"],
    codeLocation: "zend_abstract_interface/interceptor/interceptor.c",
  },
  {
    term: "Inferred Span",
    definition:
      "A span automatically generated to represent an inferred upstream or infrastructure component, such as an API gateway or load balancer.",
    ddtraceSpecifics:
      "dd-trace-php can create inferred spans on root spans to represent infrastructure hops. The inferred span is attached via ddtrace_get_inferred_span() and closed alongside its root span.",
    relatedTerms: ["Root Span", "Span"],
    codeLocation: "ext/span.c",
  },
  {
    term: "Integration",
    definition:
      "A module that instruments a specific library or framework, installing hooks and creating spans for its operations.",
    ddtraceSpecifics:
      "Each integration is a PHP class extending DDTrace\\Integrations\\Integration with a static init() method. Loaded via deferred loading and registered in the X-macro DDTRACE_INTEGRATION enum. Returns LOADED, NOT_LOADED, or NOT_AVAILABLE.",
    relatedTerms: ["Deferred Loading", "Hook Resolution"],
    codeLocation: "src/DDTrace/Integrations/Integration.php",
  },
  {
    term: "Interceptor",
    definition:
      "The low-level engine that intercepts PHP function/method calls to invoke tracing hooks before and after execution.",
    ddtraceSpecifics:
      "The ZAI interceptor operates at the Zend Engine level. On PHP 8.0+ it registers via zend_observer_fcall_register; on older versions it replaces internal executor function pointers. Handles class hierarchy resolution and JIT compatibility.",
    relatedTerms: ["Observer API", "Hook Resolution", "Sandbox"],
    codeLocation: "zend_abstract_interface/interceptor/interceptor.c",
  },
  {
    term: "Knuth Hashing",
    definition:
      "A multiplicative hash function (multiply by golden ratio constant, then shift) used for fast hash table lookups.",
    ddtraceSpecifics:
      "Used in the hook resolution hashtable for fast lookup of installed hooks by function pointer address. Provides good distribution with minimal collision for the pointer-based keys used in the hook registry.",
    relatedTerms: ["Hook Resolution"],
    codeLocation: "zend_abstract_interface/hook/hook.c",
  },
  {
    term: "MINIT",
    definition:
      "Module Initialization -- the PHP lifecycle phase where extensions are loaded and perform one-time global setup before any requests are served.",
    ddtraceSpecifics:
      "PHP_MINIT_FUNCTION(ddtrace) initializes known strings, the ZAI hook system, the interceptor, configuration, registers INI entries, and sets up deferred integration loading. Runs once per process (or per Apache graceful restart).",
    relatedTerms: ["RINIT", "MSHUTDOWN"],
    codeLocation: "ext/ddtrace.c",
  },
  {
    term: "RINIT",
    definition:
      "Request Initialization -- the PHP lifecycle phase at the start of each HTTP request (or CLI script) where per-request state is set up.",
    ddtraceSpecifics:
      "PHP_RINIT_FUNCTION(ddtrace) activates the tracer, generates the root span (if enabled), initializes the span stack, seeds the random ID generator, and configures the distributed tracing context from incoming headers.",
    relatedTerms: ["MINIT", "RSHUTDOWN", "Root Span"],
    codeLocation: "ext/ddtrace.c",
  },
  {
    term: "RSHUTDOWN",
    definition:
      "Request Shutdown -- the PHP lifecycle phase at the end of each HTTP request where per-request cleanup occurs.",
    ddtraceSpecifics:
      "PHP_RSHUTDOWN_FUNCTION(ddtrace) closes any remaining open spans, serializes the trace, flushes it to the agent, and resets per-request globals. Also handles telemetry submission.",
    relatedTerms: ["RINIT", "MSHUTDOWN", "Flush"],
    codeLocation: "ext/ddtrace.c",
  },
  {
    term: "MSHUTDOWN",
    definition:
      "Module Shutdown -- the PHP lifecycle phase where extensions perform global cleanup before the process exits.",
    ddtraceSpecifics:
      "PHP_MSHUTDOWN_FUNCTION(ddtrace) tears down the hook system, frees interned strings, shuts down the sidecar connection, and cleans up global configuration state.",
    relatedTerms: ["MINIT", "RSHUTDOWN"],
    codeLocation: "ext/ddtrace.c",
  },
  {
    term: "Observer API",
    definition:
      "A Zend Engine API (PHP 8.0+) that provides official hooks for observing function call begin/end events without replacing internal executor pointers.",
    ddtraceSpecifics:
      "dd-trace-php uses zend_observer_fcall_register() on PHP 8.0+ as the primary interception mechanism. The ZAI interceptor layer abstracts over this API and the legacy approach for cross-version compatibility.",
    relatedTerms: ["Interceptor", "Hook Resolution"],
    codeLocation: "zend_abstract_interface/interceptor/interceptor.c",
  },
  {
    term: "Peer Service",
    definition:
      "The name of the remote service being called, inferred from connection metadata like database hostname or HTTP target service.",
    ddtraceSpecifics:
      "Automatically populated from span tags such as db.instance, net.peer.name, or http.url. Used in the Datadog Service Map to draw dependency edges between services.",
    relatedTerms: ["Span", "Distributed Tracing"],
  },
  {
    term: "Priority Sampling",
    definition:
      "A mechanism where the sampling decision is made at trace creation and propagated to all downstream services, ensuring a trace is either fully kept or fully dropped.",
    ddtraceSpecifics:
      "The priority value (AUTO_REJECT=0, AUTO_KEEP=1, USER_REJECT=-1, USER_KEEP=2) is set on the root span and propagated via the x-datadog-sampling-priority header. Controlled by DD_TRACE_SAMPLE_RATE and DD_TRACE_SAMPLING_RULES.",
    relatedTerms: ["Root Span", "Distributed Tracing"],
  },
  {
    term: "Root Span",
    definition:
      "The top-level span in a trace, representing the entry point of the request. All other spans are descendants of the root span.",
    ddtraceSpecifics:
      "Created automatically at RINIT (unless DD_TRACE_GENERATE_ROOT_SPAN=false). Uses ddtrace_ce_root_span_data class with extra fields for service, env, version, sampling priority, and the distributed tracing context. Holds the closed ring for all spans in the trace.",
    relatedTerms: ["Span", "SpanStack", "Active Span"],
    codeLocation: "ext/span.c",
  },
  {
    term: "Sandbox",
    definition:
      "An isolation mechanism that preserves and restores PHP engine error/exception state around instrumentation callbacks to prevent side effects.",
    ddtraceSpecifics:
      "zai_sandbox_open() backs up error handler state, active exceptions, and engine bailout state. zai_sandbox_close() restores everything. Used around every hook callback to ensure tracing code cannot leak errors into user code.",
    relatedTerms: ["execute_data", "Interceptor"],
    codeLocation: "zend_abstract_interface/sandbox/sandbox.h",
  },
  {
    term: "Sidecar",
    definition:
      "A separate long-lived process that handles trace serialization and submission on behalf of short-lived PHP request processes.",
    ddtraceSpecifics:
      "Enabled via DD_TRACE_SIDECAR_TRACE_SENDER. Uses libdatadog's sidecar process which receives trace data via shared memory/IPC, batches it, and sends to the agent. Reduces per-request latency by offloading network I/O.",
    relatedTerms: ["Background Sender", "Flush"],
  },
  {
    term: "Span",
    definition:
      "A named, timed operation representing a unit of work in a distributed trace. Has a name, service, resource, type, start time, duration, and key-value tags.",
    ddtraceSpecifics:
      "Represented by ddtrace_span_data struct in C and DDTrace\\SpanData in PHP. Contains meta (string tags), metrics (numeric tags), and links to parent/stack. Opened via ddtrace_open_span() and closed via ddtrace_close_span().",
    relatedTerms: ["SpanData", "Trace", "Active Span"],
    codeLocation: "ext/span.c",
  },
  {
    term: "SpanData",
    definition:
      "The PHP-visible object representing a span's mutable data, providing an API for integrations to set name, resource, type, tags, and metrics.",
    ddtraceSpecifics:
      "DDTrace\\SpanData is a PHP class backed by the C ddtrace_span_data struct. Properties: name, resource, service, type, meta (array), metrics (array). Passed to trace_method/trace_function posthook callbacks.",
    relatedTerms: ["Span", "Integration"],
    codeLocation: "ext/span.c",
  },
  {
    term: "SpanStack",
    definition:
      "A stack data structure managing the nesting of open spans, tracking which span is currently active and its parent chain.",
    ddtraceSpecifics:
      "ddtrace_span_stack is a refcounted zend_object holding the active span pointer and root_span reference. Multiple stacks can exist (e.g., curl_multi creates separate stacks). ddtrace_switch_span_stack() changes the active stack.",
    relatedTerms: ["Active Span", "Span", "Root Span"],
    codeLocation: "ext/span.c",
  },
  {
    term: "Trace",
    definition:
      "A collection of causally related spans representing the full lifecycle of a request as it flows through one or more services.",
    ddtraceSpecifics:
      "Identified by a trace ID (64 or 128-bit). All spans sharing the same trace_id form a trace. Serialized as a msgpack array of span arrays and sent as a single payload to the agent's /v0.4/traces endpoint.",
    relatedTerms: ["Span", "Trace ID", "Root Span"],
  },
  {
    term: "Trace ID",
    definition:
      "A globally unique identifier assigned to a trace, shared by all spans within it. Used to correlate spans across services.",
    ddtraceSpecifics:
      "Generated via ddtrace_generate_span_id() using a thread-local MT19937 PRNG. Supports both 64-bit (legacy) and 128-bit (W3C) formats. The 128-bit ID stores the high bits in the _dd.p.tid tag.",
    relatedTerms: ["Trace", "Distributed Tracing"],
    codeLocation: "ext/random.c",
  },
  {
    term: "Trace Context (W3C)",
    definition:
      "The W3C standard propagation format using 'traceparent' and 'tracestate' HTTP headers for cross-service trace correlation.",
    ddtraceSpecifics:
      "Enabled via DD_TRACE_PROPAGATION_STYLE=tracecontext. The traceparent header encodes version, trace-id (128-bit), parent-id, and trace-flags. The tracestate header carries Datadog-specific fields like sampling priority and origin.",
    relatedTerms: ["Distributed Tracing", "B3 Headers", "Trace ID"],
  },
  {
    term: "X-Macros",
    definition:
      "A C preprocessor pattern where a macro is defined as a list of invocations of another macro, allowing the same list to generate different code by redefining the inner macro.",
    ddtraceSpecifics:
      "Used extensively for the DDTRACE_INTEGRATION enum and integration name table. The DD_INTEGRATIONS macro lists all integrations once; different expansions generate the enum values, name strings, and enabled-flag lookups.",
    relatedTerms: ["Integration", "Deferred Loading"],
    codeLocation: "ext/integrations/integrations.h",
  },
  {
    term: "Zend Abstract Interface (ZAI)",
    definition:
      "An abstraction layer over the Zend Engine internals that provides version-agnostic APIs for hooking, sandboxing, configuration, and symbol lookup.",
    ddtraceSpecifics:
      "Lives in the zend_abstract_interface/ directory. Provides zai_hook (function hooking), zai_interceptor (call interception), zai_sandbox (error isolation), zai_config (INI management), and zai_uri_normalization modules.",
    relatedTerms: ["Interceptor", "Sandbox", "Hook Resolution"],
    codeLocation: "zend_abstract_interface/",
  },
  {
    term: "zval",
    definition:
      "The fundamental value container in the Zend Engine, representing any PHP value (string, int, float, array, object, etc.) with type tag and reference counting.",
    ddtraceSpecifics:
      "dd-trace-php manipulates zvals extensively when reading hook arguments, setting span properties, and interacting with PHP userland. The sandbox preserves zval state (especially exception zvals) across hook boundaries.",
    relatedTerms: ["execute_data", "Sandbox"],
  },
];
