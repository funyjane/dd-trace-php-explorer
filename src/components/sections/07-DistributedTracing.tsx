import { useState } from "react";
import { motion } from "framer-motion";
import MermaidDiagram from "../../components/shared/MermaidDiagram";
import CodeBlock from "../../components/shared/CodeBlock";
import CalloutBox from "../../components/shared/CalloutBox";

type HeaderTab = "datadog" | "w3c" | "b3";

const tabs: { key: HeaderTab; label: string }[] = [
  { key: "datadog", label: "Datadog" },
  { key: "w3c", label: "W3C Trace Context" },
  { key: "b3", label: "B3 (Zipkin)" },
];

const sequenceDiagram = `sequenceDiagram
    participant A as Service A (PHP)
    participant B as Service B (PHP)
    participant DB as Database
    A->>A: Root Span created
    A->>B: HTTP Request + trace headers
    Note over A,B: X-Datadog-Trace-Id, traceparent, etc.
    B->>B: Child Span (inherits trace_id)
    B->>DB: SQL Query
    DB-->>B: Result
    B-->>A: HTTP Response
    Note over A: Same trace_id links all spans`;

const datadogExample = `# Datadog-native propagation headers

X-Datadog-Trace-Id: 1234567890123456789
X-Datadog-Parent-Id: 9876543210987654321
X-Datadog-Sampling-Priority: 1
X-Datadog-Tags: _dd.p.dm=-0,_dd.p.tid=6789abcdef012345`;

const w3cExample = `# W3C Trace Context headers

traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
tracestate: dd=s:1;p:00f067aa0ba902b7;o:rum

# Format: version-trace_id(32hex)-parent_id(16hex)-flags(2hex)
# version:  00 (current spec version)
# trace_id: 4bf92f3577b34da6a3ce929d0e0e4736 (128-bit)
# parent_id: 00f067aa0ba902b7 (64-bit span ID)
# flags:    01 (sampled)`;

const b3Example = `# B3 Single Header format
b3: 80f198ee56343ba864fe8b2a57d3eff7-e457b5a2e4d86bd1-1-05e3ac9a4f6e3b90

# Format: {trace_id}-{span_id}-{sampling}-{parent_span_id}

# B3 Multi-Header format
X-B3-TraceId: 80f198ee56343ba864fe8b2a57d3eff7
X-B3-SpanId: e457b5a2e4d86bd1
X-B3-Sampled: 1
X-B3-ParentSpanId: 05e3ac9a4f6e3b90`;

