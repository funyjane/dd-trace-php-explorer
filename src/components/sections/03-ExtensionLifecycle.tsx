import { motion } from "framer-motion";
import CalloutBox from "../../components/shared/CalloutBox";
import CodeBlock from "../../components/shared/CodeBlock";
import MermaidDiagram from "../../components/shared/MermaidDiagram";
import StepStepper from "../../components/shared/StepStepper";

const minitCode = `PHP_MINIT_FUNCTION(ddtrace) {
    zai_hook_minit();           // Create persistent hook tables
    zai_interceptor_minit();    // Set up Observer API
    ddtrace_integrations_minit(); // Register 44 integration triggers
    ddtrace_config_minit();     // Initialize 100+ config entries
    // Register classes: SpanData, RootSpanData, SpanStack...
    return SUCCESS;
}`;

const rinitCode = `PHP_RINIT_FUNCTION(ddtrace) {
    zai_hook_activate();          // Copy static hooks to request tables
    ddtrace_init_root_span_stack(); // Create primary span stack
    dd_initialize_request();       // Parse headers, create root span
    return SUCCESS;
}`;

const executionDiagram = `sequenceDiagram
    participant PHP as PHP Runtime
    participant OBS as Observer API
    participant HOOK as Hook System
    participant CB as User Callback
    PHP->>OBS: Call instrumented function
    OBS->>HOOK: begin_handler()
    HOOK->>CB: Prehook (in sandbox)
    CB-->>HOOK: Return
    HOOK-->>OBS: Continue
    OBS->>PHP: Execute original function
    PHP-->>OBS: Return value
    OBS->>HOOK: end_handler()
    HOOK->>CB: Posthook (in sandbox)
    CB-->>HOOK: Return
    HOOK-->>OBS: Done`;

