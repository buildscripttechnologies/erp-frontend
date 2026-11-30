import { cloneElement, useEffect, useState } from "react";
import { Navbar } from "../components/Navbar";
import TabsBar from "../components/TabsBar";
import { TabsProvider } from "../context/TabsContext";
import TabContentHost from "../components/TabContentHost";
import { Sidebar } from "../components/Sidebar";
import { useAuth } from "../context/AuthContext";
import { useLocation } from "react-router-dom";
import MobileBottomNav from "../components/MobileBottomNav";

export default function Dashboard({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    const isMobile = window.innerWidth < 768;
    setIsOpen(isMobile ? false : true);
  }, []);

  // Close sidebar on route change if mobile
  useEffect(() => {
    const isMobile = window.innerWidth < 768;
    if (isMobile) {
      setIsOpen(false);
    }
  }, [location.pathname]);
  const toggleSidebar = () => setIsOpen((prev) => !prev);
  const closeSidebar = () => setIsOpen(false);

  return (
    <>
      <Navbar
        isOpen={isOpen}
        onToggleSidebar={toggleSidebar}
        title="SmartFlow360"
        user={user}
      />

      <TabsProvider>
        <TabsBar isOpen={isOpen} />
        <div className="flex min-h-dvh w-full bg-[#fdfcf8] pt-15 pb-[calc(4rem+env(safe-area-inset-bottom))] md:pt-20 md:pb-0">
          {isOpen && (
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={closeSidebar}
              className="fixed inset-0 z-40 bg-black/35 backdrop-blur-[1px] md:hidden"
            />
          )}
          {/* Sidebar */}
          <Sidebar isOpen={isOpen} onNavigate={closeSidebar} />

          {/* Main Content */}
          <main
            className={`flex-1 transition-all overflow-auto duration-300 ease-in-out ${
              isOpen ? "md:ml-60" : "ml-0"
            }`}
          >
            <TabContentHost />
          </main>
        </div>
        <MobileBottomNav onMore={() => setIsOpen(true)} />
      </TabsProvider>
    </>
  );
}