function DistributedTracing() {
  const [activeTab, setActiveTab] = useState<HeaderTab>("datadog");

  return (
    <section className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h2 className="text-3xl font-bold text-gray-100 mb-4">
          Distributed Tracing
        </h2>
        <p className="text-gray-300 leading-relaxed max-w-3xl">
          Distributed tracing connects spans across service boundaries by
          propagating context through HTTP headers. When Service A makes an HTTP
          request to Service B, the tracer injects the current trace ID, parent
          span ID, and sampling decision into the outgoing request headers.
          Service B extracts these values and creates child spans under the same
          trace, producing a single unified view of the entire request flow.
        </p>
      </motion.div>

      <div>
        <h3 className="text-xl font-semibold text-gray-100 mb-4">
          Multi-Service Flow
        </h3>
        <MermaidDiagram chart={sequenceDiagram} className="my-4" />
      </div>

      <div>
        <h3 className="text-xl font-semibold text-gray-100 mb-4">
          Header Formats
        </h3>
        <p className="text-gray-400 text-sm mb-4">
          dd-trace-php supports three propagation formats. You can use multiple
          formats simultaneously for interoperability with different tracing
          systems.
        </p>

        <div className="border border-gray-700 rounded-lg overflow-hidden">
          <div className="flex border-b border-gray-700 bg-gray-800/50">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2.5 text-sm font-medium transition-colors relative ${
                  activeTab === tab.key
                    ? "text-white"
                    : "text-gray-400 hover:text-gray-200"
                }`}
              >
                {tab.label}
                {activeTab === tab.key && (
                  <motion.div
                    layoutId="distributed-tracing-tab"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-dd-purple"
                    transition={{ duration: 0.25 }}
                  />
                )}
              </button>
            ))}
          </div>

          <div className="p-4">
            {activeTab === "datadog" && (
              <motion.div
                key="datadog"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <p className="text-sm text-gray-300">
                  The Datadog-native format uses four dedicated headers to
                  propagate trace context. This is the default format and provides
                  full fidelity for Datadog-specific features like priority
                  sampling and propagated tags.
                </p>
                <div className="space-y-2 text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      {
                        header: "X-Datadog-Trace-Id",
                        desc: "64-bit trace identifier",
                      },
                      {
                        header: "X-Datadog-Parent-Id",
                        desc: "64-bit span ID of the caller",
                      },
                      {
                        header: "X-Datadog-Sampling-Priority",
                        desc: "Sampling decision (-1, 0, 1, 2)",
                      },
                      {
                        header: "X-Datadog-Tags",
                        desc: "Propagated tags (e.g., _dd.p.tid)",
                      },
                    ].map((item) => (
                      <div
                        key={item.header}
                        className="bg-gray-900/50 rounded p-2 border border-gray-700/50"
                      >
                        <code className="font-mono text-xs text-dd-purple-light">
                          {item.header}
                        </code>
                        <p className="text-gray-400 text-xs mt-0.5">
                          {item.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
                <CodeBlock
                  code={datadogExample}
                  language="http"
                  title="Datadog Headers"
                />
              </motion.div>
            )}

            {activeTab === "w3c" && (
              <motion.div
                key="w3c"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <p className="text-sm text-gray-300">
                  W3C Trace Context is a vendor-neutral standard using two
                  headers. The{" "}
                  <code className="bg-gray-700 px-1 rounded text-xs">
                    traceparent
                  </code>{" "}
                  header carries the trace ID, parent span ID, and sampling flag.
                  The{" "}
                  <code className="bg-gray-700 px-1 rounded text-xs">
                    tracestate
                  </code>{" "}
                  header carries vendor-specific fields.
                </p>
                <div className="space-y-2 text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="bg-gray-900/50 rounded p-2 border border-gray-700/50">
                      <code className="font-mono text-xs text-dd-purple-light">
                        traceparent
                      </code>
                      <p className="text-gray-400 text-xs mt-0.5">
                        00-&lt;trace_id 32hex&gt;-&lt;span_id 16hex&gt;-&lt;flags
                        2hex&gt;
                      </p>
                    </div>
                    <div className="bg-gray-900/50 rounded p-2 border border-gray-700/50">
                      <code className="font-mono text-xs text-dd-purple-light">
                        tracestate
                      </code>
                      <p className="text-gray-400 text-xs mt-0.5">
                        dd=s:&lt;priority&gt;;p:&lt;parent_id&gt;;o:&lt;origin&gt;
                      </p>
                    </div>
                  </div>
                </div>
                <CodeBlock
                  code={w3cExample}
                  language="http"
                  title="W3C Trace Context Headers"
                />
              </motion.div>
            )}

            {activeTab === "b3" && (
              <motion.div
                key="b3"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <p className="text-sm text-gray-300">
                  B3 is the propagation format from Zipkin. It comes in two
                  variants: a single combined header and multi-header format. Both
                  are useful for interoperating with Zipkin-based tracing systems.
                </p>
                <div className="space-y-3 text-sm">
                  <div>
                    <p className="text-gray-400 text-xs font-medium mb-1">
                      Single header:
                    </p>
                    <div className="bg-gray-900/50 rounded p-2 border border-gray-700/50">
                      <code className="font-mono text-xs text-gray-300">
                        b3:{" "}
                        {"{trace_id}-{span_id}-{sampling}-{parent_span_id}"}
                      </code>
                    </div>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs font-medium mb-1">
                      Multi headers:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[
                        { header: "X-B3-TraceId", desc: "128-bit or 64-bit trace ID" },
                        { header: "X-B3-SpanId", desc: "64-bit span ID" },
                        { header: "X-B3-Sampled", desc: "0 or 1" },
                        { header: "X-B3-ParentSpanId", desc: "64-bit parent span ID" },
                      ].map((item) => (
                        <div
                          key={item.header}
                          className="bg-gray-900/50 rounded p-2 border border-gray-700/50"
                        >
                          <code className="font-mono text-xs text-dd-purple-light">
                            {item.header}
                          </code>
                          <p className="text-gray-400 text-xs mt-0.5">
                            {item.desc}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <CodeBlock
                  code={b3Example}
                  language="http"
                  title="B3 Headers (Zipkin)"
                />
              </motion.div>
            )}
          </div>
        </div>
      </div>

      <CalloutBox type="insight" title="Injection vs Extraction">
        <p>
          Distributed tracing has two sides:{" "}
          <strong>injection</strong> adds trace context headers to outgoing
          requests (e.g., when your PHP app calls another service via curl or
          Guzzle), and <strong>extraction</strong> reads trace context headers
          from incoming requests (e.g., when your PHP app receives an HTTP
          request). These are configured independently:
        </p>
        <ul className="list-disc list-inside mt-2 space-y-1">
          <li>
            <code className="bg-gray-700 px-1 rounded text-xs">
              DD_TRACE_PROPAGATION_STYLE_INJECT
            </code>{" "}
            -- controls which formats are added to outgoing requests
          </li>
          <li>
            <code className="bg-gray-700 px-1 rounded text-xs">
              DD_TRACE_PROPAGATION_STYLE_EXTRACT
            </code>{" "}
            -- controls which formats are read from incoming requests
          </li>
        </ul>
        <p className="mt-2">
          Default for both:{" "}
          <code className="bg-gray-700 px-1 rounded text-xs">
            datadog,tracecontext
          </code>
          . This means dd-trace-php injects and extracts both Datadog and W3C
          headers by default, providing broad interoperability out of the box.
        </p>
      </CalloutBox>
    </section>
  );
}

export default DistributedTracing;
