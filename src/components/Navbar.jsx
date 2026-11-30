import { useState } from "react";
import { FiMenu, FiX } from "react-icons/fi";
import { FaUserCircle } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import { Tooltip } from "react-tooltip";

export function Navbar({ isOpen, onToggleSidebar, title = "SmartFlow360" }) {
  const [showUser, setShowUser] = useState(false);
  const { user } = useAuth();

  const toggleShowUser = () => {
    setShowUser((prev) => !prev);
  };

  return (
    <div
      className={`mobile-safe-top fixed top-0 z-30 flex h-15 w-full items-center justify-between border-b border-primary/20 bg-[#fdfcf8]/95 px-3 backdrop-blur transition-[padding] duration-300 md:px-4 ${
        isOpen ? "md:pl-63" : "md:pl-4"
      }`}
    >
      {/* Sidebar Toggle */}
      <button
        className="grid h-11 w-11 place-items-center rounded-full text-2xl text-[#292927] transition active:bg-primary/20 md:hover:bg-primary/10"
        onClick={onToggleSidebar}
        aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
      >
        {isOpen ? <FiX /> : <FiMenu />}
      </button>

      <img
        src="/images/logo4.png"
        alt="smartflow360 logo"
        className={`h-auto w-36 object-contain sm:w-50 md:ml-[10%] ${
          isOpen ? "md:ml-5 md:hidden" : ""
        } transition-transform`}
      />

      {/* User Section */}
      <div className="relative text-[#292927]">
        {/* Desktop View */}
        <div className="hidden sm:flex items-center space-x-2 text-base">
          <span className="text-sm bg-[#292926] text-[#d8b76a] px-3 py-1 rounded uppercase font-bold">
            {user.userType}
          </span>
          <span className="font-bold">{user.fullName}</span>
          <FaUserCircle className="text-xl" />
        </div>

        {/* Mobile View */}
        <div className="sm:hidden flex items-center justify-center">
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-full active:bg-primary/20"
            onClick={toggleShowUser}
            aria-label="Open user menu"
          >
            <FaUserCircle className="text-2xl" />
          </button>
          {showUser && (
            <div className="absolute right-0 mt-22 bg-white border rounded shadow-md p-2 z-50 min-w-[150px] text-sm">
              <div className="font-semibold text-[#292926]">
                {user.fullName}
              </div>
              <div className="uppercase text-[#d8b76a] font-bold">
                {user.userType}
              </div>
            </div>
          )}
          <Tooltip
            id="statusTip"
            place="top"
            style={{
              backgroundColor: "#292926",
              color: "#d8b76a",
              fontSize: "12px",
              fontWeight: "bold",
            }}
          />
        </div>
      </div>
    </div>
  );
}
