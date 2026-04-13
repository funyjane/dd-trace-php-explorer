import { useRef, type ReactNode } from "react";
import { motion, useInView } from "framer-motion";

interface SectionWrapperProps {
  id: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

function SectionWrapper({ id, title, subtitle, children }: SectionWrapperProps) {
  const ref = useRef<HTMLElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id={id} ref={ref} className="scroll-mt-16 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        <h2 className="text-2xl font-bold text-gray-100 mb-1">{title}</h2>
        {subtitle && (
          <p className="text-gray-400 text-sm mb-6">{subtitle}</p>
        )}
        {!subtitle && <div className="mb-6" />}
        <div>{children}</div>
      </motion.div>
    </section>
  );
}

export default SectionWrapper;
