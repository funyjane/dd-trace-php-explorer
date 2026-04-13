import { motion } from "framer-motion";
import CalloutBox from "../../components/shared/CalloutBox";
import CodeBlock from "../../components/shared/CodeBlock";
import MermaidDiagram from "../../components/shared/MermaidDiagram";
import StepStepper from "../../components/shared/StepStepper";
import Badge from "../../components/shared/Badge";

const spanFields = [
  { name: "span_id", type: "uint64", color: "purple" as const, description: "Unique 64-bit random identifier" },
  { name: "start", type: "uint64", color: "blue" as const, description: "Start timestamp in nanoseconds" },
  { name: "duration", type: "uint64", color: "blue" as const, description: "Elapsed time in nanoseconds" },
  { name: "name", type: "string", color: "green" as const, description: "Operation name, e.g. 'curl_exec'" },
  { name: "resource", type: "string", color: "green" as const, description: "The resource being accessed, e.g. 'GET /api/users'" },
  { name: "service", type: "string", color: "green" as const, description: "Service name, e.g. 'curl'" },
  { name: "type", type: "string", color: "green" as const, description: "Span type: web, db, cache, custom" },
  { name: "meta", type: "map", color: "orange" as const, description: "String key-value tags" },
  { name: "metrics", type: "map", color: "orange" as const, description: "Numeric key-value metrics" },
  { name: "parent", type: "SpanData|null", color: "amber" as const, description: "Reference to parent span" },
];

const createSpanCode = `// Simplified from ext/span.c
ddtrace_span_data *ddtrace_open_span(enum ddtrace_span_dataype type) {
    ddtrace_span_data *span = ecalloc(1, sizeof(*span));

    // Generate unique identifier
    span->span_id = ddtrace_generate_span_id();

    // Record start time (wall clock + monotonic for duration)
    span->start = zend_hrtime();  // nanosecond precision

    // Link to parent span
    span->parent = ddtrace_active_span();

    // Push onto active span stack
    ddtrace_push_span(span);

    return span;
}`;

const curlPopulateCode = `// From src/DDTrace/Integrations/Curl/CurlIntegration.php
function (SpanData $span, $args, $retval) {
    $span->name = 'curl_exec';
    $span->service = 'curl';
    $span->type = 'http';

    $info = curl_getinfo($args[0]);
    $span->resource = $info['http_code']
        ? strtoupper($info['method']) . ' ' . $info['url']
        : 'curl_exec';

    $span->meta['http.url'] = $info['url'];
    $span->meta['http.status_code'] = (string) $info['http_code'];
    $span->metrics['network.bytes_read'] = $info['size_download'];
}`;

const stackDiagram = `flowchart TB
    subgraph Stack["Span Stack"]
        RS["Root Span\\n(active)"]
        CS1["Child Span 1\\n(closed)"]
        CS2["Child Span 2\\n(active)"]
    end
    RS --> CS1
    RS --> CS2
    CS1 --> CR["closed_ring"]
    CR --> SER["Serialize\\n(msgpack)"]
    SER --> SEND["Background Sender"]
    SEND --> AGENT["Datadog Agent\\n:8126"]
    style RS fill:#632ca6,stroke:#805ad5,color:#e2e8f0
    style CS2 fill:#632ca6,stroke:#805ad5,color:#e2e8f0
    style CS1 fill:#4a5568,stroke:#718096,color:#e2e8f0
    style CR fill:#2d3748,stroke:#4a5568,color:#e2e8f0
    style SER fill:#2d3748,stroke:#4a5568,color:#e2e8f0
    style SEND fill:#2d3748,stroke:#4a5568,color:#e2e8f0
    style AGENT fill:#1a202c,stroke:#4a5568,color:#e2e8f0`;

