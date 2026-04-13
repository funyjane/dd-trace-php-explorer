import { motion } from "framer-motion";
import CalloutBox from "../../components/shared/CalloutBox";
import CodeBlock from "../../components/shared/CodeBlock";
import StepStepper from "../../components/shared/StepStepper";

const traceMethodCode = `DDTrace\\trace_method(
    'PDO',
    'query',
    function (SpanData $span, $args, $retval) {
        $span->name = 'pdo.query';
        $span->service = 'mysql';
        $span->type = 'sql';
        $span->resource = $args[0]; // The SQL query
        $span->meta['db.type'] = 'mysql';
    }
);`;

const hookInstallCode = `// Simplified from zend_abstract_interface/hook/hook.c
void zai_hook_install(
    zend_string *scope,     // Class name ("PDO") or NULL
    zend_string *function,  // Method name ("query")
    zai_hook_begin begin,   // Prehook callback
    zai_hook_end end,       // Posthook callback
    zai_hook_aux aux,       // Auxiliary data
    size_t dynamic          // Per-invocation memory size
) {
    // Store in pending table, keyed by (scope, function) name
    zai_hook_entry *entry = zai_hook_alloc_entry();
    entry->begin = begin;
    entry->end = end;
    zai_hook_insert_pending(scope, function, entry);
}`;

const registrationSteps = [
  {
    title: "trace_method()",
    content: (
      <div className="space-y-4">
        <p className="leading-relaxed">
          It starts in PHP. An integration class calls{" "}
          <code className="bg-gray-700 px-1 rounded">DDTrace\trace_method()</code>{" "}
          to declare: "whenever PDO::query() is called, run this callback." The
          callback receives the SpanData object, function arguments, and return value.
        </p>
        <CodeBlock
          code={traceMethodCode}
          language="php"
          title="src/DDTrace/Integrations/PDO/PDOIntegration.php"
        />
      </div>
    ),
  },
  {
    title: "zai_hook_install()",
    content: (
      <div className="space-y-4">
        <p className="leading-relaxed">
          Under the hood, the PHP function calls into C. The function{" "}
          <code className="bg-gray-700 px-1 rounded">zai_hook_install()</code>{" "}
          creates a hook struct containing the begin/end callbacks and inserts it
          into a <strong>pending table</strong>, keyed by the class name and method
          name as strings.
        </p>
        <CodeBlock
          code={hookInstallCode}
          language="c"
          title="zend_abstract_interface/hook/hook.c (simplified)"
        />
      </div>
    ),
  },
  {
    title: "Pending Resolution",
    content: (
      <div className="space-y-4">
        <p className="leading-relaxed">
          Hooks are stored by name rather than by pointer because the target class
          might not exist yet. PHP loads classes lazily -- a class is only compiled
          and registered when it is first used. The hook stays in the pending table
          until the class is loaded.
        </p>
        <CalloutBox type="insight" title="Lazy Resolution">
          <p>
            This lazy approach is critical for performance. If the tracer eagerly
            resolved all 44 integrations at RINIT, it would force PHP to autoload
            dozens of classes that the request might never use. Instead, hooks are
            resolved on-demand: the first time{" "}
            <code className="bg-gray-700 px-1 rounded">PDO</code> is referenced in
            user code, the Zend Engine loads the class, and the interceptor resolves
            all pending hooks for that class.
          </p>
        </CalloutBox>
      </div>
    ),
  },
  {
    title: "Resolution",
    content: (
      <div className="space-y-4">
        <p className="leading-relaxed">
          When the class is loaded, the interceptor is notified via the Observer API's{" "}
          <code className="bg-gray-700 px-1 rounded">
            zend_observer_fcall_register
          </code>
          . It looks up all pending hooks for that class, resolves them to the actual{" "}
          <code className="bg-gray-700 px-1 rounded">zend_function</code> pointer,
          and moves them into the{" "}
          <strong>resolved table</strong> ({" "}
          <code className="bg-gray-700 px-1 rounded">zai_hook_resolved</code>),
          which is keyed by function pointer for O(1) lookup during execution.
        </p>
        <p className="leading-relaxed text-gray-400">
          After resolution, looking up a hook is a simple hash table lookup by pointer
          -- no string comparison needed, no matter how many hooks are registered.
        </p>
      </div>
    ),
  },
];

