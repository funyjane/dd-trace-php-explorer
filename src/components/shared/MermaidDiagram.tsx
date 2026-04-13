import { useEffect, useRef, useState, useId } from "react";
import mermaid from "mermaid";

let mermaidInitialized = false;

function initMermaid() {
  if (!mermaidInitialized) {
    mermaid.initialize({
      startOnLoad: false,
      theme: "dark",
      securityLevel: "loose",
      fontFamily: "inherit",
    });
    mermaidInitialized = true;
  }
}

interface MermaidDiagramProps {
  chart: string;
  className?: string;
}

function MermaidDiagram({ chart, className = "" }: MermaidDiagramProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string>("");
  const uniqueId = useId();

  useEffect(() => {
    initMermaid();

    let cancelled = false;
    const diagramId = `mermaid-${uniqueId.replace(/:/g, "")}`;

    async function renderChart() {
      try {
        const { svg: renderedSvg } = await mermaid.render(diagramId, chart);
        if (!cancelled) {
          setSvg(renderedSvg);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to render diagram"
          );
          setSvg("");
        }
        // Clean up any leftover elements from failed render
        const errorEl = document.getElementById("d" + diagramId);
        if (errorEl) {
          errorEl.remove();
        }
      }
    }

    renderChart();

    return () => {
      cancelled = true;
    };
  }, [chart, uniqueId]);

  if (error) {
    return (
      <div
        className={`bg-red-900/30 border border-red-700 rounded-lg p-4 text-red-300 text-sm ${className}`}
      >
        <p className="font-semibold mb-1">Diagram Error</p>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`mermaid-wrapper flex justify-center ${className}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export default MermaidDiagram;
