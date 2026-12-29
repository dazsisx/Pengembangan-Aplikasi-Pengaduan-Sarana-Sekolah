import Image from "next/image";
import styles from "./Brand.module.css";

export function Wordmark() {
  return (
    <span className={styles.wordmark}>
      <Image src="/icon.svg" width={43} height={43} alt="" unoptimized />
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
