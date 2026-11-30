import {
  FiClipboard,
  FiGrid,
  FiHome,
  FiMenu,
  FiShoppingCart,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import { useTabs } from "../context/TabsContext";
import PropTypes from "prop-types";

const navItems = [
  { label: "Home", path: "/dashboard", icon: FiHome, module: "Dashboard" },
  {
    label: "Sales",
    path: "/customer-order",
    icon: FiShoppingCart,
    module: "Customer Order",
  },
  {
    label: "Material",
    path: "/material-issue",
    icon: FiGrid,
    module: "Material Issue",
  },
  {
    label: "Production",
    path: "/production-list",
    icon: FiClipboard,
    module: "Production List",
  },
];

export default function MobileBottomNav({ onMore }) {
  const { activePath, openTab } = useTabs();
  const { hasPermission } = useAuth();
  const visibleItems = navItems.filter((item) =>
    hasPermission(item.module, "read")
  );

  return (
    <nav
      className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-primary/40 bg-white/95 shadow-[0_-8px_24px_rgba(41,41,38,0.08)] backdrop-blur md:hidden"
      aria-label="Primary navigation"
    >
      <div className="flex min-h-16 items-stretch justify-around">
        {visibleItems.map(({ label, path, icon: Icon }) => {
          const active = activePath?.split("?")[0] === path;
          return (
            <button
              key={path}
              type="button"
              onClick={() => openTab(path, label)}
              className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold transition active:scale-95 ${
                active ? "text-secondary" : "text-gray-500"
              }`}
              aria-current={active ? "page" : undefined}
            >
              <span
                className={`grid h-7 w-12 place-items-center rounded-full ${
                  active ? "bg-primary/35 text-secondary" : ""
                }`}
              >
                <Icon size={20} />
              </span>
              <span className="truncate">{label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={onMore}
          className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold text-gray-500 transition active:scale-95"
        >
          <span className="grid h-7 w-12 place-items-center rounded-full">
            <FiMenu size={21} />
          </span>
          <span>More</span>
        </button>
      </div>
    </nav>
  );
}

MobileBottomNav.propTypes = { onMore: PropTypes.func.isRequired };
