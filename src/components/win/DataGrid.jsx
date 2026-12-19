import { cn } from "@/lib/utils";

export default function DataGrid({
  columns,
  rows,
  rowKey,
  selectedKey,
  onSelect,
  getRowClass,
  selectedClass = "bg-[#0a246a] text-white",
  emptyText = "Sin registros",
  className,
  headerClass,
}) {
  return (
    <div className={cn("w2k-sunken w2k-scroll overflow-auto bg-white", className)}>
      <table className="w2k-grid">
        <colgroup>
          {columns.map((c) => (
            <col key={c.key} style={{ width: c.width }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                className={cn(headerClass, c.headerClass)}
                style={{ textAlign: c.align || "left" }}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const key = rowKey ? rowKey(row, i) : i;
            const selected = selectedKey != null && selectedKey === key;
            return (
              <tr
                key={key}
                onClick={() => onSelect && onSelect(row)}
                className={cn(
                  selected
                    ? selectedClass
                    : getRowClass
                    ? getRowClass(row, selected)
                    : "bg-white text-black",
                  onSelect && "cursor-default"
                )}
              >
                {columns.map((c) => (
                  <td
                    key={c.key}
                    onDoubleClick={c.onDoubleClick && (() => c.onDoubleClick(row))}
                    className={cn(c.align === "right" && "text-right", c.onDoubleClick && "select-none", c.cellClass)}
                  >
                    {c.render ? c.render(row, selected) : row[c.key]}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {rows.length === 0 && <div className="p-2 text-[#808080]">{emptyText}</div>}
    </div>
  );
}