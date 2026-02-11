import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  return (
    <>
      <ToastContainer
        position="top-center"
        hideProgressBar
        closeButton={<span></span>}
        autoClose={3000}
        theme="colored"
        draggable={false}
      />
      {children}
    </>
  );
};

export default DashboardLayout;
