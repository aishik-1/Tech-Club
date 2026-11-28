import VerticalStack3D from './VerticalStack3D';

interface VerticalsSectionProps {
  onNavigate: (sectionId: string) => void;
}

export default function VerticalsSection({ onNavigate }: VerticalsSectionProps) {
  return (
    <section
      id="verticals"
      className="relative py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col justify-center"
      aria-label="Verticals Section"
    >
      <div className="w-full">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-8">
          <h2 className="font-display font-black text-4xl sm:text-6xl text-[#E6EDF7] tracking-tight">
            Four verticals, <span className="text-[#8B5CF6]">one</span> <span className="text-[#1D9E75]">s</span><span className="text-[#D85A30]">t</span><span className="text-[#378ADD]">ack</span>.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#A7A3C7]">
            Every member chooses their home vertical, but code, hardware, and hackathon projects cross-pollinate continuously.
          </p>
        </div>

        {/* 3D Stack */}
        <div className="relative max-w-6xl mx-auto">
          <VerticalStack3D onJoin={() => onNavigate('join')} />
        </div>
      </div>
    </section>
  );
}
