import {
    type ColumnDef,
    createSortedRowModel,
    flexRender,
    type RowData,
    rowSortingFeature,
    sortFns,
    tableFeatures,
    useTable,
} from '@tanstack/react-table';
import { ArrowUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const features = tableFeatures({
    rowSortingFeature,
    sortedRowModel: createSortedRowModel(),
    sortFns,
});

export type DataTableFeatures = typeof features;
export type DataTableColumnDef<TData extends RowData> = ColumnDef<
    DataTableFeatures,
    TData,
    unknown
>;

type DataTableProps<TData extends RowData> = {
    columns: DataTableColumnDef<TData>[];
    data: TData[];
    emptyMessage?: string;
};

export function DataTable<TData extends RowData>({
    columns,
    data,
    emptyMessage = 'Belum ada data.',
}: DataTableProps<TData>) {
    const table = useTable<DataTableFeatures, TData, { sorting: unknown }>(
        {
            features,
            columns,
            data,
        },
        (state) => ({ sorting: state.sorting }),
    );

    const rows = table.getRowModel().rows;

    return (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-border bg-muted/40">
                    {table.getHeaderGroups().map((headerGroup) => (
                        <tr key={headerGroup.id}>
                            {headerGroup.headers.map((header) => (
                                <th
                                    key={header.id}
                                    className="px-4 py-3 text-xs font-semibold tracking-wide text-muted-foreground"
                                >
                                    {header.isPlaceholder
                                        ? null
                                        : flexRender(
                                              header.column.columnDef.header,
                                              header.getContext(),
                                          )}
                                </th>
                            ))}
                        </tr>
                    ))}
                </thead>
                <tbody className="divide-y divide-border">
                    {rows.length === 0 ? (
                        <tr>
                            <td
                                colSpan={columns.length}
                                className="p-8 text-center text-sm text-muted-foreground"
                            >
                                {emptyMessage}
                            </td>
                        </tr>
                    ) : (
                        rows.map((row) => (
                            <tr
                                key={row.id}
                                className="transition-colors hover:bg-muted/30"
                            >
                                {row.getAllCells().map((cell) => (
                                    <td
                                        key={cell.id}
                                        className={cn(
                                            'px-4 py-3.5 align-middle',
                                        )}
                                    >
                                        {flexRender(
                                            cell.column.columnDef.cell,
                                            cell.getContext(),
                                        )}
                                    </td>
                                ))}
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}

export function SortableHeader({
    label,
    onClick,
}: {
    label: string;
    onClick: () => void;
}) {
    return (
        <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClick}
            className="-ml-2 h-7 gap-1 px-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
            <span>{label}</span>
            <ArrowUpDown aria-hidden="true" className="size-3.5" />
        </Button>
    );
}
