import { Download, FileText, History, Receipt } from "lucide-react";

import { EmptyState } from "@/components/data-states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  CreditEntryRecord,
  InvoiceRecord,
  PaymentRecord,
  SubscriptionEventRecord,
} from "@/lib/dto";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";

function statusVariant(status: string) {
  if (["paid", "succeeded", "active"].includes(status)) return "default" as const;
  if (["failed", "uncollectible"].includes(status)) return "destructive" as const;
  return "outline" as const;
}

export function InvoiceTable({ invoices }: { invoices: InvoiceRecord[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="size-4 text-primary" aria-hidden="true" />
          Invoices
        </CardTitle>
        <CardDescription>Every billing document generated for your account.</CardDescription>
      </CardHeader>
      <CardContent>
        {invoices.length === 0 ? (
          <EmptyState
            icon={<FileText className="size-5" aria-hidden="true" />}
            title="No invoices yet"
            description="Invoices appear here once a paid plan or credit top-up is charged."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Issued</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">PDF</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell className="font-medium">{invoice.number}</TableCell>
                  <TableCell>{formatDate(invoice.issuedAt)}</TableCell>
                  <TableCell className="text-muted-foreground">{invoice.description}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(invoice.status)} className="capitalize">
                      {invoice.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {formatMoney(invoice.amount + invoice.tax, invoice.currency)}
                  </TableCell>
                  <TableCell className="text-right">
                    {invoice.hostedUrl ? (
                      <a
                        className="inline-flex items-center gap-1 text-sm text-primary underline-offset-4 hover:underline"
                        href={invoice.hostedUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Download className="size-3.5" aria-hidden="true" />
                        Open
                      </a>
                    ) : (
                      <span className="text-sm text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

export function PaymentHistory({ payments }: { payments: PaymentRecord[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Receipt className="size-4 text-primary" aria-hidden="true" />
          Payment history
        </CardTitle>
        <CardDescription>Charges captured by the active payment provider.</CardDescription>
      </CardHeader>
      <CardContent>
        {payments.length === 0 ? (
          <EmptyState
            icon={<Receipt className="size-5" aria-hidden="true" />}
            title="No payments recorded"
            description="Successful and failed charges will be listed here."
          />
        ) : (
          <ul className="divide-y divide-border">
            {payments.map((payment) => (
              <li key={payment.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{payment.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(payment.processedAt)} · {payment.method || payment.provider}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={statusVariant(payment.status)} className="capitalize">
                    {payment.status}
                  </Badge>
                  <span className="text-sm font-semibold">
                    {formatMoney(payment.amount, payment.currency)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export function CreditLedger({ entries }: { entries: CreditEntryRecord[] }) {
  if (entries.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Credit ledger</CardTitle>
        <CardDescription>Grants, top-ups and consumption.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border">
          {entries.map((entry) => (
            <li key={entry.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">{entry.reason}</p>
                <p className="text-xs text-muted-foreground">{formatDateTime(entry.createdAt)}</p>
              </div>
              <span
                className={entry.amount >= 0 ? "font-semibold text-success" : "font-semibold text-destructive"}
              >
                {entry.amount >= 0 ? "+" : ""}
                {entry.amount}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

export function SubscriptionEvents({ events }: { events: SubscriptionEventRecord[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="size-4 text-primary" aria-hidden="true" />
          Subscription activity
        </CardTitle>
        <CardDescription>An audit trail of every plan change.</CardDescription>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <EmptyState
            icon={<History className="size-5" aria-hidden="true" />}
            title="No activity yet"
            description="Upgrades, downgrades, trials and cancellations are logged here."
          />
        ) : (
          <ol className="relative space-y-4 border-l border-border pl-5">
            {events.map((event) => (
              <li key={event.id} className="relative">
                <span
                  className="absolute -left-[1.4rem] top-1.5 size-2.5 rounded-full bg-primary"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium capitalize">{event.type.replace(/_/g, " ")}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDateTime(event.createdAt)}
                  {event.fromPlan && event.toPlan ? ` · ${event.fromPlan} → ${event.toPlan}` : ""}
                </p>
                {event.note ? (
                  <p className="mt-1 text-sm text-muted-foreground">{event.note}</p>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