const executionSteps = [
  {
    title: "Call",
    content: (
      <div className="space-y-3">
        <p className="leading-relaxed">
          User code calls an instrumented function:
        </p>
        <CodeBlock
          code={`$result = $pdo->query("SELECT * FROM users WHERE id = 42");`}
          language="php"
          title="User application code"
        />
        <p className="text-gray-400 leading-relaxed">
          The Zend Engine looks up{" "}
          <code className="bg-gray-700 px-1 rounded">PDO::query</code> in the
          function table and begins executing it. Because this function has an
          Observer handler registered, the Observer API fires before the function
          body runs.
        </p>
      </div>
    ),
  },
  {
    title: "Begin Handler",
    content: (
      <div className="space-y-3">
        <p className="leading-relaxed">
          The Observer API calls the tracer's{" "}
          <code className="bg-gray-700 px-1 rounded">begin_handler()</code>. This
          function receives the{" "}
          <code className="bg-gray-700 px-1 rounded">zend_execute_data</code> (the
          call frame) and looks up the resolved hook by the function pointer. If a
          hook is found, it proceeds to the next step.
        </p>
      </div>
    ),
  },
  {
    title: "Hook Continue",
    content: (
      <div className="space-y-3">
        <p className="leading-relaxed">
          <code className="bg-gray-700 px-1 rounded">zai_hook_continue()</code>{" "}
          allocates per-invocation memory (for tracking this specific call), then calls{" "}
          <code className="bg-gray-700 px-1 rounded">dd_uhook_begin()</code>. This
          function creates a new span, links it to the parent, and calls the user's
          prehook callback inside a <strong>sandbox</strong> -- an isolated execution
          environment that catches any exceptions or errors without corrupting the
          main request.
        </p>
      </div>
    ),
  },
  {
    title: "Prehook",
    content: (
      <div className="space-y-3">
        <p className="leading-relaxed">
          The user's prehook callback (the closure passed to{" "}
          <code className="bg-gray-700 px-1 rounded">trace_method()</code>) executes
          inside the sandbox. It receives the SpanData object and can set span
          metadata based on the function arguments. For PDO::query(), the prehook
          typically sets the SQL query as the resource.
        </p>
        <p className="text-gray-400 leading-relaxed">
          If the prehook throws an exception, the sandbox catches it and the original
          function still executes normally -- the tracer never breaks user code.
        </p>
      </div>
    ),
  },
  {
    title: "Execute",
    content: (
      <div className="space-y-3">
        <p className="leading-relaxed">
          The original <code className="bg-gray-700 px-1 rounded">PDO::query()</code>{" "}
          method executes exactly as it normally would. The Zend Engine runs the
          original function body. The tracer is completely out of the picture during
          this phase -- there is zero overhead on the actual database call.
        </p>
      </div>
    ),
  },
  {
    title: "End Handler",
    content: (
      <div className="space-y-3">
        <p className="leading-relaxed">
          After the function returns, the Observer API fires{" "}
          <code className="bg-gray-700 px-1 rounded">end_handler()</code>. The tracer
          calls <code className="bg-gray-700 px-1 rounded">dd_uhook_end()</code>,
          which invokes the user's posthook callback (with the return value and any
          exception), then closes the span. The span's duration is computed and it
          moves to the closed ring for serialization at RSHUTDOWN.
        </p>
      </div>
    ),
  },
];

