import { BookOpen, ScrollText, HeartCrack } from 'lucide-react';
import { ANNALS } from '@/data/annals';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

function ArchiveText({ paragraphs }: { paragraphs: string[] }) {
  return (
    <div className="space-y-4 text-sm leading-7 break-words">
      {paragraphs.map((paragraph, index) => (
        <div key={index} className="space-y-3">
          {paragraph.split('\n').filter((line) => line.trim()).map((line, lineIndex) => (
            /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}$/.test(line.trim())
              ? <h4 key={lineIndex} className="font-display font-semibold text-accent pt-3">{line.trim()}</h4>
              : <p key={lineIndex}>{line.trim()}</p>
          ))}
        </div>
      ))}
    </div>
  );
}

function ArchiveYears({ years, prefix }: { years: { year: number; paragraphs: string[] }[]; prefix: string }) {
  return (
    <Accordion type="multiple" className="border-t border-border">
      {years.map((year) => (
        <AccordionItem key={year.year} value={`${prefix}-${year.year}`}>
          <AccordionTrigger className="font-display text-base hover:no-underline py-4">{year.year}</AccordionTrigger>
          <AccordionContent className="pb-6">
            <ArchiveText paragraphs={year.paragraphs} />
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

export function Annals() {
  return (
    <section aria-labelledby="annals-title" className="mt-12 border-t-2 border-primary pt-8">
      <div className="flex items-center gap-3 mb-3">
        <BookOpen className="text-accent shrink-0" size={24} />
        <h2 id="annals-title" className="font-display text-2xl md:text-3xl font-bold">THE ANNALS</h2>
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed max-w-3xl mb-6">
        The commissioner’s original oral history, preserved as written. Some dates, championship references and historical statistics differ from the official record; verified champions and playoff results appear above.
      </p>
      <Accordion type="multiple" defaultValue={['controversies']} className="border-y border-border">
        <AccordionItem value="overview">
          <AccordionTrigger className="hover:no-underline text-left">
            <span className="flex items-center gap-3"><BookOpen size={18} className="text-primary shrink-0" /><span className="font-display text-lg font-semibold">Overview &amp; Original Champion Descriptions</span></span>
          </AccordionTrigger>
          <AccordionContent className="pb-6">
            <div className="max-w-3xl">
              <ArchiveText paragraphs={ANNALS.overview} />
              <h3 className="font-display font-bold text-base mt-6 mb-3">Officially Recognized League Champions · Original Archive</h3>
              <ArchiveText paragraphs={ANNALS.champions} />
            </div>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="controversies">
          <AccordionTrigger className="hover:no-underline text-left">
            <span className="flex items-center gap-3"><ScrollText size={18} className="text-accent shrink-0" /><span className="font-display text-lg font-semibold">Official League Controversies</span></span>
          </AccordionTrigger>
          <AccordionContent className="pb-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-4">Historical Moments of Record</p>
            <div className="max-w-3xl"><ArchiveYears years={ANNALS.controversies} prefix="controversy" /></div>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="curse">
          <AccordionTrigger className="hover:no-underline text-left">
            <span className="flex items-center gap-3"><HeartCrack size={18} className="text-accent shrink-0" /><span className="font-display text-lg font-semibold">An Abbreviated Study on the “Commish Curse.”</span></span>
          </AccordionTrigger>
          <AccordionContent className="pb-4">
            <div className="max-w-3xl"><ArchiveYears years={ANNALS.curse} prefix="curse" /></div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
      <p className="mt-5 font-display text-sm text-muted-foreground">Powered by The Commish.</p>
    </section>
  );
}