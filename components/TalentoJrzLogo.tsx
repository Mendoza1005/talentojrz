'use client';

interface TalentoJrzLogoProps {
  className?: string;
}

export function TalentoJrzLogo({ className = 'h-10 w-10' }: TalentoJrzLogoProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Logotipo TalentoJRZ"
    >
      {/* Marco arquitectónico minimalista en papel nieve */}
      <rect
        x="2"
        y="2"
        width="44"
        height="44"
        rx="10"
        fill="#164232"
      />
      <rect
        x="5"
        y="5"
        width="38"
        height="38"
        rx="7.5"
        stroke="#B08A3E"
        strokeOpacity="0.45"
        strokeWidth="1"
      />

      {/* Trazo geométrico de pino invernal + silueta de conexión (X de Juárez estilizada) */}
      <path
        d="M24 10L33 22H27.5L35 32H13L20.5 22H15L24 10Z"
        stroke="#FAF8F5"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />

      {/* Tronco / base minimalista */}
      <path
        d="M24 32V38"
        stroke="#B08A3E"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Estrella invernal superior en dorado champán */}
      <path
        d="M24 7.5L25.1 9.9L27.5 11L25.1 12.1L24 14.5L22.9 12.1L20.5 11L22.9 9.9L24 7.5Z"
        fill="#D4AF5A"
      />

      {/* Detalle acebo minimalista (punto rojo festivo) */}
      <circle cx="35.5" cy="12.5" r="2.2" fill="#C13B3F" />
    </svg>
  );
}
