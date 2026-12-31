import type { SVGProps } from "react";

/** Garis ikut `currentColor`, aksen indigo tetap. */
export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="20 17 218 218" width={32} height={32} role="img" aria-label="Mirulian" {...props}>
      <path d="M64 218C46 218 38 204 40 174C44 82 70 30 128 30C192 30 218 92 218 164C218 204 194 218 160 218H122" fill="none" stroke="currentColor" strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M126 201H82L102 218L82 235H126Z" fill="#818CF8" />
      <path d="M111.0 88H145.0A33.0 33.0 0 0 1 145.0 154H111.0A33.0 33.0 0 0 1 111.0 88ZM99.0 121.0a11 11 0 1 0 22 0a11 11 0 1 0 -22 0ZM135.0 121.0a11 11 0 1 0 22 0a11 11 0 1 0 -22 0Z" fill="#818CF8" fillRule="evenodd" />
    </svg>
  );
}