const hookTypesData = [
  {
    api: "trace_function()",
    createsSpan: "Yes",
    signature: "function(SpanData $span, $args, $retval, $exception)",
    useCase: "Instrument a global function with automatic span creation",
  },
  {
    api: "trace_method()",
    createsSpan: "Yes",
    signature: "function(SpanData $span, $args, $retval, $exception)",
    useCase: "Instrument a class method with automatic span creation",
  },
  {
    api: "hook_function()",
    createsSpan: "No",
    signature: "prehook($args) / posthook($args, $retval)",
    useCase: "Observe a function without creating a span (e.g., for tagging)",
  },
  {
    api: "hook_method()",
    createsSpan: "No",
    signature: "prehook($this, $args) / posthook($this, $args, $retval)",
    useCase: "Observe a method without creating a span",
  },
  {
    api: "install_hook()",
    createsSpan: "No",
    signature: "prehook(HookData $hook, $args) / posthook(HookData $hook, $args, $retval)",
    useCase: "Low-level hook with shared HookData across invocations",
  },
];

function HookDeepDive() {
  return (
    <section className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h2 className="text-3xl font-bold text-gray-100 mb-4">
          Hook Deep Dive
        </h2>
        <p className="text-gray-300 leading-relaxed max-w-3xl">
          The hook system is the engine that powers automatic instrumentation. It
          lets the tracer wrap any PHP function or method with callbacks, without
          modifying application code.
        </p>
      </motion.div>

      <CalloutBox type="concept" title="What is Function Hooking?">
        <p>
          Function hooking means intercepting a function call so you can run code
          before and after it executes. Think of it like middleware, but for the
          entire PHP runtime instead of just HTTP requests. When you hook{" "}
          <code className="bg-gray-700 px-1 rounded">PDO::query()</code>, every call
          to that method -- anywhere in the application -- will trigger your callbacks.
          The original function still runs normally; the hooks are invisible to the
          caller.
        </p>
      </CalloutBox>

      {/* Registration Flow */}
      <div>
        <h3 className="text-xl font-semibold text-gray-100 mb-4">
          Registration Flow
        </h3>
        <p className="text-gray-400 text-sm mb-4">
          How a hook gets from PHP userland into the engine.
        </p>
        <StepStepper steps={registrationSteps} vertical />
      </div>

      {/* Execution Flow */}
      <div>
        <h3 className="text-xl font-semibold text-gray-100 mb-4">
          Execution Flow
        </h3>
        <p className="text-gray-400 text-sm mb-4">
          What happens when <code className="bg-gray-700 px-1 rounded">$pdo-&gt;query()</code> is called.
        </p>
        <StepStepper steps={executionSteps} vertical />
      </div>

      <CalloutBox type="concept" title="The Sandbox">
        <p>
          The sandbox is dd-trace-php's safety net. It works like a{" "}
          <code className="bg-gray-700 px-1 rounded">try/catch</code> at the engine
          level: before running any user-provided callback, the tracer saves the
          current engine state (exception pointer, error handler, output buffer).
          If the callback throws an exception or triggers a fatal error, the sandbox
          restores the saved state and continues as if nothing happened. This
          guarantees that a bug in instrumentation code can never crash or corrupt
          the application.
        </p>
      </CalloutBox>

      {/* Hook Types Table */}
      <div>
        <h3 className="text-xl font-semibold text-gray-100 mb-4">
          Hook Types
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border border-gray-700 rounded-lg overflow-hidden">
            <thead>
              <tr className="bg-gray-800 border-b border-gray-700">
                <th className="text-left px-4 py-3 font-semibold text-gray-200">
                  API
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-200">
                  Creates Span?
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-200">
                  Callback Signature
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-200">
                  Use Case
                </th>
              </tr>
            </thead>
            <tbody>
              {hookTypesData.map((row, index) => (
                <tr
                  key={row.api}
                  className={`border-b border-gray-700 ${
                    index % 2 === 0 ? "bg-gray-900" : "bg-gray-850"
                  }`}
                >
                  <td className="px-4 py-3 font-mono text-purple-300 whitespace-nowrap">
                    {row.api}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        row.createsSpan === "Yes"
                          ? "bg-green-900/60 text-green-300"
                          : "bg-gray-700 text-gray-300"
                      }`}
                    >
                      {row.createsSpan}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-400">
                    {row.signature}
                  </td>
                  <td className="px-4 py-3 text-gray-300">{row.useCase}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export default HookDeepDive;
