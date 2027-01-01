"use client";

import { Sliders } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

/** Instrument choice in practice mode, for covers and originals. */
export function InstrumentTabsCard({
  value,
  options,
  onChange,
  hint,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  hint?: string;
}) {
  return (
    <Card className="border-border bg-card/40 rounded-2xl shadow-lg">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
          <Sliders className="w-4 h-4 text-muted-foreground" />
          Select Instrument
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs
          value={value}
          onValueChange={(val) => onChange(val)}
          className="w-full"
        >
          <div className="overflow-x-auto pb-2 -mx-2 px-2 scrollbar-none">
            <TabsList className="bg-background border border-border p-1 rounded-xl h-auto flex w-max min-w-full">
              {options.map((option) => (
                <TabsTrigger
                  key={option.value}
                  value={option.value}
                  className="px-3 py-2 text-xs font-bold rounded-xl data-[state=active]:bg-muted data-[state=active]:text-foreground text-muted-foreground border border-transparent data-[state=active]:border-dialog-border hover:text-foreground transition-all cursor-pointer"
                >
                  {option.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
        </Tabs>
        {hint && <p className="text-[11px] text-muted-foreground mt-2">{hint}</p>}
      </CardContent>
    </Card>
  );
}
