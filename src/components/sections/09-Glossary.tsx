import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import Fuse from "fuse.js";
import SearchInput from "../../components/shared/SearchInput";
import { glossaryTerms, type GlossaryTerm } from "../../data/glossary-terms";

const sortedTerms = [...glossaryTerms].sort((a, b) =>
  a.term.localeCompare(b.term)
);

const fuse = new Fuse(sortedTerms, {
  keys: ["term", "definition", "ddtraceSpecifics"],
  threshold: 0.4,
  ignoreLocation: true,
});

function termToId(term: string): string {
  return term.toLowerCase().replace(/\s+/g, "-");
}

function TermCard({ term }: { term: GlossaryTerm }) {
  return (
    <motion.div
      id={termToId(term.term)}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-5 scroll-mt-24"
    >
      <h3 className="text-lg font-semibold text-gray-100 mb-3">
        {term.term}
      </h3>

      <div className="space-y-3 text-sm leading-relaxed">
        <div>
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
            General
          </p>
          <p className="text-gray-300">{term.definition}</p>
        </div>

        <div>
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
            In dd-trace-php
          </p>
          <p className="text-gray-300">{term.ddtraceSpecifics}</p>
        </div>

        {term.codeLocation && (
          <p className="text-xs text-gray-500">
            Source:{" "}
            <code className="font-mono text-gray-400">
              {term.codeLocation}
            </code>
          </p>
        )}

        {term.relatedTerms.length > 0 && (
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
              Related
            </p>
            <div className="flex flex-wrap gap-1.5">
              {term.relatedTerms.map((related) => (
                <a
                  key={related}
                  href={`#${termToId(related)}`}
                  className="inline-flex items-center rounded-full bg-gray-700/60 px-2.5 py-0.5 text-xs font-medium text-gray-300 hover:bg-dd-purple/30 hover:text-gray-100 transition-colors"
                >
                  {related}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function Glossary() {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    if (!query.trim()) {
      return sortedTerms;
    }
    return fuse.search(query).map((r) => r.item);
  }, [query]);

  return (
    <section className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h2 className="text-3xl font-bold text-gray-100 mb-4">Glossary</h2>
        <p className="text-gray-300 leading-relaxed max-w-3xl">
          Key tracing terminology with general definitions and dd-trace-php
          specifics. Click any related term to jump to its entry.
        </p>
      </motion.div>

      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search glossary terms..."
      />

      {query.trim() && (
        <p className="text-sm text-gray-500">
          Showing {filtered.length} of {sortedTerms.length} terms
        </p>
      )}

      <div className="space-y-4">
        {filtered.map((term) => (
          <TermCard key={term.term} term={term} />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <p className="text-lg">No terms match your search.</p>
          <p className="text-sm mt-1">Try a different query.</p>
        </div>
      )}
    </section>
  );
}

export default Glossary;