const lifecycleSteps = [
  {
    title: "MINIT",
    content: (
      <div className="space-y-4">
        <p className="leading-relaxed">
          <strong className="text-gray-100">Module Initialization</strong> runs once
          when the PHP process starts (or when the extension is loaded). This is where
          the tracer sets up everything that will be shared across all future requests:
          persistent hook tables, Observer API handlers, integration triggers, config
          entries, and internal classes.
        </p>
        <CodeBlock code={minitCode} language="c" title="ext/ddtrace.c (simplified)" />
        <CalloutBox type="insight" title="Persistent vs. Request-Scoped Memory">
          <p>
            PHP has two memory pools. <strong>Persistent memory</strong> (allocated with{" "}
            <code className="bg-gray-700 px-1 rounded">pemalloc</code>) survives across
            requests -- it is allocated in MINIT and freed in MSHUTDOWN. <strong>
            Request-scoped memory</strong> (allocated with{" "}
            <code className="bg-gray-700 px-1 rounded">emalloc</code>) is automatically
            wiped at the end of each request. The hook tables created here are persistent
            so they do not need to be rebuilt for every request.
          </p>
        </CalloutBox>
      </div>
    ),
  },
  {
    title: "RINIT",
    content: (
      <div className="space-y-4">
        <p className="leading-relaxed">
          <strong className="text-gray-100">Request Initialization</strong> runs at
          the start of every HTTP request (or CLI script). It copies the persistent
          hook definitions into request-local tables, creates the root span stack,
          parses incoming distributed tracing headers, and opens the root span.
        </p>
        <CodeBlock code={rinitCode} language="c" title="ext/ddtrace.c (simplified)" />
        <CalloutBox type="concept" title="EG() -- Executor Globals">
          <p>
            You will see the macro{" "}
            <code className="bg-gray-700 px-1 rounded">EG()</code> throughout the
            codebase. It stands for <strong>Executor Globals</strong> and gives access
            to the per-request state of the Zend Engine -- things like the current
            call stack, the symbol table (variables), the class table, and the function
            table. Think of it as a big struct that holds "everything PHP knows about
            the current request."
          </p>
        </CalloutBox>
      </div>
    ),
  },
  {
    title: "Execution",
    content: (
      <div className="space-y-4">
        <p className="leading-relaxed">
          <strong className="text-gray-100">Function Interception</strong> is the core
          of what the tracer does during request execution. When PHP calls a function
          that has been instrumented, the Observer API fires a{" "}
          <code className="bg-gray-700 px-1 rounded">begin_handler</code> before the
          function body runs and an{" "}
          <code className="bg-gray-700 px-1 rounded">end_handler</code> after it
          returns. The hook system uses these to run user-provided prehook and posthook
          callbacks inside a sandbox.
        </p>
        <MermaidDiagram chart={executionDiagram} className="my-4" />
        <CalloutBox type="concept" title="The Observer API">
          <p>
            Introduced in PHP 8.0, the <strong>Observer API</strong> is PHP's official
            mechanism for extensions to observe function calls. Before 8.0, extensions
            had to overwrite the{" "}
            <code className="bg-gray-700 px-1 rounded">zend_execute_ex</code> function
            pointer, which conflicted with other extensions doing the same thing. The
            Observer API lets multiple extensions register handlers without stepping on
            each other. For PHP 7.x, dd-trace-php falls back to the older approach.
          </p>
        </CalloutBox>
      </div>
    ),
  },
  {
    title: "RSHUTDOWN",
    content: (
      <div className="space-y-4">
        <p className="leading-relaxed">
          <strong className="text-gray-100">Request Shutdown</strong> fires at the end
          of every request. This is where the tracer wraps up all the work that was
          done during execution:
        </p>
        <ul className="list-disc list-inside space-y-1 text-gray-300">
          <li>
            <strong>Close open spans</strong> -- any spans that were not explicitly
            closed get force-closed here, with their duration set to now.
          </li>
          <li>
            <strong>Serialize to msgpack</strong> -- all closed spans are walked and
            encoded into the compact msgpack binary format.
          </li>
          <li>
            <strong>Flush to agent</strong> -- the serialized trace is handed to the
            background sender thread (or Rust sidecar) for delivery to the Datadog
            Agent.
          </li>
          <li>
            <strong>Destroy request-local state</strong> -- request-scoped hook tables,
            span stacks, and all request memory are released.
          </li>
        </ul>
      </div>
    ),
  },
  {
    title: "MSHUTDOWN",
    content: (
      <div className="space-y-4">
        <p className="leading-relaxed">
          <strong className="text-gray-100">Module Shutdown</strong> runs once when
          the PHP process exits (or when the extension is unloaded). This is the
          mirror image of MINIT:
        </p>
        <ul className="list-disc list-inside space-y-1 text-gray-300">
          <li>
            <strong>Restore engine functions</strong> -- any engine function pointers
            that were overwritten (for PHP 7.x compatibility) are restored to their
            originals.
          </li>
          <li>
            <strong>Destroy persistent hook tables</strong> -- the long-lived tables
            created in MINIT are freed.
          </li>
          <li>
            <strong>Shutdown subsystems</strong> -- the background sender thread is
            joined, the Rust sidecar is told to flush and exit, and all persistent
            memory is released.
          </li>
        </ul>
      </div>
    ),
  },
];

function ExtensionLifecycle() {
  return (
    <section className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h2 className="text-3xl font-bold text-gray-100 mb-4">
          Extension Lifecycle
        </h2>
        <p className="text-gray-300 leading-relaxed max-w-3xl">
          Every PHP extension follows a strict lifecycle managed by the Zend Engine.
          Understanding these phases is key to understanding how dd-trace-php initializes,
          instruments, and cleans up.
        </p>
      </motion.div>

      <CalloutBox type="concept" title="PHP's Request Model">
        <p>
          Unlike Node.js or Go, where a single process handles many concurrent requests
          sharing the same memory, PHP handles each request in isolation. A typical
          setup uses a process manager like PHP-FPM that forks worker processes.
          Each worker runs through this cycle:
        </p>
        <ul className="list-disc list-inside mt-2 space-y-1">
          <li>
            <strong>MINIT</strong> = process start (run once when the worker boots)
          </li>
          <li>
            <strong>RINIT</strong> = request start (run for every incoming request)
          </li>
          <li>
            <strong>RSHUTDOWN</strong> = request end (cleanup after each request)
          </li>
          <li>
            <strong>MSHUTDOWN</strong> = process exit (run once when the worker dies)
          </li>
        </ul>
        <p className="mt-2">
          Think of MINIT/MSHUTDOWN as the "constructor/destructor" for the entire
          process, while RINIT/RSHUTDOWN are the "constructor/destructor" for each
          individual request.
        </p>
      </CalloutBox>

      <div>
        <h3 className="text-xl font-semibold text-gray-100 mb-4">
          Step by Step
        </h3>
        <StepStepper steps={lifecycleSteps} vertical />
      </div>
    </section>
  );
}

export default ExtensionLifecycle;
