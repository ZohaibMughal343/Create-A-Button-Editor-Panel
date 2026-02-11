import React from "react";
import { OrdersTable } from "./components/order-table";

type Props = {};

const page = (props: Props) => {
  return (
    <div className="h-[calc(100vh-64px)] w-full flex flex-col p-4 overflow-y-scroll">
      <OrdersTable />
    </div>
  );
};

export default page;
