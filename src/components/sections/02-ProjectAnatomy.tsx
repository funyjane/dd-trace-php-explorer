import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Folder, FolderOpen, FileCode } from "lucide-react";
import Badge from "../../components/shared/Badge";

interface DirectoryEntry {
  name: string;
  description: string;
  badge: string;
  badgeColor: "green" | "blue" | "purple" | "orange" | "gray" | "red" | "amber";
  files?: string[];
}

const directories: DirectoryEntry[] = [
  {
    name: "ext/",
    description:
      "C extension source -- the core tracing engine. Contains ~100 .c/.h files implementing span lifecycle, hook management, serialization, background sender, and configuration. This is where the PHP extension entry points (MINIT, RINIT, RSHUTDOWN, MSHUTDOWN) live, along with all the classes exposed to PHP userland (SpanData, RootSpanData, SpanStack).",
    badge: "Core Engine",
    badgeColor: "green",
    files: [
      "ddtrace.c",
      "ddtrace.h",
      "span.c",
      "span.h",
      "serializer.c",
      "configuration.c",
      "integrations/integrations.c",
      "handlers_curl.c",
      "handlers_pcntl.c",
      "auto_flush.c",
      "coms.c",
      "coms.h",
    ],
  },
  {
    name: "src/DDTrace/",
    description:
      "PHP userland code. Houses the Tracer class, 44 integration classes (Laravel, Symfony, Curl, PDO, etc.), OpenTelemetry compatibility, and the public API. Each integration is a PHP class that registers hooks via trace_method() and trace_function(), filling in span metadata like service name, resource, and tags.",
    badge: "Integrations",
    badgeColor: "blue",
    files: [
      "Tracer.php",
      "GlobalTracer.php",
      "SpanData.php",
      "Integrations/Laravel/LaravelIntegration.php",
      "Integrations/Symfony/SymfonyIntegration.php",
      "Integrations/Curl/CurlIntegration.php",
      "Integrations/PDO/PDOIntegration.php",
      "OpenTelemetry/Tracer.php",
    ],
  },
  {
    name: "zend_abstract_interface/",
    description:
      "ZAI -- a portable abstraction layer between the tracer and PHP's internals. Provides hook registration/resolution, the Observer API interceptor, sandboxed callback execution, and the configuration framework. This layer makes it possible to support PHP 7.0 through 8.4 with a single codebase by abstracting version-specific differences.",
    badge: "Abstraction",
    badgeColor: "purple",
    files: [
      "hook/hook.c",
      "hook/hook.h",
      "hook/table.c",
      "interceptor/interceptor.c",
      "sandbox/sandbox.c",
      "config/config.c",
      "config/config_ini.c",
      "uri_normalization/",
    ],
  },
  {
    name: "components/",
    description:
      "PHP-agnostic C components: string_view, container_id detection, logging. Reusable building blocks with CMake-based unit tests. These are intentionally decoupled from PHP so they can be tested independently and potentially shared across other Datadog libraries.",
    badge: "Utilities",
    badgeColor: "gray",
    files: [
      "string_view/",
      "container_id/",
      "log/",
      "sapi/",
      "CMakeLists.txt",
    ],
  },
  {
    name: "components-rs/",
    description:
      "Rust FFI bridge. Modern sidecar trace sender, instrumentation telemetry, remote configuration, and crash tracking -- all called from C via FFI. The Rust code compiles into a static library that gets linked into the PHP extension, providing memory-safe implementations of complex networking and serialization logic.",
    badge: "Rust FFI",
    badgeColor: "orange",
    files: [
      "ddtrace.rs",
      "telemetry.rs",
      "sidecar.rs",
      "crashtracker.rs",
      "Cargo.toml",
    ],
  },
  {
    name: "loader/",
    description:
      "Extension loader. A small PHP extension that bootstraps ddtrace.so, handling version selection and compatibility checks. When multiple versions of ddtrace are installed, the loader picks the right one based on the running PHP version and configuration.",
    badge: "Bootstrap",
    badgeColor: "gray",
    files: [
      "loader.c",
      "loader.h",
      "php_dd_library_loader.h",
    ],
  },
  {
    name: "profiling/",
    description:
      "CPU and memory profiler. A separate Rust-based PHP extension that can run alongside the tracer. It samples the call stack at regular intervals and correlates profiling data with traces, so you can see exactly which code paths are hot within a given span.",
    badge: "Profiler",
    badgeColor: "gray",
    files: [
      "src/lib.rs",
      "src/profiling.rs",
      "Cargo.toml",
    ],
  },
  {
    name: "appsec/",
    description:
      "Application security monitoring. Integrates libddwaf (Web Application Firewall) for runtime threat detection. Inspects incoming requests for SQL injection, XSS, and other attacks, and attaches security events to the current trace for correlation.",
    badge: "Security",
    badgeColor: "red",
    files: [
      "src/extension.c",
      "src/ddappsec.c",
      "third_party/libddwaf/",
      "tests/",
    ],
  },
  {
    name: "tests/",
    description:
      "PHP test suite using .phpt format. Covers extension behavior, integrations, distributed tracing, and edge cases. The .phpt format is PHP's standard testing format: each file contains a test description, the PHP code to execute, and the expected output. The suite includes thousands of test cases.",
    badge: "Tests",
    badgeColor: "gray",
    files: [
      "ext/",
      "Integrations/",
      "OpenTelemetry/",
      "Unit/",
      "Frameworks/",
    ],
  },
];

