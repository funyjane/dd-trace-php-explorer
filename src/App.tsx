import Navbar from "./components/layout/Navbar";
import Sidebar from "./components/layout/Sidebar";
import ScrollProgress from "./components/layout/ScrollProgress";
import SectionWrapper from "./components/layout/SectionWrapper";
import useScrollSpy from "./hooks/useScrollSpy";

import Overview from "./components/sections/01-Overview";
import ProjectAnatomy from "./components/sections/02-ProjectAnatomy";
import ExtensionLifecycle from "./components/sections/03-ExtensionLifecycle";
import HookDeepDive from "./components/sections/04-HookDeepDive";
import SpanLifecycle from "./components/sections/05-SpanLifecycle";
import IntegrationCatalog from "./components/sections/06-IntegrationCatalog";
import DistributedTracing from "./components/sections/07-DistributedTracing";
import ConfigExplorer from "./components/sections/08-ConfigExplorer";
import Glossary from "./components/sections/09-Glossary";

const sections = [
  { id: "overview", title: "Overview", subtitle: "What is dd-trace-php?" },
  { id: "anatomy", title: "Project Anatomy", subtitle: "Directory structure and key files" },
  { id: "lifecycle", title: "Extension Lifecycle", subtitle: "MINIT → RINIT → Execution → RSHUTDOWN" },
  { id: "hooks", title: "Hook Deep Dive", subtitle: "How function instrumentation works" },
  { id: "spans", title: "Span Lifecycle", subtitle: "From creation to agent delivery" },
  { id: "integrations", title: "Integration Catalog", subtitle: "44 built-in integrations" },
  { id: "distributed", title: "Distributed Tracing", subtitle: "Cross-service context propagation" },
  { id: "config", title: "Configuration", subtitle: "DD_TRACE_* environment variables" },
  { id: "glossary", title: "Glossary", subtitle: "Tracing terminology reference" },
];

const sectionComponents = [
  Overview,
  ProjectAnatomy,
  ExtensionLifecycle,
  HookDeepDive,
  SpanLifecycle,
  IntegrationCatalog,
  DistributedTracing,
  ConfigExplorer,
  Glossary,
];

export default function App() {
  const sectionIds = sections.map((s) => s.id);
  const activeSection = useScrollSpy(sectionIds);

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <ScrollProgress />
      <Navbar
        sections={sections.map((s) => ({ id: s.id, title: s.title }))}
        activeSection={activeSection}
      />
      <Sidebar
        sections={sections.map((s) => ({ id: s.id, title: s.title }))}
        activeSection={activeSection}
      />

      <main className="lg:pl-56 pt-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {sections.map((section, i) => {
            const Component = sectionComponents[i];
            return (
              <SectionWrapper
                key={section.id}
                id={section.id}
                title={section.title}
                subtitle={section.subtitle}
              >
                <Component />
              </SectionWrapper>
            );
          })}

          <footer className="mt-20 mb-12 pt-8 border-t border-gray-800 text-center text-sm text-gray-500">
            <p>
              dd-trace-php Explorer — An interactive guide to the Datadog PHP tracing library
            </p>
            <p className="mt-1">
              Built with React, Tailwind CSS, and Framer Motion
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
}
