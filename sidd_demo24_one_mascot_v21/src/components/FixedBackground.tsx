import QuantumCircuitBackground from './QuantumCircuitBackground';

// One fixed backdrop for the whole site: an animated Quantum Circuit Grid (Green variant).
// Everything else on the page sits above it.
export default function FixedBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none z-[-1] overflow-hidden bg-[#020a06]" aria-hidden="true">
      <QuantumCircuitBackground />
    </div>
  );
}
