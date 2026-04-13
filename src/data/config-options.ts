export type ConfigCategory =
  | "core"
  | "agent"
  | "identity"
  | "sampling"
  | "distributed-tracing"
  | "integrations"
  | "debugging"
  | "performance";

export interface ConfigOption {
  name: string;
  iniName: string;
  type: "bool" | "int" | "double" | "string" | "map" | "set" | "json";
  default: string;
  category: ConfigCategory;
  description: string;
  runtimeModifiable: boolean;
  otelFallback?: string;
  example?: string;
}

export const configOptions: ConfigOption[] = [
  // ── Core ────────────────────────────────────────────────────────────
  {
    name: "DD_TRACE_ENABLED",
    iniName: "datadog.trace.enabled",
    type: "bool",
    default: "true",
    category: "core",
    description:
      "Master switch that globally enables or disables the tracing extension. When false, no hooks are installed and no spans are created.",
    runtimeModifiable: false,
    otelFallback: "OTEL_TRACES_EXPORTER=none",
  },
  {
    name: "DD_TRACE_CLI_ENABLED",
    iniName: "datadog.trace.cli_enabled",
    type: "bool",
    default: "false",
    category: "core",
    description:
      "Enables tracing for PHP CLI scripts. Disabled by default because long-running CLI processes require explicit flush management.",
    runtimeModifiable: false,
  },
  {
    name: "DD_TRACE_AUTO_FLUSH_ENABLED",
    iniName: "datadog.trace.auto_flush_enabled",
    type: "bool",
    default: "false",
    category: "core",
    description:
      "Automatically flushes traces when all spans are closed instead of waiting for RSHUTDOWN. Required for long-running CLI workers and daemons.",
    runtimeModifiable: true,
  },
  {
    name: "DD_TRACE_GENERATE_ROOT_SPAN",
    iniName: "datadog.trace.generate_root_span",
    type: "bool",
    default: "true",
    category: "core",
    description:
      "Controls whether the tracer automatically creates a root span at RINIT. Disable for queue workers that need a fresh root span per job.",
    runtimeModifiable: true,
  },
  {
    name: "DD_TRACE_128_BIT_TRACEID_GENERATION_ENABLED",
    iniName: "datadog.trace.128_bit_traceid_generation_enabled",
    type: "bool",
    default: "true",
    category: "core",
    description:
      "Generates 128-bit trace IDs for W3C Trace Context compatibility. The lower 64 bits are still used for Datadog-native propagation.",
    runtimeModifiable: false,
  },
  {
    name: "DD_AUTOFINISH_SPANS",
    iniName: "datadog.autofinish_spans",
    type: "bool",
    default: "true",
    category: "core",
    description:
      "Automatically closes any still-open userland spans when the root span finishes, preventing span leaks.",
    runtimeModifiable: true,
  },
  {
    name: "DD_TRACE_MEASURE_COMPILE_TIME",
    iniName: "datadog.trace.measure_compile_time",
    type: "bool",
    default: "true",
    category: "core",
    description:
      "Includes PHP file compilation time in the root span duration. Measures autoloading and opcache-miss overhead.",
    runtimeModifiable: false,
  },
  {
    name: "DD_TRACE_URL_AS_RESOURCE_NAMES_ENABLED",
    iniName: "datadog.trace.url_as_resource_names_enabled",
    type: "bool",
    default: "true",
    category: "core",
    description:
      "Uses normalized URLs as span resource names instead of generic controller names. Improves the APM service page grouping.",
    runtimeModifiable: false,
  },
  {
    name: "DD_HTTP_SERVER_ROUTE_BASED_NAMING",
    iniName: "datadog.http_server_route_based_naming",
    type: "bool",
    default: "true",
    category: "core",
    description:
      "Uses the matched route pattern as the resource name for web framework root spans, reducing cardinality from raw URL paths.",
    runtimeModifiable: false,
  },

  // ── Agent ───────────────────────────────────────────────────────────
  {
    name: "DD_AGENT_HOST",
    iniName: "datadog.agent_host",
    type: "string",
    default: "localhost",
    category: "agent",
    description:
      "Hostname or IP of the Datadog Agent. Used with DD_TRACE_AGENT_PORT to construct the agent endpoint URL.",
    runtimeModifiable: false,
    otelFallback: "OTEL_EXPORTER_OTLP_ENDPOINT",
    example: "datadog-agent.svc.cluster.local",
  },
  {
    name: "DD_TRACE_AGENT_PORT",
    iniName: "datadog.trace.agent_port",
    type: "int",
    default: "8126",
    category: "agent",
    description:
      "Port number of the Datadog Agent trace endpoint. Overridden if DD_TRACE_AGENT_URL is set.",
    runtimeModifiable: false,
    example: "8126",
  },
  {
    name: "DD_TRACE_AGENT_URL",
    iniName: "datadog.trace.agent_url",
    type: "string",
    default: "",
    category: "agent",
    description:
      "Full URL to the Datadog Agent trace endpoint. Overrides DD_AGENT_HOST and DD_TRACE_AGENT_PORT. Supports http:// and unix:// schemes.",
    runtimeModifiable: false,
    otelFallback: "OTEL_EXPORTER_OTLP_ENDPOINT",
    example: "http://datadog-agent:8126",
  },
  {
    name: "DD_TRACE_AGENT_TIMEOUT",
    iniName: "datadog.trace.agent_timeout",
    type: "int",
    default: "500",
    category: "agent",
    description:
      "Timeout in milliseconds for the trace submission HTTP request to the agent. Increase for high-latency network paths.",
    runtimeModifiable: false,
    example: "1000",
  },
  {
    name: "DD_TRACE_AGENT_CONNECT_TIMEOUT",
    iniName: "datadog.trace.agent_connect_timeout",
    type: "int",
    default: "100",
    category: "agent",
    description:
      "Connection timeout in milliseconds when establishing a socket to the Datadog Agent.",
    runtimeModifiable: false,
    example: "200",
  },
  {
    name: "DD_TRACE_AGENT_FLUSH_INTERVAL",
    iniName: "datadog.trace.agent_flush_interval",
    type: "int",
    default: "5000",
    category: "agent",
    description:
      "Interval in milliseconds at which the background sender flushes buffered traces to the agent.",
    runtimeModifiable: false,
    example: "2000",
  },
  {
    name: "DD_TRACE_SIDECAR_TRACE_SENDER",
    iniName: "datadog.trace.sidecar_trace_sender",
    type: "bool",
    default: "false",
    category: "agent",
    description:
      "Routes traces through the libdatadog sidecar process instead of sending directly from the PHP process. Reduces per-request overhead.",
    runtimeModifiable: false,
  },

  // ── Identity ────────────────────────────────────────────────────────
  {
    name: "DD_SERVICE",
    iniName: "datadog.service",
    type: "string",
    default: "",
    category: "identity",
    description:
      "The service name reported for all traces. Defaults to the name detected from the web framework integration or the script name.",
    runtimeModifiable: false,
    otelFallback: "OTEL_SERVICE_NAME",
    example: "my-web-app",
  },
  {
    name: "DD_ENV",
    iniName: "datadog.env",
    type: "string",
    default: "",
    category: "identity",
    description:
      "The environment name (e.g. production, staging) attached to every trace as the 'env' tag for filtering in the Datadog UI.",
    runtimeModifiable: false,
    otelFallback: "OTEL_RESOURCE_ATTRIBUTES=deployment.environment=...",
    example: "production",
  },
  {
    name: "DD_VERSION",
    iniName: "datadog.version",
    type: "string",
    default: "",
    category: "identity",
    description:
      "Application version string attached to traces. Used for deployment tracking and version comparison in the Datadog UI.",
    runtimeModifiable: false,
    otelFallback: "OTEL_RESOURCE_ATTRIBUTES=service.version=...",
    example: "1.2.3",
  },
  {
    name: "DD_TAGS",
    iniName: "datadog.tags",
    type: "map",
    default: "",
    category: "identity",
    description:
      "Comma-separated key:value pairs applied as tags on every span. Useful for adding team, cost-center, or deployment metadata.",
    runtimeModifiable: false,
    otelFallback: "OTEL_RESOURCE_ATTRIBUTES",
    example: "team:backend,region:us-east-1",
  },
  {
    name: "DD_TRACE_REPORT_HOSTNAME",
    iniName: "datadog.trace.report_hostname",
    type: "bool",
    default: "false",
    category: "identity",
    description:
      "Adds the hostname of the machine as a tag on root spans. Useful for debugging host-specific issues.",
    runtimeModifiable: false,
  },

  // ── Sampling ────────────────────────────────────────────────────────
  {
    name: "DD_TRACE_SAMPLE_RATE",
    iniName: "datadog.trace.sample_rate",
    type: "double",
    default: "-1",
    category: "sampling",
    description:
      "Global trace sampling rate from 0.0 (drop all) to 1.0 (keep all). A value of -1 defers to the agent-side sampling rates.",
    runtimeModifiable: true,
    otelFallback: "OTEL_TRACES_SAMPLER=parentbased_traceidratio",
    example: "0.5",
  },
  {
    name: "DD_TRACE_SAMPLING_RULES",
    iniName: "datadog.trace.sampling_rules",
    type: "json",
    default: "[]",
    category: "sampling",
    description:
      "JSON array of service/name-based sampling rules evaluated in order. First match wins. Overrides DD_TRACE_SAMPLE_RATE for matching traces.",
    runtimeModifiable: true,
    example:
      '[{"service":"my-api","sample_rate":1.0},{"sample_rate":0.1}]',
  },
  {
    name: "DD_TRACE_RATE_LIMIT",
    iniName: "datadog.trace.rate_limit",
    type: "int",
    default: "0",
    category: "sampling",
    description:
      "Maximum number of traces per second to keep after sampling rules. 0 means no limit. Acts as a safety valve against burst traffic.",
    runtimeModifiable: true,
    example: "100",
  },
  {
    name: "DD_SPAN_SAMPLING_RULES",
    iniName: "datadog.span_sampling_rules",
    type: "json",
    default: "[]",
    category: "sampling",
    description:
      "JSON array of span-level sampling rules. Allows keeping individual spans even from dropped traces, useful for error or slow spans.",
    runtimeModifiable: true,
    example:
      '[{"service":"my-api","name":"web.request","sample_rate":1.0,"max_per_second":50}]',
  },

  // ── Distributed Tracing ─────────────────────────────────────────────
  {
    name: "DD_DISTRIBUTED_TRACING",
    iniName: "datadog.distributed_tracing",
    type: "bool",
    default: "true",
    category: "distributed-tracing",
    description:
      "Enables extraction and injection of distributed tracing context headers across service boundaries.",
    runtimeModifiable: false,
  },
  {
    name: "DD_TRACE_PROPAGATION_STYLE",
    iniName: "datadog.trace.propagation_style",
    type: "set",
    default: "datadog,tracecontext",
    category: "distributed-tracing",
    description:
      "Comma-separated list of propagation formats for both inject and extract. Supported: datadog, tracecontext, b3, b3multi.",
    runtimeModifiable: false,
    otelFallback: "OTEL_PROPAGATORS",
    example: "datadog,tracecontext,b3multi",
  },
  {
    name: "DD_TRACE_PROPAGATION_STYLE_INJECT",
    iniName: "datadog.trace.propagation_style_inject",
    type: "set",
    default: "datadog,tracecontext",
    category: "distributed-tracing",
    description:
      "Propagation formats used when injecting trace context into outbound HTTP headers. Overrides DD_TRACE_PROPAGATION_STYLE for injection.",
    runtimeModifiable: false,
    example: "datadog,tracecontext",
  },
  {
    name: "DD_TRACE_PROPAGATION_STYLE_EXTRACT",
    iniName: "datadog.trace.propagation_style_extract",
    type: "set",
    default: "datadog,tracecontext",
    category: "distributed-tracing",
    description:
      "Propagation formats used when extracting trace context from inbound HTTP headers. Overrides DD_TRACE_PROPAGATION_STYLE for extraction.",
    runtimeModifiable: false,
    example: "datadog,tracecontext,b3multi",
  },
  {
    name: "DD_DBM_PROPAGATION_MODE",
    iniName: "datadog.dbm_propagation_mode",
    type: "string",
    default: "disabled",
    category: "distributed-tracing",
    description:
      "Controls Database Monitoring (DBM) integration. Modes: disabled, service (tag injection), full (comment injection with trace context).",
    runtimeModifiable: true,
    example: "full",
  },
  {
    name: "DD_TRACE_HEADER_TAGS",
    iniName: "datadog.trace.header_tags",
    type: "map",
    default: "",
    category: "distributed-tracing",
    description:
      "Comma-separated list of HTTP request/response header names to capture as span tags. Use 'header-name:tag-name' for custom tag names.",
    runtimeModifiable: false,
    example: "X-Request-ID:request.id,Content-Type",
  },

  // ── Integrations ────────────────────────────────────────────────────
  {
    name: "DD_TRACE_LARAVEL_ENABLED",
    iniName: "datadog.trace.laravel_enabled",
    type: "bool",
    default: "true",
    category: "integrations",
    description:
      "Enables or disables the Laravel integration specifically. Each integration has a corresponding DD_TRACE_<NAME>_ENABLED variable.",
    runtimeModifiable: false,
  },
  {
    name: "DD_TRACE_SYMFONY_ENABLED",
    iniName: "datadog.trace.symfony_enabled",
    type: "bool",
    default: "true",
    category: "integrations",
    description:
      "Enables or disables the Symfony integration. When disabled, no Symfony-specific hooks or spans are created.",
    runtimeModifiable: false,
  },
  {
    name: "DD_TRACE_PDO_ENABLED",
    iniName: "datadog.trace.pdo_enabled",
    type: "bool",
    default: "true",
    category: "integrations",
    description:
      "Enables or disables the PDO database integration. When disabled, PDO queries are not traced.",
    runtimeModifiable: false,
  },
  {
    name: "DD_TRACE_CURL_ENABLED",
    iniName: "datadog.trace.curl_enabled",
    type: "bool",
    default: "true",
    category: "integrations",
    description:
      "Enables or disables the curl integration. When disabled, curl_exec calls are not traced and distributed headers are not injected.",
    runtimeModifiable: false,
  },
  {
    name: "DD_TRACE_MYSQLI_ENABLED",
    iniName: "datadog.trace.mysqli_enabled",
    type: "bool",
    default: "true",
    category: "integrations",
    description:
      "Enables or disables the MySQLi integration. When disabled, MySQLi queries are not traced.",
    runtimeModifiable: false,
  },
  {
    name: "DD_TRACE_GUZZLE_ENABLED",
    iniName: "datadog.trace.guzzle_enabled",
    type: "bool",
    default: "true",
    category: "integrations",
    description:
      "Enables or disables the Guzzle HTTP client integration. When disabled, Guzzle requests are not traced.",
    runtimeModifiable: false,
  },
  {
    name: "DD_TRACE_WORDPRESS_ENABLED",
    iniName: "datadog.trace.wordpress_enabled",
    type: "bool",
    default: "true",
    category: "integrations",
    description:
      "Enables or disables the WordPress integration. When disabled, no WordPress lifecycle spans are created.",
    runtimeModifiable: false,
  },
  {
    name: "DD_TRACE_OPENAI_ENABLED",
    iniName: "datadog.trace.openai_enabled",
    type: "bool",
    default: "true",
    category: "integrations",
    description:
      "Enables or disables the OpenAI PHP client integration. When disabled, OpenAI API calls are not traced.",
    runtimeModifiable: false,
  },
  {
    name: "DD_TRACE_REMOVE_ROOT_SPAN_LARAVEL_QUEUE",
    iniName: "datadog.trace.remove_root_span_laravel_queue",
    type: "bool",
    default: "false",
    category: "integrations",
    description:
      "Removes the automatic root span for Laravel queue workers. Creates a new root span per job instead of a single long-lived root span.",
    runtimeModifiable: false,
  },

  // ── Debugging ───────────────────────────────────────────────────────
  {
    name: "DD_TRACE_DEBUG",
    iniName: "datadog.trace.debug",
    type: "bool",
    default: "false",
    category: "debugging",
    description:
      "Enables debug-level logging from the tracer. Outputs to the configured log file or PHP error_log. Do not use in production.",
    runtimeModifiable: true,
  },
  {
    name: "DD_TRACE_LOG_LEVEL",
    iniName: "datadog.trace.log_level",
    type: "string",
    default: "error",
    category: "debugging",
    description:
      "Sets the log verbosity level. Values: off, error, warn, info, debug, trace. More granular than DD_TRACE_DEBUG.",
    runtimeModifiable: true,
    example: "debug",
  },
  {
    name: "DD_TRACE_LOG_FILE",
    iniName: "datadog.trace.log_file",
    type: "string",
    default: "",
    category: "debugging",
    description:
      "Path to the file where tracer diagnostic logs are written. Falls back to the PHP error_log if not set.",
    runtimeModifiable: false,
    example: "/var/log/datadog/ddtrace.log",
  },
  {
    name: "DD_TRACE_STARTUP_LOGS",
    iniName: "datadog.trace.startup_logs",
    type: "bool",
    default: "true",
    category: "debugging",
    description:
      "Logs a diagnostics summary at startup including tracer version, agent connectivity, loaded integrations, and configuration.",
    runtimeModifiable: false,
  },

  // ── Performance ─────────────────────────────────────────────────────
  {
    name: "DD_TRACE_BUFFER_SIZE",
    iniName: "datadog.trace.buffer_size",
    type: "int",
    default: "10",
    category: "performance",
    description:
      "Maximum number of traces held in the send buffer before a flush is triggered. Larger values batch more traces per agent request.",
    runtimeModifiable: false,
    example: "20",
  },
  {
    name: "DD_TRACE_SPANS_LIMIT",
    iniName: "datadog.trace.spans_limit",
    type: "int",
    default: "1000",
    category: "performance",
    description:
      "Maximum number of spans generated per trace. Once reached, new spans are silently dropped. Protects against runaway loops.",
    runtimeModifiable: true,
    example: "5000",
  },
  {
    name: "DD_TRACE_HOOK_LIMIT",
    iniName: "datadog.trace.hook_limit",
    type: "int",
    default: "0",
    category: "performance",
    description:
      "Maximum number of hooks that can be installed. 0 means unlimited. Acts as a safety guard against unbounded hook registration.",
    runtimeModifiable: false,
    example: "200",
  },
  {
    name: "DD_TRACE_MEMORY_LIMIT",
    iniName: "datadog.trace.memory_limit",
    type: "string",
    default: "",
    category: "performance",
    description:
      "Memory limit for the tracer's internal buffers. When exceeded, traces are dropped to avoid OOM. Empty means no dedicated limit.",
    runtimeModifiable: false,
    example: "64M",
  },
];
