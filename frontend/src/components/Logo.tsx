interface LogoProps {
  size?: number;
}

const Logo = ({ size = 100 }: LogoProps) => (
  <svg width={size} height={size} viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="100" cy="100" r="100" fill="white"/>
    <circle cx="100" cy="100" r="40" stroke="#001B3D" strokeWidth="8"/>
    <text x="100" y="115" fontFamily="Arial, sans-serif" fontSize="32" fontWeight="bold" fill="#001B3D" textAnchor="middle">S/</text>
    <path d="M160 100C160 66.8629 133.137 40 100 40C85.5 40 72 45 61 53.5" stroke="#38BDF8" strokeWidth="12" strokeLinecap="round"/>
    <path d="M170 90L160 110L150 90" fill="#38BDF8"/>
    <path d="M40 100C40 133.137 66.8629 160 100 160C114.5 160 128 155 139 146.5" stroke="#001B3D" strokeWidth="12" strokeLinecap="round"/>
    <path d="M30 110L40 90L50 110" fill="#001B3D"/>
  </svg>
);

export default Logo;
