import type { Customer, DailyReport, SalesRep, VisitReport } from "@prisma/client";
import type { CustomerDto } from "@/lib/schemas/customer";
import type { SalesRepDto } from "@/lib/schemas/sales-rep";

/** Prisma の @db.Date は UTC 0時のDateとして返るため、ローカルTZの影響を受けないようUTC部分だけ切り出す */
export function toDateOnlyString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function serializeSalesRep(rep: SalesRep & { manager?: Pick<SalesRep, "name"> | null }): SalesRepDto {
  return {
    id: rep.id,
    name: rep.name,
    email: rep.email,
    manager_id: rep.managerId,
    manager_name: rep.manager?.name ?? null,
  };
}

export function serializeCustomer(customer: Customer): CustomerDto {
  return {
    id: customer.id,
    name: customer.name,
    contact_person: customer.contactPerson,
    phone: customer.phone,
    address: customer.address,
  };
}

type VisitWithCustomer = VisitReport & { customer: Pick<Customer, "name"> };
type DailyReportWithSalesRep = DailyReport & { salesRep: Pick<SalesRep, "name"> };
type DailyReportWithVisits = DailyReportWithSalesRep & { visits: VisitWithCustomer[] };

export function serializeDailyReportListItem(report: DailyReportWithSalesRep) {
  return {
    id: report.id,
    sales_rep_id: report.salesRepId,
    sales_rep_name: report.salesRep.name,
    report_date: toDateOnlyString(report.reportDate),
    status: report.status,
    submitted_at: report.submittedAt?.toISOString() ?? null,
    approved_at: report.approvedAt?.toISOString() ?? null,
    has_manager_comment: report.managerComment != null,
  };
}

export function serializeDailyReportDetail(report: DailyReportWithVisits) {
  return {
    id: report.id,
    sales_rep_id: report.salesRepId,
    sales_rep_name: report.salesRep.name,
    report_date: toDateOnlyString(report.reportDate),
    problem: report.problem,
    plan: report.plan,
    status: report.status,
    submitted_at: report.submittedAt?.toISOString() ?? null,
    approved_at: report.approvedAt?.toISOString() ?? null,
    manager_comment: report.managerComment,
    commented_at: report.commentedAt?.toISOString() ?? null,
    visits: [...report.visits]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((visit) => ({
        id: visit.id,
        customer_id: visit.customerId,
        customer_name: visit.customer.name,
        visit_content: visit.visitContent,
        sort_order: visit.sortOrder,
      })),
  };
}
