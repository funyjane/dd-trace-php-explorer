import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight } from "lucide-react";
import Fuse from "fuse.js";
import SearchInput from "../../components/shared/SearchInput";
import Badge from "../../components/shared/Badge";
import {
  configOptions,
  type ConfigCategory,
  type ConfigOption,
} from "../../data/config-options";

type FilterCategory = "all" | ConfigCategory;

const categoryLabels: Record<FilterCategory, string> = {
  all: "All",
  core: "Core",
  agent: "Agent",
  identity: "Identity",
  sampling: "Sampling",
  "distributed-tracing": "Distributed Tracing",
  integrations: "Integrations",
  debugging: "Debugging",
  performance: "Performance",
};

const typeBadgeColor: Record<string, "blue" | "green" | "orange" | "purple" | "amber" | "gray" | "red"> = {
  bool: "blue",
  int: "green",
  double: "orange",
  string: "purple",
  map: "amber",
  set: "amber",
  json: "red",
};

const fuse = new Fuse(configOptions, {
  keys: ["name", "description"],
  threshold: 0.4,
  ignoreLocation: true,
});

function ConfigRow({
  option,
  isExpanded,
  onToggle,
  isEven,
}: {
  option: ConfigOption;
  isExpanded: boolean;
  onToggle: () => void;
  isEven: boolean;
}) {
  return (
    <div
      className={`border-b border-gray-700/50 ${
        isEven ? "bg-gray-800/40" : "bg-gray-900/20"
      }`}
    >
      <button
        onClick={onToggle}
        className="w-full px-4 py-3 flex items-start gap-3 text-left hover:bg-gray-700/20 transition-colors"
      >
        <motion.div
          animate={{ rotate: isExpanded ? 90 : 0 }}
          transition={{ duration: 0.15 }}
          className="mt-0.5 shrink-0"
        >
          <ChevronRight className="w-4 h-4 text-gray-500" />
        </motion.div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <code className="font-mono text-sm font-semibold text-gray-100">
              {option.name}
            </code>
            <Badge color={typeBadgeColor[option.type] ?? "gray"}>
              {option.type}
            </Badge>
          </div>
          <p className="text-xs text-gray-400 mt-1 line-clamp-1">
            {option.description}
          </p>
        </div>

        <div className="shrink-0 text-right hidden sm:block">
          <code className="font-mono text-xs text-gray-500">
            {option.default || '""'}
          </code>
        </div>
      </button>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pl-11 space-y-3">
              <p className="text-sm text-gray-300 leading-relaxed">
                {option.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="bg-gray-900/60 rounded p-2 border border-gray-700/50">
                  <span className="text-gray-500">INI Name: </span>
                  <code className="font-mono text-gray-300">
                    {option.iniName}
                  </code>
                </div>
                <div className="bg-gray-900/60 rounded p-2 border border-gray-700/50">
                  <span className="text-gray-500">Default: </span>
                  <code className="font-mono text-gray-300">
                    {option.default || '""'}
                  </code>
                </div>
                <div className="bg-gray-900/60 rounded p-2 border border-gray-700/50">
                  <span className="text-gray-500">Runtime Modifiable: </span>
                  {option.runtimeModifiable ? (
                    <Badge color="green">Yes</Badge>
                  ) : (
                    <Badge color="gray">No</Badge>
                  )}
                </div>
                {option.otelFallback && (
                  <div className="bg-gray-900/60 rounded p-2 border border-gray-700/50">
                    <span className="text-gray-500">OTel Fallback: </span>
                    <code className="font-mono text-gray-300">
                      {option.otelFallback}
                    </code>
                  </div>
                )}
              </div>

              {option.example && (
                <div className="bg-gray-900/60 rounded p-2 border border-gray-700/50 text-xs">
                  <span className="text-gray-500">Example: </span>
                  <code className="font-mono text-gray-300">
                    {option.example}
                  </code>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ConfigExplorer() {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let results: ConfigOption[];

    if (query.trim()) {
      results = fuse.search(query).map((r) => r.item);
    } else {
      results = configOptions;
    }

    if (selectedCategory !== "all") {
      results = results.filter((o) => o.category === selectedCategory);
    }

    return results;
  }, [query, selectedCategory]);

  return (
    <section className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h2 className="text-3xl font-bold text-gray-100 mb-4">
          Configuration Explorer
        </h2>
        <p className="text-gray-300 leading-relaxed max-w-3xl mb-4">
          dd-trace-php uses an x-macro configuration system that reads values
          from multiple sources. When the same option is set in several places,
          the highest-priority source wins:
        </p>
        <ol className="list-decimal list-inside text-sm text-gray-300 space-y-1 bg-gray-800/50 border border-gray-700/50 rounded-lg p-4 max-w-xl">
          <li>
            <span className="text-gray-100 font-medium">Fleet stable config</span>{" "}
            <span className="text-gray-500">(remote, highest priority)</span>
          </li>
          <li>
            <span className="text-gray-100 font-medium">Local stable config</span>
          </li>
          <li>
            <span className="text-gray-100 font-medium">ini_set()</span>{" "}
            <span className="text-gray-500">(runtime overrides)</span>
          </li>
          <li>
            <span className="text-gray-100 font-medium">Environment variables</span>{" "}
            <span className="text-gray-500">(DD_TRACE_*)</span>
          </li>
          <li>
            <span className="text-gray-100 font-medium">php.ini</span>{" "}
            <span className="text-gray-500">(datadog.trace.*)</span>
          </li>
          <li>
            <span className="text-gray-100 font-medium">OTel fallback</span>{" "}
            <span className="text-gray-500">(OTEL_* env vars)</span>
          </li>
          <li>
            <span className="text-gray-100 font-medium">Default value</span>{" "}
            <span className="text-gray-500">(lowest priority)</span>
          </li>
        </ol>
      </motion.div>

      <div className="space-y-4">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search config options by name or description..."
        />

        <div className="flex flex-wrap gap-2">
          {(Object.entries(categoryLabels) as [FilterCategory, string][]).map(
            ([key, label]) => (
              <button
                key={key}
                onClick={() => setSelectedCategory(key)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  selectedCategory === key
                    ? "bg-dd-purple text-white"
                    : "bg-gray-800 text-gray-400 hover:text-gray-200 border border-gray-700"
                }`}
              >
                {label}
              </button>
            )
          )}
        </div>
      </div>

      <p className="text-sm text-gray-500">
        Showing {filtered.length} of {configOptions.length} options
      </p>

      <div className="border border-gray-700 rounded-lg overflow-hidden">
        <div className="hidden sm:flex items-center px-4 py-2 bg-gray-800 border-b border-gray-700 text-xs text-gray-500 font-medium">
          <div className="w-7" />
          <div className="flex-1">Name / Description</div>
          <div className="shrink-0 w-32 text-right">Default</div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-4 py-12 text-center text-gray-500">
            <p className="text-lg">No config options match your search.</p>
            <p className="text-sm mt-1">Try a different query or category.</p>
          </div>
        ) : (
          filtered.map((option, index) => (
            <ConfigRow
              key={option.name}
              option={option}
              isExpanded={expandedId === option.name}
              onToggle={() =>
                setExpandedId(
                  expandedId === option.name ? null : option.name
                )
              }
              isEven={index % 2 === 0}
            />
          ))
        )}
      </div>
    </section>
  );
}

export default ConfigExplorer;
