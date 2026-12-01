import React from 'react';

export const AmbientBackground: React.FC = () => {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#F4F7FB]">
      {/* Soft top-left ice-teal radiance */}
      <div
        className="animate-blob-a absolute -top-28 -left-24 h-[420px] w-[420px] rounded-full opacity-55 blur-[95px]"
        style={{
          background: 'radial-gradient(circle, rgba(20,184,166,0.28) 0%, rgba(14,165,233,0.14) 55%, transparent 100%)',
        }}
      />
      {/* Soft top-right rose-pearl glow */}
      <div
        className="animate-blob-b absolute top-12 -right-24 h-[380px] w-[380px] rounded-full opacity-50 blur-[95px]"
        style={{
          background: 'radial-gradient(circle, rgba(244,63,94,0.16) 0%, rgba(168,85,247,0.12) 55%, transparent 100%)',
        }}
      />
      {/* Soft bottom-center warm ivory-sky sheen */}
      <div
        className="animate-blob-a absolute -bottom-32 left-1/3 h-[360px] w-[460px] rounded-full opacity-45 blur-[100px]"
        style={{
          background: 'radial-gradient(circle, rgba(56,189,248,0.18) 0%, rgba(251,191,36,0.10) 60%, transparent 100%)',
        }}
      />
    </div>
  );
};
