import { motion } from "framer-motion";
import { Cpu, Settings, Code2, Layers } from "lucide-react";
import CalloutBox from "../../components/shared/CalloutBox";
import MermaidDiagram from "../../components/shared/MermaidDiagram";
import CollapsibleCard from "../../components/shared/CollapsibleCard";

const stats = [
  { icon: Layers, label: "Built-in Integrations", value: "44", color: "text-blue-400" },
  { icon: Settings, label: "Config Options", value: "100+", color: "text-purple-400" },
  { icon: Code2, label: "PHP Versions", value: "7.0 - 8.4", color: "text-green-400" },
  { icon: Cpu, label: "Languages", value: "C + PHP + Rust", color: "text-orange-400" },
];

const architectureDiagram = `flowchart LR
    A["PHP Application"] --> B["ddtrace.so Extension"]
    B --> C["Background Sender"]
    C --> D["Datadog Agent"]
    D --> E["Datadog Backend"]
    style A fill:#4a5568,stroke:#718096,color:#e2e8f0
    style B fill:#632ca6,stroke:#805ad5,color:#e2e8f0
    style C fill:#2d3748,stroke:#4a5568,color:#e2e8f0
    style D fill:#632ca6,stroke:#805ad5,color:#e2e8f0
    style E fill:#1a202c,stroke:#4a5568,color:#e2e8f0`;

function Overview() {
  return (
    <section className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h2 className="text-3xl font-bold text-gray-100 mb-4">
          What is dd-trace-php?
        </h2>
        <p className="text-gray-300 leading-relaxed max-w-3xl">
          dd-trace-php is a PHP extension that automatically instruments your application
          to produce distributed traces. It intercepts function calls at the engine level,
          creates spans that capture timing and metadata, and ships them to the Datadog
          platform for visualization and analysis. The result is end-to-end visibility
          across services without changing your application code.
        </p>
      </motion.div>

      <CalloutBox type="concept" title="What is a PHP Extension?">
        <p>
          PHP extensions are shared libraries written in C (files ending in{" "}
          <code className="bg-gray-700 px-1 rounded">.so</code> on Linux or{" "}
          <code className="bg-gray-700 px-1 rounded">.dll</code> on Windows) that plug
          directly into the PHP runtime. Think of them like plugins for a game engine:
          they run inside the same process as your PHP code, can access internal data
          structures, and execute at native speed. Common examples include{" "}
          <code className="bg-gray-700 px-1 rounded">pdo_mysql.so</code> for database
          access and <code className="bg-gray-700 px-1 rounded">curl.so</code> for HTTP
          requests. dd-trace-php is distributed as{" "}
          <code className="bg-gray-700 px-1 rounded">ddtrace.so</code>.
        </p>
      </CalloutBox>

      <div>
        <h3 className="text-xl font-semibold text-gray-100 mb-4">
          How Traces Flow
        </h3>
        <MermaidDiagram chart={architectureDiagram} className="my-4" />
      </div>

      <div>
        <h3 className="text-xl font-semibold text-gray-100 mb-4">
          Key Stats
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
                className="bg-gray-800 border border-gray-700 rounded-lg p-4 text-center"
              >
                <Icon className={`w-6 h-6 ${stat.color} mx-auto mb-2`} />
                <p className="text-2xl font-bold text-gray-100">{stat.value}</p>
                <p className="text-sm text-gray-400 mt-1">{stat.label}</p>
              </motion.div>
            );
          })}
        </div>
      </div>

      <CalloutBox type="why" title="Why C?">
        <p>
          PHP extensions are written in C because C code hooks directly into the Zend
          Engine -- the virtual machine that executes PHP. This means the tracer can
          intercept function calls, read internal data structures, and manage memory
          with virtually zero overhead. A pure-PHP tracer would need to use slow
          reflection APIs and could not access engine internals like the call stack or
          opcode handlers. Writing in C keeps the per-request cost under a millisecond
          for most workloads.
        </p>
      </CalloutBox>

      <div>
        <h3 className="text-xl font-semibold text-gray-100 mb-4">
          Three Layers
        </h3>
        <div className="space-y-3">
          <CollapsibleCard
            title="C Extension (ext/)"
            badge="Core Engine"
            badgeColor="bg-green-600"
            defaultOpen
          >
            <p className="leading-relaxed">
              The heart of the tracer. This directory contains roughly 100 C source and
              header files that implement the core tracing engine. Key responsibilities
              include:
            </p>
            <ul className="list-disc list-inside mt-2 space-y-1">
              <li>
                <strong>Engine hooks</strong> -- intercepting PHP function and method
                calls via the Observer API
              </li>
              <li>
                <strong>Span management</strong> -- creating, linking, and closing spans
                in a stack-based model
              </li>
              <li>
                <strong>Serialization</strong> -- encoding spans into msgpack format for
                the Datadog Agent
              </li>
              <li>
                <strong>Background sender</strong> -- a dedicated thread that flushes
                encoded traces without blocking the request
              </li>
              <li>
                <strong>Configuration</strong> -- reading and validating 100+ settings from
                environment variables and INI
              </li>
            </ul>
          </CollapsibleCard>

          <CollapsibleCard
            title="Zend Abstract Interface (zend_abstract_interface/)"
            badge="Abstraction"
            badgeColor="bg-purple-600"
          >
            <p className="leading-relaxed">
              ZAI is a portable abstraction layer that sits between the tracer and PHP's
              internal APIs. It shields the extension from version-specific differences
              across PHP 7.0 through 8.4. Key components:
            </p>
            <ul className="list-disc list-inside mt-2 space-y-1">
              <li>
                <strong>Hook tables</strong> -- persistent and request-scoped hash tables
                that store registered hooks
              </li>
              <li>
                <strong>Interceptor</strong> -- implements the Observer API glue that maps
                PHP function calls to registered hooks
              </li>
              <li>
                <strong>Sandbox</strong> -- safely executes user-provided callbacks,
                isolating exceptions and errors from the main execution
              </li>
              <li>
                <strong>Config framework</strong> -- a typed configuration system that
                reads from environment variables, INI, and runtime overrides
              </li>
            </ul>
          </CollapsibleCard>

          <CollapsibleCard
            title="PHP Userland (src/DDTrace/)"
            badge="Integrations"
            badgeColor="bg-blue-600"
          >
            <p className="leading-relaxed">
              The PHP layer is where framework-specific logic lives. It bridges the
              low-level C engine with the high-level concepts of web frameworks,
              databases, and HTTP clients. Key contents:
            </p>
            <ul className="list-disc list-inside mt-2 space-y-1">
              <li>
                <strong>44 integration classes</strong> -- one per library (Laravel,
                Symfony, Curl, PDO, Redis, Guzzle, Elasticsearch, and many more)
              </li>
              <li>
                <strong>Tracer API</strong> -- the public-facing{" "}
                <code className="bg-gray-700 px-1 rounded">DDTrace\GlobalTracer</code>{" "}
                class that users interact with
              </li>
              <li>
                <strong>OpenTelemetry compatibility</strong> -- a compatibility layer that
                maps OTel spans to Datadog spans, so OTel-instrumented code works
                seamlessly
              </li>
            </ul>
          </CollapsibleCard>
        </div>
      </div>
    </section>
  );
}

export default Overview;
