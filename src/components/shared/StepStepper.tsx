import { useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Step {
  title: string;
  content: ReactNode;
}

interface StepStepperProps {
  steps: Step[];
  vertical?: boolean;
}

function StepStepper({ steps, vertical = false }: StepStepperProps) {
  const [activeStep, setActiveStep] = useState(0);

  if (steps.length === 0) return null;

  return (
    <div className={vertical ? "flex gap-6" : "space-y-6"}>
      {/* Step indicators */}
      <div
        className={
          vertical
            ? "flex flex-col items-center gap-0"
            : "flex items-center justify-center gap-0"
        }
      >
        {steps.map((step, index) => (
          <div
            key={index}
            className={
              vertical
                ? "flex flex-col items-center"
                : "flex items-center"
            }
          >
            <button
              onClick={() => setActiveStep(index)}
              className="flex flex-col items-center gap-1 group"
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                  index === activeStep
                    ? "bg-dd-purple text-white"
                    : index < activeStep
                      ? "bg-dd-purple/40 text-gray-200"
                      : "bg-gray-700 text-gray-400 group-hover:bg-gray-600"
                }`}
              >
                {index + 1}
              </div>
              <span
                className={`text-xs max-w-20 text-center leading-tight transition-colors ${
                  index === activeStep
                    ? "text-gray-100"
                    : "text-gray-500 group-hover:text-gray-300"
                }`}
              >
                {step.title}
              </span>
            </button>
            {/* Connector line */}
            {index < steps.length - 1 && (
              <div
                className={
                  vertical
                    ? "w-0.5 h-6 bg-gray-700 my-1"
                    : "h-0.5 w-8 bg-gray-700 mx-1 self-start mt-4"
                }
              />
            )}
          </div>
        ))}
      </div>

      {/* Step content */}
      <div className={vertical ? "flex-1" : ""}>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeStep}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="bg-gray-800 border border-gray-700 rounded-lg p-4 text-sm text-gray-300"
          >
            {steps[activeStep].content}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

export default StepStepper;
