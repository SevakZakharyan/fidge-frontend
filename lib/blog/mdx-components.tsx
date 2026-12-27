import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import type { AnchorHTMLAttributes } from "react";

/** Styles for the elements of a post. */
export const mdxComponents: MDXComponents = {
  h2: (props) => (
    <h2 className="mt-10 text-2xl font-semibold text-[#292C44] dark:text-[#F5F2FF]" {...props} />
  ),
  h3: (props) => (
    <h3 className="mt-8 text-xl font-semibold text-[#3A3D57] dark:text-[#E7E2FB]" {...props} />
  ),
  p: (props) => (
    <p className="mt-4 text-base leading-8 text-[#5E6073] dark:text-[#B9B7CC]" {...props} />
  ),
  ul: (props) => (
    <ul
      className="mt-4 list-disc space-y-2 pl-6 text-base leading-8 text-[#5E6073] dark:text-[#B9B7CC]"
      {...props}
    />
  ),
  ol: (props) => (
    <ol
      className="mt-4 list-decimal space-y-2 pl-6 text-base leading-8 text-[#5E6073] dark:text-[#B9B7CC]"
      {...props}
    />
  ),
  li: (props) => <li className="pl-1" {...props} />,
  strong: (props) => (
    <strong className="font-semibold text-[#3A3D57] dark:text-[#E7E2FB]" {...props} />
  ),
  blockquote: (props) => (
    <blockquote
      className="mt-6 border-l-4 border-[#C9B5FF] pl-4 text-base italic text-[#5E6073] dark:border-[#5C2FD3] dark:text-[#B9B7CC]"
      {...props}
    />
  ),
  hr: () => <hr className="my-10 border-[#E7E0F8] dark:border-[#24114D]" />,
  a: ({ href = "", ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) => {
    const isExternal = /^https?:\/\//.test(href);
    const className =
      "font-medium text-[#5C2FD3] underline-offset-2 transition hover:underline dark:text-[#BDAAF4]";

    if (isExternal) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" className={className} {...props} />
      );
    }

    return <Link href={href} className={className} {...props} />;
  },
};