function ProjectAnatomy() {
  const [selected, setSelected] = useState<number>(0);
  const selectedDir = directories[selected];

  return (
    <section className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h2 className="text-3xl font-bold text-gray-100 mb-4">
          Project Anatomy
        </h2>
        <p className="text-gray-300 leading-relaxed max-w-3xl">
          The dd-trace-php repository is a multi-language monorepo spanning C, PHP,
          and Rust. Here is a map of its top-level directories -- click any folder
          to learn what it contains.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* File tree */}
        <div className="lg:col-span-2 bg-gray-800 border border-gray-700 rounded-lg p-4 overflow-y-auto max-h-[600px]">
          <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-3">
            dd-trace-php/
          </p>
          <ul className="space-y-1">
            {directories.map((dir, index) => {
              const isSelected = index === selected;
              return (
                <li key={dir.name}>
                  <button
                    onClick={() => setSelected(index)}
                    className={`w-full text-left flex items-center gap-2 px-2 py-1.5 rounded-md transition-colors ${
                      isSelected
                        ? "bg-purple-900/40 text-gray-100"
                        : "text-gray-400 hover:bg-gray-700/50 hover:text-gray-200"
                    }`}
                  >
                    {isSelected ? (
                      <FolderOpen className="w-4 h-4 text-purple-400 shrink-0" />
                    ) : (
                      <Folder className="w-4 h-4 text-gray-500 shrink-0" />
                    )}
                    <span className="text-sm font-mono">{dir.name}</span>
                    <Badge color={dir.badgeColor}>{dir.badge}</Badge>
                  </button>

                  {/* Nested files when selected */}
                  <AnimatePresence>
                    {isSelected && dir.files && (
                      <motion.ul
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden ml-6 mt-1 space-y-0.5"
                      >
                        {dir.files.map((file) => (
                          <li
                            key={file}
                            className="flex items-center gap-2 px-2 py-0.5 text-gray-500"
                          >
                            <FileCode className="w-3.5 h-3.5 shrink-0" />
                            <span className="text-xs font-mono">{file}</span>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Description panel */}
        <div className="lg:col-span-3">
          <AnimatePresence mode="wait">
            <motion.div
              key={selected}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="bg-gray-800 border border-gray-700 rounded-lg p-6 h-full"
            >
              <div className="flex items-center gap-3 mb-4">
                <FolderOpen className="w-6 h-6 text-purple-400" />
                <h3 className="text-xl font-semibold text-gray-100 font-mono">
                  {selectedDir.name}
                </h3>
                <Badge color={selectedDir.badgeColor}>{selectedDir.badge}</Badge>
              </div>
              <p className="text-gray-300 leading-relaxed">
                {selectedDir.description}
              </p>
              {selectedDir.files && (
                <div className="mt-4 pt-4 border-t border-gray-700">
                  <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-2">
                    Key files
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedDir.files.map((file) => (
                      <span
                        key={file}
                        className="inline-flex items-center gap-1 bg-gray-900 border border-gray-700 rounded px-2 py-1 text-xs font-mono text-gray-400"
                      >
                        <FileCode className="w-3 h-3" />
                        {file}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

export default ProjectAnatomy;
