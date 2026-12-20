"use client";

// Komponen grafik gaya shadcn/ui ("shadcn charts"): ChartContainer, ChartTooltip(Content), ChartLegend(Content),
// dibangun di atas Recharts. Beda dari bawaan shadcn: warna seri dipasang lewat CSS variable di atribut style
// (bukan tag <style> dengan dangerouslySetInnerHTML) supaya CSP tetap ketat dan tidak ada HTML mentah.
import * as React from "react";
import * as RechartsPrimitive from "recharts";
import { cn } from "@/lib/utils";

export type ChartConfig = {
  [k in string]: {
    label?: React.ReactNode;
    icon?: React.ComponentType;
    color?: string;
  };
};

type ChartContextProps = { config: ChartConfig };
const ChartContext = React.createContext<ChartContextProps | null>(null);

function useChart() {
  const ctx = React.useContext(ChartContext);
  if (!ctx) throw new Error("useChart harus dipakai di dalam <ChartContainer />");
  return ctx;
}

// hanya izinkan nilai warna yang aman dipasang ke atribut style
const WARNA_AMAN = /^(#[0-9a-fA-F]{3,8}|var\(--[a-zA-Z0-9-]+\)|hsl\([0-9.,%\s/]+\)|rgb\([0-9.,%\s/]+\))$/;

const ChartContainer = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<"div"> & { config: ChartConfig; children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>["children"] }
>(({ id, className, children, config, style, ...props }, ref) => {
  const uniqueId = React.useId();
  const chartId = `chart-${id ?? uniqueId.replace(/:/g, "")}`;

  const variabel: Record<string, string> = {};
  Object.entries(config).forEach(([kunci, item]) => {
    if (item.color && WARNA_AMAN.test(item.color)) variabel[`--color-${kunci}`] = item.color;
  });

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-chart={chartId}
        ref={ref}
        style={{ ...(variabel as React.CSSProperties), ...style }}
        className={cn(
          "flex aspect-video justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-redup [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-garis [&_.recharts-curve.recharts-tooltip-cursor]:stroke-garis [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-none [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-garis [&_.recharts-radial-bar-background-sector]:fill-primer-tipis [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-primer-tipis [&_.recharts-reference-line_[stroke='#ccc']]:stroke-garis [&_.recharts-sector[stroke='#fff']]:stroke-transparent [&_.recharts-sector]:outline-none [&_.recharts-surface]:outline-none",
          className
        )}
        {...props}
      >
        <RechartsPrimitive.ResponsiveContainer>{children}</RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
});
ChartContainer.displayName = "Chart";

const ChartTooltip = RechartsPrimitive.Tooltip;

type TooltipItem = {
  name?: string | number;
  dataKey?: string | number;
  value?: number | string;
  color?: string;
  payload?: Record<string, unknown>;
};

const ChartTooltipContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<"div"> & {
    active?: boolean;
    payload?: TooltipItem[];
    label?: string | number;
    labelFormatter?: (label: string, payload: TooltipItem[]) => React.ReactNode;
    valueFormatter?: (value: number) => string;
    hideLabel?: boolean;
    indicator?: "dot" | "line";
  }
>(({ active, payload, className, indicator = "dot", hideLabel = false, label, labelFormatter, valueFormatter }, ref) => {
  const { config } = useChart();
  if (!active || !payload?.length) return null;

  return (
    <div ref={ref} className={cn("grid min-w-[9rem] items-start gap-1.5 rounded-lg border bg-lembar px-3 py-2 text-xs shadow-xl", className)}>
      {!hideLabel && <div className="font-semibold text-tinta">{labelFormatter ? labelFormatter(String(label ?? ""), payload) : label}</div>}
      <div className="grid gap-1.5">
        {payload.map((item) => {
          const kunci = String(item.dataKey ?? item.name ?? "nilai");
          const cfg = config[kunci];
          const warna = `var(--color-${kunci})`;
          const nilai = Number(item.value);
          return (
            <div key={kunci} className="flex items-center gap-2">
              <span
                className={cn("shrink-0 rounded-[2px]", indicator === "dot" ? "h-2.5 w-2.5" : "h-3 w-1")}
                style={{ backgroundColor: warna }}
                aria-hidden="true"
              />
              <span className="flex flex-1 items-center justify-between gap-4 leading-none">
                <span className="text-redup">{cfg?.label ?? item.name}</span>
                <span className="font-mono font-semibold tabular-nums text-tinta">
                  {Number.isFinite(nilai) ? (valueFormatter ? valueFormatter(nilai) : nilai.toLocaleString("id-ID")) : String(item.value)}
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
});
ChartTooltipContent.displayName = "ChartTooltip";

const ChartLegend = RechartsPrimitive.Legend;

const ChartLegendContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<"div"> & { payload?: Array<{ value?: string; dataKey?: string | number; color?: string }>; verticalAlign?: "top" | "bottom" | "middle" }
>(({ className, payload, verticalAlign = "bottom" }, ref) => {
  const { config } = useChart();
  if (!payload?.length) return null;
  return (
    <div ref={ref} className={cn("flex items-center justify-center gap-4", verticalAlign === "top" ? "pb-3" : "pt-3", className)}>
      {payload.map((item) => {
        const kunci = String(item.dataKey ?? item.value ?? "nilai");
        return (
          <div key={kunci} className="flex items-center gap-1.5 text-redup">
            <span className="h-2 w-2 shrink-0 rounded-[2px]" style={{ backgroundColor: `var(--color-${kunci})` }} aria-hidden="true" />
            {config[kunci]?.label ?? item.value}
          </div>
        );
      })}
    </div>
  );
});
ChartLegendContent.displayName = "ChartLegend";

export { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent };
