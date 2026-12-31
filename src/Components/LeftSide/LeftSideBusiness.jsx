import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import LeftSideBusinessCss from "./LeftSideBusiness.module.css";
import masetawoshaIcon from "../ICONS/BusinessJS/MASETAWOSHAICON.svg";
import userProfileIcon from "../ICONS/BusinessJS/userIcon.svg";
import BusinessIcon from "../ICONS/BusinessJS/businessBlack.svg";
import SupportIcon from "../ICONS/BusinessJS/SupportBlack.svg";

function LeftSideBusiness() {
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;

  return (
    <div className={LeftSideBusinessCss.LeftSideWrapper}>
      <div className={LeftSideBusinessCss.topGroup}>
        <img
          className={LeftSideBusinessCss.masetawoshaIcon}
          src={masetawoshaIcon}
          alt="Mastawosha"
        />
        <ul className={LeftSideBusinessCss.navList}>
          <li
            className={`${LeftSideBusinessCss.navItem} ${
              currentPath === "/" ? LeftSideBusinessCss.activeClass : ""
            }`}
            onClick={() => navigate("/")}
          >
            <div className={LeftSideBusinessCss.navItemInner}>
              <img
                className={LeftSideBusinessCss.imgLeftBusiness}
                alt="Business icon"
                src={BusinessIcon}
              />
              <span>Business</span>
            </div>
          </li>

          <li
            className={`${LeftSideBusinessCss.navItem} ${
              currentPath.startsWith("/Profiles")
                ? LeftSideBusinessCss.activeClass
                : ""
            }`}
            onClick={() => navigate("/Profiles")}
          >
            <div className={LeftSideBusinessCss.navItemInner}>
              <img
                className={LeftSideBusinessCss.imgLeft}
                alt="Profile icon"
                src={userProfileIcon}
              />
              <span>Profile</span>
            </div>
          </li>

          <li
            className={`${LeftSideBusinessCss.navItem} ${
              currentPath.startsWith("/help")
                ? LeftSideBusinessCss.activeClass
                : ""
            }`}
            onClick={() => navigate("/help")}
          >
            <div className={LeftSideBusinessCss.navItemInner}>
              <img
                className={LeftSideBusinessCss.imgLeft}
                src={SupportIcon}
                alt="Support icon"
              />
              <span>Support</span>
            </div>
          </li>
        </ul>
      </div>

      <div className={LeftSideBusinessCss.sidebarFooter}>
        © Mastawosha all rights reserved
      </div>
    </div>
  );
}

export default LeftSideBusiness;
