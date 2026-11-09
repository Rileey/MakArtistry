// A list of hex codes such as "#a5668b, #336699", shown as swatches with their codes.
export function ColourCodes({ value }: { value: string }) {
  return (
    <span className="inline-flex flex-wrap gap-x-3 gap-y-1">
      {value.split(/,\s*/).map((colour) => (
        <span key={colour} className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-3.5 rounded-full border border-line" style={{ background: colour }} />
          <span className="font-mono uppercase">{colour}</span>
        </span>
      ))}
    </span>
  );
}