const lifecycleSteps = [
  {
    title: "Create",
    content: (
      <div className="space-y-4">
        <p className="leading-relaxed">
          <strong className="text-gray-100">ddtrace_open_span()</strong> is called
          when a hooked function's begin_handler fires. It allocates a new SpanData
          struct, generates a random 64-bit span ID, records the start time using
          PHP's high-resolution timer (nanosecond precision), links the span to its
          parent, and pushes it onto the active span stack.
        </p>
        <CodeBlock
          code={createSpanCode}
          language="c"
          title="ext/span.c (simplified)"
        />
      </div>
    ),
  },
  {
    title: "Populate",
    content: (
      <div className="space-y-4">
        <p className="leading-relaxed">
          <strong className="text-gray-100">Integration callbacks</strong> fill in
          the span's metadata. Each integration knows what fields are meaningful for
          its library. For example, the Curl integration sets the HTTP method and URL
          as the resource, adds HTTP status codes as tags, and records byte counts
          as metrics.
        </p>
        <CodeBlock
          code={curlPopulateCode}
          language="php"
          title="Curl integration posthook (simplified)"
        />
      </div>
    ),
  },
  {
    title: "Close",
    content: (
      <div className="space-y-4">
        <p className="leading-relaxed">
          <strong className="text-gray-100">ddtrace_close_span()</strong> is called
          when the end_handler fires (the hooked function returned). It computes the
          duration by subtracting the start time from the current time, pops the span
          off the active stack, and moves it to the{" "}
          <strong>closed_ring</strong> -- a circular doubly-linked list of finished
          spans.
        </p>
        <CalloutBox type="concept" title="Why a Circular Linked List?">
          <p>
            The closed_ring is a circular doubly-linked list. This data structure
            allows O(1) insertion (just link it in) and makes it easy to walk all
            closed spans during serialization. The circular structure means there is
            no "null end" to check for -- you just walk until you get back to the
            starting node.
          </p>
        </CalloutBox>
      </div>
    ),
  },
  {
    title: "Serialize",
    content: (
      <div className="space-y-4">
        <p className="leading-relaxed">
          <strong className="text-gray-100">ddtrace_serialize_closed_spans()</strong>{" "}
          walks all flushable span stacks and their closed rings. Each span is
          converted from the internal C struct into msgpack binary format via
          the Rust FFI bridge (
          <code className="bg-gray-700 px-1 rounded">ddog_TraceBytes</code>
          ). The serialized data includes all fields: IDs, timing, tags, metrics,
          and parent-child relationships.
        </p>
        <p className="text-gray-400 leading-relaxed">
          Msgpack was chosen over JSON because it is more compact (roughly 30-40%
          smaller) and faster to encode and decode, which matters when serializing
          hundreds of spans per request.
        </p>
      </div>
    ),
  },
  {
    title: "Send",
    content: (
      <div className="space-y-4">
        <p className="leading-relaxed">
          The encoded trace is handed off for delivery. There are two sending modes:
        </p>
        <ul className="list-disc list-inside space-y-1 text-gray-300">
          <li>
            <strong>Background sender thread</strong> -- a dedicated pthread that
            batches traces and sends them via HTTP POST to the Datadog Agent's trace
            endpoint at{" "}
            <code className="bg-gray-700 px-1 rounded">
              localhost:8126/v0.4/traces
            </code>
          </li>
          <li>
            <strong>Rust sidecar</strong> -- a newer approach where the Rust FFI layer
            manages a persistent connection and handles retries, buffering, and
            backpressure automatically
          </li>
        </ul>
        <p className="text-gray-400 leading-relaxed mt-2">
          Both modes are non-blocking: the PHP request finishes immediately after
          handing off the data. The actual HTTP transfer happens asynchronously.
        </p>
      </div>
    ),
  },
];

function SpanLifecycle() {
  return (
    <section className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h2 className="text-3xl font-bold text-gray-100 mb-4">
          Span Lifecycle
        </h2>
        <p className="text-gray-300 leading-relaxed max-w-3xl">
          A span represents a single unit of work -- a function call, a database
          query, an HTTP request. Here is how a span is born, filled with data,
          closed, serialized, and shipped off to Datadog.
        </p>
      </motion.div>

      {/* SpanData Structure */}
      <div>
        <h3 className="text-xl font-semibold text-gray-100 mb-4">
          SpanData Structure
        </h3>
        <div className="bg-gray-800 border border-gray-700 rounded-lg overflow-hidden">
          <div className="px-4 py-3 bg-gray-800 border-b border-gray-700">
            <span className="text-sm font-semibold text-gray-200 font-mono">
              DDTrace\SpanData
            </span>
          </div>
          <div className="divide-y divide-gray-700">
            {spanFields.map((field, index) => (
              <motion.div
                key={field.name}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                className="flex items-start gap-4 px-4 py-3 hover:bg-gray-750 transition-colors"
              >
                <code className="text-purple-300 font-mono text-sm min-w-[120px] shrink-0">
                  {field.name}
                </code>
                <Badge color={field.color}>{field.type}</Badge>
                <span className="text-gray-400 text-sm">{field.description}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Lifecycle Steps */}
      <div>
        <h3 className="text-xl font-semibold text-gray-100 mb-4">
          From Creation to Delivery
        </h3>
        <StepStepper steps={lifecycleSteps} vertical />
      </div>

      {/* Span Stack Diagram */}
      <div>
        <h3 className="text-xl font-semibold text-gray-100 mb-4">
          Span Stack and Flush Pipeline
        </h3>
        <p className="text-gray-400 text-sm mb-4">
          Active spans live on the stack. When closed, they move to the closed_ring
          for serialization and sending.
        </p>
        <MermaidDiagram chart={stackDiagram} className="my-4" />
      </div>

      {/* Priority Sampling */}
      <div>
        <h3 className="text-xl font-semibold text-gray-100 mb-4">
          Priority Sampling
        </h3>
        <CalloutBox type="insight" title="Sampling Decision Hierarchy">
          <p>
            Not every trace needs to be kept -- in a high-traffic application, storing
            every single trace would be prohibitively expensive. dd-trace-php uses a
            priority sampling system with the following decision hierarchy (highest
            priority first):
          </p>
          <ol className="list-decimal list-inside mt-3 space-y-2">
            <li>
              <strong>Manual override</strong> -- application code explicitly calls{" "}
              <code className="bg-gray-700 px-1 rounded">
                $span-&gt;metrics['_sampling_priority_v1'] = USER_KEEP
              </code>{" "}
              to force-keep or force-drop a trace
            </li>
            <li>
              <strong>User-defined rules</strong> -- the{" "}
              <code className="bg-gray-700 px-1 rounded">
                DD_TRACE_SAMPLING_RULES
              </code>{" "}
              environment variable lets operators define rules like "keep 100% of
              /checkout traces but only 10% of /healthcheck traces"
            </li>
            <li>
              <strong>Agent rate</strong> -- the Datadog Agent sends back target sample
              rates based on current traffic volume and the customer's plan
            </li>
            <li>
              <strong>Deterministic hash</strong> -- as a final fallback, a Knuth
              multiplicative hash of the trace ID produces a deterministic keep/drop
              decision. This ensures that all services in a distributed trace make the
              same sampling decision without communicating, because they all share the
              same trace ID.
            </li>
          </ol>
        </CalloutBox>
      </div>
    </section>
  );
}

export default SpanLifecycle;
