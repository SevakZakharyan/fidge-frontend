export const containerVariants = {
  open: { height: "auto", opacity: 1, transition: { duration: 0.4, ease: "easeInOut" } },
  closed: { height: 0, opacity: 0, transition: { duration: 0.4, ease: "easeInOut" } },
};

export const rowVariants = {
  hidden: { opacity: 0, y: -10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.2 } },
};
