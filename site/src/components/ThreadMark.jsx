export default function ThreadMark() {
  return (
    <svg
      className="thread-mark"
      viewBox="0 0 28 24"
      aria-hidden="true"
      focusable="false"
      fill="none"
      strokeWidth="2.2"
      strokeLinecap="round"
    >
      <path d="M2 5C9 5 7 19 14 19S19 5 26 5" stroke="#b49acb" />
      <path d="M2 12C9 12 7 5 14 5S19 19 26 19" stroke="#bb8b9c" />
      <path d="M2 19C9 19 7 12 14 12S19 12 26 12" stroke="#849ac3" />
    </svg>
  );
}
