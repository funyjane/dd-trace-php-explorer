export interface AnnotatedSnippet {
  id: string;
  title: string;
  language: "c" | "php" | "rust";
  code: string;
  annotations: { startLine: number; endLine: number; text: string }[];
  sourceFile: string;
}

export const codeSnippets: Record<string, AnnotatedSnippet> = {
  "trace-method-php": {
    id: "trace-method-php",
    title: "DDTrace\\trace_function() -- Curl integration posthook",
    language: "php",
    code: `\\DDTrace\\trace_function('curl_exec', [
    'instrument_when_limited' => 0,
    'posthook' => static function (SpanData $span, $args, $retval) {
        $span->name = 'curl_exec';
        $span->resource = 'curl_exec';
        $span->service = 'curl';
        $span->type = Type::HTTP_CLIENT;
        Integration::handleInternalSpanServiceName($span, 'curl');

        $ch = $args[0];
        if ($retval === false) {
            $span->meta[Tag::ERROR_MSG] = \\curl_error($ch);
            $span->meta[Tag::ERROR_TYPE] = 'curl error';
        }

        $info = \\curl_getinfo($ch);
        self::set_curl_attributes($span, $info);
    },
]);`,
    annotations: [
      {
        startLine: 1,
        endLine: 1,
        text: "trace_function installs a hook on a global PHP function. For methods, use trace_method(class, method, ...).",
      },
      {
        startLine: 2,
        endLine: 2,
        text: "'instrument_when_limited' => 0 means this hook is skipped in limited mode (e.g., when spans limit is reached).",
      },
      {
        startLine: 3,
        endLine: 3,
        text: "The posthook fires AFTER curl_exec returns. $span is auto-created, $args are original args, $retval is the return value.",
      },
      {
        startLine: 4,
        endLine: 8,
        text: "Setting SpanData properties: name (operation), resource (what is accessed), service (logical service), type (HTTP_CLIENT for outbound calls).",
      },
      {
        startLine: 11,
        endLine: 14,
        text: "On failure, curl_exec returns false. Error info is captured from curl_error() and set as span error tags.",
      },
      {
        startLine: 17,
        endLine: 17,
        text: "curl_getinfo extracts HTTP status, URL, timing etc. set_curl_attributes maps these to standard span tags.",
      },
    ],
    sourceFile: "src/DDTrace/Integrations/Curl/CurlIntegration.php",
  },

  minit: {
    id: "minit",
    title: "PHP_MINIT_FUNCTION(ddtrace) -- Module initialization",
    language: "c",
    code: `static PHP_MINIT_FUNCTION(ddtrace) {
    ddtrace_active_sapi = datadog_php_sapi_from_name(
        datadog_php_string_view_from_cstr(sapi_module.name));

    ddtrace_init_known_strings();

    zai_hook_minit();
    zai_uhook_minit(module_number);
    zai_interceptor_minit();

    REGISTER_INI_ENTRIES();
    ddtrace_initialize_config();
    ddtrace_signals_minit();

    ddtrace_integrations_minit();
    ddtrace_coms_minit(get_global_DD_TRACE_AGENT_URL());

    dd_register_span_data_ce();
    dd_register_hook_data_ce();

    return SUCCESS;
}`,
    annotations: [
      {
        startLine: 2,
        endLine: 3,
        text: "Detects the running SAPI (apache2, fpm, cli, frankenphp) to adjust behavior per server environment.",
      },
      {
        startLine: 5,
        endLine: 5,
        text: "Interns frequently-used zend_strings (tag names, header names) to avoid per-request allocations.",
      },
      {
        startLine: 7,
        endLine: 9,
        text: "Initializes ZAI layers: hook registry, userland hook support, and the function call interceptor (observer API on PHP 8+).",
      },
      {
        startLine: 11,
        endLine: 12,
        text: "Registers all datadog.* INI entries and parses environment variables (DD_*) into typed configuration values.",
      },
      {
        startLine: 15,
        endLine: 15,
        text: "Sets up deferred loading triggers for all 44 integrations via DD_SET_UP_DEFERRED_LOADING_BY_METHOD/FUNCTION macros.",
      },
      {
        startLine: 16,
        endLine: 16,
        text: "Initializes the background communication layer (sender thread) for flushing traces to the agent.",
      },
      {
        startLine: 18,
        endLine: 19,
        text: "Registers DDTrace\\SpanData and DDTrace\\HookData as PHP classes backed by C structs.",
      },
    ],
    sourceFile: "ext/ddtrace.c",
  },

  "hook-begin": {
    id: "hook-begin",
    title: "dd_uhook_begin() -- Span creation in hook callback",
    language: "c",
    code: `static bool dd_uhook_begin(zend_ulong invocation,
        zend_execute_data *execute_data, void *auxiliary,
        void *dynamic) {
    dd_uhook_def *def = auxiliary;
    if (def->running) return true; // prevent recursion
    def->running = true;

    ddtrace_span_data *span =
        ddtrace_open_span(DDTRACE_INTERNAL_SPAN);

    // SpanData::$name defaults to the called function name
    zval *prop_name = &span->property_name;
    if (EX(func)->common.scope) {
        ZVAL_STR(prop_name, strpprintf(0, "%s.%s",
            ZSTR_VAL(EX(func)->common.scope->name),
            ZSTR_VAL(EX(func)->common.function_name)));
    } else {
        ZVAL_STR_COPY(prop_name, EX(func)->common.function_name);
    }

    // Call the PHP begin callback (if any)
    dd_uhook_call_hook(def->begin, span, execute_data);
    def->running = false;
    return true;
}`,
    annotations: [
      {
        startLine: 1,
        endLine: 3,
        text: "Called by the ZAI interceptor when a hooked function begins. 'auxiliary' carries the hook definition, 'dynamic' is per-invocation storage.",
      },
      {
        startLine: 5,
        endLine: 6,
        text: "Recursion guard: if the hook itself triggers the same function (e.g., logging inside a logger hook), skip re-entry.",
      },
      {
        startLine: 8,
        endLine: 9,
        text: "Opens a new internal span, pushes it onto the active stack, records start time and generates a span ID.",
      },
      {
        startLine: 13,
        endLine: 19,
        text: "Builds the default span name from the called method. For methods: 'ClassName.methodName'; for functions: just the function name.",
      },
      {
        startLine: 22,
        endLine: 22,
        text: "Invokes the user-defined PHP begin callback (from DDTrace\\install_hook) inside a sandbox to isolate errors.",
      },
    ],
    sourceFile: "ext/hook/uhook.c",
  },

  sandbox: {
    id: "sandbox",
    title: "zai_sandbox_open/close -- Error state isolation",
    language: "c",
    code: `// Before calling user hook callback:
zai_sandbox sandbox;
zai_sandbox_open(&sandbox);

// The sandbox backs up:
//   - Error handler state (EG(error_handling))
//   - Active exception (EG(exception))
//   - Error reporting level
//   - Previous error (PG(last_error_*))

zend_try {
    // Call the PHP hook callback safely
    zai_symbol_call(/* ... */);
} zend_catch {
    // A zend_bailout (fatal) occurred
} zend_end_try();

// Restore all backed-up state:
zai_sandbox_close(&sandbox);
// User code sees NO side effects from hook execution`,
    annotations: [
      {
        startLine: 2,
        endLine: 3,
        text: "zai_sandbox is a stack-allocated struct. zai_sandbox_open saves error handler, exception, and error reporting state.",
      },
      {
        startLine: 5,
        endLine: 9,
        text: "The sandbox provides a clean slate: user error handlers are NOT called during hook execution, and existing exceptions are preserved.",
      },
      {
        startLine: 11,
        endLine: 16,
        text: "zend_try/zend_catch wraps the callback to catch fatal errors (zend_bailout). The sandbox alone does NOT catch bailouts.",
      },
      {
        startLine: 19,
        endLine: 20,
        text: "zai_sandbox_close restores everything. If the hook threw an exception, it is silently discarded. The user's original error state is restored.",
      },
    ],
    sourceFile: "zend_abstract_interface/sandbox/sandbox.h",
  },

  "span-open": {
    id: "span-open",
    title: "ddtrace_open_span() -- Creating a new span",
    language: "c",
    code: `ddtrace_span_data *ddtrace_open_span(
        enum ddtrace_span_dataype type) {
    ddtrace_span_stack *stack = DDTRACE_G(active_stack);

    bool primary_stack = stack->parent_stack == NULL;
    if (primary_stack) {
        stack = ddtrace_init_root_span_stack();
        ddtrace_switch_span_stack(stack);
        GC_DELREF(&stack->std);
    }

    bool root = stack->root_span == NULL;
    ddtrace_span_data *span = ddtrace_init_span(type,
        root ? ddtrace_ce_root_span_data
             : ddtrace_ce_span_data);

    ZVAL_OBJ_COPY(&span->property_stack, &stack->std);
    span->duration_start = zend_hrtime();
    span->start = ddtrace_nanoseconds_realtime();
    span->span_id = ddtrace_generate_span_id();

    ZVAL_OBJ(&stack->property_active, &span->std);
    ++DDTRACE_G(open_spans_count);
    return span;
}`,
    annotations: [
      {
        startLine: 3,
        endLine: 3,
        text: "Gets the current active span stack from thread-local globals. Each request has at least one stack.",
      },
      {
        startLine: 5,
        endLine: 9,
        text: "If this is the primary (empty) stack, create a new root span stack. This happens when auto-generating the first root span.",
      },
      {
        startLine: 12,
        endLine: 15,
        text: "Allocates the span as either a RootSpanData (has extra fields) or regular SpanData zend_object depending on stack state.",
      },
      {
        startLine: 17,
        endLine: 20,
        text: "Records monotonic clock (for duration) and wall clock (for absolute start time). Generates a random 64-bit span ID.",
      },
      {
        startLine: 22,
        endLine: 23,
        text: "Pushes the span onto the stack by setting it as the active span. Increments the global open-span counter.",
      },
    ],
    sourceFile: "ext/span.c",
  },

  "span-close": {
    id: "span-close",
    title: "ddtrace_close_span() -- Finishing a span",
    language: "c",
    code: `void ddtrace_close_span(ddtrace_span_data *span) {
    if (span == NULL || span->type == DDTRACE_SPAN_CLOSED) {
        return;
    }

    // Auto-switch to the span's own stack if needed
    if (span->stack != DDTRACE_G(active_stack)) {
        ddtrace_switch_span_stack(span->stack);
    }

    // Close any userland spans opened on top of this one
    ddtrace_close_stack_userland_spans_until(span);

    // Calculate duration from monotonic clock
    dd_trace_stop_span_time(span);
    span->type = DDTRACE_SPAN_CLOSED;

    // Add to the root span's closed ring for serialization
    ddtrace_span_data *root = &span->stack->root_span->span;
    span->next_closed = root->next_closed;
    root->next_closed = span;

    // Pop from active stack, decrement open count
    ZVAL_OBJ(&span->stack->property_active, span->parent);
    --DDTRACE_G(open_spans_count);
}`,
    annotations: [
      {
        startLine: 2,
        endLine: 3,
        text: "Guard: skip if span is null or already closed. Prevents double-close which would corrupt the closed ring.",
      },
      {
        startLine: 7,
        endLine: 9,
        text: "If the span belongs to a different stack (e.g., curl_multi), switch to it before closing. Ensures correct parent chain.",
      },
      {
        startLine: 12,
        endLine: 12,
        text: "Any userland spans opened on top of this internal span are auto-closed first (stack unwinding).",
      },
      {
        startLine: 15,
        endLine: 16,
        text: "Calculates duration as (now - duration_start) using monotonic hrtime. Marks span as CLOSED to prevent reuse.",
      },
      {
        startLine: 19,
        endLine: 21,
        text: "Inserts the span into the root's closed ring linked list. The serializer walks this ring at flush time.",
      },
      {
        startLine: 24,
        endLine: 25,
        text: "Pops the span from the active stack by restoring the parent as active. Decrements the global open-span counter.",
      },
    ],
    sourceFile: "ext/span.c",
  },

  "deferred-loading": {
    id: "deferred-loading",
    title:
      "DD_SET_UP_DEFERRED_LOADING_BY_METHOD -- Lazy integration loading",
    language: "c",
    code: `#define DD_SET_UP_DEFERRED_LOADING_BY_METHOD( \\
        name, Class, fname, integration)       \\
    dd_set_up_deferred_loading_by_method(      \\
        name, ZEND_STRL(Class), ZEND_STRL(fname), integration)

// In ddtrace_integrations_minit():
DD_SET_UP_DEFERRED_LOADING_BY_METHOD(
    DDTRACE_INTEGRATION_LARAVEL,
    "Illuminate\\\\Foundation\\\\Application",
    "__construct",
    "DDTrace\\\\Integrations\\\\Laravel\\\\LaravelIntegration");

DD_SET_UP_DEFERRED_LOADING_BY_METHOD(
    DDTRACE_INTEGRATION_SYMFONY,
    "Symfony\\\\Component\\\\HttpKernel\\\\Kernel",
    "__construct",
    "DDTrace\\\\Integrations\\\\Symfony\\\\SymfonyIntegration");

DD_SET_UP_DEFERRED_LOADING_BY_FUNCTION(
    DDTRACE_INTEGRATION_CURL,
    "curl_exec",
    "DDTrace\\\\Integrations\\\\Curl\\\\CurlIntegration");`,
    annotations: [
      {
        startLine: 1,
        endLine: 4,
        text: "Macro wraps dd_set_up_deferred_loading_by_method(), passing class/function name as length-prefixed strings via ZEND_STRL.",
      },
      {
        startLine: 7,
        endLine: 11,
        text: "When Illuminate\\Foundation\\Application::__construct is first called, the LaravelIntegration PHP class is autoloaded and init() is invoked.",
      },
      {
        startLine: 13,
        endLine: 17,
        text: "Same pattern for Symfony: the integration loads lazily only when the Kernel is constructed. Zero overhead if Symfony is not used.",
      },
      {
        startLine: 19,
        endLine: 22,
        text: "Function-based trigger for curl_exec. BY_FUNCTION variant hooks a global function instead of a class method.",
      },
    ],
    sourceFile: "ext/integrations/integrations.c",
  },

  "integration-init": {
    id: "integration-init",
    title: "Integration init() pattern -- Laravel-style example",
    language: "php",
    code: `final class LaravelIntegration extends Integration
{
    const NAME = 'laravel';

    public static function init(): int
    {
        \\DDTrace\\trace_method(
            'Illuminate\\Foundation\\Application',
            'handle',
            function (SpanData $span, $args, $retval) {
                $span->name = 'laravel.request';
                $span->service = self::getServiceName();
                $span->type = Type::WEB_SERVLET;
                $span->resource = $args[0]->getMethod()
                    . ' ' . $args[0]->getPathInfo();

                if ($retval && $retval->getStatusCode() >= 500) {
                    $span->meta[Tag::ERROR] = true;
                }
            }
        );

        return Integration::LOADED;
    }
}`,
    annotations: [
      {
        startLine: 1,
        endLine: 1,
        text: "Every integration extends the base Integration class and is declared final. NAME constant matches the X-macro identifier.",
      },
      {
        startLine: 5,
        endLine: 5,
        text: "init() is called exactly once when the deferred loading trigger fires. Must return LOADED, NOT_LOADED, or NOT_AVAILABLE.",
      },
      {
        startLine: 7,
        endLine: 9,
        text: "trace_method(class, method, callback) installs a posthook on the given method. The span is auto-created before the callback runs.",
      },
      {
        startLine: 11,
        endLine: 15,
        text: "Sets span metadata from the HTTP request: resource name is 'METHOD /path' built from the Request object passed as $args[0].",
      },
      {
        startLine: 17,
        endLine: 19,
        text: "Marks the span as an error if the response status code is 500+. Error tags trigger red indicators in the Datadog APM UI.",
      },
      {
        startLine: 23,
        endLine: 23,
        text: "Returns LOADED to tell the tracer this integration is active. NOT_AVAILABLE means the library isn't present (e.g., extension not loaded).",
      },
    ],
    sourceFile: "src/DDTrace/Integrations/Laravel/LaravelIntegration.php",
  },
};
