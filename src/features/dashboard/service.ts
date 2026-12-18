export interface SalesPoint {
  period: string;
  grossToman: number;
  netToman: number;
}

export interface DashboardMetrics {
  grossToman: number;
  netToman: number;
  orders: number;
  pendingOrders: number;
  lowStockProducts: number;
  newCustomers: number;
  openTickets: number;
}

export type DashboardOverview =
  | { state: "empty" }
  | { state: "ready"; metrics: DashboardMetrics; sales: SalesPoint[] };

type DashboardResult =
  | { ok: true; overview: DashboardOverview }
  | { ok: false; code: "UNAVAILABLE" };

interface DashboardService {
  getOverview(): Promise<DashboardResult>;
}

const mockDashboardService: DashboardService = {
  async getOverview() {
    return { ok: true, overview: { state: "empty" } };
  },
};

export function getDashboardOverview() {
  return mockDashboardService.getOverview();
}
