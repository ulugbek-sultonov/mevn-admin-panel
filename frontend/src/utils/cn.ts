import { extendTailwindMerge } from "tailwind-merge";

/**
 * Typography classes from `main.css` are plain CSS, so tailwind-merge would read
 * `text-body` as a text colour and drop it next to `text-(--color-*)`. Register them as font sizes.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "heading-page",
            "heading-panel",
            "heading-card",
            "heading-kpi",
            "body",
            "body-medium",
            "body-semibold",
            "body-sm",
            "body-sm-medium",
            "body-sm-semibold",
            "caption",
            "caption-medium",
            "overline",
          ],
        },
      ],
    },
  },
});

/** Joins class lists, drops falsy values and lets later Tailwind classes override earlier ones. */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return twMerge(classes);
}
