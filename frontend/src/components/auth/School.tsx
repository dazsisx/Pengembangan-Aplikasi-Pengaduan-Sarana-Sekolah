export function School() {
  return (
    <svg viewBox="0 0 600 340" aria-hidden="true" className="authSchool">
      <circle cx="300" cy="230" r="170" fill="currentColor"></circle>
      <g
        fill="#FBFAF5"
        style={{ animation: "awan 7s ease-in-out infinite alternate" }}
      >
        <path d="M40 90 h90 a22 22 0 0 0 -28 -22 a28 28 0 0 0 -50 8 a16 16 0 0 0 -12 14 Z"></path>
        <path d="M455 60 h100 a24 24 0 0 0 -30 -24 a30 30 0 0 0 -55 10 a16 16 0 0 0 -15 14 Z"></path>
      </g>
      <path d="M300 70 V20" stroke="currentColor" strokeWidth="5"></path>
      <g
        style={{
          transformOrigin: "300px 30px",
          animation: "kibar 1.2s ease-in-out infinite alternate",
        }}
      >
        <rect x="302" y="20" width="56" height="17" fill="#D12F22"></rect>
        <rect x="302" y="37" width="56" height="17" fill="#FFFFFF"></rect>
      </g>
      <g stroke="#0C1A33" strokeWidth="4" strokeLinejoin="round">
        <rect x="80" y="170" width="440" height="160" fill="#FBFAF5"></rect>
        <path d="M70 170 L110 130 H490 L530 170 Z" fill="#87B0D6"></path>
        <path d="M215 140 L300 68 L385 140 V330 H215 Z" fill="#FBFAF5"></path>
        <circle cx="300" cy="145" r="24" fill="#FFFFFF"></circle>
        <path d="M300 130 V146 L313 153" fill="none"></path>
        <rect x="264" y="250" width="72" height="80" fill="#3F5F8C"></rect>
        <path d="M300 250 V330"></path>
      </g>
      <g fill="#FFD45C" stroke="#0C1A33" strokeWidth="4">
        <rect
          x="105"
          y="195"
          width="40"
          height="44"
          style={{ animation: "lampu 2s ease-in-out infinite alternate" }}
        ></rect>
        <rect x="160" y="195" width="40" height="44"></rect>
        <rect x="400" y="195" width="40" height="44"></rect>
        <rect
          x="455"
          y="195"
          width="40"
          height="44"
          style={{ animation: "lampu 2.6s ease-in-out infinite alternate" }}
        ></rect>
        <rect x="105" y="265" width="40" height="44"></rect>
        <rect
          x="160"
          y="265"
          width="40"
          height="44"
          style={{ animation: "lampu 3.2s ease-in-out infinite alternate" }}
        ></rect>
        <rect x="400" y="265" width="40" height="44"></rect>
        <rect x="455" y="265" width="40" height="44"></rect>
      </g>
      <g fill="#7FB39D" stroke="#0C1A33" strokeWidth="4">
        <ellipse cx="50" cy="250" rx="34" ry="62"></ellipse>
        <ellipse cx="550" cy="245" rx="34" ry="66"></ellipse>
        <path d="M50 250 V330 M550 245 V330" fill="none"></path>
      </g>
      <rect x="0" y="328" width="600" height="12" fill="#7FB39D"></rect>
    </svg>
  );
}
