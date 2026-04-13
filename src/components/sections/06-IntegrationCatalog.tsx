import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import Fuse from "fuse.js";
import SearchInput from "../../components/shared/SearchInput";
import Badge from "../../components/shared/Badge";
import {
  integrations,
  type Category,
  type IntegrationInfo,
} from "../../data/integrations";

type FilterCategory = "all" | Category;

const categoryLabels: Record<FilterCategory, string> = {
  all: "All",
  "web-framework": "Web Frameworks",
  "http-client": "HTTP Clients",
  database: "Databases",
  "message-queue": "Message Queues",
  other: "Other",
};

const categoryBadgeColor: Record<Category, "green" | "blue" | "orange" | "purple" | "gray"> = {
  "web-framework": "green",
  "http-client": "blue",
  database: "orange",
  "message-queue": "purple",
  other: "gray",
};

const fuse = new Fuse(integrations, {
  keys: ["name", "description"],
  threshold: 0.4,
  ignoreLocation: true,
});

function IntegrationCard({ integration }: { integration: IntegrationInfo }) {
  const [expanded, setExpanded] = useState(false);

  const trigger = integration.triggerClass
    ? `${integration.triggerClass}::${integration.triggerMethod}`
    : integration.triggerFunction ?? "N/A";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25 }}
      className="bg-gray-800 border border-gray-700 rounded-lg p-4 hover:border-dd-purple transition-colors"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="text-base font-semibold text-gray-100">
          {integration.name}
        </h3>
        <Badge color={categoryBadgeColor[integration.category]}>
          {categoryLabels[integration.category]}
        </Badge>
      </div>

      <p className="text-sm text-gray-400 leading-relaxed line-clamp-2 mb-3">
        {integration.description}
      </p>

      <div className="space-y-1 text-sm">
        <p className="text-gray-400">
          <span className="text-gray-500">Trigger: </span>
          <code className="font-mono text-gray-300 text-xs bg-gray-900 px-1.5 py-0.5 rounded">
            {trigger}
          </code>
        </p>
        <p className="text-gray-400">
          <span className="text-gray-500">Config: </span>
          <code className="font-mono text-gray-300 text-xs bg-gray-900 px-1.5 py-0.5 rounded">
            {integration.configVar}
          </code>
        </p>
      </div>

      <button
        onClick={() => setExpanded(!expanded)}
        className="mt-3 flex items-center gap-1 text-xs text-gray-400 hover:text-gray-200 transition-colors"
      >
        <motion.div
          animate={{ rotate: expanded ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </motion.div>
        {expanded ? "Hide details" : "Show details"}
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="mt-3 pt-3 border-t border-gray-700 space-y-2 text-sm">
              {integration.spansCreated.length > 0 && (
                <div>
                  <p className="text-gray-500 text-xs font-medium mb-1">
                    Spans created:
                  </p>
                  <ul className="list-disc list-inside text-gray-300 text-xs space-y-0.5">
                    {integration.spansCreated.map((span) => (
                      <li key={span}>
                        <code className="font-mono">{span}</code>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="text-gray-500 text-xs">
                Source:{" "}
                <code className="font-mono text-gray-400">
                  {integration.sourceFile}
                </code>
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function IntegrationCatalog() {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>("all");

  const filtered = useMemo(() => {
    let results: IntegrationInfo[];

    if (query.trim()) {
      results = fuse.search(query).map((r) => r.item);
    } else {
      results = integrations;
    }

    if (selectedCategory !== "all") {
      results = results.filter((i) => i.category === selectedCategory);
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
          Integration Catalog
        </h2>
        <p className="text-gray-300 leading-relaxed max-w-3xl">
          dd-trace-php ships with {integrations.length} built-in integrations that
          automatically instrument popular PHP libraries. Each integration hooks
          into a specific class constructor or function, creates spans for key
          operations, and can be individually enabled or disabled via environment
          variables.
        </p>
      </motion.div>

      <div className="space-y-4">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search integrations by name or description..."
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
        Showing {filtered.length} of {integrations.length} integrations
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence mode="popLayout">
          {filtered.map((integration) => (
            <IntegrationCard key={integration.id} integration={integration} />
          ))}
        </AnimatePresence>
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <p className="text-lg">No integrations match your search.</p>
          <p className="text-sm mt-1">Try a different query or category filter.</p>
        </div>
      )}
    </section>
  );
}

export default IntegrationCatalog;
