import Image from "next/image";
import styles from "./Brand.module.css";

export function Wordmark() {
  return (
    <span className={styles.wordmark}>
      <SchoolLogo />
      FaciLink
    </span>
  );
}

export function Brand() {
  return (
    <a href="#atas" className="logo">
      <Wordmark />
    </a>
  );
}

export function SchoolLogo() {
  return (
    <Image
      className={styles.schoolLogo}
      src="/icon.png"
      alt=""
      width={72}
      height={48}
      unoptimized
    />
  );
}
