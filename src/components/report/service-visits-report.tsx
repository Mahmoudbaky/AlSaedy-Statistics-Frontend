import { useMemo, useState } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import {
  CalendarCheck,
  ClipboardCheck,
  ClipboardX,
  Download,
  Phone,
  PhoneCall,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatInt, formatMoney, formatPhone, visitDay } from "@/lib/format";
import { downloadCsv } from "@/lib/export";
import { useI18n } from "@/i18n/i18n";
import {
  doctorKey,
  type PatientClass,
  type ServiceFilters,
  type ServiceVisit,
} from "@/services/statistics";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DateRangeFilter } from "./date-range-filter";
import {
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  Panel,
  PanelTitle,
  SearchInput,
  StatCard,
  TableSkeleton,
} from "./report-ui";
import { TopUnpaidDoctors } from "./top-unpaid-doctors";

const PAGE_SIZES = [10, 20, 50];
const MAX_DAYS = 31;
const ALL_DOCTORS = "__all__";
/** Claims.M_Class 3 = credit companies; 1 cash and 2 discount bodies are both paid in cash. */
const isCredit = (v: ServiceVisit) => v.patientClass === 3;

function PatientClassSwitch({
  value,
  onChange,
}: {
  value: PatientClass;
  onChange: (v: PatientClass) => void;
}) {
  const { t } = useI18n();
  const items: { value: PatientClass; label: string }[] = [
    { value: "all", label: t("unpaid.classAll") },
    { value: "cash", label: t("unpaid.classCash") },
    { value: "credit", label: t("unpaid.classCredit") },
  ];
  return (
    <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1.5">
      <span id="classLabel" className="text-sm font-semibold text-strong">
        {t("unpaid.patientClass")}
      </span>
      <div
        role="radiogroup"
        aria-labelledby="classLabel"
        className="flex h-10 gap-1 rounded-md bg-grey-100 p-1"
      >
        {items.map((item) => {
          const on = item.value === value;
          return (
            <button
              key={item.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(item.value)}
              className={cn(
                "flex-1 rounded-sm px-3.5 text-sm whitespace-nowrap transition-colors",
                on
                  ? "bg-card font-semibold text-strong shadow-sm"
                  : "text-grey-500 hover:text-strong",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface ServiceVisitsReportProps {
  kind: "unpaid" | "paid";
  filters: ServiceFilters;
  query: UseQueryResult<ServiceVisit[]>;
  onFiltersChange: (filters: ServiceFilters) => void;
}

/** Visits with their services and a per-visit total. Used by the unpaid and the paid services pages. */
export function ServiceVisitsReport({
  kind,
  filters,
  query,
  onFiltersChange,
}: ServiceVisitsReportProps) {
  const { t, tx, lang, locale } = useI18n();
  const unpaid = kind === "unpaid";
  const amountClass = unpaid ? "text-red-600" : "text-strong";
  const [classDraft, setClassDraft] = useState<PatientClass>(
    filters.patientClass,
  );

  const [filter, setFilter] = useState("");
  const [doctorFilter, setDoctorFilter] = useState(ALL_DOCTORS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const visits = useMemo(() => query.data ?? [], [query.data]);

  const doctors = useMemo(() => {
    const byKey = new Map<
      string,
      { key: string; name: string; visits: number }
    >();
    for (const v of visits) {
      const key = doctorKey(v);
      if (!key) continue;
      const d = byKey.get(key) ?? {
        key,
        name: (lang === "en" && v.doctorEname?.trim()) || key,
        visits: 0,
      };
      d.visits += 1;
      byKey.set(key, d);
    }
    return [...byKey.values()].sort((a, b) =>
      a.name.localeCompare(b.name, lang),
    );
  }, [visits, lang]);
  // A doctor picked earlier may have no visits in the newly loaded period.
  const selectedDoctor = doctors.some((d) => d.key === doctorFilter)
    ? doctorFilter
    : ALL_DOCTORS;
  const byDoctor =
    selectedDoctor === ALL_DOCTORS
      ? visits
      : visits.filter((v) => doctorKey(v) === selectedDoctor);

  const term = filter.trim().toLowerCase();
  const visible = term
    ? byDoctor.filter(
        (v) =>
          (v.patientName ?? "").toLowerCase().includes(term) ||
          String(v.fileNo).includes(term) ||
          String(v.visitNo).includes(term) ||
          (v.phone ?? "").includes(term),
      )
    : byDoctor;

  const pages = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, pages);
  const rows = visible.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const sum = (list: ServiceVisit[], pick: (v: ServiceVisit) => number) =>
    list.reduce((s, v) => s + pick(v), 0);
  const servicesCount = sum(visible, (v) => v.services.length);
  const grandTotal = sum(visible, (v) => v.total);
  const cashTotal = sum(
    visible.filter((v) => !isCredit(v)),
    (v) => v.total,
  );
  const creditTotal = grandTotal - cashTotal;

  const n = (v: number) => formatInt(v, locale);
  const money = (v: number) => formatMoney(v, locale);
  const doctor = (v: ServiceVisit) =>
    (lang === "ar"
      ? v.doctorAname || v.doctorEname
      : v.doctorEname || v.doctorAname) || "—";
  const serviceName = (s: ServiceVisit["services"][number]) =>
    lang === "ar" ? s.nameAr || s.nameEn : s.nameEn || s.nameAr;
  const group = (s: ServiceVisit["services"][number]) =>
    (lang === "ar" ? s.groupAr : s.groupEn) ?? s.groupAr;

  const exportCsv = () =>
    downloadCsv(
      `${kind}-services_${filters.fromDate}_${filters.toDate}_${filters.patientClass}`,
      [
        t("unpaid.visit"),
        t("unpaid.visitDate"),
        t("unpaid.fileNo"),
        t("unpaid.patient"),
        t("unpaid.phone"),
        t("unpaid.doctor"),
        t("unpaid.serviceCode"),
        t("unpaid.serviceName"),
        t("unpaid.serviceGroup"),
        t("unpaid.serviceCost"),
        ...(unpaid ? [t("unpaid.refunded")] : []),
        t(`${kind}.visitTotal`),
      ],
      visible.flatMap((v) =>
        v.services.map((s) => [
          v.visitNo,
          visitDay(v.visitDate),
          v.fileNo,
          v.patientName,
          v.phone?.trim(),
          doctor(v),
          s.code,
          serviceName(s),
          group(s),
          s.cost.toFixed(2),
          ...(unpaid ? [s.refunded ? t("unpaid.refunded") : ""] : []),
          v.total.toFixed(2),
        ]),
      ),
    );

  const loading = query.isPending;

  return (
    <>
      <PageHeader
        title={t(`${kind}.title`)}
        description={t(`${kind}.description`)}
        actions={
          <Button
            variant="secondary"
            onClick={exportCsv}
            disabled={loading || visible.length === 0}
          >
            <Download />
            {t("common.exportExcel")}
          </Button>
        }
      />

      <DateRangeFilter
        value={{ fromDate: filters.fromDate, toDate: filters.toDate }}
        maxDays={MAX_DAYS}
        loading={query.isFetching}
        submitLabel={t("common.fetchData")}
        hint={t("unpaid.hint")}
        extra={
          <PatientClassSwitch value={classDraft} onChange={setClassDraft} />
        }
        onApply={(r) => {
          setPage(1);
          if (
            r.fromDate === filters.fromDate &&
            r.toDate === filters.toDate &&
            classDraft === filters.patientClass
          ) {
            query.refetch();
            return;
          }
          onFiltersChange({ ...r, patientClass: classDraft });
        }}
      />

      {query.error ? (
        <Panel>
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        </Panel>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
            <StatCard
              icon={unpaid ? PhoneCall : CalendarCheck}
              label={t(`${kind}.visitsCount`)}
              value={n(visible.length)}
              caption={t(`${kind}.visitsCaption`)}
              loading={loading}
            />
            <StatCard
              icon={unpaid ? ClipboardX : ClipboardCheck}
              label={t(`${kind}.servicesCount`)}
              value={n(servicesCount)}
              caption={t(`${kind}.servicesCaption`)}
              loading={loading}
            />
            <StatCard
              inverse
              icon={Wallet}
              label={t(`${kind}.servicesTotal`)}
              value={
                <>
                  {money(grandTotal)}{" "}
                  <span className="font-sans text-base font-semibold text-navy-300">
                    {t("common.currency")}
                  </span>
                </>
              }
              caption={t("unpaid.unpaidSplit", {
                cash: money(cashTotal),
                credit: money(creditTotal),
              })}
              loading={loading}
            />
          </div>

          {unpaid && <TopUnpaidDoctors visits={visits} />}

          <Panel
            header={
              <>
                <div className="flex items-center gap-3">
                  <PanelTitle>{t("unpaid.visits")}</PanelTitle>
                  {unpaid && (
                    <Badge variant="warning" size="sm">
                      <span className="size-1.5 rounded-full bg-current" />
                      {t("unpaid.needsFollowUp")}
                    </Badge>
                  )}
                </div>
                <div className="flex flex-[0_1_640px] flex-wrap items-center justify-end gap-3">
                  <Select
                    value={selectedDoctor}
                    onValueChange={(value) => {
                      setDoctorFilter(value);
                      setPage(1);
                    }}
                    disabled={doctors.length === 0}
                  >
                    <SelectTrigger
                      size="sm"
                      className="min-w-[200px] flex-[1_1_220px]"
                      aria-label={t("unpaid.doctorFilter")}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper" className="max-h-80">
                      <SelectItem value={ALL_DOCTORS}>
                        {t("unpaid.allDoctors")}
                      </SelectItem>
                      {doctors.map((d) => (
                        <SelectItem key={d.key} value={d.key}>
                          {d.name}
                          {/* <span className="text-grey-600 tabular">({n(d.visits)})</span> */}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <SearchInput
                    className="min-w-[220px] flex-[1_1_300px]"
                    placeholder={t("unpaid.search")}
                    aria-label={t("unpaid.searchLabel")}
                    value={filter}
                    onChange={(e) => {
                      setFilter(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>
              </>
            }
          >
            {loading ? (
              <TableSkeleton rows={8} />
            ) : visits.length === 0 ? (
              <EmptyState message={t("common.noData")} />
            ) : visible.length === 0 ? (
              <EmptyState message={t("common.noResults")} />
            ) : (
              <>
                <Table className="min-w-[960px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[4%]">#</TableHead>
                      <TableHead className="w-[10%]">
                        {t("unpaid.visit")}
                      </TableHead>
                      <TableHead className="w-[15%]">
                        {t("unpaid.patient")}
                      </TableHead>
                      <TableHead className="w-[13%]">
                        {t("unpaid.doctor")}
                      </TableHead>
                      <TableHead className="w-[12%]">
                        {t("unpaid.phone")}
                      </TableHead>
                      <TableHead className="w-[35%]">
                        {t(`${kind}.services`)}
                      </TableHead>
                      <TableHead className="w-[11%] text-end">
                        {t(`${kind}.visitTotal`)}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="[&_td]:align-top [&_th]:align-top">
                    {rows.map((v, i) => (
                      <TableRow key={v.visitNo}>
                        <TableCell className="text-grey-600 tabular">
                          {n((currentPage - 1) * pageSize + i + 1)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-0.5">
                            <span className="font-semibold text-strong tabular">
                              {v.visitNo}
                            </span>
                            <span className="text-[13px] text-grey-600 tabular">
                              {visitDay(v.visitDate)}
                            </span>
                          </div>
                        </TableCell>
                        <TableHead scope="row" className="bg-transparent">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-sm font-semibold text-strong">
                              {v.patientName || "—"}
                            </span>
                            <span className="text-[13px] font-normal text-grey-600">
                              {tx("unpaid.file", {
                                no: <span className="tabular">{v.fileNo}</span>,
                              })}
                            </span>
                          </div>
                        </TableHead>
                        <TableCell>{doctor(v)}</TableCell>
                        <TableCell>
                          {v.phone?.trim() ? (
                            <a
                              href={`tel:${v.phone.trim()}`}
                              dir="ltr"
                              className="inline-flex items-center gap-1.5 font-semibold whitespace-nowrap text-sky-700 no-underline tabular hover:text-navy-900"
                            >
                              <Phone className="size-4" />
                              {formatPhone(v.phone)}
                            </a>
                          ) : (
                            <span className="text-grey-400">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <ul className="flex flex-col gap-1">
                            {v.services.map((s, si) => (
                              <li
                                key={`${s.code}-${si}`}
                                className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3"
                              >
                                <span>
                                  <span className="text-grey-600 tabular">
                                    {s.code}
                                  </span>{" "}
                                  ·{" "}
                                  <span dir="auto" className="text-strong">
                                    {serviceName(s)}
                                  </span>{" "}
                                  {group(s) && (
                                    <span className="text-grey-600">
                                      ({group(s)})
                                    </span>
                                  )}
                                  {s.refunded && (
                                    <Badge
                                      variant="critical"
                                      size="sm"
                                      className="ms-1.5 align-middle"
                                      title={t("unpaid.refundedHint")}
                                    >
                                      {t("unpaid.refunded")}
                                    </Badge>
                                  )}
                                </span>
                                <span className="text-strong tabular">
                                  {money(s.cost)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </TableCell>
                        <TableCell
                          className={cn(
                            "text-end font-bold tabular",
                            amountClass,
                          )}
                        >
                          {money(v.total)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow>
                      <TableCell />
                      <TableCell colSpan={4}>{t("unpaid.pageTotal")}</TableCell>
                      <TableCell>
                        {t("unpaid.servicesN", {
                          count: n(sum(rows, (v) => v.services.length)),
                        })}
                      </TableCell>
                      <TableCell
                        className={cn("text-end tabular", amountClass)}
                      >
                        {money(sum(rows, (v) => v.total))}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
                <Pagination
                  page={currentPage}
                  pageSize={pageSize}
                  total={visible.length}
                  pageSizes={PAGE_SIZES}
                  onPage={setPage}
                  onPageSize={(s) => {
                    setPageSize(s);
                    setPage(1);
                  }}
                />
              </>
            )}
          </Panel>
        </>
      )}
    </>
  );
}
