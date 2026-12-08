 
const fs = require('fs');

function cleanFile(filePath) {
  let code = fs.readFileSync(filePath, 'utf8');

  // Replace subtab classes
  code = code.replace(
    /border-brand-600 text-brand-600/g,
    'border-[#0E1512] text-[#0E1512] font-semibold',
  );
  code = code.replace(
    /border-transparent text-ink-500 hover:text-ink-800/g,
    'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]',
  );
  code = code.replace(
    /border-transparent text-ink-500 hover:text-ink-700/g,
    'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]',
  );

  // Replace ink borders
  code = code.replace(/border-ink-100\/60/g, 'border-[#E3DDD2]/60');
  code = code.replace(/border-ink-100/g, 'border-[#E3DDD2]');
  code = code.replace(/border-ink-200\/60/g, 'border-[#E3DDD2]/60');
  code = code.replace(/border-ink-200\/50/g, 'border-[#E3DDD2]/50');
  code = code.replace(/border-ink-200/g, 'border-[#E3DDD2]');
  code = code.replace(/border-ink-300/g, 'border-[#E3DDD2]');

  // Replace ink texts
  code = code.replace(/text-ink-900/g, 'text-[#0E1512]');
  code = code.replace(/text-ink-800/g, 'text-[#0E1512]');
  code = code.replace(/text-ink-700/g, 'text-[#0E1512]');
  code = code.replace(/text-ink-600/g, 'text-[#4A5550]');
  code = code.replace(/text-ink-500/g, 'text-[#6E7A74]');
  code = code.replace(/text-ink-400/g, 'text-[#6E7A74]');

  // Replace ink backgrounds
  code = code.replace(/bg-ink-50\/50/g, 'bg-[#FAF8F4]/50');
  code = code.replace(/bg-ink-50/g, 'bg-[#FAF8F4]');
  code = code.replace(/bg-ink-100\/50/g, 'bg-[#FAF8F4]/50');
  code = code.replace(/bg-ink-100/g, 'bg-[#FAF8F4]');

  // Replace brand classes
  code = code.replace(
    /text-brand-600 hover:text-brand-700/g,
    'text-[#0E1512] hover:text-[#0B5D35]',
  );
  code = code.replace(/text-brand-600/g, 'text-[#0E1512]');
  code = code.replace(/text-brand-700/g, 'text-[#0B5D35]');
  code = code.replace(
    /bg-brand-50 text-brand-700/g,
    'bg-[#1FD67A]/15 text-[#0B5D35] border border-[#1FD67A]/30',
  );
  code = code.replace(/bg-brand-50/g, 'bg-[#1FD67A]/15');
  code = code.replace(/border-brand-200/g, 'border-[#1FD67A]/30');
  code = code.replace(/border-brand-500/g, 'border-[#0E1512]');
  code = code.replace(/focus:border-brand-500/g, 'focus:border-[#0E1512]');
  code = code.replace(/focus:ring-brand-500/g, 'focus:ring-[#1FD67A]/20');
  code = code.replace(
    /btn-primary/g,
    'bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] font-semibold px-4 py-2 rounded-[10px] text-xs transition cursor-pointer',
  );
  code = code.replace(
    /btn-secondary/g,
    'bg-white hover:bg-[#FAF8F4] text-[#0E1512] font-medium border border-[#E3DDD2] px-3 py-1.5 rounded-[10px] text-xs transition cursor-pointer',
  );
  code = code.replace(
    /"card /g,
    '"bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] ',
  );
  code = code.replace(
    /'card /g,
    "'bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] ",
  );
  code = code.replace(
    /className="card"/g,
    'className="bg-white border border-[#E3DDD2] rounded-[16px] p-6 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]"',
  );

  code = code.replace(/text-ink-300/g, 'text-[#A2ADA7]');
  code = code.replace(/bg-ink-900\/40/g, 'bg-[#0E1512]/60');
  code = code.replace(/bg-ink-200/g, 'bg-[#EAE5DC]');
  code = code.replace(/peer-checked:bg-brand-600/g, 'peer-checked:bg-[#1FD67A]');
  code = code.replace(/bg-brand-100 text-brand-800/g, 'bg-[#1FD67A]/20 text-[#0B5D35]');
  code = code.replace(/text-brand-500/g, 'text-[#0E1512]');
  code = code.replace(/text-brand-400/g, 'text-[#0E1512]');
  code = code.replace(/bg-blue-50/g, 'bg-[#FAF8F4]');

  fs.writeFileSync(filePath, code, 'utf8');
  console.log('Cleaned:', filePath);
}

[
  'src/app/[locale]/app/calendar/components/CalendarsTab.tsx',
  'src/app/[locale]/app/calendar/components/PreferencesTab.tsx',
  'src/app/[locale]/app/calendar/components/AvailabilityTab.tsx',
  'src/app/[locale]/app/calendar/components/ConnectionsTab.tsx',
].forEach(cleanFile);
