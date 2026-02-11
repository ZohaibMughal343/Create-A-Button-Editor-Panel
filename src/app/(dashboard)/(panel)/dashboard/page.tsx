import { DashboardCards } from "./components/dashboard-card";
import { OrdersTable } from "./components/order-table";

type Props = {};

const AdminDashboardPage = (props: Props) => {
  return (
    <div className="h-[calc(100vh-64px)] w-full flex flex-col p-4 overflow-y-scroll">
      <DashboardCards />
      <OrdersTable />
    </div>
  );
};

export default AdminDashboardPage;
