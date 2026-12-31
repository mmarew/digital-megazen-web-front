import React from "react";
import { Link, useLocation } from "react-router-dom";
import styles from "../../CSS/Footer.module.css";

const Footer = () => {
  const location = useLocation();
  if (location.pathname === "/" || location.pathname.startsWith("/OpenBusiness")) {
    return null;
  }

  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.links}>
          <Link to="/" className={styles.link}>
            Home
          </Link>
          <Link to="/privacy" className={styles.link}>
            Privacy Policy
          </Link>
        </div>
        <div>
          <p className={styles.copy}>
            &copy; {new Date().getFullYear()} Mastawosha. All rights reserved.
          </p>
          <p className={styles.copy}>
            Contact us: <a href="mailto:mmarew@gmail.com">mmarew@gmail.com</a> |
            +251922112480
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
