import Link from "next/link";
import Image from "next/image";

export const Logo = () => {
  return (
    <Link href="/">
      <div className="size-12 relative shrink-0">
        <Image
          className="static"
          src="/icon.png"
          fill
          priority
          alt="Image AI"
        />
      </div>
    </Link>
  );
};
